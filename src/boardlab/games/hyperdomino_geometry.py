"""Geometric goal predicates for Hyperdomino's Symmetry mode."""

from dataclasses import dataclass
from enum import Enum
from functools import cache

from boardlab.games.hyperdomino import Configuration

type Position = tuple[int, int]
type Orbit = tuple[Position, ...]


class Transformation(Enum):
    VERTICAL = "VERTICAL"
    HORIZONTAL = "HORIZONTAL"
    CENTRAL = "CENTRAL"
    DIAGONAL = "DIAGONAL"
    QUARTER_TURN = "QUARTER_TURN"


class SymmetryGoal(Enum):
    VERTICAL_MIRROR = "VERTICAL_MIRROR"
    HORIZONTAL_MIRROR = "HORIZONTAL_MIRROR"
    CENTRAL_SYMMETRY = "CENTRAL_SYMMETRY"
    DOUBLE_MIRROR = "DOUBLE_MIRROR"
    DIAGONAL_SYMMETRY = "DIAGONAL_SYMMETRY"
    QUARTER_TURN = "QUARTER_TURN"
    FULL_D4 = "FULL_D4"


_POSITIONS: tuple[Position, ...] = tuple((x, z) for x in range(8) for z in range(8))

_GENERATORS: dict[SymmetryGoal, tuple[Transformation, ...]] = {
    SymmetryGoal.VERTICAL_MIRROR: (Transformation.VERTICAL,),
    SymmetryGoal.HORIZONTAL_MIRROR: (Transformation.HORIZONTAL,),
    SymmetryGoal.CENTRAL_SYMMETRY: (Transformation.CENTRAL,),
    SymmetryGoal.DOUBLE_MIRROR: (
        Transformation.VERTICAL,
        Transformation.HORIZONTAL,
    ),
    SymmetryGoal.DIAGONAL_SYMMETRY: (Transformation.DIAGONAL,),
    SymmetryGoal.QUARTER_TURN: (Transformation.QUARTER_TURN,),
    SymmetryGoal.FULL_D4: (
        Transformation.QUARTER_TURN,
        Transformation.VERTICAL,
    ),
}


def transform_position(
    position: Position,
    transformation: Transformation,
) -> Position:
    """Map a position under a geometric transformation."""
    x, z = position

    if type(x) is not int or type(z) is not int or not 0 <= x < 8 or not 0 <= z < 8:
        raise ValueError("Invalid geometric position")

    match transformation:
        case Transformation.VERTICAL:
            return x, 7 - z
        case Transformation.HORIZONTAL:
            return 7 - x, z
        case Transformation.CENTRAL:
            return 7 - x, 7 - z
        case Transformation.DIAGONAL:
            return z, x
        case Transformation.QUARTER_TURN:
            return 7 - z, x

    raise ValueError("Invalid geometric transformation")


def transform_configuration(
    configuration: Configuration,
    transformation: Transformation,
) -> Configuration:
    """Transform geometry without introducing a playable operator."""
    cells = bytearray(8)

    for x, z in _POSITIONS:
        if configuration.bit(x, z):
            tx, tz = transform_position((x, z), transformation)
            cells[tx] |= 1 << (7 - tz)

    return Configuration(bytes(cells))


def goal_generators(
    goal: SymmetryGoal,
) -> tuple[Transformation, ...]:
    if not isinstance(goal, SymmetryGoal):
        raise ValueError("Invalid symmetry goal")

    return _GENERATORS[goal]


@cache
def position_orbits(goal: SymmetryGoal) -> tuple[Orbit, ...]:
    """Compute position orbits under the generated geometric group."""
    generators = goal_generators(goal)
    remaining = set(_POSITIONS)
    result: list[Orbit] = []

    while remaining:
        start = min(remaining)
        orbit = {start}
        pending = [start]

        while pending:
            position = pending.pop()

            for transformation in generators:
                successor = transform_position(position, transformation)

                if successor not in orbit:
                    orbit.add(successor)
                    pending.append(successor)

        remaining.difference_update(orbit)
        result.append(tuple(sorted(orbit)))

    return tuple(result)


@cache
def _weight_counts(goal: SymmetryGoal) -> tuple[int, ...]:
    """Coefficients of the orbit-subset generating polynomial."""
    counts = [0] * 65
    counts[0] = 1

    for orbit in position_orbits(goal):
        size = len(orbit)

        for weight in range(64, size - 1, -1):
            counts[weight] += counts[weight - size]

    return tuple(counts)


def fixed_configuration_count(
    goal: SymmetryGoal,
    weight: int,
) -> int:
    if type(weight) is not int or not 0 <= weight <= 64:
        raise ValueError("Invalid configuration weight")

    return _weight_counts(goal)[weight]


def weight_compatible(goal: SymmetryGoal, weight: int) -> bool:
    return fixed_configuration_count(goal, weight) > 0


def satisfies_goal(
    configuration: Configuration,
    goal: SymmetryGoal,
) -> bool:
    """Every position orbit must have a constant binary value."""
    for orbit in position_orbits(goal):
        x, z = orbit[0]
        value = configuration.bit(x, z)

        if any(configuration.bit(px, pz) != value for px, pz in orbit):
            return False

    return True


@dataclass(frozen=True, slots=True)
class SymmetryFeedback:
    goal_satisfied: bool
    violating_positions: tuple[Position, ...]
    mixed_orbits: tuple[Orbit, ...]
    orbit_defect: int
    generator_violations: tuple[tuple[Transformation, int], ...]


def symmetry_feedback(
    configuration: Configuration,
    goal: SymmetryGoal,
) -> SymmetryFeedback:
    """Report mixed orbits and generator-specific violations.

    Violating positions are the union of positions in mixed orbits,
    not a unique set of bits that must be changed.
    """
    mixed: list[Orbit] = []
    violating: list[Position] = []
    defect = 0

    for orbit in position_orbits(goal):
        population = sum(configuration.bit(x, z) for x, z in orbit)

        if 0 < population < len(orbit):
            mixed.append(orbit)
            violating.extend(orbit)
            defect += min(population, len(orbit) - population)

    violations = []

    for transformation in goal_generators(goal):
        transformed = transform_configuration(configuration, transformation)

        count = sum(configuration.bit(x, z) != transformed.bit(x, z) for x, z in _POSITIONS)

        violations.append((transformation, count))

    return SymmetryFeedback(
        goal_satisfied=not mixed,
        violating_positions=tuple(sorted(violating)),
        mixed_orbits=tuple(mixed),
        orbit_defect=defect,
        generator_violations=tuple(violations),
    )
