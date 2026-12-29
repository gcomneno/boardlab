"""Generate verified structural challenges and cross-language fixtures."""

import json
from pathlib import Path

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    Universe,
    successors,
)
from boardlab.games.hyperdomino_exploration import (
    DiscoveryProperty,
    canonical_configuration,
    cell_period,
    discover_properties,
    stabilizer_cardinality,
)
from boardlab.games.hyperdomino_exploration_session import (
    ExplorationMission,
    ExplorationSession,
    ScientificSandbox,
    verify_exploration_witness,
)
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    symmetry_feedback,
    weight_compatible,
)
from boardlab.games.hyperdomino_reconstruction import CONSERVATIVE_OPERATORS
from boardlab.games.hyperdomino_symmetry import (
    SymmetryGame,
    SymmetryState,
    SymmetryTrainingSession,
)
from boardlab.games.hyperdomino_symmetry_generator import generate_symmetry_level


def encode_move(move: Move) -> dict[str, object]:
    return {
        "operator": move.operator.value,
        "cell": move.cell,
        "depth": move.depth,
    }


def encode_symmetry(state: SymmetryState) -> dict[str, object]:
    feedback = state.feedback
    return {
        "configuration": state.configuration.to_hex(),
        "consumed": state.consumed_moves,
        "remaining": state.remaining_moves,
        "result": state.result.value if state.result else None,
        "feedback": {
            "goalSatisfied": feedback.goal_satisfied,
            "mixedOrbits": feedback.mixed_orbits,
            "orbitDefect": feedback.orbit_defect,
            "violatingPositions": sorted(x * 8 + z for x, z in feedback.violating_positions),
        },
    }


def encode_exploration(session: ExplorationSession) -> dict[str, object]:
    state = session.state
    return {
        "configuration": state.configuration.to_hex(),
        "consumed": session.mission.budget - state.remaining_moves,
        "remaining": state.remaining_moves,
        "visitedClasses": sorted(configuration.to_hex() for configuration in state.visited_classes),
        "discoveredProperties": sorted(prop.value for prop in state.discovered_properties),
        "awardedCombinations": sorted(
            ",".join(sorted(prop.value for prop in combination))
            for combination in state.awarded_combinations
        ),
        "score": state.score,
        "completed": session.completed,
        "result": ("win" if session.completed else "loss" if session.is_terminal else None),
    }


def exploration_case(
    identifier: str,
    initial: str,
    required: frozenset[DiscoveryProperty],
    witness: tuple[Move, ...],
    budget: int,
    combinations: frozenset[frozenset[DiscoveryProperty]] = frozenset(),
) -> dict[str, object]:
    mission = ExplorationMission(
        Configuration.from_hex(initial),
        budget,
        required,
        combinations,
    )
    session = ExplorationSession(mission)

    if required:
        assert not session.completed
        assert verify_exploration_witness(mission, witness)

    trace = [encode_exploration(session)]

    for move in witness:
        session.play(move)
        trace.append(encode_exploration(session))

    return {
        "id": identifier,
        "initial": initial,
        "budget": budget,
        "requiredProperties": sorted(prop.value for prop in required),
        "combinations": sorted(
            sorted(prop.value for prop in combination) for combination in combinations
        ),
        "witness": [encode_move(move) for move in witness],
        "trace": trace,
    }


