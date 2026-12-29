"""Single-player reconstruction rules and reversible training sessions."""

from dataclasses import dataclass
from enum import Enum

from boardlab.engine.game import Game, Outcome
from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    apply_move,
    successors,
)

CONSERVATIVE_OPERATORS = frozenset(
    (Operator.R_UP, Operator.R_DOWN, Operator.F, Operator.S, Operator.T)
)


class Player(Enum):
    """The sole reconstruction participant."""

    SOLO = "solo"


@dataclass(frozen=True, slots=True)
class ReconstructionLevel:
    """Immutable challenge definition, independent of session history."""

    initial: Configuration
    target: Configuration
    allowed_operators: frozenset[Operator]
    budget: int

    def __post_init__(self) -> None:
        if not isinstance(self.initial, Configuration):
            raise TypeError("Invalid initial configuration")
        if not isinstance(self.target, Configuration):
            raise TypeError("Invalid target configuration")
        if self.initial.weight != self.target.weight:
            raise ValueError("Initial and target weights differ")
        if type(self.budget) is not int:
            raise TypeError("Budget must be an integer")
        if self.budget < 0:
            raise ValueError("Budget cannot be negative")
        if not isinstance(self.allowed_operators, frozenset):
            raise TypeError("Allowed operators must be immutable")
        if not self.allowed_operators <= CONSERVATIVE_OPERATORS:
            raise ValueError("Unsupported reconstruction operator")
        if (Operator.R_UP in self.allowed_operators) != (Operator.R_DOWN in self.allowed_operators):
            raise ValueError("Rotation alphabet must be inverse-closed")


@dataclass(frozen=True, slots=True)
class ReconstructionState:
    """Complete immutable gameplay state."""

    level: ReconstructionLevel
    configuration: Configuration
    consumed_moves: int = 0

    def __post_init__(self) -> None:
        if not isinstance(self.level, ReconstructionLevel):
            raise TypeError("Invalid reconstruction level")
        if not isinstance(self.configuration, Configuration):
            raise TypeError("Invalid configuration")
        if type(self.consumed_moves) is not int:
            raise TypeError("Consumed moves must be an integer")
        if not 0 <= self.consumed_moves <= self.level.budget:
            raise ValueError("Consumed moves outside budget")
        if self.configuration.weight != self.level.initial.weight:
            raise ValueError("Configuration violates weight invariant")

    @property
    def remaining_moves(self) -> int:
        return self.level.budget - self.consumed_moves

    @property
    def result(self) -> Outcome | None:
        if self.configuration == self.level.target:
            return Outcome.WIN
        if self.remaining_moves == 0:
            return Outcome.LOSS
        return None


class ReconstructionGame(Game[ReconstructionState, Move, Player]):
    """BoardLands-compatible rules for a fixed reconstruction level."""

    def __init__(self, level: ReconstructionLevel) -> None:
        self._level = level

    def _validate_state(self, state: ReconstructionState) -> None:
        if state.level != self._level:
            raise ValueError("State belongs to a different level")

    def initial_state(self) -> ReconstructionState:
        return ReconstructionState(self._level, self._level.initial)

    def current_player(self, state: ReconstructionState) -> Player:
        self._validate_state(state)
        if self.is_terminal(state):
            raise ValueError("Terminal state has no active player")
        return Player.SOLO

    def legal_moves(self, state: ReconstructionState) -> tuple[Move, ...]:
        self._validate_state(state)
        if self.is_terminal(state):
            return ()
        return tuple(
            move
            for move, _ in successors(state.configuration)
            if move.operator in self._level.allowed_operators
        )

    def apply_move(
        self,
        state: ReconstructionState,
        move: Move,
    ) -> ReconstructionState:
        self._validate_state(state)
        if self.is_terminal(state):
            raise ValueError("Cannot play from a terminal state")
        if not isinstance(move, Move):
            raise ValueError("Invalid reconstruction move")
        if move.operator not in self._level.allowed_operators:
            raise ValueError("Operator unavailable in this level")
        configuration = apply_move(state.configuration, move)
        return ReconstructionState(
            self._level,
            configuration,
            state.consumed_moves + 1,
        )

    def is_terminal(self, state: ReconstructionState) -> bool:
        self._validate_state(state)
        return state.result is not None

    def outcome(self, state: ReconstructionState, player: Player) -> Outcome:
        self._validate_state(state)
        if player is not Player.SOLO:
            raise ValueError("Unknown reconstruction participant")
        result = state.result
        if result is None:
            raise ValueError("Reconstruction is ongoing")
        return result


class TrainingSession:
    """Training coordinator with complete-state undo and restart."""

    def __init__(self, game: ReconstructionGame) -> None:
        self._game = game
        self._state = game.initial_state()
        self._history: list[ReconstructionState] = []

    @property
    def state(self) -> ReconstructionState:
        return self._state

    @property
    def can_undo(self) -> bool:
        return bool(self._history)

    @property
    def history(self) -> tuple[ReconstructionState, ...]:
        return tuple(self._history)

    def play(self, move: Move) -> ReconstructionState:
        successor = self._game.apply_move(self._state, move)
        self._history.append(self._state)
        self._state = successor
        return successor

    def undo(self) -> ReconstructionState:
        if not self._history:
            raise ValueError("No previous training state")
        self._state = self._history.pop()
        return self._state

    def restart(self) -> ReconstructionState:
        self._state = self._game.initial_state()
        self._history.clear()
        return self._state
