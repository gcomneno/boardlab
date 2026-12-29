"""Qualification of deterministic reconstruction generation."""

import random
from typing import Any

import pytest

from boardlab.engine.game import Outcome
from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    apply_move,
    inverse_move,
)
from boardlab.games.hyperdomino_generator import (
    GenerationError,
    generate_level,
    verify_witness,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
    ReconstructionGame,
    ReconstructionLevel,
)

TARGET = Configuration.from_hex("a53cc35a9966f00f")
ROTATIONS = frozenset((Operator.R_UP, Operator.R_DOWN))
ALPHABETS = (
    ROTATIONS,
    ROTATIONS | frozenset((Operator.F,)),
    ROTATIONS | frozenset((Operator.F, Operator.S)),
    CONSERVATIVE_OPERATORS,
)


@pytest.mark.parametrize("alphabet", ALPHABETS)
@pytest.mark.parametrize("length", [1, 2, 5, 8])
@pytest.mark.parametrize("seed", range(8))
def test_constructive_generation(
    alphabet: frozenset[Operator],
    length: int,
    seed: int,
) -> None:
    generated = generate_level(TARGET, alphabet, length, seed, budget=length + 2)
    repeated = generate_level(TARGET, alphabet, length, seed, budget=length + 2)

    assert generated == repeated
    assert generated.seed == seed
    assert generated.level.initial != TARGET
    assert generated.level.target == TARGET
    assert generated.level.allowed_operators == alphabet
    assert generated.level.budget == length + 2
    assert generated.level.initial.weight == TARGET.weight
    assert len(generated.scramble) == length
    assert generated.upper_bound == length
    assert 1 <= generated.attempts <= 32

    current = TARGET
    visited = {current}

    for move in generated.scramble:
        assert move.operator in alphabet
        successor = apply_move(current, move)
        assert successor not in visited
        assert successor.weight == TARGET.weight
        visited.add(successor)
        current = successor

    assert current == generated.level.initial

    expected_witness = tuple(inverse_move(move) for move in reversed(generated.scramble))
    assert generated.witness == expected_witness

    game = ReconstructionGame(generated.level)
    state = game.initial_state()

    for index, move in enumerate(generated.witness, 1):
        assert not game.is_terminal(state)
        assert move in game.legal_moves(state)
        state = game.apply_move(state, move)
        assert state.consumed_moves == index

    assert state.result is Outcome.WIN
    assert state.remaining_moves == 2
    assert verify_witness(generated.level, generated.witness)


def test_default_budget() -> None:
    generated = generate_level(TARGET, ROTATIONS, 5, 42)
    assert generated.level.budget == 5
    assert verify_witness(generated.level, generated.witness)


def test_global_random_state_preserved() -> None:
    before = random.getstate()
    generate_level(TARGET, CONSERVATIVE_OPERATORS, 5, 42)
    assert random.getstate() == before


def test_seed_variation() -> None:
    configurations = {
        generate_level(TARGET, CONSERVATIVE_OPERATORS, 5, seed).level.initial for seed in range(16)
    }
    assert len(configurations) > 1


@pytest.mark.parametrize(
    "target",
    [
        Configuration.from_hex("0000000000000000"),
        Configuration.from_hex("ffffffffffffffff"),
    ],
)
def test_degenerate_targets(target: Configuration) -> None:
    with pytest.raises(GenerationError):
        generate_level(
            target,
            CONSERVATIVE_OPERATORS,
            1,
            42,
            max_attempts=2,
        )


def test_empty_alphabet() -> None:
    with pytest.raises(GenerationError):
        generate_level(TARGET, frozenset(), 1, 42)


def test_restricted_alphabet_without_effective_moves() -> None:
    target = Configuration.from_hex("aaaaaaaaaaaaaaaa")

    with pytest.raises(GenerationError):
        generate_level(
            target,
            frozenset((Operator.S,)),
            1,
            42,
            max_attempts=2,
        )


