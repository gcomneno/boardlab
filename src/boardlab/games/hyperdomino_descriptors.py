"""Deterministic exact-state structural descriptors D01-D08."""

from dataclasses import dataclass

from boardlab.games.hyperdomino import Configuration
from boardlab.games.hyperdomino_exploration import (
    cell_period,
    stabilizer_cardinality,
)
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    satisfies_goal,
)
from boardlab.games.hyperdomino_heuristics import canonical_local_orbit

type Position = tuple[int, int]


def adjacent(position: Position) -> tuple[Position, ...]:
    """Linear cell adjacency and cyclic depth adjacency."""
    x, z = position
    return (
        (x, (z - 1) % 8),
        (x, (z + 1) % 8),
        *((nx, z) for nx in (x - 1, x + 1) if 0 <= nx < 8),
    )


def active_components(configuration: Configuration) -> int:
    remaining = {(x, z) for x in range(8) for z in range(8) if configuration.bit(x, z)}

    count = 0

    while remaining:
        count += 1
        pending = [remaining.pop()]

        while pending:
            for neighbor in adjacent(pending.pop()):
                if neighbor in remaining:
                    remaining.remove(neighbor)
                    pending.append(neighbor)

    return count


def active_boundary(configuration: Configuration) -> int:
    """Count undirected edges joining active and inactive positions."""
    return sum(
        1
        for x in range(8)
        for z in range(8)
        if configuration.bit(x, z)
        for nx, nz in adjacent((x, z))
        if not configuration.bit(nx, nz)
    )


@dataclass(frozen=True, slots=True)
class StructuralDescriptors:
    population: int
    cell_populations: tuple[int, ...]
    local_orbital_diversity: int
    symmetries: frozenset[SymmetryGoal]
    active_components: int
    cell_periods: tuple[int, ...]
    boundary: int
    stabilizer: int


def describe(configuration: Configuration) -> StructuralDescriptors:
    """Compute descriptors without class-based caching."""
    cells = configuration.to_bytes()

    return StructuralDescriptors(
        population=configuration.weight,
        cell_populations=tuple(v.bit_count() for v in cells),
        local_orbital_diversity=len({canonical_local_orbit(v) for v in cells}),
        symmetries=frozenset(goal for goal in SymmetryGoal if satisfies_goal(configuration, goal)),
        active_components=active_components(configuration),
        cell_periods=tuple(cell_period(v) for v in cells),
        boundary=active_boundary(configuration),
        stabilizer=stabilizer_cardinality(configuration),
    )
