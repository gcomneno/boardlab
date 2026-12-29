"""Constructive generation of solvable structural symmetry challenges."""

from dataclasses import dataclass
from functools import cache
from random import Random

from boardlab.engine.game import Outcome
from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    inverse_move,
    successors,
)
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    position_orbits,
    satisfies_goal,
    weight_compatible,
)
from boardlab.games.hyperdomino_symmetry import (
    SymmetryGame,
    SymmetryLevel,
)


class SymmetryGenerationError(ValueError):
    """No qualifying challenge was constructed within the attempt limit."""


@dataclass(frozen=True, slots=True)
class GeneratedSymmetryLevel:
    level: SymmetryLevel
    seed: int
    construction_target: Configuration
    scramble: tuple[Move, ...]
    witness: tuple[Move, ...]
    attempts: int
    immobile_targets: int

    @property
    def upper_bound(self) -> int:
        return len(self.witness)


def _sample_target(
    goal: SymmetryGoal,
    weight: int,
    rng: Random,
) -> Configuration:
    """Sample an invariant configuration of the requested weight."""
    orbits = position_orbits(goal)

    @cache
    def count(index: int, remaining: int) -> int:
        if remaining < 0:
            return 0

        if index == len(orbits):
            return int(remaining == 0)

        return count(index + 1, remaining) + count(index + 1, remaining - len(orbits[index]))

    cells = bytearray(8)
    remaining = weight

    for index, orbit in enumerate(orbits):
        without = count(index + 1, remaining)
        with_orbit = count(index + 1, remaining - len(orbit))
        total = without + with_orbit

        if total == 0:
            raise AssertionError("Incompatible orbit selection")

        if rng.randrange(total) >= without:
            for x, z in orbit:
                cells[x] |= 1 << (7 - z)

            remaining -= len(orbit)

    target = Configuration(bytes(cells))

    if remaining != 0 or target.weight != weight:
        raise AssertionError("Incorrect target weight")

    if not satisfies_goal(target, goal):
        raise AssertionError("Target violates symmetry goal")

    return target


def _neighbors(
    configuration: Configuration,
    allowed_operators: frozenset[Operator],
) -> tuple[tuple[Move, Configuration], ...]:
    """Deduplicate effective successors with deterministic representatives."""
    seen: set[Configuration] = set()
    result: list[tuple[Move, Configuration]] = []

    for move, successor in successors(configuration):
        if move.operator not in allowed_operators or successor in seen:
            continue

        seen.add(successor)
        result.append((move, successor))

    return tuple(result)


def verify_symmetry_witness(
    level: SymmetryLevel,
    witness: tuple[Move, ...],
) -> bool:
    """Accept only a legal path ending at its first satisfied goal."""
    game = SymmetryGame(level)
    state = game.initial_state()

    try:
        for move in witness:
            state = game.apply_move(state, move)
    except ValueError:
        return False

    return state.result is Outcome.WIN


def generate_symmetry_level(
    goal: SymmetryGoal,
    weight: int,
    allowed_operators: frozenset[Operator],
    scramble_length: int,
    seed: int,
    *,
    budget: int | None = None,
    max_attempts: int = 32,
) -> GeneratedSymmetryLevel:
    """Construct a nontrivial challenge with a verified solution bound.

    Scramble length is not an optimal-distance certificate.
    Compatible weight does not guarantee successful generation
    under a restricted alphabet.
    """
    if not isinstance(goal, SymmetryGoal):
        raise ValueError("Invalid symmetry goal")

    if not weight_compatible(goal, weight):
        raise ValueError("Weight incompatible with symmetry goal")

    if type(scramble_length) is not int or scramble_length <= 0:
        raise ValueError("Scramble length must be a positive integer")

    if type(seed) is not int:
        raise ValueError("Seed must be an integer")

    if type(max_attempts) is not int or not 1 <= max_attempts <= 32:
        raise ValueError("Attempt limit must be between 1 and 32")

    actual_budget = scramble_length if budget is None else budget

    if type(actual_budget) is not int or actual_budget < scramble_length:
        raise ValueError("Budget must cover the scramble length")

    rng = Random(seed)
    immobile_targets = 0

    # Validate the alphabet before any generation attempt.
    validation_target = _sample_target(goal, weight, rng)
    SymmetryLevel(validation_target, goal, allowed_operators, actual_budget)

    if not allowed_operators:
        raise ValueError("Generation requires a nonempty alphabet")

    if weight in (0, 64):
        raise SymmetryGenerationError("Extreme weight admits no effective conservative move")

    for attempt in range(1, max_attempts + 1):
        target = validation_target if attempt == 1 else _sample_target(goal, weight, rng)

        candidates = _neighbors(target, allowed_operators)

        if not candidates:
            immobile_targets += 1
            continue

        current = target
        visited = {target}
        scramble: list[Move] = []
        path = [target]

        for step in range(scramble_length):
            neighbors = candidates if step == 0 else _neighbors(current, allowed_operators)

            available = [
                (move, successor) for move, successor in neighbors if successor not in visited
            ]

            if not available:
                break

            move, current = rng.choice(available)
            scramble.append(move)
            visited.add(current)
            path.append(current)

        if len(scramble) != scramble_length:
            continue

        if satisfies_goal(current, goal):
            continue

        level = SymmetryLevel(current, goal, allowed_operators, actual_budget)

        witness: list[Move] = []

        for index in range(len(scramble) - 1, -1, -1):
            witness.append(inverse_move(scramble[index]))

            if satisfies_goal(path[index], goal):
                break

        certificate = tuple(witness)

        if not verify_symmetry_witness(level, certificate):
            raise AssertionError("Constructive symmetry witness failed")

        return GeneratedSymmetryLevel(
            level=level,
            seed=seed,
            construction_target=target,
            scramble=tuple(scramble),
            witness=certificate,
            attempts=attempt,
            immobile_targets=immobile_targets,
        )

    raise SymmetryGenerationError(
        f"No qualifying challenge in {max_attempts} attempts; immobile targets: {immobile_targets}"
    )
