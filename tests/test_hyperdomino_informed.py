"""Regression qualification of experimental informed searches."""

from collections.abc import Callable

import pytest

from boardlab.games.hyperdomino import (
    Configuration,
    Operator,
    successors,
)
from boardlab.games.hyperdomino_generator import (
    generate_level,
    verify_witness,
)
from boardlab.games.hyperdomino_heuristics import h05
from boardlab.games.hyperdomino_informed import (
    HeuristicKind,
    InformedResult,
    select_heuristic,
    solve_astar,
    solve_idastar,
)
from boardlab.games.hyperdomino_reconstruction import ReconstructionLevel
from boardlab.games.hyperdomino_solver import (
    SearchLimits,
    SearchStatus,
    solve_bidirectional,
)

type Solver = Callable[
    [ReconstructionLevel, HeuristicKind, SearchLimits],
    InformedResult,
]

SOLVERS = (solve_astar, solve_idastar)
KINDS = tuple(HeuristicKind)
ALPHABETS = (
    frozenset({Operator.R_UP, Operator.R_DOWN}),
    frozenset({Operator.R_UP, Operator.R_DOWN, Operator.F}),
    frozenset(
        {
            Operator.R_UP,
            Operator.R_DOWN,
            Operator.F,
            Operator.S,
        }
    ),
    frozenset(
        {
            Operator.R_UP,
            Operator.R_DOWN,
            Operator.F,
            Operator.S,
            Operator.T,
        }
    ),
)
LIMITS = SearchLimits(max_seconds=2.0)


def one_bit(cell: int, depth: int) -> Configuration:
    cells = bytearray(8)
    cells[cell] = 1 << (7 - depth)
    return Configuration(bytes(cells))


@pytest.mark.parametrize("solver", SOLVERS)
@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize(
    ("cell", "depth", "distance"),
    [
        (0, 0, 0),
        (0, 1, 1),
        (0, 7, 1),
        (0, 6, 2),
        (1, 0, 1),
        (2, 0, 2),
        (1, 7, 2),
        (2, 7, 3),
    ],
)
def test_independent_exact_distances(
    solver: Solver,
    kind: HeuristicKind,
    cell: int,
    depth: int,
    distance: int,
) -> None:
    level = ReconstructionLevel(
        one_bit(0, 0),
        one_bit(cell, depth),
        ALPHABETS[-1],
        distance,
    )

    result = solver(level, kind, LIMITS).search

    assert result.status is SearchStatus.OPTIMAL
    assert result.distance == distance
    assert result.lower_bound == distance
    assert result.upper_bound == distance
    assert result.witness is not None
    assert verify_witness(level, result.witness)


@pytest.mark.parametrize("solver", SOLVERS)
@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize("budget", [0, 1, 2])
def test_insufficient_budget(
    solver: Solver,
    kind: HeuristicKind,
    budget: int,
) -> None:
    level = ReconstructionLevel(
        one_bit(0, 0),
        one_bit(2, 7),
        ALPHABETS[-1],
        budget,
    )

    result = solver(level, kind, LIMITS).search

    assert result.status is SearchStatus.BUDGET_EXCEEDED
    assert result.lower_bound is not None
    assert budget < result.lower_bound <= 3
    assert result.witness is None
    assert not result.optimality_certified


@pytest.mark.parametrize("solver", SOLVERS)
@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize(
    "allowed",
    [frozenset(), ALPHABETS[0]],
)
def test_disconnected_components(
    solver: Solver,
    kind: HeuristicKind,
    allowed: frozenset[Operator],
) -> None:
    level = ReconstructionLevel(
        one_bit(0, 0),
        one_bit(1, 0),
        allowed,
        8,
    )

    result = solver(level, kind, LIMITS).search

    assert result.status is SearchStatus.UNREACHABLE
    assert result.witness is None
    assert not result.optimality_certified


@pytest.mark.parametrize("solver", SOLVERS)
@pytest.mark.parametrize("kind", KINDS)
@pytest.mark.parametrize(
    "limits",
    [
        SearchLimits(max_states=1),
        SearchLimits(max_expansions=1),
        SearchLimits(max_seconds=1e-12),
    ],
)
def test_resource_limits(
    solver: Solver,
    kind: HeuristicKind,
    limits: SearchLimits,
) -> None:
    level = ReconstructionLevel(
        one_bit(0, 0),
        one_bit(2, 7),
        ALPHABETS[-1],
        3,
    )

    result = solver(level, kind, limits).search

    assert result.status is SearchStatus.RESOURCE_LIMIT
    assert result.distance is None
    assert result.witness is None
    assert not result.optimality_certified


@pytest.mark.parametrize("allowed", ALPHABETS)
@pytest.mark.parametrize("length", [1, 2, 3])
@pytest.mark.parametrize("seed", [20270101, 20270102])
def test_multibit_differential_and_adaptive_bound(
    allowed: frozenset[Operator],
    length: int,
    seed: int,
) -> None:
    target = Configuration.from_hex("a53cc35a9966f00f")
    generated = generate_level(target, allowed, length, seed)
    level = generated.level

    reference = solve_bidirectional(level, LIMITS)
    assert reference.status is SearchStatus.OPTIMAL
    assert reference.distance is not None

    adaptive = select_heuristic(level, HeuristicKind.H08)
    bound = adaptive(level.initial, target)

    assert type(bound) is int
    assert 0 <= bound <= reference.distance
    assert adaptive(target, target) == 0
    assert bound == h05(level.initial, target)

    for move, neighbor in successors(level.initial):
        if move.operator not in allowed:
            continue

        neighbor_bound = adaptive(neighbor, target)

        assert type(neighbor_bound) is int
        assert neighbor_bound >= 0
        assert abs(bound - neighbor_bound) <= 1
        assert neighbor_bound == h05(neighbor, target)

    for solver in SOLVERS:
        result = solver(level, HeuristicKind.H08, LIMITS).search

        assert result.status is SearchStatus.OPTIMAL
        assert result.distance == reference.distance
        assert result.witness is not None
        assert verify_witness(level, result.witness)


@pytest.mark.parametrize("solver", SOLVERS)
@pytest.mark.parametrize("kind", KINDS)
def test_deterministic_search(
    solver: Solver,
    kind: HeuristicKind,
) -> None:
    level = ReconstructionLevel(
        one_bit(0, 0),
        one_bit(2, 7),
        ALPHABETS[-1],
        3,
    )

    first = solver(level, kind, LIMITS)
    second = solver(level, kind, LIMITS)

    assert first.search.status is SearchStatus.OPTIMAL
    assert first.search.status == second.search.status
    assert first.search.witness == second.search.witness
    assert first.search.expanded_states == second.search.expanded_states
    assert first.search.discovered_states == second.search.discovered_states
    assert first.generated_successors == second.generated_successors
    assert first.heuristic_evaluations == second.heuristic_evaluations
    assert first.peak_frontier == second.peak_frontier
