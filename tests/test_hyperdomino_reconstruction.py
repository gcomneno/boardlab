"""Qualification tests for reconstruction gameplay and training."""

from dataclasses import FrozenInstanceError
from typing import Any

import pytest

from boardlab.engine.game import Game, Outcome
from boardlab.engine.match import Match
from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    apply_move,
    legal_moves,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
    Player,
    ReconstructionGame,
    ReconstructionLevel,
    ReconstructionState,
    TrainingSession,
)

INITIAL = Configuration.from_hex("8000000000000000")
TARGET = Configuration.from_hex("0100000000000000")
ROTATIONS = frozenset((Operator.R_UP, Operator.R_DOWN))
UP = Move(Operator.R_UP, 0)
DOWN = Move(Operator.R_DOWN, 0)


def make_game(budget: int = 3) -> ReconstructionGame:
    return ReconstructionGame(ReconstructionLevel(INITIAL, TARGET, ROTATIONS, budget))


@pytest.mark.parametrize(
    "budget",
    [-1, -100],
)
def test_negative_budget(budget: int) -> None:
    with pytest.raises(ValueError):
        ReconstructionLevel(INITIAL, TARGET, ROTATIONS, budget)


@pytest.mark.parametrize("budget", [True, False, 1.5, "3", None])
def test_invalid_budget_type(budget: Any) -> None:
    with pytest.raises(TypeError):
        ReconstructionLevel(INITIAL, TARGET, ROTATIONS, budget)


@pytest.mark.parametrize(
    "alphabet",
    [
        frozenset((Operator.R_UP,)),
        frozenset((Operator.R_DOWN,)),
        frozenset((Operator.C,)),
        frozenset(("R_UP",)),
    ],
)
def test_invalid_alphabet(alphabet: Any) -> None:
    with pytest.raises(ValueError):
        ReconstructionLevel(INITIAL, TARGET, alphabet, 3)


def test_mutable_alphabet_rejected() -> None:
    alphabet: Any = set(ROTATIONS)
    with pytest.raises(TypeError):
        ReconstructionLevel(INITIAL, TARGET, alphabet, 3)


def test_weight_mismatch_rejected() -> None:
    target = Configuration.from_hex("0300000000000000")
    with pytest.raises(ValueError):
        ReconstructionLevel(INITIAL, target, ROTATIONS, 3)


@pytest.mark.parametrize("field", ["initial", "target"])
def test_invalid_configuration_type(field: str) -> None:
    initial: Any = INITIAL if field != "initial" else b"invalid"
    target: Any = TARGET if field != "target" else b"invalid"
    with pytest.raises(TypeError):
        ReconstructionLevel(initial, target, ROTATIONS, 3)


def test_level_and_state_are_frozen() -> None:
    state = make_game().initial_state()
    runtime_level: Any = state.level
    runtime_state: Any = state

    with pytest.raises(FrozenInstanceError):
        runtime_level.budget = 100

    with pytest.raises(FrozenInstanceError):
        runtime_state.consumed_moves = 100

    assert state.level.budget == 3
    assert state.consumed_moves == 0


@pytest.mark.parametrize("consumed", [-1, 4])
def test_invalid_consumed_moves(consumed: int) -> None:
    level = make_game().initial_state().level
    with pytest.raises(ValueError):
        ReconstructionState(level, INITIAL, consumed)


@pytest.mark.parametrize("consumed", [True, 1.5, "1", None])
def test_invalid_consumed_type(consumed: Any) -> None:
    level = make_game().initial_state().level
    with pytest.raises(TypeError):
        ReconstructionState(level, INITIAL, consumed)


def test_state_weight_invariant() -> None:
    level = make_game().initial_state().level
    invalid = Configuration.from_hex("0000000000000000")
    with pytest.raises(ValueError):
        ReconstructionState(level, invalid)


def test_generic_game_and_match() -> None:
    game: Game[ReconstructionState, Move, Player] = make_game()
    match = Match(game)
    before = match.state

    assert game.current_player(before) is Player.SOLO
    assert not game.is_terminal(before)

    after = match.play(UP)

    assert after is match.state
    assert after is not before
    assert before.configuration == INITIAL
    assert before.consumed_moves == 0
    assert after.configuration == TARGET
    assert after.consumed_moves == 1
    assert after.remaining_moves == 2
    assert game.outcome(after, Player.SOLO) is Outcome.WIN


@pytest.mark.parametrize("budget", [1, 2, 8])
def test_win_with_available_budget(budget: int) -> None:
    game = make_game(budget)
    state = game.apply_move(game.initial_state(), UP)
    assert state.result is Outcome.WIN
    assert state.remaining_moves == budget - 1
    assert game.is_terminal(state)


@pytest.mark.parametrize("budget", [0, 1, 8])
def test_initial_goal_has_priority(budget: int) -> None:
    game = ReconstructionGame(ReconstructionLevel(INITIAL, INITIAL, ROTATIONS, budget))
    state = game.initial_state()

    assert state.result is Outcome.WIN
    assert game.is_terminal(state)
    assert game.legal_moves(state) == ()


def test_zero_budget_unsolved() -> None:
    game = make_game(0)
    state = game.initial_state()

    assert state.result is Outcome.LOSS
    assert game.is_terminal(state)
    assert game.legal_moves(state) == ()


