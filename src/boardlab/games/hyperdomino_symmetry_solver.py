"""Resource-bounded exact search towards structural symmetry goal sets."""

from collections import deque
from time import monotonic

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    successors,
)
from boardlab.games.hyperdomino_geometry import satisfies_goal
from boardlab.games.hyperdomino_solver import (
    DEFAULT_SEARCH_LIMITS,
    SearchLimits,
    SearchResult,
    SearchStatus,
)
from boardlab.games.hyperdomino_symmetry import SymmetryLevel
from boardlab.games.hyperdomino_symmetry_generator import (
    verify_symmetry_witness,
)

type ParentMap = dict[
    Configuration,
    tuple[Configuration, Move] | None,
]


def _path(
    parents: ParentMap,
    destination: Configuration,
) -> tuple[Move, ...]:
    moves: list[Move] = []
    current = destination

    while (parent := parents[current]) is not None:
        previous, move = parent
        moves.append(move)
        current = previous

    return tuple(reversed(moves))


def solve_symmetry_bfs(
    level: SymmetryLevel,
    limits: SearchLimits = DEFAULT_SEARCH_LIMITS,
) -> SearchResult:
    """Certify minimum distance to any configuration satisfying the goal.

    Search uses exact configurations, not geometric equivalence classes.
    No target-set enumeration or heuristic pruning is performed.

    Budget truncation and resource interruption are distinguished from
    complete exhaustion of the reachable component.
    """
    started = monotonic()
    initial = level.initial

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
            if not verify_symmetry_witness(level, witness):
                raise RuntimeError("Symmetry search witness failed verification")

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

    if satisfies_goal(initial, level.goal):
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

        for move, successor in successors(current):
            if monotonic() - started >= limits.max_seconds:
                return finish(
                    SearchStatus.RESOURCE_LIMIT,
                    "time_limit",
                )

            if move.operator not in level.allowed_operators:
                continue

            if successor in parents:
                continue

            if len(parents) >= limits.max_states:
                return finish(
                    SearchStatus.RESOURCE_LIMIT,
                    "state_limit",
                )

            parents[successor] = (current, move)

            if satisfies_goal(successor, level.goal):
                witness = _path(parents, successor)

                return finish(
                    SearchStatus.OPTIMAL,
                    "goal_discovered",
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
