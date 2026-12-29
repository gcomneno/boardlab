"""Qualification of candidate symmetry lower bounds."""

from random import Random

import pytest

from boardlab.games.hyperdomino import (
    Configuration,
    successors,
)
from boardlab.games.hyperdomino_geometry import (
    SymmetryGoal,
    satisfies_goal,
)
from boardlab.games.hyperdomino_reconstruction import (
    CONSERVATIVE_OPERATORS,
)
from boardlab.games.hyperdomino_solver import (
    SearchLimits,
    SearchStatus,
)
from boardlab.games.hyperdomino_symmetry_generator import (
    generate_symmetry_level,
)
from boardlab.games.hyperdomino_symmetry_heuristics import (
    h06,
    h07,
    h_symmetry,
)
from boardlab.games.hyperdomino_symmetry_solver import (
    solve_symmetry_bfs,
)

HEURISTICS = (h06, h07, h_symmetry)


@pytest.mark.parametrize("goal", list(SymmetryGoal))
def test_random_population_and_consistency(
    goal: SymmetryGoal,
) -> None:
    rng = Random(20270101)

    configurations = [
        Configuration(bytes(8)),
        Configuration(bytes([255] * 8)),
    ]

    configurations.extend(Configuration(rng.getrandbits(64).to_bytes(8, "big")) for _ in range(128))

    for configuration in configurations:
        first = h06(configuration, goal)
        second = h07(configuration, goal)
        composite = h_symmetry(configuration, goal)

        assert 0 <= first <= second <= 2
        assert composite == second

        satisfied = satisfies_goal(configuration, goal)

        assert (first == 0) == satisfied
        assert (second == 0) == satisfied

        for _, successor in successors(configuration):
            for heuristic in HEURISTICS:
                a = heuristic(configuration, goal)
                b = heuristic(successor, goal)

                assert type(a) is int
                assert type(b) is int
                assert abs(a - b) <= 1


@pytest.mark.parametrize("goal", list(SymmetryGoal))
@pytest.mark.parametrize("weight", [8, 32, 56])
@pytest.mark.parametrize("length", [1, 2])
@pytest.mark.parametrize("seed", [20270101, 20270102])
def test_certified_admissibility(
    goal: SymmetryGoal,
    weight: int,
    length: int,
    seed: int,
) -> None:
    generated = generate_symmetry_level(
        goal,
        weight,
        CONSERVATIVE_OPERATORS,
        length,
        seed,
    )

    result = solve_symmetry_bfs(
        generated.level,
        SearchLimits(max_seconds=2.0),
    )

    assert result.status is SearchStatus.OPTIMAL
    assert result.distance is not None

    for heuristic in HEURISTICS:
        assert heuristic(generated.construction_target, goal) == 0

        estimate = heuristic(generated.level.initial, goal)

        assert 1 <= estimate <= result.distance
        assert estimate <= generated.upper_bound
