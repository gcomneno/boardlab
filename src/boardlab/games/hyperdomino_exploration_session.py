"""History-dependent Exploration and noncompetitive Scientific Sandbox."""

from dataclasses import dataclass

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Universe,
    apply_move,
    successors,
)
from boardlab.games.hyperdomino_exploration import (
    DiscoveryProperty,
    canonical_configuration,
    discover_properties,
)

type Combination = frozenset[DiscoveryProperty]


@dataclass(frozen=True, slots=True)
class ExplorationMission:
    initial: Configuration
    budget: int
    required_properties: frozenset[DiscoveryProperty] = frozenset()
    combinations: frozenset[Combination] = frozenset()

    def __post_init__(self) -> None:
        if not isinstance(self.initial, Configuration):
            raise ValueError("Invalid initial configuration")

        if type(self.budget) is not int or self.budget < 0:
            raise ValueError("Invalid move budget")

        if not isinstance(self.required_properties, frozenset):
            raise ValueError("Required properties must be immutable")

        if any(not isinstance(prop, DiscoveryProperty) for prop in self.required_properties):
            raise ValueError("Invalid required property")

        if not isinstance(self.combinations, frozenset):
            raise ValueError("Combinations must be immutable")

        for combination in self.combinations:
            if (
                not isinstance(combination, frozenset)
                or len(combination) < 2
                or any(not isinstance(prop, DiscoveryProperty) for prop in combination)
            ):
                raise ValueError("Invalid property combination")


@dataclass(frozen=True, slots=True)
class ExplorationState:
    configuration: Configuration
    remaining_moves: int
    visited_classes: frozenset[Configuration]
    discovered_properties: frozenset[DiscoveryProperty]
    awarded_combinations: frozenset[Combination]
    score: int


class ExplorationSession:
    """Candidate scoring; no claim of competitive qualification."""

    def __init__(self, mission: ExplorationMission) -> None:
        self._mission = mission
        self._history: list[ExplorationState] = []
        self._state = self._initial_state()

    @property
    def mission(self) -> ExplorationMission:
        return self._mission

    def _initial_state(self) -> ExplorationState:
        initial = self.mission.initial
        properties = discover_properties(initial)

        return ExplorationState(
            configuration=initial,
            remaining_moves=self.mission.budget,
            visited_classes=frozenset({canonical_configuration(initial)}),
            discovered_properties=properties,
            awarded_combinations=frozenset(
                combination
                for combination in self.mission.combinations
                if combination <= properties
            ),
            score=0,
        )

    @property
    def state(self) -> ExplorationState:
        return self._state

    @property
    def history(self) -> tuple[ExplorationState, ...]:
        return tuple(self._history)

    @property
    def can_undo(self) -> bool:
        return bool(self._history)

    @property
    def completed(self) -> bool:
        return bool(self.mission.required_properties) and (
            self.mission.required_properties <= self.state.discovered_properties
        )

    @property
    def is_terminal(self) -> bool:
        return self.completed or self.state.remaining_moves == 0

    def legal_moves(self) -> tuple[Move, ...]:
        if self.is_terminal:
            return ()

        return tuple(move for move, _ in successors(self.state.configuration, Universe.EXTENDED))

    def play(self, move: Move) -> ExplorationState:
        if self.is_terminal:
            raise ValueError("Exploration mission is terminal")

        previous = self.state
        configuration = apply_move(previous.configuration, move, Universe.EXTENDED)

        canonical = canonical_configuration(configuration)

        # Always inspect exact-state properties, including revisits.
        properties = previous.discovered_properties | discover_properties(configuration)

        combinations = frozenset(
            combination for combination in self.mission.combinations if combination <= properties
        )

        reward = (
            int(canonical not in previous.visited_classes)
            + 10 * len(properties - previous.discovered_properties)
            + 25 * len(combinations - previous.awarded_combinations)
        )

        updated = ExplorationState(
            configuration=configuration,
            remaining_moves=previous.remaining_moves - 1,
            visited_classes=previous.visited_classes | {canonical},
            discovered_properties=properties,
            awarded_combinations=combinations,
            score=previous.score + reward,
        )

        self._history.append(previous)
        self._state = updated

        return updated

    def undo(self) -> ExplorationState:
        if not self._history:
            raise ValueError("No move to undo")

        self._state = self._history.pop()
        return self.state

    def restart(self) -> ExplorationState:
        self._history.clear()
        self._state = self._initial_state()
        return self.state


def verify_exploration_witness(
    mission: ExplorationMission,
    witness: tuple[Move, ...],
) -> bool:
    """Replay a mandatory mission, rejecting moves after completion."""
    if not mission.required_properties:
        return False

    session = ExplorationSession(mission)

    try:
        for move in witness:
            session.play(move)
    except ValueError:
        return False

    return session.completed


class ScientificSandbox:
    """Unlimited extended moves, without budget or score."""

    def __init__(self, initial: Configuration) -> None:
        if not isinstance(initial, Configuration):
            raise ValueError("Invalid initial configuration")

        self._initial = initial
        self._configuration = initial
        self._history: list[Configuration] = []

    @property
    def configuration(self) -> Configuration:
        return self._configuration

    @property
    def history(self) -> tuple[Configuration, ...]:
        return tuple(self._history)

    def legal_moves(self) -> tuple[Move, ...]:
        return tuple(move for move, _ in successors(self.configuration, Universe.EXTENDED))

    def play(self, move: Move) -> Configuration:
        updated = apply_move(self.configuration, move, Universe.EXTENDED)

        self._history.append(self.configuration)
        self._configuration = updated

        return updated

    def undo(self) -> Configuration:
        if not self._history:
            raise ValueError("No move to undo")

        self._configuration = self._history.pop()
        return self.configuration

    def restart(self) -> Configuration:
        self._history.clear()
        self._configuration = self._initial
        return self.configuration
