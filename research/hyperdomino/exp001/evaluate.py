"""EXP001: exhaustive reduced-geometry mathematical qualification."""

import hashlib
import json
import platform
import runpy
import sys
import time
from collections import defaultdict, deque
from itertools import product
from pathlib import Path
from typing import Any

from boardlab.games.hyperdomino import (
    Move,
    Operator,
    Universe,
    _parameterized_moves,
    _transform,
    inverse_move,
)

DIRECTORY = Path(__file__).resolve().parent
ROOT = DIRECTORY.parents[2]
PROTOCOL = DIRECTORY / "PROTOCOL.json"


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def require(condition: bool, message: str) -> None:
    if not condition:
        raise AssertionError(message)


def independent_alphabet(
    cells: int,
    depth: int,
    universe: Universe,
) -> set[Move]:
    actions: set[Move] = set()

    for cell in range(cells):
        actions.update(
            Move(operator, cell) for operator in (Operator.R_UP, Operator.R_DOWN, Operator.F)
        )

        if universe is Universe.EXTENDED:
            actions.add(Move(Operator.C, cell))

        if cell + 1 < cells:
            actions.add(Move(Operator.S, cell))
            actions.update(Move(Operator.T, cell, level) for level in range(depth))

    return actions


def population(state: bytes) -> int:
    return sum(bin(value).count("1") for value in state)


def partition_key(state: bytes, kind: str) -> int:
    if kind == "population":
        return population(state)
    if kind == "parity":
        return population(state) % 2
    if kind == "constant":
        return 0
    raise ValueError(f"Unknown partition key: {kind}")


def connected_components(
    graph: dict[bytes, set[bytes]],
) -> set[frozenset[bytes]]:
    remaining = set(graph)
    components = set()

    while remaining:
        start = min(remaining)
        remaining.remove(start)

        component = {start}
        queue = deque([start])

        while queue:
            state = queue.popleft()

            for successor in graph[state]:
                if successor in remaining:
                    remaining.remove(successor)
                    component.add(successor)
                    queue.append(successor)

        components.add(frozenset(component))

    return components


def evaluate(
    geometry: dict[str, Any],
    universe: Universe,
    oracle: Any,
) -> dict[str, Any]:
    cells = geometry["cells"]
    depth = geometry["depth"]
    prediction = geometry[universe.value]

    states = [bytes(values) for values in product(range(2**depth), repeat=cells)]
    state_set = set(states)

    require(
        len(states) == len(state_set) == geometry["states"],
        "Incorrect state enumeration",
    )

    alphabet = tuple(_parameterized_moves(cells, depth, universe))
    expected_alphabet = independent_alphabet(cells, depth, universe)

    require(
        len(alphabet) == len(expected_alphabet) and set(alphabet) == expected_alphabet,
        "Incorrect parameterized alphabet",
    )
    require(
        alphabet == tuple(_parameterized_moves(cells, depth, universe)),
        "Nondeterministic alphabet",
    )

    graph: dict[bytes, set[bytes]] = {state: set() for state in states}

    semantic_checks = 0
    inverse_checks = 0
    no_effect_actions = 0
    effective_actions = 0
    parity_changes = 0
    parity_counterexample = None

    for state in states:
        for move in alphabet:
            result = _transform(state, move, depth)
            expected = oracle(state, move, depth)

            require(
                result == expected,
                f"Semantic mismatch: {state.hex()} {move}",
            )
            require(result in state_set, "Successor outside geometry")
            semantic_checks += 1

            inverse = inverse_move(move)

            require(
                _transform(result, inverse, depth) == state,
                f"Inverse mismatch: {state.hex()} {move}",
            )
            require(
                inverse_move(inverse) == move,
                "Inverse action is not involutive",
            )
            inverse_checks += 1

            if universe is Universe.CONSERVATIVE:
                require(
                    population(result) == population(state),
                    "Conservative population violation",
                )

            if population(result) % 2 != population(state) % 2:
                parity_changes += 1

                require(
                    universe is Universe.EXTENDED
                    and depth % 2 == 1
                    and move.operator is Operator.C,
                    "Unexpected parity violation",
                )

                if parity_counterexample is None:
                    parity_counterexample = {
                        "before": state.hex(),
                        "after": result.hex(),
                        "operator": move.operator.value,
                        "cell": move.cell,
                    }

            if result == state:
                no_effect_actions += 1
            else:
                effective_actions += 1
                graph[state].add(result)

    require(
        semantic_checks == effective_actions + no_effect_actions,
        "Action accounting mismatch",
    )

    for state, neighbors in graph.items():
        require(state not in neighbors, "Unexpected self-loop")

        for neighbor in neighbors:
            require(
                state in graph[neighbor],
                "Transition graph is not reversible",
            )

    observed = connected_components(graph)

    expected_groups: dict[int, set[bytes]] = defaultdict(set)

    for state in states:
        key = partition_key(state, prediction["partition_key"])
        expected_groups[key].add(state)

    expected_components = {frozenset(group) for group in expected_groups.values()}

    require(
        observed == expected_components,
        "Exact connected component membership mismatch",
    )

    observed_sizes = sorted(map(len, observed))

    require(
        observed_sizes == sorted(prediction["component_sizes"]),
        "Component cardinality mismatch",
    )
    require(
        len(observed) == prediction["component_count"],
        "Component count mismatch",
    )
    require(
        sum(observed_sizes) == len(states),
        "Incomplete component coverage",
    )

    odd_extended = universe is Universe.EXTENDED and depth % 2 == 1

    require(
        (parity_changes > 0) == odd_extended,
        "Odd-depth parity control mismatch",
    )

    return {
        "cells": cells,
        "depth": depth,
        "universe": universe.value,
        "states": len(states),
        "parameterized_actions": len(alphabet),
        "semantic_checks": semantic_checks,
        "inverse_checks": inverse_checks,
        "effective_actions": effective_actions,
        "no_effect_actions": no_effect_actions,
        "distinct_directed_edges": sum(map(len, graph.values())),
        "component_count": len(observed),
        "component_sizes": observed_sizes,
        "exact_partition_match": True,
        "complete_state_coverage": True,
        "parity_changes": parity_changes,
        "parity_counterexample": parity_counterexample,
        "gate": "PASS",
    }


