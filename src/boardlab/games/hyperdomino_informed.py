"""Experimental informed exact searches for conservative reconstruction."""

from collections.abc import Iterator
from dataclasses import dataclass
from enum import Enum
from heapq import heappop, heappush
from itertools import count
from time import monotonic

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    successors,
)
from boardlab.games.hyperdomino_generator import verify_witness
from boardlab.games.hyperdomino_heuristics import (
    Heuristic,
    h00,
    h01,
    h03,
    h05,
)
from boardlab.games.hyperdomino_reconstruction import ReconstructionLevel
from boardlab.games.hyperdomino_solver import (
    DEFAULT_SEARCH_LIMITS,
    SearchLimits,
    SearchResult,
    SearchStatus,
)


class HeuristicKind(Enum):
    """Explicit experimental heuristic portfolio."""

    H00 = "H00"
    H01 = "H01"
    H05 = "H05"
    H08 = "H08"


def select_heuristic(
    level: ReconstructionLevel,
    kind: HeuristicKind,
) -> Heuristic:
    """Select a bound valid for the fixed conservative alphabet."""
    if not isinstance(kind, HeuristicKind):
        raise TypeError("Expected HeuristicKind")

    if kind is HeuristicKind.H00:
        return h00
    if kind is HeuristicKind.H01:
        return h01
    if kind is HeuristicKind.H05:
        return h05

    if Operator.T not in level.allowed_operators:
        return h01

    def adaptive(
        current: Configuration,
        target: Configuration,
    ) -> int:
        return max(h01(current, target), h03(current, target))

    return adaptive


@dataclass(frozen=True, slots=True)
class InformedResult:
    """Reference-compatible result with additional search counters."""

    search: SearchResult
    generated_successors: int
    heuristic_evaluations: int
    peak_frontier: int


def _neighbors(
    level: ReconstructionLevel,
    current: Configuration,
) -> Iterator[tuple[Move, Configuration]]:
    for move, successor in successors(current):
        if move.operator in level.allowed_operators:
            yield move, successor


def solve_astar(
    level: ReconstructionLevel,
    kind: HeuristicKind = HeuristicKind.H01,
    limits: SearchLimits = DEFAULT_SEARCH_LIMITS,
) -> InformedResult:
    """Bounded A-star with explicit duplicate and certificate handling."""
    started = monotonic()
    heuristic = select_heuristic(level, kind)
    initial = level.initial
    target = level.target

    serial = count()
    best_g = {initial: 0}
    parents: dict[Configuration, tuple[Configuration, Move]] = {}

    frontier: list[tuple[int, int, int, Configuration]] = []
    expanded = 0
    generated = 0
    evaluations = 0
    peak_frontier = 0
    truncated = False

    def estimate(current: Configuration) -> int:
        nonlocal evaluations
        evaluations += 1
        return heuristic(current, target)

    def finish(
        status: SearchStatus,
        reason: str,
        witness: tuple[Move, ...] | None = None,
        lower_bound: int | None = None,
    ) -> InformedResult:
        upper_bound = None

        if witness is not None:
            if not verify_witness(level, witness):
                raise RuntimeError("A-star witness verification failed")
            upper_bound = len(witness)

        return InformedResult(
            search=SearchResult(
                status=status,
                reason=reason,
                witness=witness,
                lower_bound=lower_bound,
                upper_bound=upper_bound,
                expanded_states=expanded,
                discovered_states=len(best_g),
                elapsed_seconds=monotonic() - started,
            ),
            generated_successors=generated,
            heuristic_evaluations=evaluations,
            peak_frontier=peak_frontier,
        )

    if initial == target:
        return finish(SearchStatus.OPTIMAL, "initial_goal", (), 0)

    initial_h = estimate(initial)

    if initial_h > level.budget:
        return finish(
            SearchStatus.BUDGET_EXCEEDED,
            "initial_lower_bound",
            lower_bound=initial_h,
        )

    heappush(frontier, (initial_h, next(serial), 0, initial))
    peak_frontier = 1

    while frontier:
        if monotonic() - started >= limits.max_seconds:
            return finish(SearchStatus.RESOURCE_LIMIT, "time_limit")

        _, _, depth, current = heappop(frontier)

        if depth != best_g[current]:
            continue

        if current == target:
            path: list[Move] = []
            node = current

            while node != initial:
                previous, move = parents[node]
                path.append(move)
                node = previous

            witness = tuple(reversed(path))

            if len(witness) != depth:
                raise RuntimeError("A-star predecessor depth invariant")

            return finish(
                SearchStatus.OPTIMAL,
                "goal_popped",
                witness,
                depth,
            )

        if depth == level.budget:
            truncated = True
            continue

        if expanded >= limits.max_expansions:
            return finish(SearchStatus.RESOURCE_LIMIT, "expansion_limit")

        expanded += 1

        for move, successor in _neighbors(level, current):
            generated += 1

            if monotonic() - started >= limits.max_seconds:
                return finish(SearchStatus.RESOURCE_LIMIT, "time_limit")

            candidate_g = depth + 1
            previous_g = best_g.get(successor)

            if previous_g is not None and candidate_g >= previous_g:
                continue

            candidate_f = candidate_g + estimate(successor)

            if candidate_f > level.budget:
                truncated = True
                continue

            if previous_g is None and len(best_g) >= limits.max_states:
                return finish(SearchStatus.RESOURCE_LIMIT, "state_limit")

            if len(frontier) >= limits.max_states:
                return finish(SearchStatus.RESOURCE_LIMIT, "frontier_limit")

            best_g[successor] = candidate_g
            parents[successor] = (current, move)

            heappush(
                frontier,
                (candidate_f, next(serial), candidate_g, successor),
            )
            peak_frontier = max(peak_frontier, len(frontier))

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


