"""Structural classification and exact-state exploration properties."""

from enum import Enum

from boardlab.games.hyperdomino import Configuration
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    Transformation,
    satisfies_goal,
    transform_configuration,
)


class DiscoveryProperty(Enum):
    """Prototype catalogue; properties refer to exact configurations."""

    UNIFORMITY = "uniformity"
    PERIODICITY = "periodicity"
    MIRROR = "mirror"
    CONCENTRATION = "concentration"
    CHECKERBOARD = "checkerboard"
    FRAGMENTATION = "fragmentation"


def structural_orbit(
    configuration: Configuration,
) -> frozenset[Configuration]:
    """Return the distinct images under D4 and global complement.

    Structural equivalence does not imply move-graph equivalence.
    """
    images: set[Configuration] = set()
    rotated = configuration

    for _ in range(4):
        reflected = transform_configuration(rotated, Transformation.VERTICAL)

        for image in (rotated, reflected):
            images.add(image)
            images.add(Configuration(bytes(value ^ 255 for value in image.to_bytes())))

        rotated = transform_configuration(rotated, Transformation.QUARTER_TURN)

    return frozenset(images)


def canonical_configuration(
    configuration: Configuration,
) -> Configuration:
    """Minimum serialized representative of the structural orbit."""
    return min(
        structural_orbit(configuration),
        key=Configuration.to_bytes,
    )


def stabilizer_cardinality(configuration: Configuration) -> int:
    """Cardinality of the stabilizer by the orbit-stabilizer theorem."""
    return 16 // len(structural_orbit(configuration))


def cell_period(value: int) -> int:
    """Minimum cyclic binary period of a cell."""
    if type(value) is not int or not 0 <= value <= 255:
        raise ValueError("Cell value must be an integer byte")

    bits = f"{value:08b}"

    for period in (1, 2, 4, 8):
        if bits == bits[:period] * (8 // period):
            return period

    raise AssertionError("Every byte has period dividing eight")


def discover_properties(
    configuration: Configuration,
) -> frozenset[DiscoveryProperty]:
    """Evaluate every catalogue predicate on the exact state."""
    cells = configuration.to_bytes()
    weights = tuple(value.bit_count() for value in cells)
    found: set[DiscoveryProperty] = set()

    if len(set(weights)) == 1:
        found.add(DiscoveryProperty.UNIFORMITY)

    if any(cell_period(value) in (2, 4) for value in cells):
        found.add(DiscoveryProperty.PERIODICITY)

    if satisfies_goal(configuration, SymmetryGoal.VERTICAL_MIRROR) or satisfies_goal(
        configuration, SymmetryGoal.HORIZONTAL_MIRROR
    ):
        found.add(DiscoveryProperty.MIRROR)

    if 255 in cells:
        found.add(DiscoveryProperty.CONCENTRATION)

    if any(
        (left, right) in ((0xAA, 0x55), (0x55, 0xAA))
        for left, right in zip(cells[:-1], cells[1:], strict=True)
    ):
        found.add(DiscoveryProperty.CHECKERBOARD)

    if 1 in weights:
        found.add(DiscoveryProperty.FRAGMENTATION)

    return frozenset(found)
