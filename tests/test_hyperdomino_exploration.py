"""Consolidated structural and session qualification for Exploration."""

from random import Random

import pytest

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    Universe,
    successors,
)
from boardlab.games.hyperdomino_descriptors import describe
from boardlab.games.hyperdomino_exploration import (
    DiscoveryProperty as P,
)
from boardlab.games.hyperdomino_exploration import (
    canonical_configuration,
    cell_period,
    discover_properties,
    stabilizer_cardinality,
    structural_orbit,
)
from boardlab.games.hyperdomino_exploration_session import (
    ExplorationMission,
    ExplorationSession,
    ScientificSandbox,
    verify_exploration_witness,
)

EMPTY = Configuration(bytes(8))
FULL = Configuration(bytes([255] * 8))


def oracle_orbit(configuration: Configuration) -> set[str]:
    rows = tuple(f"{value:08b}" for value in configuration.to_bytes())
    images: set[str] = set()

    for _ in range(4):
        for matrix in (rows, tuple(row[::-1] for row in rows)):
            bits = "".join(matrix)
            images.add(bits)
            images.add(bits.translate(str.maketrans("01", "10")))

        rows = tuple("".join(column) for column in zip(*rows, strict=True))[::-1]

    return {f"{int(bits, 2):016x}" for bits in images}


@pytest.mark.parametrize("seed", range(64))
def test_structural_classification(seed: int) -> None:
    rng = Random(20270101 + seed)
    configuration = Configuration(rng.getrandbits(64).to_bytes(8, "big"))

    expected = oracle_orbit(configuration)
    actual = structural_orbit(configuration)
    canonical = canonical_configuration(configuration)

    assert {image.to_hex() for image in actual} == expected
    assert canonical.to_hex() == min(expected)
    assert canonical_configuration(canonical) == canonical
    assert len(actual) * stabilizer_cardinality(configuration) == 16

    for image in actual:
        assert canonical_configuration(image) == canonical
        assert image.parity == configuration.parity


@pytest.mark.parametrize("value", range(256))
def test_minimum_cell_period(value: int) -> None:
    expected = next(
        shift for shift in range(1, 9) if ((value << shift) | (value >> (8 - shift))) & 255 == value
    )

    assert cell_period(value) == expected


@pytest.mark.parametrize(
    ("hexadecimal", "components", "boundary"),
    [
        ("0000000000000000", 0, 0),
        ("ffffffffffffffff", 1, 0),
        ("8000000000000000", 1, 3),
        ("0080000000000000", 1, 4),
        ("8100000000000000", 1, 4),
        ("8000000000000080", 2, 6),
        ("8080000000000000", 1, 5),
        ("ff00000000000000", 1, 8),
        ("00ff000000000000", 1, 16),
        ("aa55aa55aa55aa55", 32, 120),
    ],
)
def test_descriptor_boundaries(
    hexadecimal: str,
    components: int,
    boundary: int,
) -> None:
    configuration = Configuration.from_hex(hexadecimal)
    result = describe(configuration)

    assert result.population == configuration.weight
    assert sum(result.cell_populations) == result.population
    assert result.active_components == components
    assert result.boundary == boundary
    assert result.stabilizer * len(structural_orbit(configuration)) == 16
    assert 1 <= result.local_orbital_diversity <= 8
    assert len(result.cell_periods) == 8
    assert describe(configuration) == result


@pytest.mark.parametrize(
    ("hexadecimal", "expected"),
    [
        ("0000000000000000", {P.UNIFORMITY, P.MIRROR}),
        ("ffffffffffffffff", {P.UNIFORMITY, P.MIRROR, P.CONCENTRATION}),
        ("8000000000000000", {P.FRAGMENTATION}),
        ("aa55000000000000", {P.PERIODICITY, P.CHECKERBOARD}),
        ("ff00000000000000", {P.CONCENTRATION, P.MIRROR}),
        ("aa00000000000055", {P.PERIODICITY}),
        ("aaaaaaaaaaaaaaaa", {P.UNIFORMITY, P.PERIODICITY, P.MIRROR}),
    ],
)
def test_exact_property_catalogue(
    hexadecimal: str,
    expected: set[P],
) -> None:
    assert discover_properties(Configuration.from_hex(hexadecimal)) == expected


def test_equivalence_is_not_property_equivalence() -> None:
    assert canonical_configuration(EMPTY) == canonical_configuration(FULL)
    assert P.CONCENTRATION not in discover_properties(EMPTY)
    assert P.CONCENTRATION in discover_properties(FULL)
    assert describe(EMPTY).population != describe(FULL).population


