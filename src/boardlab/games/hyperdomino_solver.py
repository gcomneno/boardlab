"""Resource-bounded exact reconstruction reference searches."""

from collections import deque
from collections.abc import Iterator
from dataclasses import dataclass
from enum import Enum
from math import isfinite
from time import monotonic

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    inverse_move,
    successors,
)
from boardlab.games.hyperdomino_generator import verify_witness
from boardlab.games.hyperdomino_reconstruction import ReconstructionLevel


class SearchStatus(Enum):
    """Distinguish mathematical conclusions from interrupted searches."""

    OPTIMAL = "optimal"
    UNREACHABLE = "unreachable"
    BUDGET_EXCEEDED = "budget_exceeded"
    RESOURCE_LIMIT = "resource_limit"


@dataclass(frozen=True, slots=True)
class SearchLimits:
    """Explicit computational limits for reference searches."""

    max_states: int = 100_000
    max_expansions: int = 20_000
    max_seconds: float = 5.0

    def __post_init__(self) -> None:
        for value in (self.max_states, self.max_expansions):
            if type(value) is not int:
                raise TypeError("Search count limits must be integers")
            if value < 1:
                raise ValueError("Search count limits must be positive")

        if type(self.max_seconds) not in (int, float):
            raise TypeError("Time limit must be numeric")
        if not isfinite(self.max_seconds) or self.max_seconds <= 0:
            raise ValueError("Time limit must be finite and positive")


@dataclass(frozen=True, slots=True)
class SearchResult:
    """Search evidence with explicit certification semantics."""

    status: SearchStatus
    reason: str
    witness: tuple[Move, ...] | None
    lower_bound: int | None
    upper_bound: int | None
    expanded_states: int
    discovered_states: int
    elapsed_seconds: float

    @property
    def optimality_certified(self) -> bool:
        return self.status is SearchStatus.OPTIMAL

    @property
    def distance(self) -> int | None:
        if self.optimality_certified:
            return self.upper_bound
        return None


type ParentMap = dict[
    Configuration,
    tuple[Configuration, Move] | None,
]


def _neighbors(
    level: ReconstructionLevel,
    configuration: Configuration,
) -> Iterator[tuple[Move, Configuration]]:
    """Consume effective transitions from the qualified mathematical core."""
    for move, successor in successors(configuration):
        if move.operator in level.allowed_operators:
            yield move, successor


def _path(
    parents: ParentMap,
    destination: Configuration,
) -> tuple[Move, ...]:
    """Recover a path from the BFS predecessor tree."""
    moves: list[Move] = []
    current = destination

    while (parent := parents[current]) is not None:
        previous, move = parent
        moves.append(move)
        current = previous

    return tuple(reversed(moves))


DEFAULT_SEARCH_LIMITS = SearchLimits()


def solve_bfs(
    level: ReconstructionLevel,
    limits: SearchLimits = DEFAULT_SEARCH_LIMITS,
) -> SearchResult:
    """Find a shortest solution within the game's move budget.

    The first discovered target has minimum distance because the
    queue expands configurations in nondecreasing distance order.

    States at the budget boundary are not expanded. Consequently,
    exhaustion with a truncated frontier proves only that no solution
    exists within the move budget, not global unreachability.
    """
    started = monotonic()
    initial = level.initial
    target = level.target

    parents: ParentMap = {initial: None}
    queue = deque([(initial, 0)])
    expanded = 0
    truncated = False

    def finish(
        status: SearchStatus,
        reason: str,
        witness: tuple[Move, ...] | None = None,
        lower_bound: int | None = None,
    ) -> SearchResult:
        upper_bound = None

        if witness is not None:
            if not verify_witness(level, witness):
                raise RuntimeError("Search witness failed verification")
            upper_bound = len(witness)

        return SearchResult(
            status=status,
            reason=reason,
            witness=witness,
            lower_bound=lower_bound,
            upper_bound=upper_bound,
            expanded_states=expanded,
            discovered_states=len(parents),
            elapsed_seconds=monotonic() - started,
        )

    if initial == target:
        return finish(
            SearchStatus.OPTIMAL,
            "initial_goal",
            (),
            0,
        )

    while queue:
        if monotonic() - started >= limits.max_seconds:
            return finish(
                SearchStatus.RESOURCE_LIMIT,
                "time_limit",
            )

        current, depth = queue.popleft()

        if depth == level.budget:
            truncated = True
            continue

        if expanded >= limits.max_expansions:
            return finish(
                SearchStatus.RESOURCE_LIMIT,
                "expansion_limit",
            )

        expanded += 1

        for move, successor in _neighbors(level, current):
            if monotonic() - started >= limits.max_seconds:
                return finish(
                    SearchStatus.RESOURCE_LIMIT,
                    "time_limit",
                )

            if successor in parents:
                continue

            if len(parents) >= limits.max_states:
                return finish(
                    SearchStatus.RESOURCE_LIMIT,
                    "state_limit",
                )

            parents[successor] = (current, move)

            if successor == target:
                witness = _path(parents, successor)

                return finish(
                    SearchStatus.OPTIMAL,
                    "target_discovered",
                    witness,
                    len(witness),
                )

            queue.append((successor, depth + 1))

    if truncated:
        return finish(
            SearchStatus.BUDGET_EXCEEDED,
            "budget_frontier_exhausted",
            lower_bound=level.budget + 1,
        )

    return finish(
        SearchStatus.UNREACHABLE,
        "reachable_component_exhausted",
    )


