"""Independent geometric qualification for Hyperdomino."""

from math import comb
from random import Random

import pytest

from boardlab.games.hyperdomino import Configuration
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    Transformation,
    fixed_configuration_count,
    position_orbits,
    satisfies_goal,
    symmetry_feedback,
    transform_configuration,
    transform_position,
    weight_compatible,
)

type Matrix = tuple[str, ...]


def matrix(configuration: Configuration) -> Matrix:
    return tuple(f"{value:08b}" for value in configuration.to_bytes())


def encode(rows: Matrix) -> Configuration:
    return Configuration(bytes(int(row, 2) for row in rows))


def transpose(rows: Matrix) -> Matrix:
    return tuple("".join(column) for column in zip(*rows, strict=True))


def oracle_transform(rows: Matrix, operation: Transformation) -> Matrix:
    match operation:
        case Transformation.VERTICAL:
            return tuple(row[::-1] for row in rows)
        case Transformation.HORIZONTAL:
            return rows[::-1]
        case Transformation.CENTRAL:
            return tuple(row[::-1] for row in rows[::-1])
        case Transformation.DIAGONAL:
            return transpose(rows)
        case Transformation.QUARTER_TURN:
            return transpose(rows)[::-1]

    raise AssertionError("Unexpected transformation")


def oracle_goal(rows: Matrix, goal: SymmetryGoal) -> bool:
    vertical = tuple(row[::-1] for row in rows)
    horizontal = rows[::-1]
    central = tuple(row[::-1] for row in horizontal)
    diagonal = transpose(rows)
    quarter = diagonal[::-1]

    match goal:
        case SymmetryGoal.VERTICAL_MIRROR:
            return rows == vertical
        case SymmetryGoal.HORIZONTAL_MIRROR:
            return rows == horizontal
        case SymmetryGoal.CENTRAL_SYMMETRY:
            return rows == central
        case SymmetryGoal.DOUBLE_MIRROR:
            return rows == vertical == horizontal
        case SymmetryGoal.DIAGONAL_SYMMETRY:
            return rows == diagonal
        case SymmetryGoal.QUARTER_TURN:
            return rows == quarter
        case SymmetryGoal.FULL_D4:
            return rows == quarter == vertical

    raise AssertionError("Unexpected goal")


def choose(n: int, k: int) -> int:
    return comb(n, k) if 0 <= k <= n else 0


