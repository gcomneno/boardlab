"""Analytical and differential qualification of reference solvers."""

from collections.abc import Callable
from typing import Any

import pytest

from boardlab.games import hyperdomino_solver as solver_module
from boardlab.games.hyperdomino import Configuration, Operator
from boardlab.games.hyperdomino_generator import (
    generate_level,
    verify_witness,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
    ReconstructionLevel,
)
from boardlab.games.hyperdomino_solver import (
    SearchLimits,
    SearchResult,
    SearchStatus,
    solve_bfs,
    solve_bidirectional,
)

ROTATIONS = frozenset((Operator.R_UP, Operator.R_DOWN))
GRID_ALPHABET = ROTATIONS | frozenset((Operator.S, Operator.T))
TARGET = Configuration.from_hex("a53cc35a9966f00f")
LIMITS = SearchLimits(
    max_states=100_000,
    max_expansions=20_000,
    max_seconds=5.0,
)

type Solver = Callable[
    [ReconstructionLevel, SearchLimits],
    SearchResult,
]

SOLVERS: tuple[Solver, ...] = (solve_bfs, solve_bidirectional)


def single_bit(cell: int, depth: int) -> Configuration:
    cells = bytearray(8)
    cells[cell] = 1 << (7 - depth)
    return Configuration(bytes(cells))


def assert_optimal(
    level: ReconstructionLevel,
    result: SearchResult,
    expected: int,
) -> None:
    assert result.status is SearchStatus.OPTIMAL
    assert result.optimality_certified
    assert result.distance == expected
    assert result.lower_bound == expected
    assert result.upper_bound == expected
    assert result.witness is not None
    assert len(result.witness) == expected
    assert verify_witness(level, result.witness)


def assert_inconclusive(result: SearchResult) -> None:
    assert result.status is SearchStatus.RESOURCE_LIMIT
    assert not result.optimality_certified
    assert result.distance is None
    assert result.witness is None


@pytest.mark.parametrize("source", range(64))
def test_exhaustive_single_bit_grid(source: int) -> None:
    source_cell, source_depth = divmod(source, 8)
    initial = single_bit(source_cell, source_depth)

    for destination in range(64):
        target_cell, target_depth = divmod(destination, 8)
        target = single_bit(target_cell, target_depth)

        vertical = abs(source_depth - target_depth)
        expected = abs(source_cell - target_cell) + min(vertical, 8 - vertical)

        level = ReconstructionLevel(
            initial,
            target,
            GRID_ALPHABET,
            expected,
        )

        for solve in SOLVERS:
            result = solve(level, LIMITS)
            assert_optimal(level, result, expected)


@pytest.mark.parametrize("source", [0, 7, 24, 31, 56, 63])
def test_grid_budget_boundary(source: int) -> None:
    source_cell, source_depth = divmod(source, 8)
    initial = single_bit(source_cell, source_depth)

    for destination in range(64):
        target_cell, target_depth = divmod(destination, 8)
        vertical = abs(source_depth - target_depth)
        expected = abs(source_cell - target_cell) + min(vertical, 8 - vertical)

        if expected == 0:
            continue

        level = ReconstructionLevel(
            initial,
            single_bit(target_cell, target_depth),
            GRID_ALPHABET,
            expected - 1,
        )

        for solve in SOLVERS:
            result = solve(level, LIMITS)

            assert result.status is SearchStatus.BUDGET_EXCEEDED
            assert result.lower_bound == expected
            assert result.upper_bound is None
            assert result.witness is None
            assert not result.optimality_certified


@pytest.mark.parametrize("solve", SOLVERS)
def test_reflection_shortcut(solve: Solver) -> None:
    # Depth 2 reflects to depth 5 in one move.
    # Rotation alone requires three moves.
    initial = single_bit(0, 2)
    target = single_bit(0, 5)

    rotations_only = ReconstructionLevel(initial, target, ROTATIONS, 8)
    with_reflection = ReconstructionLevel(
        initial,
        target,
        ROTATIONS | frozenset((Operator.F,)),
        8,
    )

    assert_optimal(rotations_only, solve(rotations_only, LIMITS), 3)
    assert_optimal(with_reflection, solve(with_reflection, LIMITS), 1)


@pytest.mark.parametrize(
    "alphabet",
    [
        ROTATIONS,
        ROTATIONS | frozenset((Operator.F,)),
        ROTATIONS | frozenset((Operator.F, Operator.S)),
        CONSERVATIVE_OPERATORS,
    ],
)
@pytest.mark.parametrize("seed", range(4))
@pytest.mark.parametrize("length", [1, 2, 3])
def test_multibit_differential(
    alphabet: frozenset[Operator],
    seed: int,
    length: int,
) -> None:
    generated = generate_level(TARGET, alphabet, length, seed)
    level = generated.level

    baseline = solve_bfs(level, LIMITS)
    candidate = solve_bidirectional(level, LIMITS)

    assert baseline.distance is not None
    assert 1 <= baseline.distance <= generated.upper_bound

    assert_optimal(level, baseline, baseline.distance)
    assert_optimal(level, candidate, baseline.distance)


