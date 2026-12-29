"""Generate deterministic Hyperdomino cross-language reference fixtures."""

import json
from pathlib import Path

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    Universe,
    inverse_move,
    parameterized_moves,
    successors,
)
from boardlab.games.hyperdomino_generator import (
    generate_level,
    verify_witness,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
    ReconstructionGame,
    ReconstructionState,
)


def encode_move(move: Move) -> dict[str, object]:
    return {
        "operator": move.operator.value,
        "cell": move.cell,
        "depth": move.depth,
    }


def encode_state(state: ReconstructionState) -> dict[str, object]:
    return {
        "configuration": state.configuration.to_hex(),
        "consumed": state.consumed_moves,
        "remaining": state.remaining_moves,
        "result": state.result.value if state.result else None,
    }


def main() -> None:
    configurations = [
        "0000000000000000",
        "ffffffffffffffff",
        "8000000000000000",
        "0100000000000080",
        "aaaaaaaaaaaaaaaa",
        "5555555555555555",
        "ff00000000000000",
        "a53cc35a9966f00f",
        "4b3c5ac39966f00f",
        "0123456789abcdef",
        "8040201008040201",
        "8142241818244281",
    ]

    transitions = []
    effective_transitions = 0

    for encoded in configurations:
        configuration = Configuration.from_hex(encoded)

        for universe in Universe:
            legal = [
                {
                    "move": encode_move(move),
                    "successor": successor.to_hex(),
                    "inverse": encode_move(inverse_move(move)),
                }
                for move, successor in successors(configuration, universe)
            ]

            effective_transitions += len(legal)
            transitions.append(
                {
                    "configuration": encoded,
                    "weight": configuration.weight,
                    "parity": configuration.parity,
                    "universe": universe.value,
                    "parameterized": [encode_move(move) for move in parameterized_moves(universe)],
                    "legal": legal,
                }
            )

    rotations = frozenset((Operator.R_UP, Operator.R_DOWN))
    alphabets = (
        rotations,
        rotations | frozenset((Operator.F,)),
        rotations | frozenset((Operator.F, Operator.S)),
        CONSERVATIVE_OPERATORS,
    )

    levels = []
    target = Configuration.from_hex("a53cc35a9966f00f")

    for tier, alphabet in enumerate(alphabets, start=1):
        for length in (1, 2, 4):
            seed = 20261229 + tier * 100 + length
            generated = generate_level(
                target,
                alphabet,
                length,
                seed,
                budget=length + 2,
            )

            level = generated.level
            assert verify_witness(level, generated.witness)

            game = ReconstructionGame(level)
            state = game.initial_state()
            trace = [encode_state(state)]

            for move in generated.witness:
                state = game.apply_move(state, move)
                trace.append(encode_state(state))

            levels.append(
                {
                    "id": f"R{tier}-{length:02d}",
                    "tier": tier,
                    "seed": seed,
                    "initial": level.initial.to_hex(),
                    "target": level.target.to_hex(),
                    "allowedOperators": sorted(operator.value for operator in alphabet),
                    "budget": level.budget,
                    "upperBound": generated.upper_bound,
                    "witness": [encode_move(move) for move in generated.witness],
                    "trace": trace,
                }
            )

    fixture = {
        "schemaVersion": 1,
        "geometry": {
            "cells": 8,
            "depth": 8,
            "depthZero": "msb",
            "cellAdjacency": "linear",
            "depthAdjacency": "cyclic",
        },
        "transitions": transitions,
        "levels": levels,
    }

    destination = Path(__file__).resolve().parents[1] / "web/hyperdomino/fixtures.json"

    destination.write_text(
        json.dumps(fixture, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    public_fields = (
        "id",
        "tier",
        "initial",
        "target",
        "allowedOperators",
        "budget",
    )
    catalogue = {
        "schemaVersion": 1,
        "levels": [{key: level[key] for key in public_fields} for level in levels],
    }

    destination.with_name("levels.json").write_text(
        json.dumps(catalogue, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(f"PUBLIC_CATALOGUE_LEVELS={len(levels)}")
    print(f"TRANSITION_FIXTURES={len(transitions)}")
    print(f"EFFECTIVE_TRANSITIONS={effective_transitions}")
    print(f"VERIFIED_LEVELS={len(levels)}")
    print("OPTIMALITY_CLAIMS=NONE")


if __name__ == "__main__":
    main()