@dataclass(slots=True)
class _IDAFrame:
    """Explicit depth-first search frame."""

    configuration: Configuration
    incoming: Move | None
    neighbors: Iterator[tuple[Move, Configuration]] | None = None


def solve_idastar(
    level: ReconstructionLevel,
    kind: HeuristicKind = HeuristicKind.H08,
    limits: SearchLimits = DEFAULT_SEARCH_LIMITS,
) -> InformedResult:
    """Bounded IDA-star using path-local cycle prevention."""
    started = monotonic()
    heuristic = select_heuristic(level, kind)
    initial = level.initial
    target = level.target

    expanded = 0
    generated = 0
    evaluations = 0
    discovered = 1
    peak_frontier = 1

    def estimate(current: Configuration) -> int:
        nonlocal evaluations
        evaluations += 1
        return heuristic(current, target)

    def finish(
        status: SearchStatus,
        reason: str,
        witness: tuple[Move, ...] | None = None,
        lower_bound: int | None = None,
    ) -> InformedResult:
        upper_bound = None

        if witness is not None:
            if not verify_witness(level, witness):
                raise RuntimeError("IDA-star witness verification failed")
            upper_bound = len(witness)

        return InformedResult(
            search=SearchResult(
                status=status,
                reason=reason,
                witness=witness,
                lower_bound=lower_bound,
                upper_bound=upper_bound,
                expanded_states=expanded,
                discovered_states=discovered,
                elapsed_seconds=monotonic() - started,
            ),
            generated_successors=generated,
            heuristic_evaluations=evaluations,
            peak_frontier=peak_frontier,
        )

    if initial == target:
        return finish(SearchStatus.OPTIMAL, "initial_goal", (), 0)

    threshold = estimate(initial)

    if threshold > level.budget:
        return finish(
            SearchStatus.BUDGET_EXCEEDED,
            "initial_lower_bound",
            lower_bound=threshold,
        )

    while threshold <= level.budget:
        next_threshold: int | None = None
        stack = [_IDAFrame(initial, None)]
        on_path = {initial}

        while stack:
            if monotonic() - started >= limits.max_seconds:
                return finish(
                    SearchStatus.RESOURCE_LIMIT,
                    "time_limit",
                )

            frame = stack[-1]
            current = frame.configuration
            depth = len(stack) - 1

            if current == target:
                witness = tuple(item.incoming for item in stack if item.incoming is not None)

                if len(witness) != depth:
                    raise RuntimeError("IDA-star path depth invariant")

                return finish(
                    SearchStatus.OPTIMAL,
                    "goal_within_threshold",
                    witness,
                    depth,
                )

            if frame.neighbors is None:
                if expanded >= limits.max_expansions:
                    return finish(
                        SearchStatus.RESOURCE_LIMIT,
                        "expansion_limit",
                    )

                expanded += 1
                frame.neighbors = _neighbors(level, current)

            edge = next(frame.neighbors, None)

            if edge is None:
                on_path.remove(current)
                stack.pop()
                continue

            move, successor = edge
            generated += 1

            if successor in on_path:
                continue

            candidate_f = depth + 1 + estimate(successor)

            if candidate_f > threshold:
                if next_threshold is None or candidate_f < next_threshold:
                    next_threshold = candidate_f
                continue

            if len(stack) >= limits.max_states:
                return finish(
                    SearchStatus.RESOURCE_LIMIT,
                    "path_state_limit",
                )

            stack.append(_IDAFrame(successor, move))
            on_path.add(successor)
            discovered += 1
            peak_frontier = max(peak_frontier, len(stack))

        if next_threshold is None:
            return finish(
                SearchStatus.UNREACHABLE,
                "simple_paths_exhausted",
            )

        if next_threshold <= threshold:
            raise RuntimeError("IDA-star threshold progression invariant")

        threshold = next_threshold

    return finish(
        SearchStatus.BUDGET_EXCEEDED,
        "next_threshold_exceeds_budget",
        lower_bound=threshold,
    )