def test_scramble_exceeds_component_capacity() -> None:
    # One active bit and rotations only: exactly eight reachable states.
    target = Configuration.from_hex("8000000000000000")

    with pytest.raises(GenerationError):
        generate_level(
            target,
            ROTATIONS,
            8,
            42,
            max_attempts=3,
        )


def test_maximal_simple_walk_in_small_component() -> None:
    target = Configuration.from_hex("8000000000000000")
    generated = generate_level(target, ROTATIONS, 7, 42)

    assert generated.upper_bound == 7
    assert verify_witness(generated.level, generated.witness)

    # Seven scramble moves can yield a one-move optimal solution.
    # This explicitly falsifies scramble length == optimal distance.
    game = ReconstructionGame(generated.level)
    initial = game.initial_state()

    assert any(
        game.apply_move(initial, move).result is Outcome.WIN for move in game.legal_moves(initial)
    )


@pytest.mark.parametrize("length", [0, -1, -8])
def test_invalid_scramble_length(length: int) -> None:
    with pytest.raises(ValueError):
        generate_level(TARGET, ROTATIONS, length, 42)


@pytest.mark.parametrize("length", [True, 1.5, "2", None])
def test_invalid_scramble_type(length: Any) -> None:
    with pytest.raises(TypeError):
        generate_level(TARGET, ROTATIONS, length, 42)


@pytest.mark.parametrize("seed", [True, 1.5, "42", None])
def test_invalid_seed_type(seed: Any) -> None:
    with pytest.raises(TypeError):
        generate_level(TARGET, ROTATIONS, 2, seed)


@pytest.mark.parametrize("attempts", [0, -1])
def test_invalid_attempt_limit(attempts: int) -> None:
    with pytest.raises(ValueError):
        generate_level(TARGET, ROTATIONS, 2, 42, max_attempts=attempts)


@pytest.mark.parametrize("attempts", [True, 1.5, "2", None])
def test_invalid_attempt_limit_type(attempts: Any) -> None:
    with pytest.raises(TypeError):
        generate_level(TARGET, ROTATIONS, 2, 42, max_attempts=attempts)


def test_insufficient_budget() -> None:
    with pytest.raises(ValueError):
        generate_level(TARGET, ROTATIONS, 5, 42, budget=4)


@pytest.mark.parametrize(
    "alphabet",
    [
        frozenset((Operator.C,)),
        frozenset((Operator.R_UP,)),
        frozenset((Operator.R_DOWN,)),
    ],
)
def test_invalid_alphabet(alphabet: frozenset[Operator]) -> None:
    with pytest.raises(ValueError):
        generate_level(TARGET, alphabet, 2, 42)


def test_witness_rejects_illegal_and_incomplete_sequences() -> None:
    initial = Configuration.from_hex("8000000000000000")
    target = Configuration.from_hex("0100000000000000")
    level = ReconstructionLevel(initial, target, ROTATIONS, 1)
    up = Move(Operator.R_UP, 0)
    down = Move(Operator.R_DOWN, 0)

    assert verify_witness(level, (up,))
    assert not verify_witness(level, ())
    assert not verify_witness(level, (down,))
    assert not verify_witness(level, (Move(Operator.C, 0),))
    assert not verify_witness(level, (Move(Operator.R_UP, 1),))
    assert not verify_witness(level, (up, down))


def test_witness_rejects_budget_overrun() -> None:
    initial = Configuration.from_hex("8000000000000000")
    target = Configuration.from_hex("2000000000000000")
    down = Move(Operator.R_DOWN, 0)

    insufficient = ReconstructionLevel(initial, target, ROTATIONS, 1)
    sufficient = ReconstructionLevel(initial, target, ROTATIONS, 2)

    assert not verify_witness(insufficient, (down, down))
    assert verify_witness(sufficient, (down, down))
