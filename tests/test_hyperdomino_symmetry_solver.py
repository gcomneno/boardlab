"""Independent bounded-distance qualification for structural goal search."""

from dataclasses import replace
from unittest.mock import patch

import pytest

from boardlab.games.hyperdomino import (
    Configuration,
    Operator,
    apply_move,
    successors,
)
from boardlab.games.hyperdomino_geometry import SymmetryGoal
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
)
from boardlab.games.hyperdomino_solver import (
    SearchLimits,
    SearchStatus,
)
from boardlab.games.hyperdomino_symmetry import SymmetryLevel
from boardlab.games.hyperdomino_symmetry_generator import (
    generate_symmetry_level,
    verify_symmetry_witness,
)
from boardlab.games.hyperdomino_symmetry_solver import (
    solve_symmetry_bfs,
)

ROTATIONS = frozenset({Operator.R_UP, Operator.R_DOWN})
VERTICAL = SymmetryGoal.VERTICAL_MIRROR
INITIAL = Configuration.from_hex("3000000000000000")

LIMITS = SearchLimits(
    max_states=100_000,
    max_expansions=20_000,
    max_seconds=2.0,
)


def oracle_goal(configuration: Configuration, goal: SymmetryGoal) -> bool:
    rows = tuple(f"{value:08b}" for value in configuration.to_bytes())
    vertical = tuple(row[::-1] for row in rows)
    horizontal = rows[::-1]
    central = tuple(row[::-1] for row in horizontal)
    diagonal = tuple("".join(col) for col in zip(*rows, strict=True))
    quarter = diagonal[::-1]

    match goal:
        case SymmetryGoal.VERTICAL_MIRROR:
            return rows == vertical
        case SymmetryGoal.HORIZONTAL_MIRROR:
            return rows == horizontal
        case SymmetryGoal.CENTRAL_SYMMETRY:
            return rows == central
        case SymmetryGoal.DOUBLE_MIRROR:
            return rows == vertical == horizontal
        case SymmetryGoal.DIAGONAL_SYMMETRY:
            return rows == diagonal
        case SymmetryGoal.QUARTER_TURN:
            return rows == quarter
        case SymmetryGoal.FULL_D4:
            return rows == quarter == vertical

    raise AssertionError("Unexpected symmetry goal")


def oracle_distance(level: SymmetryLevel) -> int | None:
    """Enumerate exact-depth reachable sets without predecessor pruning."""
    layer = {level.initial}

    for depth in range(level.budget + 1):
        if any(oracle_goal(state, level.goal) for state in layer):
            return depth

        if depth == level.budget:
            break

        layer = {
            successor
            for state in layer
            for move, successor in successors(state)
            if move.operator in level.allowed_operators
        }

    return None


@pytest.mark.parametrize("goal", list(SymmetryGoal))
@pytest.mark.parametrize("weight", [8, 32, 56])
@pytest.mark.parametrize("length", [1, 2])
@pytest.mark.parametrize("seed", [20270101, 20270102])
def test_independent_minimum_distance(
    goal: SymmetryGoal,
    weight: int,
    length: int,
    seed: int,
) -> None:
    generated = generate_symmetry_level(goal, weight, CONSERVATIVE_OPERATORS, length, seed)
    level = generated.level
    expected = oracle_distance(level)

    assert expected is not None
    assert 1 <= expected <= generated.upper_bound

    result = solve_symmetry_bfs(level, LIMITS)

    assert result.status is SearchStatus.OPTIMAL
    assert result.optimality_certified
    assert result.distance == expected
    assert result.lower_bound == result.upper_bound == expected
    assert result.witness is not None
    assert len(result.witness) == expected
    assert verify_symmetry_witness(level, result.witness)

    current = level.initial

    for move in result.witness:
        assert not oracle_goal(current, goal)
        assert move.operator in level.allowed_operators
        current = apply_move(current, move)
        assert current.weight == weight

    assert oracle_goal(current, goal)

    repeated = solve_symmetry_bfs(level, LIMITS)

    assert repeated.status is result.status
    assert repeated.witness == result.witness
    assert repeated.distance == result.distance
    assert repeated.expanded_states == result.expanded_states
    assert repeated.discovered_states == result.discovered_states

    insufficient = replace(level, budget=expected - 1)

    assert oracle_distance(insufficient) is None

    negative = solve_symmetry_bfs(insufficient, LIMITS)

    assert negative.status is SearchStatus.BUDGET_EXCEEDED
    assert negative.lower_bound == expected
    assert negative.upper_bound is None
    assert negative.witness is None
    assert negative.distance is None
    assert not negative.optimality_certified


