"""Game contract qualification for Hyperdomino Symmetry."""

from dataclasses import FrozenInstanceError, replace
from typing import cast

import pytest

from boardlab.engine.game import Game, Outcome
from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    apply_move,
    successors,
)
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    position_orbits,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
    Player,
)
from boardlab.games.hyperdomino_symmetry import (
    SymmetryGame,
    SymmetryLevel,
    SymmetryState,
    SymmetryTrainingSession,
)

ROTATIONS = frozenset({Operator.R_UP, Operator.R_DOWN})
VERTICAL = SymmetryGoal.VERTICAL_MIRROR
INITIAL = Configuration.from_hex("3000000000000000")
ZERO = Configuration(bytes(8))
FULL = Configuration(bytes([255] * 8))


def make_level(budget: int = 2) -> SymmetryLevel:
    return SymmetryLevel(INITIAL, VERTICAL, ROTATIONS, budget)


@pytest.mark.parametrize("goal", list(SymmetryGoal))
@pytest.mark.parametrize("configuration", [ZERO, FULL])
@pytest.mark.parametrize("budget", [0, 1, 5])
def test_initial_victory(
    goal: SymmetryGoal,
    configuration: Configuration,
    budget: int,
) -> None:
    game: Game[SymmetryState, Move, Player] = SymmetryGame(
        SymmetryLevel(configuration, goal, CONSERVATIVE_OPERATORS, budget)
    )
    state = game.initial_state()

    assert game.is_terminal(state)
    assert game.outcome(state, Player.SOLO) is Outcome.WIN
    assert not game.legal_moves(state)
    assert state.consumed_moves == 0
    assert state.remaining_moves == budget
    assert state.feedback.goal_satisfied

    with pytest.raises(ValueError):
        game.current_player(state)


@pytest.mark.parametrize("goal", list(SymmetryGoal))
def test_distinct_goal_configurations(goal: SymmetryGoal) -> None:
    orbits = position_orbits(goal)
    configurations = []

    for orbit in orbits:
        cells = bytearray(8)

        for x, z in orbit:
            cells[x] |= 1 << (7 - z)

        configurations.append(Configuration(bytes(cells)))

    first, second = next(
        (a, b) for a in configurations for b in configurations if a != b and a.weight == b.weight
    )

    level = SymmetryLevel(first, goal, CONSERVATIVE_OPERATORS, 1)
    game = SymmetryGame(level)

    for configuration in (first, second):
        state = SymmetryState(level, configuration)
        assert game.outcome(state, Player.SOLO) is Outcome.WIN


@pytest.mark.parametrize("goal", list(SymmetryGoal))
def test_incompatible_weight(goal: SymmetryGoal) -> None:
    singleton = Configuration.from_hex("8000000000000000")

    if goal is SymmetryGoal.DIAGONAL_SYMMETRY:
        level = SymmetryLevel(singleton, goal, ROTATIONS, 1)
        assert level.initial.weight == 1
    else:
        with pytest.raises(ValueError):
            SymmetryLevel(singleton, goal, ROTATIONS, 1)


@pytest.mark.parametrize("budget", [-1, True])
def test_invalid_budget(budget: int) -> None:
    with pytest.raises(ValueError):
        make_level(budget)


@pytest.mark.parametrize(
    "alphabet",
    [
        frozenset({Operator.C}),
        frozenset({Operator.R_UP}),
        frozenset({Operator.R_DOWN}),
        frozenset({Operator.F, Operator.C}),
    ],
)
def test_invalid_alphabet(alphabet: frozenset[Operator]) -> None:
    with pytest.raises(ValueError):
        SymmetryLevel(INITIAL, VERTICAL, alphabet, 2)


def test_mutable_alphabet_rejected() -> None:
    alphabet = cast(frozenset[Operator], set(ROTATIONS))

    with pytest.raises(ValueError):
        SymmetryLevel(INITIAL, VERTICAL, alphabet, 2)


def test_empty_alphabet_is_valid_manual_level() -> None:
    game = SymmetryGame(SymmetryLevel(INITIAL, VERTICAL, frozenset(), 2))
    state = game.initial_state()

    assert not game.is_terminal(state)
    assert not game.legal_moves(state)
    assert state.result is None


def test_invalid_goal() -> None:
    with pytest.raises(ValueError):
        SymmetryLevel(INITIAL, cast(SymmetryGoal, "UNKNOWN"), ROTATIONS, 2)


@pytest.mark.parametrize("consumed", [-1, 3, True])
def test_invalid_consumed_moves(consumed: int) -> None:
    with pytest.raises(ValueError):
        SymmetryState(make_level(), INITIAL, consumed)


def test_weight_invariant() -> None:
    with pytest.raises(ValueError):
        SymmetryState(make_level(), ZERO)


