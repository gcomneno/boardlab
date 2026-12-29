"""Immutable mathematical core for HYPERDOMINO."""

from collections.abc import Iterator
from dataclasses import dataclass
from enum import Enum
from string import hexdigits

CELL_COUNT = 8
DEPTH_COUNT = 8


class Operator(Enum):
    """Parameterized reversible transformations."""

    R_UP = "R_UP"
    R_DOWN = "R_DOWN"
    F = "F"
    S = "S"
    T = "T"
    C = "C"


class Universe(Enum):
    """Available mathematical operator alphabets."""

    CONSERVATIVE = "conservative"
    EXTENDED = "extended"


@dataclass(frozen=True, slots=True)
class Configuration:
    """Eight ordered bytes, with depth zero at the most significant bit."""

    cells: bytes

    def __post_init__(self) -> None:
        if type(self.cells) is not bytes:
            raise TypeError("Configuration requires immutable bytes")
        if len(self.cells) != CELL_COUNT:
            raise ValueError("Configuration requires exactly eight bytes")

    @classmethod
    def from_bytes(cls, data: bytes) -> "Configuration":
        return cls(data)

    @classmethod
    def from_hex(cls, text: str) -> "Configuration":
        if not isinstance(text, str):
            raise TypeError("Hexadecimal representation requires a string")
        if len(text) != 16 or any(char not in hexdigits for char in text):
            raise ValueError("Expected exactly sixteen hexadecimal digits")
        return cls(bytes.fromhex(text))

    def to_bytes(self) -> bytes:
        return self.cells

    def to_hex(self) -> str:
        return self.cells.hex()

    @property
    def weight(self) -> int:
        return sum(cell.bit_count() for cell in self.cells)

    @property
    def parity(self) -> int:
        return self.weight % 2

    def bit(self, cell: int, depth: int) -> int:
        _validate_index(cell, CELL_COUNT, "cell")
        _validate_index(depth, DEPTH_COUNT, "depth")
        return (self.cells[cell] >> (DEPTH_COUNT - 1 - depth)) & 1


def _validate_index(value: int, limit: int, name: str) -> None:
    if type(value) is not int:
        raise TypeError(f"{name} must be an integer")
    if not 0 <= value < limit:
        raise ValueError(f"{name} outside valid range")


@dataclass(frozen=True, slots=True)
class Move:
    """An operator and its parameters.

    For S and T, cell identifies the left member of an adjacent pair.
    Only T accepts a depth parameter.
    """

    operator: Operator
    cell: int
    depth: int | None = None

    def __post_init__(self) -> None:
        _validate_move(self, CELL_COUNT, DEPTH_COUNT)


def _validate_move(
    move: Move,
    cell_count: int,
    depth_count: int,
) -> None:
    if not isinstance(move.operator, Operator):
        raise TypeError("Unknown operator")

    adjacent = move.operator in (Operator.S, Operator.T)
    limit = cell_count - 1 if adjacent else cell_count
    _validate_index(move.cell, limit, "cell")

    if move.operator is Operator.T:
        if move.depth is None:
            raise ValueError("T requires a depth parameter")
        _validate_index(move.depth, depth_count, "depth")
    elif move.depth is not None:
        raise ValueError("Only T accepts a depth parameter")


def _validate_universe(universe: Universe) -> None:
    if not isinstance(universe, Universe):
        raise TypeError("Unknown universe")


def _parameterized_moves(
    cell_count: int,
    depth_count: int,
    universe: Universe,
) -> Iterator[Move]:
    """Enumerate actions for full-size and reduced geometries."""
    _validate_universe(universe)

    for operator in (Operator.R_UP, Operator.R_DOWN, Operator.F):
        for cell in range(cell_count):
            yield Move(operator, cell)

    for cell in range(cell_count - 1):
        yield Move(Operator.S, cell)

    for cell in range(cell_count - 1):
        for depth in range(depth_count):
            yield Move(Operator.T, cell, depth)

    if universe is Universe.EXTENDED:
        for cell in range(cell_count):
            yield Move(Operator.C, cell)


def parameterized_moves(
    universe: Universe = Universe.CONSERVATIVE,
) -> tuple[Move, ...]:
    """Return all parameterized actions before no-effect filtering."""
    return tuple(_parameterized_moves(CELL_COUNT, DEPTH_COUNT, universe))


def _transform(
    cells: bytes,
    move: Move,
    depth_count: int,
) -> bytes:
    """Shared transformation primitive for depths from one to eight.

    Reduced geometries use the low depth_count bits of each byte.
    This primitive may return an unchanged configuration.
    """
    if not 1 <= depth_count <= DEPTH_COUNT:
        raise ValueError("Unsupported depth count")

    _validate_move(move, len(cells), depth_count)

    mask = (1 << depth_count) - 1
    if any(cell > mask for cell in cells):
        raise ValueError("Cell outside geometry")

    result = bytearray(cells)
    index = move.cell
    value = cells[index]
    operator = move.operator

    if operator is Operator.R_UP:
        result[index] = ((value << 1) & mask) | (value >> (depth_count - 1))
    elif operator is Operator.R_DOWN:
        result[index] = (value >> 1) | ((value & 1) << (depth_count - 1))
    elif operator is Operator.F:
        reversed_value = 0
        for bit_index in range(depth_count):
            reversed_value = (reversed_value << 1) | ((value >> bit_index) & 1)
        result[index] = reversed_value
    elif operator is Operator.S:
        result[index], result[index + 1] = (
            result[index + 1],
            result[index],
        )
    elif operator is Operator.T:
        depth = move.depth
        if depth is None:
            raise ValueError("T requires depth")
        bit_mask = 1 << (depth_count - 1 - depth)
        if (result[index] ^ result[index + 1]) & bit_mask:
            result[index] ^= bit_mask
            result[index + 1] ^= bit_mask
    elif operator is Operator.C:
        result[index] ^= mask
    else:
        raise ValueError("Unsupported operator")

    return bytes(result)


def inverse_move(move: Move) -> Move:
    """Return the inverse parameterized action."""
    if move.operator is Operator.R_UP:
        return Move(Operator.R_DOWN, move.cell)
    if move.operator is Operator.R_DOWN:
        return Move(Operator.R_UP, move.cell)
    return move


def apply_move(
    configuration: Configuration,
    move: Move,
    universe: Universe = Universe.CONSERVATIVE,
) -> Configuration:
    """Apply a legal effective action without modifying the input."""
    _validate_universe(universe)

    if move.operator is Operator.C and universe is Universe.CONSERVATIVE:
        raise ValueError("Complement unavailable in conservative universe")

    transformed = _transform(configuration.cells, move, DEPTH_COUNT)

    if transformed == configuration.cells:
        raise ValueError("No-effect transformation")

    return Configuration(transformed)


def legal_moves(
    configuration: Configuration,
    universe: Universe = Universe.CONSERVATIVE,
) -> tuple[Move, ...]:
    """Return effective actions, preserving deterministic alphabet order."""
    return tuple(
        move
        for move in parameterized_moves(universe)
        if _transform(configuration.cells, move, DEPTH_COUNT) != configuration.cells
    )


def successors(
    configuration: Configuration,
    universe: Universe = Universe.CONSERVATIVE,
) -> Iterator[tuple[Move, Configuration]]:
    """Enumerate legal transitions without deduplicating actions."""
    for move in parameterized_moves(universe):
        transformed = _transform(configuration.cells, move, DEPTH_COUNT)
        if transformed != configuration.cells:
            yield move, Configuration(transformed)