def main() -> None:
    p = DiscoveryProperty
    empty = "0000000000000000"
    configurations = [
        empty,
        "ffffffffffffffff",
        "8000000000000000",
        "0100000000000080",
        "aaaaaaaaaaaaaaaa",
        "5555555555555555",
        "ff00000000000000",
        "a53cc35a9966f00f",
        "0123456789abcdef",
        "8040201008040201",
        "8142241818244281",
        "00f0f0f0f0f0f0f0",
        "fff0f0f0f0f0f0f0",
        "aa55000000000000",
    ]

    structures = []
    for encoded in configurations:
        configuration = Configuration.from_hex(encoded)
        goals = {}
        for goal in SymmetryGoal:
            feedback = symmetry_feedback(configuration, goal)
            goals[goal.value] = {
                "goalSatisfied": feedback.goal_satisfied,
                "mixedOrbits": feedback.mixed_orbits,
                "orbitDefect": feedback.orbit_defect,
                "violatingPositions": sorted(x * 8 + z for x, z in feedback.violating_positions),
            }

        structures.append(
            {
                "configuration": encoded,
                "canonical": canonical_configuration(configuration).to_hex(),
                "stabilizer": stabilizer_cardinality(configuration),
                "properties": sorted(prop.value for prop in discover_properties(configuration)),
                "goals": goals,
            }
        )

    symmetry = []
    for index, goal in enumerate(SymmetryGoal, start=1):
        generated = generate_symmetry_level(
            goal,
            32,
            CONSERVATIVE_OPERATORS,
            2,
            20270101 + index,
            budget=4,
        )
        level = generated.level
        session = SymmetryTrainingSession(SymmetryGame(level))
        assert session.state.result is None
        trace = [encode_symmetry(session.state)]

        for move in generated.witness:
            trace.append(encode_symmetry(session.play(move)))

        assert trace[-1]["result"] == "win"

        symmetry.append(
            {
                "id": f"S{index:02d}",
                "initial": level.initial.to_hex(),
                "goal": goal.value,
                "allowedOperators": sorted(operator.value for operator in level.allowed_operators),
                "budget": level.budget,
                "witness": [encode_move(move) for move in generated.witness],
                "trace": trace,
            }
        )

    exploration = []
    candidates = [
        ("E01", "ff00000000000000", p.UNIFORMITY),
        ("E02", "a802000000000000", p.PERIODICITY),
        ("E03", "3000000000000000", p.MIRROR),
        ("E04", empty, p.CONCENTRATION),
        ("E05", "aa54010000000000", p.CHECKERBOARD),
        ("E06", "c000000000000000", p.FRAGMENTATION),
    ]

    for identifier, initial, required in candidates:
        configuration = Configuration.from_hex(initial)
        assert required not in discover_properties(configuration)

        witness = next(
            move
            for move, successor in successors(configuration, Universe.EXTENDED)
            if required in discover_properties(successor)
        )

        exploration.append(
            exploration_case(
                identifier,
                initial,
                frozenset({required}),
                (witness,),
                4,
            )
        )

    complement = Move(Operator.C, 0)
    controls = [
        exploration_case(
            "repeat-reward",
            empty,
            frozenset(),
            (complement,) * 4,
            4,
            frozenset({frozenset({p.UNIFORMITY, p.CONCENTRATION})}),
        ),
        exploration_case(
            "same-class-new-property",
            "00f0f0f0f0f0f0f0",
            frozenset({p.CONCENTRATION}),
            (complement,),
            1,
        ),
    ]

    sandbox = ScientificSandbox(Configuration.from_hex(empty))
    sandbox_trace = [sandbox.configuration.to_hex()]
    for _ in range(128):
        sandbox_trace.append(sandbox.play(complement).to_hex())

    fixture = {
        "schemaVersion": 1,
        "structures": structures,
        "periods": [cell_period(value) for value in range(256)],
        "compatibleWeights": {
            goal.value: [weight_compatible(goal, value) for value in range(65)]
            for goal in SymmetryGoal
        },
        "symmetry": symmetry,
        "exploration": exploration,
        "controls": controls,
        "sandbox": {
            "initial": empty,
            "move": encode_move(complement),
            "trace": sandbox_trace,
        },
    }

    def public(entry: dict[str, object]) -> dict[str, object]:
        return {key: value for key, value in entry.items() if key not in {"witness", "trace"}}

    catalogue = {
        "schemaVersion": 1,
        "symmetry": [public(entry) for entry in symmetry],
        "exploration": [public(entry) for entry in exploration],
        "sandbox": [{"id": "B01", "initial": empty}],
    }

    destination = Path(__file__).resolve().parents[1] / "web/hyperdomino"

    for filename, payload in (
        ("structure-fixtures.json", fixture),
        ("structure-levels.json", catalogue),
    ):
        (destination / filename).write_text(
            json.dumps(payload, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )

    print(f"SYMMETRY_WITNESSES={len(symmetry)}")
    print(f"EXPLORATION_WITNESSES={len(exploration)}")
    print(f"STRUCTURAL_FIXTURES={len(structures)}")
    print("OPTIMALITY_CLAIMS=NONE")


if __name__ == "__main__":
    main()