def test_immutable_state_and_level() -> None:
    level = make_level()
    state = SymmetryState(level, INITIAL)

    with pytest.raises(FrozenInstanceError):
        level.budget = 100  # type: ignore[misc]

    with pytest.raises(FrozenInstanceError):
        state.consumed_moves = 100  # type: ignore[misc]


def test_zero_budget_loss() -> None:
    game = SymmetryGame(make_level(0))
    state = game.initial_state()

    assert state.result is Outcome.LOSS
    assert game.outcome(state, Player.SOLO) is Outcome.LOSS
    assert not game.legal_moves(state)


@pytest.mark.parametrize("budget", [1, 2, 5])
def test_legal_moves_and_transitions(budget: int) -> None:
    game = SymmetryGame(make_level(budget))
    state = game.initial_state()

    expected = tuple(move for move, _ in successors(INITIAL) if move.operator in ROTATIONS)

    assert game.current_player(state) is Player.SOLO
    assert game.legal_moves(state) == expected

    for move in expected:
        successor = game.apply_move(state, move)

        assert successor.configuration == apply_move(INITIAL, move)
        assert successor.configuration.weight == INITIAL.weight
        assert successor.consumed_moves == 1
        assert successor.remaining_moves == budget - 1
        assert successor.level == state.level

        if successor.feedback.goal_satisfied:
            assert successor.result is Outcome.WIN
        elif budget == 1:
            assert successor.result is Outcome.LOSS
        else:
            assert successor.result is None


def test_last_move_victory_and_loss() -> None:
    game = SymmetryGame(make_level(1))
    state = game.initial_state()

    outcomes = {game.apply_move(state, move).result for move in game.legal_moves(state)}

    assert outcomes == {Outcome.WIN, Outcome.LOSS}


def test_ongoing_outcome_rejected() -> None:
    game = SymmetryGame(make_level())

    with pytest.raises(ValueError):
        game.outcome(game.initial_state(), Player.SOLO)


def test_unknown_player_rejected() -> None:
    game = SymmetryGame(make_level(0))

    with pytest.raises(ValueError):
        game.outcome(game.initial_state(), cast(Player, "UNKNOWN"))


@pytest.mark.parametrize("budget", [0, 1])
def test_terminal_move_rejected(budget: int) -> None:
    game = SymmetryGame(make_level(budget))
    state = game.initial_state()
    move = Move(Operator.R_UP, 0)

    if budget:
        state = next(
            game.apply_move(state, candidate)
            for candidate in game.legal_moves(state)
            if game.apply_move(state, candidate).result is Outcome.WIN
        )

    with pytest.raises(ValueError):
        game.apply_move(state, move)


def test_foreign_level_rejected() -> None:
    level = make_level()
    game = SymmetryGame(level)
    foreign = SymmetryState(replace(level, budget=3), INITIAL)

    with pytest.raises(ValueError):
        game.current_player(foreign)

    with pytest.raises(ValueError):
        game.legal_moves(foreign)

    with pytest.raises(ValueError):
        game.apply_move(foreign, Move(Operator.R_UP, 0))

    with pytest.raises(ValueError):
        game.is_terminal(foreign)

    with pytest.raises(ValueError):
        game.outcome(foreign, Player.SOLO)


def test_disallowed_and_ineffective_moves_are_atomic() -> None:
    session = SymmetryTrainingSession(SymmetryGame(make_level()))
    original = session.state

    for move in (
        Move(Operator.F, 0),
        Move(Operator.C, 0),
        Move(Operator.R_UP, 1),
    ):
        with pytest.raises(ValueError):
            session.play(move)

        assert session.state == original
        assert not session.history
        assert not session.can_undo


def test_undo_restart_and_terminal_atomicity() -> None:
    game = SymmetryGame(make_level(1))
    session = SymmetryTrainingSession(game)
    original = session.state

    with pytest.raises(ValueError):
        session.undo()

    winning = next(
        move
        for move in game.legal_moves(original)
        if game.apply_move(original, move).result is Outcome.WIN
    )

    terminal = session.play(winning)

    assert terminal.result is Outcome.WIN
    assert session.history == (original,)
    assert session.can_undo

    with pytest.raises(ValueError):
        session.play(winning)

    assert session.state == terminal
    assert session.history == (original,)
    assert session.undo() == original
    assert not session.can_undo

    session.play(winning)

    assert session.restart() == original
    assert not session.history
    assert not session.can_undo


def test_multistep_undo_restores_complete_states() -> None:
    game = SymmetryGame(make_level(3))
    session = SymmetryTrainingSession(game)
    initial = session.state

    first_move = next(
        move for move in game.legal_moves(initial) if game.apply_move(initial, move).result is None
    )

    first = session.play(first_move)
    second = session.play(game.legal_moves(first)[0])

    assert second.consumed_moves == 2
    assert session.history == (initial, first)
    assert session.undo() == first
    assert session.undo() == initial
    assert not session.can_undo
