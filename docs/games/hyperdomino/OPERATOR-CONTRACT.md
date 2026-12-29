# HYPERDOMINO — Operator Contract

[English](OPERATOR-CONTRACT.md) | [Italiano](OPERATOR-CONTRACT.it.md)

## Representation

State: eight ordered bytes, each in range 0..255.

Cell indices: 0..7.
Depth indices: 0..7.

Depth 0 corresponds to the most significant bit.
Depth 7 corresponds to the least significant bit.

Canonical serialization: eight bytes in cell order.
Text representation: sixteen hexadecimal digits.

## Operators

| Operator | Parameters | Action | Inverse | Cost |
|---|---|---|---|---|
| R_UP | cell | Cyclic byte rotation left | R_DOWN | 1 |
| R_DOWN | cell | Cyclic byte rotation right | R_UP | 1 |
| F | cell | Reverse eight bits | F | 1 |
| S | left_cell | Exchange adjacent bytes | S | 1 |
| T | left_cell, depth | Exchange bits at equal depth | T | 1 |
| C | cell | XOR byte with 255 | C | 1 |

For S and T, left_cell must belong to 0..6.
There is no adjacency between cells 7 and 0.

## Parameterized action counts

R_UP: 8.
R_DOWN: 8.
F: 8.
S: 7.
T: 56.
C: 8.

Conservative universe: 87 actions.
Extended universe: 95 actions.

These are upper bounds before excluding no-effect
actions and deduplicating successor states.

Earlier design counts of 95 and 103 respectively
are superseded by this correction.

## Legal move contract

Reject invalid operators, invalid parameters,
operators unavailable in the current mode,
no-effect transformations and moves in terminal sessions.

Return an independent immutable successor.
Never mutate the input state.

Distinct legal actions may produce identical successors.
Search algorithms may deduplicate these successors
without changing the game rules.

## Invariants

R, F, S, T preserve global Hamming weight.
R, F, S, T, C preserve global Hamming-weight parity.
All operators are reversible.
