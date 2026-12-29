"""Consistent elementary bounds for conservative reconstruction.

These bounds assume effective unit-cost conservative moves.
They do not estimate human-perceived difficulty.
"""

from collections import Counter
from collections.abc import Callable

from boardlab.games.hyperdomino import Configuration

type Heuristic = Callable[[Configuration, Configuration], int]


def _rotate_byte(value: int) -> int:
    return ((value << 1) & 0xFF) | (value >> 7)


def _reflect_byte(value: int) -> int:
    result = 0
    for _ in range(8):
        result = (result << 1) | (value & 1)
        value >>= 1
    return result


def _canonical_byte(value: int) -> int:
    """Minimum representative under local D8, without complement."""
    reflected = _reflect_byte(value)
    candidates: list[int] = []

    for _ in range(8):
        candidates.extend((value, reflected))
        value = _rotate_byte(value)
        reflected = _rotate_byte(reflected)

    return min(candidates)


_ORBIT_TABLE = tuple(_canonical_byte(value) for value in range(256))


def canonical_local_orbit(value: int) -> int:
    """Return the canonical representative of an unsigned byte."""
    if type(value) is not int:
        raise TypeError("Orbit input must be an integer")
    if not 0 <= value <= 255:
        raise ValueError("Orbit input must be an unsigned byte")
    return _ORBIT_TABLE[value]


def h00(current: Configuration, target: Configuration) -> int:
    """Zero heuristic: uninformed exact-search baseline."""
    return 0


def h01(current: Configuration, target: Configuration) -> int:
    """Hamming lower bound: at most 16 changed bits per move."""
    distance = sum(
        (left ^ right).bit_count() for left, right in zip(current.cells, target.cells, strict=True)
    )
    return (distance + 15) // 16


def h02(current: Configuration, target: Configuration) -> int:
    """Cell-population L1 lower bound."""
    distance = sum(
        abs(left.bit_count() - right.bit_count())
        for left, right in zip(current.cells, target.cells, strict=True)
    )
    return (distance + 15) // 16


def h03(current: Configuration, target: Configuration) -> int:
    """Local dihedral orbit-histogram L1 lower bound."""
    left = Counter(_ORBIT_TABLE[value] for value in current.cells)
    right = Counter(_ORBIT_TABLE[value] for value in target.cells)

    distance = sum(abs(left[key] - right[key]) for key in left.keys() | right.keys())
    return (distance + 3) // 4


def h05(current: Configuration, target: Configuration) -> int:
    """Maximum of the elementary consistent lower bounds."""
    return max(
        h01(current, target),
        h02(current, target),
        h03(current, target),
    )