def main() -> None:
    started = time.perf_counter()
    protocol = json.loads(PROTOCOL.read_text())

    require(protocol["status"] == "FROZEN", "Protocol not frozen")
    require(
        protocol["execution_status"] == "NOT_EXECUTED",
        "Unexpected frozen protocol execution status",
    )

    for name, expected in protocol["source_sha256"].items():
        require(
            digest(ROOT / name) == expected,
            f"Frozen source hash mismatch: {name}",
        )

    oracle_namespace = runpy.run_path(str(ROOT / "tests/test_hyperdomino_core.py"))
    oracle = oracle_namespace["oracle"]

    results = [
        evaluate(geometry, universe, oracle)
        for geometry in protocol["geometries"]
        for universe in Universe
    ]

    elapsed = time.perf_counter() - started

    require(
        elapsed <= protocol["crc"]["budget"]["execution_timeout_seconds"],
        "Execution budget exceeded",
    )

    evidence = {
        "schema_version": 1,
        "experiment": "EXP001",
        "protocol_sha256": digest(PROTOCOL),
        "runner_sha256": digest(Path(__file__)),
        "source_sha256": protocol["source_sha256"],
        "environment": {
            "python": platform.python_version(),
            "platform": platform.platform(),
        },
        "elapsed_seconds": elapsed,
        "results": results,
        "summary": {
            "geometry_universe_pairs": len(results),
            "state_universe_cases": sum(r["states"] for r in results),
            "semantic_checks": sum(r["semantic_checks"] for r in results),
            "inverse_checks": sum(r["inverse_checks"] for r in results),
            "conservative_components": sum(
                r["component_count"] for r in results if r["universe"] == "conservative"
            ),
            "extended_components": sum(
                r["component_count"] for r in results if r["universe"] == "extended"
            ),
            "exact_partition_matches": sum(r["exact_partition_match"] for r in results),
        },
        "limitations": protocol["limitations"],
        "gate": "PASS",
    }

    print(json.dumps(evidence, indent=2))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(
            f"EXP001_GATE=FAIL: {error}",
            file=sys.stderr,
        )
        raise
