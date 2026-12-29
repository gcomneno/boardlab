"""Candidate admissible lower bounds for structural symmetry goals."""

from boardlab.games.hyperdomino import Configuration
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    goal_generators,
    position_orbits,
    transform_configuration,
)


def h06(configuration: Configuration, goal: SymmetryGoal) -> int:
    """Maximum generator mismatch bound.

    An effective conservative move changes at most 16 bits.
    A geometric transformation permutes positions, so its Hamming
    mismatch can decrease by at most 32 per move.
    """
    maximum = 0

    for transformation in goal_generators(goal):
        transformed = transform_configuration(configuration, transformation)

        mismatch = sum(
            (a ^ b).bit_count()
            for a, b in zip(
                configuration.to_bytes(),
                transformed.to_bytes(),
                strict=True,
            )
        )

        maximum = max(maximum, mismatch)

    return (maximum + 31) // 32


def h07(configuration: Configuration, goal: SymmetryGoal) -> int:
    """Unconstrained orbit-defect lower bound.

    Every goal configuration is constant on each position orbit.
    The minimum unconstrained Hamming correction is the sum of
    minority populations over those orbits.

    Each move changes at most 16 bits. Ignoring weight conservation
    relaxes the target set and cannot overestimate its distance.
    """
    defect = 0

    for orbit in position_orbits(goal):
        population = sum(configuration.bit(x, z) for x, z in orbit)

        defect += min(population, len(orbit) - population)

    return (defect + 15) // 16


def h_symmetry(
    configuration: Configuration,
    goal: SymmetryGoal,
) -> int:
    """Maximum composition of the two candidate lower bounds."""
    return max(
        h06(configuration, goal),
        h07(configuration, goal),
    )
