"""EXP002: bounded comparative evaluation of exact reconstruction solvers."""

import json
import platform
import sys
import tracemalloc
from itertools import product
from pathlib import Path
from time import monotonic

from boardlab.games.hyperdomino import Configuration, Operator
from boardlab.games.hyperdomino_generator import (
    GenerationError,
    generate_level,
    verify_witness,
)
from boardlab.games.hyperdomino_informed import (
    HeuristicKind,
    solve_astar,
    solve_idastar,
)
from boardlab.games.hyperdomino_reconstruction import ReconstructionLevel
from boardlab.games.hyperdomino_solver import (
    SearchLimits,
    SearchStatus,
    solve_bfs,
    solve_bidirectional,
)

ROOT = Path(__file__).resolve().parent
PROTOCOL = json.loads((ROOT / "PROTOCOL.json").read_text())
PREVIOUS = json.loads((ROOT.parent / "exp003" / "evidence_exp003.json").read_text())
COMPARATORS = PROTOCOL["comparators"]


class CampaignBudgetExhausted(Exception):
    """The campaign deadline has been reached."""


def build_fixtures():
    fixtures = []

    for case in PREVIOUS["multibit_cases"]:
        fixtures.append(
            {
                "family": "shallow",
                "initial": case["initial"],
                "target": case["target"],
                "alphabet": case["alphabet"],
                "budget": case["scramble_length"],
                "seed": case["seed"],
                "reference_distance": case["reference_distance"],
                "generation_error": None,
            }
        )

    extended = PROTOCOL["fixtures"]["extended"]

    for target_hex, alphabet, length in product(
        extended["targets"],
        extended["operator_alphabets"],
        extended["scramble_lengths"],
    ):
        fixture = {
            "family": "extended",
            "initial": None,
            "target": target_hex,
            "alphabet": alphabet,
            "budget": length,
            "seed": extended["seed"],
            "reference_distance": None,
            "generation_error": None,
        }

        try:
            generated = generate_level(
                Configuration.from_hex(target_hex),
                frozenset(Operator[name] for name in alphabet),
                length,
                extended["seed"],
            )

            if not verify_witness(generated.level, generated.witness):
                raise RuntimeError("Invalid generated witness")

            fixture["initial"] = generated.level.initial.to_hex()

        except GenerationError as exc:
            fixture["generation_error"] = str(exc)

        fixtures.append(fixture)

    for index, fixture in enumerate(fixtures):
        fixture["id"] = f"F{index + 1:03d}"

    assert len(fixtures) == PROTOCOL["fixtures"]["total_cases"]

    return fixtures


def make_level(fixture):
    return ReconstructionLevel(
        Configuration.from_hex(fixture["initial"]),
        Configuration.from_hex(fixture["target"]),
        frozenset(Operator[name] for name in fixture["alphabet"]),
        fixture["budget"],
    )


def run_search(name, level, limits):
    extra = None

    if name == "BFS":
        result = solve_bfs(level, limits)

    elif name == "BIDIRECTIONAL_BFS":
        result = solve_bidirectional(level, limits)

    elif name.startswith("ASTAR_"):
        kind = HeuristicKind[name.removeprefix("ASTAR_")]
        extra = solve_astar(level, kind, limits)
        result = extra.search

    elif name == "IDASTAR_H08":
        extra = solve_idastar(level, HeuristicKind.H08, limits)
        result = extra.search

    else:
        raise ValueError(f"Unknown comparator: {name}")

    witness_valid = None

    if result.witness is not None:
        witness_valid = verify_witness(level, result.witness)

    errors = []

    if witness_valid is False:
        errors.append("invalid_witness")

    if result.status is SearchStatus.OPTIMAL:
        if (
            witness_valid is not True
            or result.distance is None
            or result.witness is None
            or result.distance != len(result.witness)
            or result.lower_bound != result.distance
            or result.upper_bound != result.distance
            or not result.optimality_certified
        ):
            errors.append("invalid_optimal_certificate")

    elif result.optimality_certified or result.distance is not None:
        errors.append("invalid_nonoptimal_certificate")

    # Every fixture has a verified construction witness or a
    # previously certified reference distance within its budget.
    if result.status in (
        SearchStatus.UNREACHABLE,
        SearchStatus.BUDGET_EXCEEDED,
    ):
        errors.append("contradiction_of_known_solvability")

    return {
        "comparator": name,
        "status": result.status.value,
        "reason": result.reason,
        "distance": result.distance,
        "lower_bound": result.lower_bound,
        "upper_bound": result.upper_bound,
        "witness_valid": witness_valid,
        "expanded_states": result.expanded_states,
        "discovered_states": result.discovered_states,
        "generated_successors": (extra.generated_successors if extra is not None else None),
        "heuristic_evaluations": (extra.heuristic_evaluations if extra is not None else None),
        "peak_frontier": (extra.peak_frontier if extra is not None else None),
        "elapsed_seconds": result.elapsed_seconds,
        "errors": errors,
    }


