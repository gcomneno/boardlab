"""Hyperdomino Symmetry mode with structural goal predicates."""

from dataclasses import dataclass

from boardlab.engine.game import Game, Outcome
from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    apply_move,
    successors,
)
from boardlab.games.hyperdomino_geometry import (
    SymmetryFeedback,
    SymmetryGoal,
    satisfies_goal,
    symmetry_feedback,
    weight_compatible,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
    Player,
)


@dataclass(frozen=True, slots=True)
class SymmetryLevel:
    initial: Configuration
    goal: SymmetryGoal
    allowed_operators: frozenset[Operator]
    budget: int

    def __post_init__(self) -> None:
        if not isinstance(self.initial, Configuration):
            raise ValueError("Invalid initial configuration")

        if not isinstance(self.goal, SymmetryGoal):
            raise ValueError("Invalid symmetry goal")

        if type(self.budget) is not int or self.budget < 0:
            raise ValueError("Invalid move budget")

        if not isinstance(self.allowed_operators, frozenset):
            raise ValueError("Operator alphabet must be immutable")

        if not self.allowed_operators <= CONSERVATIVE_OPERATORS:
            raise ValueError("Nonconservative operator alphabet")

        if (Operator.R_UP in self.allowed_operators) != (Operator.R_DOWN in self.allowed_operators):
            raise ValueError("Rotation operators must be paired")

        if not weight_compatible(self.goal, self.initial.weight):
            raise ValueError("Weight incompatible with symmetry goal")


@dataclass(frozen=True, slots=True)
class SymmetryState:
    level: SymmetryLevel
    configuration: Configuration
    consumed_moves: int = 0

    def __post_init__(self) -> None:
        if not isinstance(self.level, SymmetryLevel):
            raise ValueError("Invalid symmetry level")

        if not isinstance(self.configuration, Configuration):
            raise ValueError("Invalid configuration")

        if (
            type(self.consumed_moves) is not int
            or not 0 <= self.consumed_moves <= self.level.budget
        ):
            raise ValueError("Invalid consumed move count")

        if self.configuration.weight != self.level.initial.weight:
            raise ValueError("Configuration weight changed")

    @property
    def remaining_moves(self) -> int:
        return self.level.budget - self.consumed_moves

    @property
    def result(self) -> Outcome | None:
        if satisfies_goal(self.configuration, self.level.goal):
            return Outcome.WIN

        if self.remaining_moves == 0:
            return Outcome.LOSS

        return None

    @property
    def feedback(self) -> SymmetryFeedback:
        return symmetry_feedback(self.configuration, self.level.goal)


class SymmetryGame(Game[SymmetryState, Move, Player]):
    """BoardLands-compatible rules for a fixed symmetry level."""

    def __init__(self, level: SymmetryLevel) -> None:
        self._level = level

    def _validate_state(self, state: SymmetryState) -> None:
        if state.level != self._level:
            raise ValueError("State belongs to a different level")

    def initial_state(self) -> SymmetryState:
        return SymmetryState(self._level, self._level.initial)

    def current_player(self, state: SymmetryState) -> Player:
        self._validate_state(state)
        if self.is_terminal(state):
            raise ValueError("Terminal state has no active player")
        return Player.SOLO

    def legal_moves(self, state: SymmetryState) -> tuple[Move, ...]:
        self._validate_state(state)
        if self.is_terminal(state):
            return ()
        return tuple(
            move
            for move, _ in successors(state.configuration)
            if move.operator in self._level.allowed_operators
        )

    def apply_move(self, state: SymmetryState, move: Move) -> SymmetryState:
        self._validate_state(state)
        if self.is_terminal(state):
            raise ValueError("Cannot play from a terminal state")
        if not isinstance(move, Move):
            raise ValueError("Invalid symmetry move")
        if move.operator not in self._level.allowed_operators:
            raise ValueError("Operator unavailable in this level")
        configuration = apply_move(state.configuration, move)
        return SymmetryState(
            self._level,
            configuration,
            state.consumed_moves + 1,
        )

    def is_terminal(self, state: SymmetryState) -> bool:
        self._validate_state(state)
        return state.result is not None

    def outcome(self, state: SymmetryState, player: Player) -> Outcome:
        self._validate_state(state)
        if player is not Player.SOLO:
            raise ValueError("Unknown symmetry participant")
        result = state.result
        if result is None:
            raise ValueError("Symmetry challenge is ongoing")
        return result


class SymmetryTrainingSession:
    """Training history stores complete immutable states."""

    def __init__(self, game: SymmetryGame) -> None:
        self._game = game
        self._state = game.initial_state()
        self._history: list[SymmetryState] = []

    @property
    def state(self) -> SymmetryState:
        return self._state

    @property
    def history(self) -> tuple[SymmetryState, ...]:
        return tuple(self._history)

    @property
    def can_undo(self) -> bool:
        return bool(self._history)

    def play(self, move: Move) -> SymmetryState:
        successor = self._game.apply_move(self._state, move)
        self._history.append(self._state)
        self._state = successor
        return self._state

    def undo(self) -> SymmetryState:
        if not self._history:
            raise ValueError("No move to undo")

        self._state = self._history.pop()
        return self._state

    def restart(self) -> SymmetryState:
        self._state = self._game.initial_state()
        self._history.clear()
        return self._state
