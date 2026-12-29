"""EXP005: generation and computational difficulty fingerprints."""

import json
import platform
import sys
from collections import Counter
from itertools import product
from pathlib import Path
from time import monotonic, perf_counter_ns

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    successors,
)
from boardlab.games.hyperdomino_generator import (
    GenerationError,
    generate_level,
    verify_witness,
)
from boardlab.games.hyperdomino_heuristics import h01, h03
from boardlab.games.hyperdomino_reconstruction import (
    ReconstructionLevel,
)
from boardlab.games.hyperdomino_solver import (
    SearchLimits,
    SearchStatus,
    solve_bidirectional,
)

ROOT = Path(__file__).resolve().parent
REPO = ROOT.parents[2]
PROTOCOL = json.loads((ROOT / "PROTOCOL.json").read_text())


def encode_move(move):
    return {
        "operator": move.operator.name,
        "cell": move.cell,
        "depth": move.depth,
    }


def decode_move(row):
    return Move(
        Operator[row["operator"]],
        row["cell"],
        row.get("depth"),
    )


def diversity(witness):
    counts = Counter(
        "R" if move.operator in {Operator.R_UP, Operator.R_DOWN} else move.operator.name
        for move in witness
    )

    return {
        "family_count": len(counts),
        "frequencies": dict(sorted(counts.items())),
    }


def make_level(row):
    return ReconstructionLevel(
        Configuration.from_hex(row["initial"]),
        Configuration.from_hex(row["target"]),
        frozenset(Operator[name] for name in row["allowedOperators"]),
        row["budget"],
    )


def identity(level, include_budget=True):
    key = (
        level.initial.to_hex(),
        level.target.to_hex(),
        tuple(sorted(op.name for op in level.allowed_operators)),
    )

    return (*key, level.budget) if include_budget else key


def fingerprint(level, witness, limits):
    assert level.initial != level.target
    assert verify_witness(level, witness)

    upper = len(witness)

    assert 0 < upper <= level.budget

    lower = h01(level.initial, level.target)

    if Operator.T in level.allowed_operators:
        lower = max(lower, h03(level.initial, level.target))

    assert 0 < lower <= upper

    transitions = [
        neighbor
        for move, neighbor in successors(level.initial)
        if move.operator in level.allowed_operators
    ]

    distinct = len(set(transitions))

    search_level = ReconstructionLevel(
        level.initial,
        level.target,
        level.allowed_operators,
        upper,
    )

    result = solve_bidirectional(search_level, limits)

    assert result.status in {
        SearchStatus.OPTIMAL,
        SearchStatus.RESOURCE_LIMIT,
    }, f"Contradictory search status: {result.status}"

    if result.lower_bound is not None:
        lower = max(lower, result.lower_bound)

    solver_witness = result.witness
    optimal_witness = None

    if solver_witness is not None:
        assert verify_witness(search_level, solver_witness)
        upper = min(upper, len(solver_witness))

    if result.upper_bound is not None:
        assert solver_witness is not None
        assert result.upper_bound == len(solver_witness)

    assert lower <= upper

    distance = result.distance

    if result.status == SearchStatus.OPTIMAL:
        assert result.optimality_certified
        assert solver_witness is not None
        assert distance == lower == upper
        assert distance == len(solver_witness)
        optimal_witness = [encode_move(move) for move in solver_witness]
    else:
        assert not result.optimality_certified
        assert distance is None

    return {
        "initial": level.initial.to_hex(),
        "target": level.target.to_hex(),
        "alphabet": sorted(op.name for op in level.allowed_operators),
        "budget": level.budget,
        "scramble_length": len(witness),
        "constructive_witness": [encode_move(move) for move in witness],
        "witness_verified": True,
        "qualification": {
            "GENERATED": True,
            "SOLVABLE": True,
            "BOUNDED": True,
            "OPTIMAL_CERTIFIED": result.optimality_certified,
            "PLAYTESTED": False,
        },
        "OPT": {
            "distance": distance,
            "lower_bound": lower,
            "upper_bound": upper,
        },
        "SEARCH": {
            "status": result.status.name,
            "reason": result.reason,
            "expanded_states": result.expanded_states,
            "discovered_states": result.discovered_states,
            "elapsed_seconds": result.elapsed_seconds,
            "generated_successors": None,
            "duplicate_search_states": None,
            "peak_memory": None,
        },
        "BRANCH": {
            "distinct_successors": distinct,
            "effective_moves": len(transitions),
            "duplicate_transitions": len(transitions) - distinct,
        },
        "DECEPTION": None,
        "DIVERSITY": {
            "constructive": diversity(witness),
            "optimal": (diversity(solver_witness) if optimal_witness is not None else None),
        },
        "optimal_witness": optimal_witness,
        "solver_witness": (
            [encode_move(move) for move in solver_witness] if solver_witness is not None else None
        ),
        "primary_identity": identity(level),
        "structural_identity": identity(level, False),
    }


