"""Constructive and negative-control qualification of symmetry generation."""

import pytest

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    apply_move,
    inverse_move,
    successors,
)
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    satisfies_goal,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
)
from boardlab.games.hyperdomino_symmetry import SymmetryLevel
from boardlab.games.hyperdomino_symmetry_generator import (
    GeneratedSymmetryLevel,
    SymmetryGenerationError,
    generate_symmetry_level,
    verify_symmetry_witness,
)

ROTATIONS = frozenset({Operator.R_UP, Operator.R_DOWN})
VERTICAL = SymmetryGoal.VERTICAL_MIRROR


def oracle_goal(configuration: Configuration, goal: SymmetryGoal) -> bool:
    rows = tuple(f"{value:08b}" for value in configuration.to_bytes())
    vertical = tuple(row[::-1] for row in rows)
    horizontal = rows[::-1]
    central = tuple(row[::-1] for row in horizontal)
    diagonal = tuple("".join(col) for col in zip(*rows, strict=True))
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

    raise AssertionError("Unexpected symmetry goal")


def validate_generated(
    generated: GeneratedSymmetryLevel,
    weight: int,
    length: int,
) -> None:
    level = generated.level
    target = generated.construction_target

    assert target.weight == level.initial.weight == weight
    assert oracle_goal(target, level.goal)
    assert not oracle_goal(level.initial, level.goal)
    assert len(generated.scramble) == length
    assert 1 <= generated.upper_bound <= length <= level.budget
    assert 1 <= generated.attempts <= 32
    assert 0 <= generated.immobile_targets < generated.attempts

    current = target
    visited = {target}

    for move in generated.scramble:
        assert move.operator in level.allowed_operators

        successor = apply_move(current, move)

        assert successor != current
        assert successor not in visited
        assert successor.weight == weight

        visited.add(successor)
        current = successor

    assert current == level.initial

    inverse = tuple(inverse_move(move) for move in reversed(generated.scramble))

    assert generated.witness == inverse[: generated.upper_bound]

    current = level.initial

    for move in generated.witness:
        assert not oracle_goal(current, level.goal)
        assert move.operator in level.allowed_operators
        current = apply_move(current, move)
        assert current.weight == weight

    assert oracle_goal(current, level.goal)
    assert verify_symmetry_witness(level, generated.witness)

    # The complete inverse always restores the construction target,
    # even when gameplay terminates at an earlier symmetric state.
    current = level.initial

    for move in inverse:
        current = apply_move(current, move)

    assert current == target


@pytest.mark.parametrize("goal", list(SymmetryGoal))
@pytest.mark.parametrize("weight", [8, 32, 56])
@pytest.mark.parametrize("length", [1, 2, 4])
@pytest.mark.parametrize("seed", [20270101, 20270102, 20270103, 20270104])
def test_constructive_population(
    goal: SymmetryGoal,
    weight: int,
    length: int,
    seed: int,
) -> None:
    generated = generate_symmetry_level(
        goal,
        weight,
        CONSERVATIVE_OPERATORS,
        length,
        seed,
        budget=length + 2,
    )

    repeated = generate_symmetry_level(
        goal,
        weight,
        CONSERVATIVE_OPERATORS,
        length,
        seed,
        budget=length + 2,
    )

    assert generated == repeated
    assert generated.seed == seed
    assert generated.level.budget == length + 2

    validate_generated(generated, weight, length)


@pytest.mark.parametrize("weight", [1, 3, 31, 63])
def test_odd_diagonal_weight(weight: int) -> None:
    generated = generate_symmetry_level(
        SymmetryGoal.DIAGONAL_SYMMETRY,
        weight,
        CONSERVATIVE_OPERATORS,
        1,
        20270101,
    )

    validate_generated(generated, weight, 1)


@pytest.mark.parametrize("goal", list(SymmetryGoal))
@pytest.mark.parametrize("weight", [0, 64])
def test_extreme_weight_rejected(
    goal: SymmetryGoal,
    weight: int,
) -> None:
    with pytest.raises(SymmetryGenerationError):
        generate_symmetry_level(goal, weight, CONSERVATIVE_OPERATORS, 1, 20270101)


