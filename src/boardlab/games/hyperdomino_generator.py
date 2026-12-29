"""Deterministic reconstruction generation with verified witnesses."""

from dataclasses import dataclass
from random import Random

from boardlab.engine.game import Outcome
from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    inverse_move,
    successors,
)
from boardlab.games.hyperdomino_reconstruction import (
    ReconstructionGame,
    ReconstructionLevel,
)


class GenerationError(ValueError):
    """No qualifying challenge found within the generation limits."""


@dataclass(frozen=True, slots=True)
class GeneratedLevel:
    """A challenge and its reproducible constructive evidence."""

    level: ReconstructionLevel
    seed: int
    scramble: tuple[Move, ...]
    witness: tuple[Move, ...]
    attempts: int

    @property
    def upper_bound(self) -> int:
        """Verified solution length, not an optimality certificate."""
        return len(self.witness)


def verify_witness(
    level: ReconstructionLevel,
    witness: tuple[Move, ...],
) -> bool:
    """Replay a proposed solution through the actual game rules."""
    game = ReconstructionGame(level)
    state = game.initial_state()

    try:
        for move in witness:
            state = game.apply_move(state, move)
    except ValueError:
        return False

    return state.result is Outcome.WIN


def generate_level(
    target: Configuration,
    allowed_operators: frozenset[Operator],
    scramble_length: int,
    seed: int,
    *,
    budget: int | None = None,
    max_attempts: int = 32,
) -> GeneratedLevel:
    """Construct a nontrivial challenge by a bounded reversible walk.

    Determinism relies on the reference Python random implementation
    and the mathematical core's deterministic successor order.
    """
    if type(seed) is not int:
        raise TypeError("Seed must be an integer")

    if type(scramble_length) is not int:
        raise TypeError("Scramble length must be an integer")
    if scramble_length < 1:
        raise ValueError("Scramble length must be positive")

    if type(max_attempts) is not int:
        raise TypeError("Maximum attempts must be an integer")
    if max_attempts < 1:
        raise ValueError("Maximum attempts must be positive")

    effective_budget = scramble_length if budget is None else budget

    # Reuse the canonical level validation before generation.
    validated = ReconstructionLevel(
        target,
        target,
        allowed_operators,
        effective_budget,
    )

    if validated.budget < scramble_length:
        raise ValueError("Budget is shorter than the constructive witness")

    if not allowed_operators:
        raise GenerationError("No operators available for scrambling")

    rng = Random(seed)

    for attempt in range(1, max_attempts + 1):
        current = target
        visited = {target}
        scramble: list[Move] = []

        for _ in range(scramble_length):
            candidates: list[tuple[Move, Configuration]] = []
            distinct: set[Configuration] = set()

            for move, successor in successors(current):
                if move.operator not in allowed_operators:
                    continue
                if successor in visited or successor in distinct:
                    continue

                candidates.append((move, successor))
                distinct.add(successor)

            if not candidates:
                break

            move, current = rng.choice(candidates)
            scramble.append(move)
            visited.add(current)

        if len(scramble) != scramble_length:
            continue

        level = ReconstructionLevel(
            current,
            target,
            allowed_operators,
            effective_budget,
        )

        witness = tuple(inverse_move(move) for move in reversed(scramble))

        if current == target:
            raise RuntimeError("Generator produced a trivial challenge")

        if not verify_witness(level, witness):
            raise RuntimeError("Constructive witness verification failed")

        return GeneratedLevel(
            level=level,
            seed=seed,
            scramble=tuple(scramble),
            witness=witness,
            attempts=attempt,
        )

    raise GenerationError("No nontrivial challenge found within the attempt limit")