def main():
    started = monotonic()
    deadline = started + 57
    f = PROTOCOL["fixtures"]
    policy = PROTOCOL["solver_policy"]

    limits = SearchLimits(
        max_seconds=policy["max_seconds"],
        max_states=policy["max_states"],
        max_expansions=policy["max_expansions"],
    )

    journal_path = ROOT / "execution.jsonl"
    evidence_path = ROOT / "evidence_exp005.json"

    assert not journal_path.exists()
    assert not evidence_path.exists()

    records = []
    violations = []
    interrupted = False
    current_id = None

    def guard():
        if monotonic() >= deadline:
            raise TimeoutError("Campaign deadline")

    with journal_path.open("x") as journal:

        def record(row):
            records.append(row)
            journal.write(json.dumps(row) + "\n")
            journal.flush()

        try:
            catalogue = json.loads((REPO / PROTOCOL["baseline"]["catalogue"]).read_text())

            if isinstance(catalogue, dict):
                catalogue = catalogue["levels"]

            fixtures = json.loads((REPO / PROTOCOL["baseline"]["witness_source"]).read_text())[
                "levels"
            ]

            fixture_map = {row["id"]: row for row in fixtures}

            assert len(catalogue) == f["catalogue_cases"]
            assert len(fixture_map) == len(fixtures) == len(catalogue)
            assert set(fixture_map) == {row["id"] for row in catalogue}

            for row in catalogue:
                guard()
                current_id = row["id"]
                fixture = fixture_map[current_id]

                level = make_level(row)

                assert level == make_level(fixture)

                witness = tuple(decode_move(move) for move in fixture["witness"])

                assert len(witness) == fixture["upperBound"]

                data = fingerprint(level, witness, limits)

                record(
                    {
                        "id": current_id,
                        "family": "catalogue",
                        "tier": row["tier"],
                        "seed": fixture["seed"],
                        "generation_status": "EXISTING",
                        **data,
                    }
                )

            combinations = product(
                f["targets"],
                f["operator_alphabets"],
                f["scramble_lengths"],
                f["seeds"],
            )

            for index, combination in enumerate(combinations, 1):
                guard()
                target_hex, alphabet, length, seed = combination
                current_id = f"G{index:03d}"

                target = Configuration.from_hex(target_hex)
                allowed = frozenset(Operator[name] for name in alphabet)

                metadata = {
                    "id": current_id,
                    "family": "generated",
                    "target": target_hex,
                    "alphabet": sorted(alphabet),
                    "scramble_length": length,
                    "seed": seed,
                }

                begin = perf_counter_ns()

                try:
                    generated = generate_level(
                        target,
                        allowed,
                        length,
                        seed,
                        budget=length,
                        max_attempts=f["generation_max_attempts"],
                    )
                except GenerationError as error:
                    record(
                        {
                            **metadata,
                            "generation_status": "FAILED",
                            "generation_ns": perf_counter_ns() - begin,
                            "failure_reason": str(error),
                        }
                    )
                    continue

                generation_ns = perf_counter_ns() - begin

                guard()
                begin = perf_counter_ns()

                reproduced = generate_level(
                    target,
                    allowed,
                    length,
                    seed,
                    budget=length,
                    max_attempts=f["generation_max_attempts"],
                )

                reproduction_ns = perf_counter_ns() - begin

                assert generated == reproduced
                assert generated.upper_bound == length
                assert generated.level.budget == length
                assert generated.level.target == target
                assert generated.level.allowed_operators == allowed
                assert generated.seed == seed

                data = fingerprint(
                    generated.level,
                    generated.witness,
                    limits,
                )

                record(
                    {
                        **metadata,
                        "generation_status": "SUCCESS",
                        "generation_ns": generation_ns,
                        "reproduction_ns": reproduction_ns,
                        "reproducible": True,
                        "generation_attempts": generated.attempts,
                        "scramble": [encode_move(move) for move in generated.scramble],
                        **data,
                    }
                )

        except TimeoutError:
            interrupted = True

        except (AssertionError, RuntimeError, ValueError) as error:
            violations.append(
                {
                    "fixture_id": current_id,
                    "type": type(error).__name__,
                    "message": str(error),
                }
            )

    catalogue_records = [row for row in records if row["family"] == "catalogue"]

    generated_records = [row for row in records if row["family"] == "generated"]

    successful = [row for row in generated_records if row["generation_status"] == "SUCCESS"]

    failed = [row for row in generated_records if row["generation_status"] == "FAILED"]

    qualified = catalogue_records + successful

    certified = [row for row in qualified if row["qualification"]["OPTIMAL_CERTIFIED"]]

    certified_generated = [row for row in certified if row["family"] == "generated"]

    def unique_count(rows, field):
        return len({json.dumps(row[field], sort_keys=True) for row in rows})

    unique_certified = unique_count(certified_generated, "primary_identity")

    acceptance = PROTOCOL["acceptance"]
    success_rate = len(successful) / f["generated_cases"]

    complete = (
        len(catalogue_records) == f["catalogue_cases"]
        and len(generated_records) == f["generated_cases"]
    )

    correctness_pass = not violations and not interrupted and complete

    generation_pass = (
        correctness_pass and success_rate >= acceptance["minimum_generation_success_rate"]
    )

    coverage_pass = (
        correctness_pass
        and unique_certified >= acceptance["minimum_unique_certified_generated_cases"]
    )

    evidence = {
        "experiment": "EXP005",
        "environment": {
            "python": sys.version,
            "platform": platform.platform(),
        },
        "solver_policy": policy,
        "elapsed_seconds": monotonic() - started,
        "interrupted": interrupted,
        "complete": complete,
        "violations": violations,
        "catalogue_verified": len(catalogue_records),
        "generation_attempted": len(generated_records),
        "generation_successful": len(successful),
        "generation_failed": len(failed),
        "generation_success_rate": success_rate,
        "unique_generated_primary": unique_count(successful, "primary_identity"),
        "unique_generated_structural": unique_count(successful, "structural_identity"),
        "certified_total": len(certified),
        "certified_generated": len(certified_generated),
        "unique_certified_generated": unique_certified,
        "correctness_gate": "PASS" if correctness_pass else "FAIL",
        "generation_gate": "PASS" if generation_pass else "FAIL",
        "coverage_gate": "PASS" if coverage_pass else "FAIL",
        "human_difficulty": "UNQUALIFIED",
        "aggregate_difficulty_score": None,
        "records": records,
    }

    with evidence_path.open("x") as handle:
        json.dump(evidence, handle, indent=2)
        handle.write("\n")

    for key, value in evidence.items():
        if key not in {"records", "environment", "solver_policy"}:
            print(f"{key.upper()}={value}")

    return 0 if correctness_pass else 1


if __name__ == "__main__":
    raise SystemExit(main())
