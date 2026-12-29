"""EXP003: independent falsification of elementary reconstruction bounds."""

import json
import platform
import sys
from itertools import product
from pathlib import Path
from time import monotonic, perf_counter_ns

from boardlab.games.hyperdomino import Configuration, Operator, successors
from boardlab.games.hyperdomino_generator import generate_level
from boardlab.games.hyperdomino_heuristics import (
    canonical_local_orbit,
    h00,
    h01,
    h02,
    h03,
    h05,
)
from boardlab.games.hyperdomino_solver import SearchLimits, solve_bidirectional

HEURISTICS = {
    "H00": h00,
    "H01": h01,
    "H02": h02,
    "H03": h03,
    "H05": h05,
}

ROOT = Path(__file__).resolve().parent
PROTOCOL = json.loads((ROOT / "PROTOCOL.json").read_text())


class BudgetExhausted(Exception):
    """The frozen experiment budget has been consumed."""


def orbit_oracle(value: int) -> int:
    bits = f"{value:08b}"
    return min(
        int(word[offset:] + word[:offset], 2) for word in (bits, bits[::-1]) for offset in range(8)
    )


def single_bit(index: int) -> Configuration:
    cells = bytearray(8)
    cell, depth = divmod(index, 8)
    cells[cell] = 1 << (7 - depth)
    return Configuration(bytes(cells))


def cyclic_distance(left: int, right: int) -> int:
    delta = abs(left - right)
    return min(delta, 8 - delta)


def distance_oracle(source: int, target: int) -> int:
    sc, sd = divmod(source, 8)
    tc, td = divmod(target, 8)
    vertical = min(
        cyclic_distance(sd, td),
        1 + cyclic_distance(7 - sd, td),
    )
    return abs(sc - tc) + vertical