@pytest.mark.parametrize("solve", SOLVERS)
def test_unreachable_restricted_component(solve: Solver) -> None:
    level = ReconstructionLevel(
        single_bit(0, 0),
        single_bit(1, 0),
        ROTATIONS,
        16,
    )

    result = solve(level, LIMITS)

    assert result.status is SearchStatus.UNREACHABLE
    assert result.witness is None
    assert result.distance is None
    assert not result.optimality_certified


@pytest.mark.parametrize("solve", SOLVERS)
def test_empty_alphabet(solve: Solver) -> None:
    level = ReconstructionLevel(
        single_bit(0, 0),
        single_bit(1, 0),
        frozenset(),
        8,
    )

    result = solve(level, LIMITS)

    assert result.status is SearchStatus.UNREACHABLE
    assert result.witness is None


@pytest.mark.parametrize("solve", SOLVERS)
def test_initial_goal_zero_budget(solve: Solver) -> None:
    level = ReconstructionLevel(TARGET, TARGET, frozenset(), 0)

    result = solve(
        level,
        SearchLimits(max_states=1, max_expansions=1),
    )

    assert_optimal(level, result, 0)
    assert result.expanded_states == 0


@pytest.mark.parametrize("solve", SOLVERS)
def test_zero_budget_unsolved(solve: Solver) -> None:
    level = ReconstructionLevel(
        single_bit(0, 0),
        single_bit(0, 1),
        ROTATIONS,
        0,
    )

    result = solve(level, LIMITS)

    assert result.status is SearchStatus.BUDGET_EXCEEDED
    assert result.lower_bound == 1
    assert result.expanded_states == 0


@pytest.mark.parametrize("solve", SOLVERS)
@pytest.mark.parametrize("cap", [1, 2, 3])
def test_state_resource_limit(solve: Solver, cap: int) -> None:
    level = ReconstructionLevel(
        single_bit(0, 0),
        single_bit(7, 4),
        GRID_ALPHABET,
        16,
    )

    result = solve(level, SearchLimits(max_states=cap))

    assert_inconclusive(result)
    assert result.reason == "state_limit"
    assert result.discovered_states <= cap


@pytest.mark.parametrize("solve", SOLVERS)
def test_expansion_resource_limit(solve: Solver) -> None:
    level = ReconstructionLevel(
        single_bit(0, 0),
        single_bit(7, 4),
        GRID_ALPHABET,
        16,
    )

    result = solve(
        level,
        SearchLimits(max_expansions=1),
    )

    assert_inconclusive(result)
    assert result.reason == "expansion_limit"
    assert result.expanded_states == 1


@pytest.mark.parametrize("solve", SOLVERS)
def test_deterministic_time_limit(
    solve: Solver,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    # Synthetic monotonic clock avoids timing-sensitive assertions.
    ticks = iter((0.0, 2.0, 2.0, 2.0))
    monkeypatch.setattr(solver_module, "monotonic", lambda: next(ticks))

    level = ReconstructionLevel(
        single_bit(0, 0),
        single_bit(7, 4),
        GRID_ALPHABET,
        16,
    )

    result = solve(level, SearchLimits(max_seconds=1.0))

    assert_inconclusive(result)
    assert result.reason == "time_limit"
    assert result.expanded_states == 0


@pytest.mark.parametrize("value", [0, -1])
def test_invalid_count_limits(value: int) -> None:
    with pytest.raises(ValueError):
        SearchLimits(max_states=value)

    with pytest.raises(ValueError):
        SearchLimits(max_expansions=value)


@pytest.mark.parametrize("value", [True, 1.5, "10", None])
def test_invalid_count_types(value: Any) -> None:
    with pytest.raises(TypeError):
        SearchLimits(max_states=value)

    with pytest.raises(TypeError):
        SearchLimits(max_expansions=value)


@pytest.mark.parametrize(
    "value",
    [0.0, -1.0, float("inf"), float("-inf"), float("nan")],
)
def test_invalid_time_limits(value: float) -> None:
    with pytest.raises(ValueError):
        SearchLimits(max_seconds=value)


@pytest.mark.parametrize("value", [True, "1", None])
def test_invalid_time_types(value: Any) -> None:
    with pytest.raises(TypeError):
        SearchLimits(max_seconds=value)