def test_discovery_in_previously_visited_class() -> None:
    initial = Configuration.from_hex("00ffffffffffffff")
    session = ExplorationSession(ExplorationMission(initial, 3))

    # Complementing the first cell produces FULL. This is a new
    # class, but undo and replay must restore all reward history.
    before = session.state
    after = session.play(Move(Operator.C, 0))

    assert after.configuration == FULL
    assert after.score > before.score
    assert session.undo() == before
    assert session.play(Move(Operator.C, 0)) == after

    # Start empty and complement all eight cells. FULL belongs
    # to the initial class, while its exact properties differ.
    session = ExplorationSession(ExplorationMission(EMPTY, 9))

    for cell in range(7):
        session.play(Move(Operator.C, cell))

    previous = session.state
    final = session.play(Move(Operator.C, 7))

    assert final.configuration == FULL
    assert final.visited_classes == previous.visited_classes
    assert P.CONCENTRATION in final.discovered_properties

    expected_reward = 10 * len(discover_properties(FULL) - previous.discovered_properties)

    assert final.score - previous.score == expected_reward


@pytest.mark.parametrize("seed", range(16))
def test_complete_history_accounting(seed: int) -> None:
    rng = Random(20270101 + seed)
    initial = Configuration(rng.getrandbits(64).to_bytes(8, "big"))

    combinations = frozenset(
        {
            frozenset({P.MIRROR, P.CONCENTRATION}),
            frozenset({P.PERIODICITY, P.FRAGMENTATION}),
        }
    )

    session = ExplorationSession(ExplorationMission(initial, 12, combinations=combinations))

    snapshots = [session.state]
    classes = set(session.state.visited_classes)
    properties = set(session.state.discovered_properties)
    awarded = set(session.state.awarded_combinations)
    score = 0

    for step in range(12):
        move = rng.choice(session.legal_moves())
        state = session.play(move)

        canonical = canonical_configuration(state.configuration)
        found = discover_properties(state.configuration)

        score += int(canonical not in classes)
        score += 10 * len(found - properties)

        classes.add(canonical)
        properties.update(found)

        earned = {combination for combination in combinations if combination <= properties}

        score += 25 * len(earned - awarded)
        awarded.update(earned)

        assert state.configuration.parity == initial.parity
        assert state.remaining_moves == 11 - step
        assert state.visited_classes == classes
        assert state.discovered_properties == properties
        assert state.awarded_combinations == awarded
        assert state.score == score

        snapshots.append(state)

    assert session.is_terminal
    assert not session.legal_moves()

    with pytest.raises(ValueError):
        session.play(Move(Operator.C, 0))

    for expected in reversed(snapshots[:-1]):
        assert session.undo() == expected

    assert not session.can_undo
    assert session.restart() == snapshots[0]


def test_mandatory_mission_witness() -> None:
    mission = ExplorationMission(EMPTY, 1, frozenset({P.CONCENTRATION}))
    move = Move(Operator.C, 0)

    assert verify_exploration_witness(mission, (move,))
    assert not verify_exploration_witness(mission, ())
    assert not verify_exploration_witness(mission, (move, move))

    session = ExplorationSession(mission)
    state = session.play(move)

    assert session.completed
    assert session.is_terminal
    assert state.remaining_moves == 0
    assert state.score == 11


def test_initial_completion_and_zero_budget() -> None:
    satisfied = ExplorationMission(EMPTY, 0, frozenset({P.UNIFORMITY}))

    assert verify_exploration_witness(satisfied, ())
    assert ExplorationSession(satisfied).completed

    unsatisfied = ExplorationMission(EMPTY, 0, frozenset({P.CONCENTRATION}))

    assert not verify_exploration_witness(unsatisfied, ())
    assert ExplorationSession(unsatisfied).is_terminal
    assert not ExplorationSession(unsatisfied).completed


def test_initial_combination_is_not_rewarded_twice() -> None:
    combination = frozenset({P.UNIFORMITY, P.MIRROR})
    session = ExplorationSession(
        ExplorationMission(EMPTY, 2, combinations=frozenset({combination}))
    )

    assert session.state.score == 0
    assert combination in session.state.awarded_combinations

    move = Move(Operator.C, 0)

    assert session.play(move).score == 11
    assert session.play(move).score == 11


def test_atomic_illegal_move() -> None:
    session = ExplorationSession(ExplorationMission(EMPTY, 3))
    before = session.state

    with pytest.raises(ValueError):
        session.play(Move(Operator.F, 0))

    assert session.state == before
    assert not session.history


def test_sandbox() -> None:
    sandbox = ScientificSandbox(EMPTY)
    move = Move(Operator.C, 0)

    for _ in range(256):
        sandbox.play(move)
        assert sandbox.configuration.parity == EMPTY.parity

    assert sandbox.configuration == EMPTY
    assert len(sandbox.history) == 256
    assert not hasattr(sandbox, "score")
    assert not hasattr(sandbox, "remaining_moves")
    assert sandbox.undo() != EMPTY
    assert sandbox.restart() == EMPTY
    assert not sandbox.history


@pytest.mark.parametrize("seed", range(16))
def test_extended_successor_parity(seed: int) -> None:
    rng = Random(seed)
    configuration = Configuration(rng.getrandbits(64).to_bytes(8, "big"))

    for _, successor in successors(configuration, Universe.EXTENDED):
        assert successor.parity == configuration.parity