def main() -> int:
    started = monotonic()
    deadline = started + PROTOCOL["crc"]["budget"]["EXP003_seconds"] - 2
    metrics = {
        name: {
            "evaluations": 0,
            "evaluation_ns": 0,
            "admissibility_violations": 0,
            "consistency_violations": 0,
            "goal_violations": 0,
            "type_violations": 0,
            "non_goal_cases": 0,
            "zero_bounds": 0,
            "exact_matches": 0,
            "ratio_sum": 0.0,
            "edge_checks": 0,
        }
        for name in HEURISTICS
    }
    failures: list[dict] = []
    cases: list[dict] = []
    single_coverage = 0
    multibit_coverage = 0
    orbit_coverage = 0
    resource_limited = 0
    dominance_violations = 0
    reproducibility_violations = 0
    interrupted = False

    def guard():
        if monotonic() >= deadline:
            raise BudgetExhausted

    def record_failure(kind, **details):
        if len(failures) < 100:
            failures.append({"kind": kind, **details})

    def evaluate(current, target):
        values = {}
        for name, heuristic in HEURISTICS.items():
            before = perf_counter_ns()
            value = heuristic(current, target)
            metrics[name]["evaluation_ns"] += perf_counter_ns() - before
            metrics[name]["evaluations"] += 1
            if type(value) is not int or value < 0:
                metrics[name]["type_violations"] += 1
                record_failure("invalid_value", heuristic=name, value=value)
            if current == target and value != 0:
                metrics[name]["goal_violations"] += 1
                record_failure("nonzero_goal", heuristic=name)
            values[name] = value
        return values

    def check_distance(values, distance, current, target):
        nonlocal dominance_violations
        if values["H05"] != max(values[k] for k in ("H01", "H02", "H03")):
            dominance_violations += 1
            record_failure("composite_dominance")

        for name, value in values.items():
            m = metrics[name]
            if value > distance:
                m["admissibility_violations"] += 1
                record_failure(
                    "inadmissible",
                    heuristic=name,
                    current=current.to_hex(),
                    target=target.to_hex(),
                    bound=value,
                    distance=distance,
                )
            if distance > 0:
                m["non_goal_cases"] += 1
                m["zero_bounds"] += int(value == 0)
                m["exact_matches"] += int(value == distance)
                m["ratio_sum"] += value / distance

    def check_edge(left, right, current, neighbor, target):
        for name in HEURISTICS:
            metrics[name]["edge_checks"] += 1
            if abs(left[name] - right[name]) > 1:
                metrics[name]["consistency_violations"] += 1
                record_failure(
                    "inconsistent",
                    heuristic=name,
                    current=current.to_hex(),
                    neighbor=neighbor.to_hex(),
                    target=target.to_hex(),
                    left=left[name],
                    right=right[name],
                )

    try:
        for value in range(256):
            guard()
            expected = orbit_oracle(value)
            actual = canonical_local_orbit(value)
            if expected != actual:
                record_failure(
                    "orbit_oracle_disagreement",
                    byte=value,
                    expected=expected,
                    actual=actual,
                )
            orbit_coverage += 1

        states = [single_bit(i) for i in range(64)]
        index = {state: i for i, state in enumerate(states)}
        adjacency = [[index[neighbor] for _, neighbor in successors(state)] for state in states]

        for target_index, target in enumerate(states):
            guard()
            values = [evaluate(state, target) for state in states]

            for source_index, current in enumerate(states):
                guard()
                check_distance(
                    values[source_index],
                    distance_oracle(source_index, target_index),
                    current,
                    target,
                )
                for neighbor_index in adjacency[source_index]:
                    check_edge(
                        values[source_index],
                        values[neighbor_index],
                        current,
                        states[neighbor_index],
                        target,
                    )
                single_coverage += 1

        fixture = PROTOCOL["fixtures"]["multibit"]
        for target_hex, alphabet, length, seed in product(
            fixture["targets"],
            fixture["operator_alphabets"],
            fixture["scramble_lengths"],
            fixture["seeds"],
        ):
            guard()
            target = Configuration.from_hex(target_hex)
            allowed = frozenset(Operator[name] for name in alphabet)
            generated = generate_level(target, allowed, length, seed)
            repeated = generate_level(target, allowed, length, seed)

            if generated != repeated:
                reproducibility_violations += 1
                record_failure("generator_reproducibility", seed=seed)

            level = generated.level
            values = evaluate(level.initial, target)

            if values != evaluate(level.initial, target):
                reproducibility_violations += 1
                record_failure("heuristic_reproducibility", seed=seed)

            evaluate(target, target)

            for move, neighbor in successors(level.initial):
                guard()
                if move.operator in allowed:
                    check_edge(
                        values,
                        evaluate(neighbor, target),
                        level.initial,
                        neighbor,
                        target,
                    )

            guard()
            result = solve_bidirectional(
                level,
                SearchLimits(
                    max_states=100_000,
                    max_expansions=20_000,
                    max_seconds=min(0.65, deadline - monotonic()),
                ),
            )

            cases.append(
                {
                    "target": target_hex,
                    "initial": level.initial.to_hex(),
                    "alphabet": alphabet,
                    "scramble_length": length,
                    "seed": seed,
                    "bounds": values,
                    "reference_status": result.status.value,
                    "reference_distance": result.distance,
                    "reference_elapsed_seconds": result.elapsed_seconds,
                    "reference_expanded_states": result.expanded_states,
                }
            )

            if result.distance is not None:
                check_distance(values, result.distance, level.initial, target)
                multibit_coverage += 1
            elif result.status.value == "resource_limit":
                resource_limited += 1
            else:
                record_failure(
                    "reference_contradicts_verified_witness",
                    seed=seed,
                    status=result.status.value,
                )

    except BudgetExhausted:
        interrupted = True

    for m in metrics.values():
        count = m["non_goal_cases"]
        m["zero_bound_rate"] = m["zero_bounds"] / count if count else None
        m["mean_bound_to_distance_ratio"] = m["ratio_sum"] / count if count else None
        m["exact_distance_match_rate"] = m["exact_matches"] / count if count else None

    complete = (
        not interrupted
        and orbit_coverage == 256
        and single_coverage == 4096
        and len(cases) == 48
        and multibit_coverage >= 36
    )
    verdict = "FAIL" if failures else "PASS" if complete else "INCONCLUSIVE"

    evidence = {
        "experiment": "EXP003",
        "verdict": verdict,
        "elapsed_seconds": monotonic() - started,
        "environment": {
            "python": sys.version,
            "platform": platform.platform(),
        },
        "coverage": {
            "orbit_values": orbit_coverage,
            "single_bit_pairs": single_coverage,
            "multibit_attempted": len(cases),
            "multibit_certified": multibit_coverage,
            "resource_limited_cases": resource_limited,
        },
        "budget_interrupted": interrupted,
        "dominance_violations": dominance_violations,
        "reproducibility_violations": reproducibility_violations,
        "metrics": metrics,
        "failures": failures,
        "multibit_cases": cases,
        "computational_promotion": "PENDING_EXP002",
    }

    (ROOT / "evidence_exp003.json").write_text(json.dumps(evidence, indent=2) + "\n")

    print(
        json.dumps(
            {key: value for key, value in evidence.items() if key != "multibit_cases"},
            indent=2,
        )
    )
    return {"PASS": 0, "FAIL": 1, "INCONCLUSIVE": 2}[verdict]


if __name__ == "__main__":
    raise SystemExit(main())
