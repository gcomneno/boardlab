"""Independent mathematical qualification of HYPERDOMINO."""

import random
from collections import Counter
from dataclasses import FrozenInstanceError
from typing import Any

import pytest

from boardlab.games.hyperdomino import (
    Configuration,
    Move,
    Operator,
    Universe,
    apply_move,
    inverse_move,
    legal_moves,
    parameterized_moves,
    successors,
)


def oracle(
    cells: bytes,
    move: Move,
    depth_count: int = 8,
) -> bytes:
    """Independent positional implementation using binary strings."""
    rows = [list(f"{value:0{depth_count}b}") for value in cells]
    index = move.cell
    row = rows[index]

    match move.operator:
        case Operator.R_UP:
            rows[index] = row[1:] + row[:1]
        case Operator.R_DOWN:
            rows[index] = row[-1:] + row[:-1]
        case Operator.F:
            rows[index] = row[::-1]
        case Operator.S:
            rows[index], rows[index + 1] = rows[index + 1], rows[index]
        case Operator.T:
            depth = move.depth
            assert depth is not None
            rows[index][depth], rows[index + 1][depth] = (
                rows[index + 1][depth],
                rows[index][depth],
            )
        case Operator.C:
            rows[index] = ["1" if bit == "0" else "0" for bit in row]

    return bytes(int("".join(row), 2) for row in rows)


@pytest.mark.parametrize(
    "text",
    [
        "0000000000000000",
        "ffffffffffffffff",
        "0123456789abcdef",
        "8001020408102040",
        "aa55aa55aa55aa55",
        "0123456789ABCDEF",
    ],
)
def test_serialization(text: str) -> None:
    state = Configuration.from_hex(text)
    assert state.to_hex() == text.lower()
    assert state.to_bytes() == bytes.fromhex(text)
    assert Configuration.from_bytes(state.to_bytes()) == state
    assert len(state.to_bytes()) == 8
    assert hash(state) == hash(Configuration.from_hex(text))


@pytest.mark.parametrize(
    "text",
    ["", "00", "0" * 15, "0" * 17, "g" * 16, " " * 16, "0x" + "0" * 14],
)
def test_invalid_hex(text: str) -> None:
    with pytest.raises(ValueError):
        Configuration.from_hex(text)


@pytest.mark.parametrize("size", [0, 1, 7, 9, 16])
def test_invalid_configuration_size(size: int) -> None:
    with pytest.raises(ValueError):
        Configuration(bytes(size))


@pytest.mark.parametrize(
    "value",
    [bytearray(8), [0] * 8, (0,) * 8, "00000000", 8, None],
)
def test_invalid_configuration_type(value: Any) -> None:
    with pytest.raises(TypeError):
        Configuration(value)


def test_configuration_immutability() -> None:
    state = Configuration(bytes(8))
    runtime_state: Any = state
    with pytest.raises(FrozenInstanceError):
        runtime_state.cells = bytes([255] * 8)
    assert state.cells == bytes(8)


def test_bit_orientation_all_positions() -> None:
    for cell in range(8):
        for depth in range(8):
            cells = bytearray(8)
            cells[cell] = 2 ** (7 - depth)
            state = Configuration(bytes(cells))

            assert state.weight == 1
            assert state.parity == 1

            for c in range(8):
                for d in range(8):
                    assert state.bit(c, d) == int((c, d) == (cell, depth))


@pytest.mark.parametrize("cell,depth", [(-1, 0), (8, 0), (0, -1), (0, 8)])
def test_invalid_bit_position(cell: int, depth: int) -> None:
    with pytest.raises(ValueError):
        Configuration(bytes(8)).bit(cell, depth)


@pytest.mark.parametrize(
    "operator,cell,depth",
    [
        (Operator.R_UP, -1, None),
        (Operator.R_DOWN, 8, None),
        (Operator.F, 8, None),
        (Operator.C, -1, None),
        (Operator.S, 7, None),
        (Operator.T, 7, 0),
        (Operator.T, 0, -1),
        (Operator.T, 0, 8),
        (Operator.T, 0, None),
        (Operator.R_UP, 0, 0),
        (Operator.R_DOWN, 0, 0),
        (Operator.F, 0, 0),
        (Operator.S, 0, 0),
        (Operator.C, 0, 0),
    ],
)
def test_invalid_move_parameters(
    operator: Operator,
    cell: int,
    depth: int | None,
) -> None:
    with pytest.raises(ValueError):
        Move(operator, cell, depth)


@pytest.mark.parametrize("value", [True, False, 1.0, "1", None])
def test_invalid_cell_type(value: Any) -> None:
    with pytest.raises(TypeError):
        Move(Operator.R_UP, value)


@pytest.mark.parametrize("value", [True, False, 1.0, "1"])
def test_invalid_depth_type(value: Any) -> None:
    with pytest.raises(TypeError):
        Move(Operator.T, 0, value)


def test_invalid_operator() -> None:
    invalid: Any = "R_UP"
    with pytest.raises(TypeError):
        Move(invalid, 0)


def test_invalid_universe() -> None:
    invalid: Any = "extended"
    with pytest.raises(TypeError):
        parameterized_moves(invalid)