def oracle_count(goal: SymmetryGoal, weight: int) -> int:
    match goal:
        case (
            SymmetryGoal.VERTICAL_MIRROR
            | SymmetryGoal.HORIZONTAL_MIRROR
            | SymmetryGoal.CENTRAL_SYMMETRY
        ):
            return choose(32, weight // 2) if weight % 2 == 0 else 0

        case SymmetryGoal.DOUBLE_MIRROR | SymmetryGoal.QUARTER_TURN:
            return choose(16, weight // 4) if weight % 4 == 0 else 0

        case SymmetryGoal.DIAGONAL_SYMMETRY:
            return sum(
                choose(8, singles) * choose(28, (weight - singles) // 2)
                for singles in range(9)
                if (weight - singles) % 2 == 0
            )

        case SymmetryGoal.FULL_D4:
            return sum(
                choose(4, a) * choose(6, b)
                for a in range(5)
                for b in range(7)
                if 4 * a + 8 * b == weight
            )

    raise AssertionError("Unexpected goal")


@pytest.mark.parametrize("operation", list(Transformation))
@pytest.mark.parametrize("index", range(64))
def test_coordinate_oracle(operation: Transformation, index: int) -> None:
    x, z = divmod(index, 8)
    cells = bytearray(8)
    cells[x] = 1 << (7 - z)
    configuration = Configuration(bytes(cells))

    expected = encode(oracle_transform(matrix(configuration), operation))
    actual = transform_configuration(configuration, operation)

    assert actual == expected
    assert actual.weight == 1

    tx, tz = transform_position((x, z), operation)
    assert expected.bit(tx, tz)


@pytest.mark.parametrize("goal", list(SymmetryGoal))
@pytest.mark.parametrize("weight", range(65))
def test_closed_form_counts(goal: SymmetryGoal, weight: int) -> None:
    expected = oracle_count(goal, weight)

    assert fixed_configuration_count(goal, weight) == expected
    assert weight_compatible(goal, weight) == (expected > 0)
    assert fixed_configuration_count(goal, 64 - weight) == expected


@pytest.mark.parametrize("goal", list(SymmetryGoal))
def test_independent_orbit_basis(goal: SymmetryGoal) -> None:
    orbits = position_orbits(goal)
    flattened = [position for orbit in orbits for position in orbit]

    assert len(flattened) == 64
    assert set(flattened) == {(x, z) for x in range(8) for z in range(8)}

    for orbit in orbits:
        cells = bytearray(8)

        for x, z in orbit:
            cells[x] |= 1 << (7 - z)

        configuration = Configuration(bytes(cells))
        assert oracle_goal(matrix(configuration), goal)

        # A nonempty proper subset of an orbit cannot be invariant.
        for x, z in orbit:
            singleton = bytearray(8)
            singleton[x] = 1 << (7 - z)
            single = Configuration(bytes(singleton))

            assert oracle_goal(matrix(single), goal) == (len(orbit) == 1)

            if len(orbit) > 1:
                reduced = bytearray(cells)
                reduced[x] ^= 1 << (7 - z)
                assert not oracle_goal(matrix(Configuration(bytes(reduced))), goal)


@pytest.mark.parametrize("goal", list(SymmetryGoal))
def test_predicate_and_feedback(goal: SymmetryGoal) -> None:
    rng = Random(20261229)

    samples = [
        Configuration(bytes(8)),
        Configuration(bytes([255] * 8)),
    ]

    for _ in range(128):
        samples.append(Configuration(bytes(rng.randrange(256) for _ in range(8))))

    # Include positive controls and single-bit perturbations.
    for _ in range(32):
        cells = bytearray(8)

        for orbit in position_orbits(goal):
            if rng.randrange(2):
                for x, z in orbit:
                    cells[x] |= 1 << (7 - z)

        samples.append(Configuration(bytes(cells)))

        x, z = divmod(rng.randrange(64), 8)
        cells[x] ^= 1 << (7 - z)
        samples.append(Configuration(bytes(cells)))

    for configuration in samples:
        expected = oracle_goal(matrix(configuration), goal)
        feedback = symmetry_feedback(configuration, goal)

        assert satisfies_goal(configuration, goal) == expected
        assert feedback.goal_satisfied == expected
        assert (feedback.orbit_defect == 0) == expected
        assert (not feedback.mixed_orbits) == expected
        assert (not feedback.violating_positions) == expected

        positions = {position for orbit in feedback.mixed_orbits for position in orbit}
        assert set(feedback.violating_positions) == positions

        defect = 0

        for orbit in feedback.mixed_orbits:
            population = sum(configuration.bit(x, z) for x, z in orbit)
            assert 0 < population < len(orbit)
            defect += min(population, len(orbit) - population)

        assert feedback.orbit_defect == defect

        for operation, violations in feedback.generator_violations:
            transformed = oracle_transform(matrix(configuration), operation)
            expected_violations = sum(
                a != b
                for a, b in zip(
                    "".join(matrix(configuration)),
                    "".join(transformed),
                    strict=True,
                )
            )
            assert violations == expected_violations


@pytest.mark.parametrize("weight", [-1, 65, True])
def test_invalid_weight(weight: int) -> None:
    with pytest.raises(ValueError):
        fixed_configuration_count(SymmetryGoal.FULL_D4, weight)


@pytest.mark.parametrize("position", [(-1, 0), (8, 0), (0, 8), (True, 0)])
def test_invalid_position(position: tuple[int, int]) -> None:
    with pytest.raises(ValueError):
        transform_position(position, Transformation.VERTICAL)