@pytest.mark.parametrize("goal", list(SymmetryGoal))
@pytest.mark.parametrize("budget", [0, 3])
def test_initial_goal(goal: SymmetryGoal, budget: int) -> None:
    level = SymmetryLevel(Configuration(bytes(8)), goal, frozenset(), budget)

    result = solve_symmetry_bfs(level, LIMITS)

    assert oracle_distance(level) == 0
    assert result.status is SearchStatus.OPTIMAL
    assert result.distance == 0
    assert result.lower_bound == result.upper_bound == 0
    assert result.witness == ()
    assert result.expanded_states == 0
    assert result.discovered_states == 1


@pytest.mark.parametrize(
    "alphabet",
    [
        frozenset(),
        frozenset({Operator.F}),
        frozenset({Operator.S}),
    ],
)
def test_exhausted_restricted_component(
    alphabet: frozenset[Operator],
) -> None:
    # Reflection and whole-cell exchange cannot repair this
    # configuration's vertical asymmetry.
    level = SymmetryLevel(INITIAL, VERTICAL, alphabet, 16)

    result = solve_symmetry_bfs(level, LIMITS)

    assert result.status is SearchStatus.UNREACHABLE
    assert result.reason == "reachable_component_exhausted"
    assert result.witness is None
    assert result.distance is None
    assert result.lower_bound is None
    assert result.upper_bound is None
    assert not result.optimality_certified


@pytest.mark.parametrize("budget", [0, 1, 2])
def test_rotation_only_distance(budget: int) -> None:
    level = SymmetryLevel(INITIAL, VERTICAL, ROTATIONS, budget)
    expected = oracle_distance(level)
    result = solve_symmetry_bfs(level, LIMITS)

    if expected is None:
        assert result.status is SearchStatus.BUDGET_EXCEEDED
        assert result.lower_bound == budget + 1
    else:
        assert result.status is SearchStatus.OPTIMAL
        assert result.distance == expected


def assert_resource_result(
    level: SymmetryLevel,
    limits: SearchLimits,
    reason: str,
) -> None:
    result = solve_symmetry_bfs(level, limits)

    assert result.status is SearchStatus.RESOURCE_LIMIT
    assert result.reason == reason
    assert result.witness is None
    assert result.distance is None
    assert result.lower_bound is None
    assert result.upper_bound is None
    assert not result.optimality_certified
    assert result.discovered_states <= limits.max_states
    assert result.expanded_states <= limits.max_expansions


def test_state_limit() -> None:
    level = SymmetryLevel(INITIAL, VERTICAL, ROTATIONS, 3)

    assert_resource_result(level, SearchLimits(max_states=1), "state_limit")


def test_expansion_limit() -> None:
    level = SymmetryLevel(INITIAL, VERTICAL, frozenset({Operator.S}), 3)

    assert_resource_result(level, SearchLimits(max_expansions=1), "expansion_limit")


def test_time_limit_without_timing_flakiness() -> None:
    level = SymmetryLevel(INITIAL, VERTICAL, ROTATIONS, 3)

    # Inject a deterministic clock; do not rely on scheduler timing.
    with patch(
        "boardlab.games.hyperdomino_symmetry_solver.monotonic",
        side_effect=[0.0, 1.0, 1.0],
    ):
        assert_resource_result(level, SearchLimits(max_seconds=0.5), "time_limit")


def test_resource_limit_does_not_override_initial_goal() -> None:
    level = SymmetryLevel(Configuration(bytes(8)), VERTICAL, ROTATIONS, 0)

    result = solve_symmetry_bfs(
        level,
        SearchLimits(
            max_states=1,
            max_expansions=1,
            max_seconds=1e-12,
        ),
    )

    assert result.status is SearchStatus.OPTIMAL
    assert result.distance == 0