def test_parameterized_alphabets() -> None:
    conservative = parameterized_moves()
    extended = parameterized_moves(Universe.EXTENDED)

    assert len(conservative) == len(set(conservative)) == 87
    assert len(extended) == len(set(extended)) == 95

    expected = Counter(
        {
            Operator.R_UP: 8,
            Operator.R_DOWN: 8,
            Operator.F: 8,
            Operator.S: 7,
            Operator.T: 56,
        }
    )

    assert Counter(move.operator for move in conservative) == expected
    expected[Operator.C] = 8
    assert Counter(move.operator for move in extended) == expected
    assert extended[:87] == conservative
    assert parameterized_moves() == conservative
    assert parameterized_moves(Universe.EXTENDED) == extended

    assert {(move.cell, move.depth) for move in conservative if move.operator is Operator.T} == {
        (cell, depth) for cell in range(7) for depth in range(8)
    }

    assert {move.cell for move in conservative if move.operator is Operator.S} == set(range(7))


def test_conservative_complement_rejected() -> None:
    with pytest.raises(ValueError):
        apply_move(Configuration(bytes(8)), Move(Operator.C, 0))


@pytest.mark.parametrize("value", [0, 255])
def test_uniform_state_no_effect_actions(value: int) -> None:
    state = Configuration(bytes([value] * 8))

    assert legal_moves(state) == ()
    assert tuple(successors(state)) == ()

    for move in parameterized_moves():
        with pytest.raises(ValueError):
            apply_move(state, move)

    assert legal_moves(state, Universe.EXTENDED) == tuple(
        Move(Operator.C, cell) for cell in range(8)
    )


def test_distinct_actions_with_identical_successor() -> None:
    state = Configuration.from_hex("aa00000000000000")
    up = Move(Operator.R_UP, 0)
    down = Move(Operator.R_DOWN, 0)

    assert up != down
    assert up in legal_moves(state)
    assert down in legal_moves(state)
    assert apply_move(state, up) == apply_move(state, down)

    transitions = dict(successors(state))
    assert up in transitions
    assert down in transitions
    assert transitions[up] == transitions[down]


@pytest.mark.parametrize(
    "operator",
    [Operator.R_UP, Operator.R_DOWN, Operator.F, Operator.C],
)
def test_exhaustive_single_cell_semantics(operator: Operator) -> None:
    universe = Universe.EXTENDED

    for value in range(256):
        state = Configuration(bytes([value, 1, 2, 4, 8, 16, 32, 64]))
        move = Move(operator, 0)
        expected = oracle(state.cells, move)

        if expected == state.cells:
            with pytest.raises(ValueError):
                apply_move(state, move, universe)
        else:
            result = apply_move(state, move, universe)
            assert result.cells == expected
            assert result is not state
            assert apply_move(result, inverse_move(move), universe) == state
            assert result.parity == state.parity

            if operator is not Operator.C:
                assert result.weight == state.weight


def test_adjacent_exchange_boundaries() -> None:
    for left_cell in range(7):
        for depth in range(8):
            cells = bytearray(8)
            cells[left_cell] = 2 ** (7 - depth)
            state = Configuration(bytes(cells))

            for move in (
                Move(Operator.S, left_cell),
                Move(Operator.T, left_cell, depth),
            ):
                result = apply_move(state, move)
                assert result.cells == oracle(state.cells, move)
                assert result.bit(left_cell, depth) == 0
                assert result.bit(left_cell + 1, depth) == 1
                assert apply_move(result, inverse_move(move)) == state


def test_rotations_wrap_within_cell() -> None:
    state = Configuration.from_hex("8000000000000001")
    assert apply_move(state, Move(Operator.R_UP, 0)).to_hex() == ("0100000000000001")
    assert apply_move(state, Move(Operator.R_DOWN, 7)).to_hex() == ("8000000000000080")


@pytest.mark.parametrize("universe", list(Universe))
def test_seeded_differential_transitions(universe: Universe) -> None:
    rng = random.Random(20261229)

    fixtures = [
        bytes(8),
        bytes([255] * 8),
        bytes([170, 85] * 4),
        bytes(range(8)),
        bytes([128, 64, 32, 16, 8, 4, 2, 1]),
    ]
    fixtures.extend(bytes(rng.randrange(256) for _ in range(8)) for _ in range(128))

    alphabet = parameterized_moves(universe)

    for original in fixtures:
        state = Configuration(original)
        expected_transitions = []

        for move in alphabet:
            expected = oracle(original, move)

            if expected == original:
                with pytest.raises(ValueError):
                    apply_move(state, move, universe)
                continue

            result = apply_move(state, move, universe)

            assert result.cells == expected
            assert result is not state
            assert result.parity == state.parity
            assert apply_move(result, inverse_move(move), universe) == state
            assert inverse_move(inverse_move(move)) == move

            if universe is Universe.CONSERVATIVE:
                assert result.weight == state.weight

            expected_transitions.append((move, Configuration(expected)))

        assert tuple(successors(state, universe)) == tuple(expected_transitions)
        assert legal_moves(state, universe) == tuple(move for move, _ in expected_transitions)
        assert state.cells == original
