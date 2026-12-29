"""Bounded EXP010/011 exploratory comparison.

Reproduce from repository root:
    .venv/bin/python research/hyperdomino/m006/screening.py

Protocol:
    24 paired initial states, seeds 20270101 through 20270124.
    Twelve effective extended moves per strategy.
    Random: uniformly sample effective parameterized actions.
    Greedy: maximize immediate candidate reward; seeded random ties.
    Two fixed catalogue combinations; no special awards.
    No retries, no lookahead, no parameter tuning.
    External wall limit: 45 seconds.
    Record raw per-run metrics and trajectories.
    No competitive qualification or solver promotion.
"""

import hashlib
import json
import platform
import subprocess
import sys
from pathlib import Path
from random import Random
from statistics import mean
from time import perf_counter

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Universe,
    successors,
)
from boardlab.games.hyperdomino_exploration import (
    DiscoveryProperty as P,
)
from boardlab.games.hyperdomino_exploration import (
    canonical_configuration,
    discover_properties,
)
from boardlab.games.hyperdomino_exploration_session import (
    ExplorationMission,
    ExplorationSession,
    ExplorationState,
)

ROOT = Path(__file__).parent
SEEDS = range(20270101, 20270125)
BUDGET = 12

COMBINATIONS = frozenset(
    {
        frozenset({P.MIRROR, P.CONCENTRATION}),
        frozenset({P.PERIODICITY, P.FRAGMENTATION}),
    }
)


def immediate_reward(
    state: ExplorationState,
    candidate: Configuration,
) -> int:
    canonical = canonical_configuration(candidate)
    properties = state.discovered_properties | discover_properties(candidate)

    combinations = {combination for combination in COMBINATIONS if combination <= properties}

    return (
        int(canonical not in state.visited_classes)
        + 10 * len(properties - state.discovered_properties)
        + 25 * len(combinations - state.awarded_combinations)
    )


def run(seed: int, strategy: str) -> dict[str, object]:
    initial = Configuration(Random(seed).getrandbits(64).to_bytes(8, "big"))
    rng = Random(seed + 1000)

    session = ExplorationSession(ExplorationMission(initial, BUDGET, combinations=COMBINATIONS))

    baseline = session.state
    evaluations = 0
    generated = 0
    trajectory: list[dict[str, object]] = []
    started = perf_counter()

    for _ in range(BUDGET):
        state = session.state
        candidates = tuple(successors(state.configuration, Universe.EXTENDED))

        assert candidates
        generated += len(candidates)

        move: Move
        predicted: int | None = None

        if strategy == "random":
            move, _ = rng.choice(candidates)
        else:
            scored = [
                (immediate_reward(state, candidate), action) for action, candidate in candidates
            ]

            evaluations += len(scored)
            predicted = max(score for score, _ in scored)

            move = rng.choice([action for score, action in scored if score == predicted])

        updated = session.play(move)

        assert updated.configuration.parity == initial.parity

        if predicted is not None:
            assert updated.score - state.score == predicted

        trajectory.append(
            {
                "move": repr(move),
                "configuration": updated.configuration.to_hex(),
                "score": updated.score,
                "properties": sorted(prop.value for prop in updated.discovered_properties),
            }
        )

    elapsed = perf_counter() - started
    final = session.state

    new_classes = len(final.visited_classes - baseline.visited_classes)
    new_properties = len(final.discovered_properties - baseline.discovered_properties)
    new_combinations = len(final.awarded_combinations - baseline.awarded_combinations)

    assert final.score == (new_classes + 10 * new_properties + 25 * new_combinations)
    assert session.is_terminal
    assert final.remaining_moves == 0

    return {
        "seed": seed,
        "strategy": strategy,
        "initial": initial.to_hex(),
        "score": final.score,
        "new_classes": new_classes,
        "new_properties": new_properties,
        "new_combinations": new_combinations,
        "class_reward": new_classes,
        "property_reward": 10 * new_properties,
        "combination_reward": 25 * new_combinations,
        "generated_successors": generated,
        "candidate_evaluations": evaluations,
        "elapsed_seconds": elapsed,
        "trajectory": trajectory,
    }


def main() -> None:
    started = perf_counter()
    records = []

    for seed in SEEDS:
        for strategy in ("random", "greedy"):
            records.append(run(seed, strategy))

    summary = {}

    for strategy in ("random", "greedy"):
        selected = [record for record in records if record["strategy"] == strategy]

        metrics = {
            field: mean(float(record[field]) for record in selected)
            for field in (
                "score",
                "new_classes",
                "new_properties",
                "new_combinations",
                "class_reward",
                "property_reward",
                "combination_reward",
                "generated_successors",
                "candidate_evaluations",
                "elapsed_seconds",
            )
        }

        metrics["class_only_runs"] = sum(
            record["new_properties"] == 0
            and record["new_combinations"] == 0
            and record["score"] > 0
            for record in selected
        )

        summary[strategy] = metrics

        print(
            f"STRATEGY={strategy} "
            f"MEAN_SCORE={metrics['score']:.4f} "
            f"MEAN_PROPERTIES={metrics['new_properties']:.4f} "
            f"MEAN_CLASSES={metrics['new_classes']:.4f} "
            f"MEAN_SECONDS={metrics['elapsed_seconds']:.6f} "
            f"CLASS_ONLY_RUNS={metrics['class_only_runs']}/24"
        )

    evidence = {
        "experiments": ["EXP010", "EXP011"],
        "protocol_sha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        "contract_sha256": hashlib.sha256((ROOT / "CONTRACT.json").read_bytes()).hexdigest(),
        "baseline_revision": subprocess.check_output(
            ["git", "rev-parse", "HEAD"], text=True
        ).strip(),
        "source_sha256": {
            str(path): hashlib.sha256(path.read_bytes()).hexdigest()
            for path in sorted(Path("src/boardlab/games").glob("hyperdomino*.py"))
        },
        "environment": {
            "python": sys.version,
            "platform": platform.platform(),
        },
        "seeds": list(SEEDS),
        "move_budget": BUDGET,
        "records": records,
        "summary": summary,
        "elapsed_seconds": perf_counter() - started,
        "limitations": [
            "Equal move budgets, unequal computational budgets",
            "Single timing measurement per run",
            "Memory not measured",
            "No independent holdout",
            "No human gameplay evidence",
            "Beam, MCTS and MAP-Elites deferred",
            "No competitive scoring qualification",
        ],
    }

    (ROOT / "SCREENING.json").write_text(json.dumps(evidence, indent=2) + "\n")

    print(f"PAIRED_FIXTURES={len(SEEDS)}")
    print(f"COMPLETED_RUNS={len(records)}")
    print(f"ELAPSED_SECONDS={evidence['elapsed_seconds']:.6f}")
    print("REWARD_ACCOUNTING_VIOLATIONS=0")
    print("PARITY_VIOLATIONS=0")


if __name__ == "__main__":
    main()