def test_budget_exhaustion() -> None:
    game = make_game(2)
    first = game.apply_move(game.initial_state(), DOWN)
    assert first.result is None
    assert first.remaining_moves == 1

    last = game.apply_move(first, DOWN)
    assert last.result is Outcome.LOSS
    assert last.remaining_moves == 0
    assert game.outcome(last, Player.SOLO) is Outcome.LOSS


@pytest.mark.parametrize("move", [UP, DOWN])
def test_terminal_state_rejects_actions(move: Move) -> None:
    game = make_game(1)
    state = game.apply_move(game.initial_state(), move)

    assert game.is_terminal(state)
    assert game.legal_moves(state) == ()

    with pytest.raises(ValueError):
        game.apply_move(state, UP)

    with pytest.raises(ValueError):
        game.current_player(state)


def test_ongoing_outcome_rejected() -> None:
    game = make_game()
    with pytest.raises(ValueError):
        game.outcome(game.initial_state(), Player.SOLO)


def test_unknown_participant_rejected() -> None:
    game = make_game()
    state = game.apply_move(game.initial_state(), UP)
    unknown: Any = "other"

    with pytest.raises(ValueError):
        game.outcome(state, unknown)


@pytest.mark.parametrize(
    "move",
    [
        Move(Operator.C, 0),
        Move(Operator.F, 0),
        Move(Operator.S, 0),
        Move(Operator.T, 0, 0),
        Move(Operator.R_UP, 1),
    ],
)
def test_failed_match_transition_is_atomic(move: Move) -> None:
    match = Match(make_game())
    before = match.state

    with pytest.raises(ValueError):
        match.play(move)

    assert match.state is before
    assert match.state.consumed_moves == 0


def test_foreign_level_state_rejected() -> None:
    game = make_game(3)
    foreign = make_game(4).initial_state()

    with pytest.raises(ValueError):
        game.legal_moves(foreign)

    with pytest.raises(ValueError):
        game.apply_move(foreign, UP)

    with pytest.raises(ValueError):
        game.current_player(foreign)

    with pytest.raises(ValueError):
        game.is_terminal(foreign)

    with pytest.raises(ValueError):
        game.outcome(foreign, Player.SOLO)


@pytest.mark.parametrize(
    "alphabet",
    [
        frozenset(),
        ROTATIONS,
        ROTATIONS | frozenset((Operator.F,)),
        ROTATIONS | frozenset((Operator.F, Operator.S)),
        CONSERVATIVE_OPERATORS,
        frozenset((Operator.T,)),
    ],
)
def test_restricted_alphabet_matches_core(
    alphabet: frozenset[Operator],
) -> None:
    initial = Configuration.from_hex("4b3c5ac39966f00f")
    target = Configuration.from_hex("a53cc35a9966f00f")

    game = ReconstructionGame(ReconstructionLevel(initial, target, alphabet, 5))
    state = game.initial_state()

    expected = tuple(move for move in legal_moves(initial) if move.operator in alphabet)

    assert game.legal_moves(state) == expected

    for move in expected:
        successor = game.apply_move(state, move)

        assert successor.configuration == apply_move(initial, move)
        assert successor.configuration.weight == initial.weight
        assert successor.consumed_moves == 1
        assert successor.level == state.level
        assert state.configuration == initial
        assert state.consumed_moves == 0


def test_training_complete_history_restoration() -> None:
    training = TrainingSession(make_game(3))
    initial = training.state

    first = training.play(DOWN)
    second = training.play(UP)
    third = training.play(UP)

    assert third.result is Outcome.WIN
    assert training.history == (initial, first, second)

    assert training.undo() is second
    assert training.state.result is None
    assert training.state.remaining_moves == 1

    assert training.undo() is first
    assert training.state.remaining_moves == 2

    assert training.undo() is initial
    assert training.state.remaining_moves == 3
    assert not training.can_undo
    assert len(training.history) == 0


def test_training_undo_after_loss() -> None:
    training = TrainingSession(make_game(1))
    initial = training.state

    assert training.play(DOWN).result is Outcome.LOSS
    assert training.undo() is initial
    assert training.state.result is None
    assert training.play(UP).result is Outcome.WIN


def test_training_failed_transition_preserves_history() -> None:
    training = TrainingSession(make_game())
    training.play(DOWN)

    before = training.state
    history = training.history

    with pytest.raises(ValueError):
        training.play(Move(Operator.C, 0))

    assert training.state is before
    assert training.history == history


def test_training_terminal_rejection_preserves_history() -> None:
    training = TrainingSession(make_game(1))
    training.play(UP)

    before = training.state
    history = training.history

    with pytest.raises(ValueError):
        training.play(DOWN)

    assert training.state is before
    assert training.history == history


def test_training_empty_undo_is_atomic() -> None:
    training = TrainingSession(make_game())
    before = training.state

    with pytest.raises(ValueError):
        training.undo()

    assert training.state is before
    assert training.history == ()


def test_training_restart_clears_history() -> None:
    training = TrainingSession(make_game())
    initial = training.state

    training.play(DOWN)
    training.play(UP)

    assert training.restart() == initial
    assert training.history == ()
    assert not training.can_undo