@pytest.mark.parametrize("weight", [1, 3, 31, 63])
def test_incompatible_weight_rejected(weight: int) -> None:
    with pytest.raises(ValueError):
        generate_symmetry_level(VERTICAL, weight, CONSERVATIVE_OPERATORS, 1, 20270101)


@pytest.mark.parametrize("length", [0, -1, True])
def test_invalid_scramble_length(length: int) -> None:
    with pytest.raises(ValueError):
        generate_symmetry_level(VERTICAL, 32, CONSERVATIVE_OPERATORS, length, 1)


@pytest.mark.parametrize("budget", [0, 1, -1, True])
def test_invalid_budget(budget: int) -> None:
    with pytest.raises(ValueError):
        generate_symmetry_level(VERTICAL, 32, CONSERVATIVE_OPERATORS, 2, 1, budget=budget)


@pytest.mark.parametrize("attempts", [0, -1, 33, True])
def test_invalid_attempt_limit(attempts: int) -> None:
    with pytest.raises(ValueError):
        generate_symmetry_level(
            VERTICAL,
            32,
            CONSERVATIVE_OPERATORS,
            1,
            1,
            max_attempts=attempts,
        )


def test_invalid_seed() -> None:
    with pytest.raises(ValueError):
        generate_symmetry_level(VERTICAL, 32, CONSERVATIVE_OPERATORS, 1, True)


@pytest.mark.parametrize(
    "alphabet",
    [
        frozenset(),
        frozenset({Operator.C}),
        frozenset({Operator.R_UP}),
        frozenset({Operator.R_DOWN}),
    ],
)
def test_invalid_generation_alphabet(
    alphabet: frozenset[Operator],
) -> None:
    with pytest.raises(ValueError):
        generate_symmetry_level(VERTICAL, 32, alphabet, 1, 1)


@pytest.mark.parametrize("operator", [Operator.F, Operator.S])
def test_goal_preserving_alphabet(operator: Operator) -> None:
    # Both F and S preserve vertical symmetry when it already holds.
    # Generation must fail rather than return a trivial challenge.
    with pytest.raises(SymmetryGenerationError, match="3 attempts"):
        generate_symmetry_level(
            VERTICAL,
            32,
            frozenset({operator}),
            2,
            20270101,
            max_attempts=3,
        )


def test_restricted_alphabet_constructive_success() -> None:
    generated = generate_symmetry_level(VERTICAL, 32, ROTATIONS, 1, 20270101)

    validate_generated(generated, 32, 1)


def test_witness_rejects_trailing_moves() -> None:
    generated = generate_symmetry_level(VERTICAL, 32, CONSERVATIVE_OPERATORS, 1, 20270101, budget=3)

    trailing = generated.witness + (inverse_move(generated.witness[-1]),)

    assert not verify_symmetry_witness(generated.level, trailing)
    assert not verify_symmetry_witness(generated.level, ())


def test_witness_rejects_disallowed_operator() -> None:
    generated = generate_symmetry_level(VERTICAL, 32, ROTATIONS, 1, 20270101)

    assert not verify_symmetry_witness(generated.level, (Move(Operator.C, 0),))


def test_witness_rejects_insufficient_budget() -> None:
    generated = generate_symmetry_level(VERTICAL, 32, CONSERVATIVE_OPERATORS, 1, 20270101)

    level = SymmetryLevel(
        generated.level.initial,
        generated.level.goal,
        generated.level.allowed_operators,
        0,
    )

    assert not verify_symmetry_witness(level, generated.witness)


def test_initial_goal_accepts_empty_witness() -> None:
    level = SymmetryLevel(Configuration(bytes(8)), VERTICAL, ROTATIONS, 0)

    assert verify_symmetry_witness(level, ())


def test_exp005_immobile_target_regression() -> None:
    target = Configuration.from_hex("00000000ffffffff")

    for alphabet in (
        ROTATIONS,
        ROTATIONS | frozenset({Operator.F}),
    ):
        assert not any(move.operator in alphabet for move, _ in successors(target))

    assert satisfies_goal(target, VERTICAL)