def memory_selection(fixtures):
    selected = []
    seen = set()

    for fixture in fixtures:
        key = (fixture["family"], tuple(fixture["alphabet"]))

        if key not in seen:
            selected.append(fixture)
            seen.add(key)

    assert len(selected) == 6

    return selected


def main():
    started = monotonic()
    execution = PROTOCOL["execution"]
    deadline = started + execution["campaign_wall_clock_seconds"] - 3

    primary = []
    memory = []
    failures = []
    fixtures = []
    interrupted = False

    def guard():
        if monotonic() >= deadline:
            raise CampaignBudgetExhausted

    def limits():
        guard()
        config = execution["per_search_limits"]

        return SearchLimits(
            max_states=config["max_states"],
            max_expansions=config["max_expansions"],
            max_seconds=min(
                config["max_seconds"],
                deadline - monotonic(),
            ),
        )

    def persist(handle, record):
        handle.write(json.dumps(record) + "\n")
        handle.flush()

    with (ROOT / "execution.jsonl").open("x") as journal:
        persist(
            journal,
            {
                "event": "campaign_started",
                "python": sys.version,
                "platform": platform.platform(),
            },
        )

        try:
            fixtures = build_fixtures()

            for fixture in fixtures:
                persist(journal, {"event": "fixture", **fixture})

            for index, fixture in enumerate(fixtures):
                guard()

                if fixture["generation_error"] is not None:
                    continue

                level = make_level(fixture)
                offset = index % len(COMPARATORS)
                order = COMPARATORS[offset:] + COMPARATORS[:offset]
                certified = set()

                if fixture["reference_distance"] is not None:
                    certified.add(fixture["reference_distance"])

                for name in order:
                    result = run_search(name, level, limits())
                    result["fixture_id"] = fixture["id"]
                    primary.append(result)

                    if result["distance"] is not None:
                        certified.add(result["distance"])

                    if len(certified) > 1:
                        result["errors"].append("distance_disagreement")

                    persist(
                        journal,
                        {
                            "event": "primary_search",
                            **result,
                        },
                    )

                    if result["errors"]:
                        failures.append(result)
                        break

                if failures:
                    break

            if not failures:
                for fixture in memory_selection(fixtures):
                    guard()

                    if fixture["generation_error"] is not None:
                        continue

                    level = make_level(fixture)
                    index = int(fixture["id"][1:]) - 1
                    offset = index % len(COMPARATORS)
                    order = COMPARATORS[offset:] + COMPARATORS[:offset]

                    for name in order:
                        search_limits = limits()

                        tracemalloc.start()

                        try:
                            result = run_search(name, level, search_limits)
                            _, peak = tracemalloc.get_traced_memory()
                        finally:
                            tracemalloc.stop()

                        result["fixture_id"] = fixture["id"]
                        result["peak_traced_allocation_bytes"] = peak
                        memory.append(result)

                        known = {
                            row["distance"]
                            for row in primary
                            if row["fixture_id"] == fixture["id"] and row["distance"] is not None
                        }

                        if (
                            result["distance"] is not None
                            and known
                            and result["distance"] not in known
                        ):
                            result["errors"].append("memory_run_distance_disagreement")

                        persist(
                            journal,
                            {
                                "event": "memory_search",
                                **result,
                            },
                        )

                        if result["errors"]:
                            failures.append(result)
                            break

                    if failures:
                        break

        except CampaignBudgetExhausted:
            interrupted = True

        generation_failures = sum(fixture["generation_error"] is not None for fixture in fixtures)

        complete = (
            not interrupted
            and not generation_failures
            and len(primary) == 420
            and len(memory) == 42
        )

        verdict = "FAIL" if failures else "COMPLETE" if complete else "INCONCLUSIVE"

        evidence = {
            "experiment": "EXP002",
            "execution_verdict": verdict,
            "elapsed_seconds": monotonic() - started,
            "budget_interrupted": interrupted,
            "generation_failures": generation_failures,
            "environment": {
                "python": sys.version,
                "platform": platform.platform(),
            },
            "fixtures": fixtures,
            "primary_results": primary,
            "memory_results": memory,
            "correctness_failures": failures,
            "promotion_verdict": "PENDING_PAIRED_ANALYSIS",
        }

        (ROOT / "evidence_exp002.json").write_text(json.dumps(evidence, indent=2) + "\n")

        persist(
            journal,
            {
                "event": "campaign_finished",
                "verdict": verdict,
                "elapsed_seconds": evidence["elapsed_seconds"],
            },
        )

    print(f"EXECUTION_VERDICT={verdict}")
    print(f"FIXTURES={len(fixtures)}/60")
    print(f"PRIMARY_RUNS={len(primary)}/420")
    print(f"MEMORY_RUNS={len(memory)}/42")
    print(f"GENERATION_FAILURES={generation_failures}")
    print(f"CORRECTNESS_FAILURES={len(failures)}")
    print(f"ELAPSED_SECONDS={evidence['elapsed_seconds']:.6f}")

    return {
        "COMPLETE": 0,
        "FAIL": 1,
        "INCONCLUSIVE": 2,
    }[verdict]


if __name__ == "__main__":
    raise SystemExit(main())