def solve_bidirectional(
    level: ReconstructionLevel,
    limits: SearchLimits = DEFAULT_SEARCH_LIMITS,
) -> SearchResult:
    """Exact bidirectional BFS on the inverse-closed configuration graph.

    Each frontier represents a complete distance layer. Before an
    expansion, the discovered balls are disjoint. Their depth sum
    is therefore a lower bound minus one on any connecting path.

    A complete layer expansion either finds a shortest connection,
    proves a stronger lower bound, or exhausts a component.
    """
    started = monotonic()
    initial = level.initial
    target = level.target

    forward: ParentMap = {initial: None}
    backward: ParentMap = {}
    front_forward = [initial]
    front_backward = [target]
    depth_forward = 0
    depth_backward = 0
    expanded = 0

    def finish(
        status: SearchStatus,
        reason: str,
        witness: tuple[Move, ...] | None = None,
        lower_bound: int | None = None,
    ) -> SearchResult:
        upper_bound = None

        if witness is not None:
            if not verify_witness(level, witness):
                raise RuntimeError("Bidirectional witness verification failed")
            upper_bound = len(witness)

        return SearchResult(
            status=status,
            reason=reason,
            witness=witness,
            lower_bound=lower_bound,
            upper_bound=upper_bound,
            expanded_states=expanded,
            discovered_states=len(forward) + len(backward),
            elapsed_seconds=monotonic() - started,
        )

    if initial == target:
        return finish(SearchStatus.OPTIMAL, "initial_goal", (), 0)

    if level.budget == 0:
        return finish(
            SearchStatus.BUDGET_EXCEEDED,
            "zero_move_budget",
            lower_bound=1,
        )

    if limits.max_states < 2:
        return finish(SearchStatus.RESOURCE_LIMIT, "state_limit")

    backward[target] = None

    while front_forward and front_backward:
        if monotonic() - started >= limits.max_seconds:
            return finish(SearchStatus.RESOURCE_LIMIT, "time_limit")

        if depth_forward + depth_backward >= level.budget:
            return finish(
                SearchStatus.BUDGET_EXCEEDED,
                "disjoint_budget_frontiers",
                lower_bound=level.budget + 1,
            )

        expand_forward = len(front_forward) <= len(front_backward)

        if expand_forward:
            frontier = front_forward
            own = forward
            other = backward
        else:
            frontier = front_backward
            own = backward
            other = forward

        next_frontier: list[Configuration] = []
        best: tuple[Move, ...] | None = None

        for current in frontier:
            if monotonic() - started >= limits.max_seconds:
                return finish(SearchStatus.RESOURCE_LIMIT, "time_limit")

            if expanded >= limits.max_expansions:
                return finish(SearchStatus.RESOURCE_LIMIT, "expansion_limit")

            expanded += 1

            for move, successor in _neighbors(level, current):
                if monotonic() - started >= limits.max_seconds:
                    return finish(SearchStatus.RESOURCE_LIMIT, "time_limit")

                if successor in own:
                    continue

                if len(forward) + len(backward) >= limits.max_states:
                    return finish(SearchStatus.RESOURCE_LIMIT, "state_limit")

                own[successor] = (current, move)
                next_frontier.append(successor)

                if successor not in other:
                    continue

                prefix = _path(forward, successor)
                reverse_path = _path(backward, successor)
                suffix = tuple(inverse_move(step) for step in reversed(reverse_path))
                candidate = prefix + suffix

                if best is None or len(candidate) < len(best):
                    best = candidate

        if expand_forward:
            front_forward = next_frontier
            depth_forward += 1
        else:
            front_backward = next_frontier
            depth_backward += 1

        if best is not None:
            # Before this layer, the two complete balls were disjoint.
            # Their previous depth sum excluded every shorter path.
            if len(best) != depth_forward + depth_backward:
                raise RuntimeError("Bidirectional depth invariant violated")

            if len(best) > level.budget:
                raise RuntimeError("Bidirectional budget invariant violated")

            return finish(
                SearchStatus.OPTIMAL,
                "complete_layer_intersection",
                best,
                len(best),
            )

    return finish(
        SearchStatus.UNREACHABLE,
        "reachable_component_exhausted",
    )
