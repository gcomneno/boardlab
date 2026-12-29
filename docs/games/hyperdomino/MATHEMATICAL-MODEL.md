# HYPERDOMINO — Mathematical Model

[English](MATHEMATICAL-MODEL.md) | [Italiano](MATHEMATICAL-MODEL.it.md)

## State space

X belongs to {0,1}^(8 x 8).

Canonical representation: eight ordered bytes.
The unconstrained state space contains 2^64 states.

Cells form a linear path with seven adjacency edges.
Depth levels form an eight-position cycle.

## Conservative universe

Operators: R, F, S, T.

Invariant: global Hamming weight w(X).

### T01 — Conservative Reachability

Two configurations are mutually reachable if and only
if their global Hamming weights coincide.

Proof:
Local rotations allow arbitrary positions in adjacent
cells to be brought to the same depth.
Apply T and restore the rotations.
This realizes transpositions between arbitrary positions
in adjacent cells.

The resulting position-transposition graph is connected.
Edge transpositions of a connected graph generate the
full symmetric group on its vertices.

Therefore every permutation of the 64 positions is
realizable. Conversely all conservative operators
preserve Hamming weight.

Orbit cardinality at weight w: binomial(64,w).

At weight 32:
1832624140942590534 configurations.

## Extended universe

Operators: R, F, S, T, C.

Invariant: global Hamming-weight parity.

### T02 — Extended Reachability

Two configurations are mutually reachable if and only
if their Hamming weights have the same parity.

Proof:
T01 provides arbitrary position permutations.
Conjugating C by these permutations permits complementing
any eight-element subset of positions.

Two such subsets sharing seven positions produce a
composite transformation flipping exactly two positions.

Pairwise flips generate every even-weight difference.
Conversely all operators preserve global parity.

Each parity orbit contains 2^63 configurations:
9223372036854775808.

## Qualification status

T01 and T02: ANALYTICALLY_DERIVED.

The results assume the complete operator alphabet
of the corresponding universe, without a move budget.

Implementation qualification remains pending.
Reduced operator subsets require separate reachability
analysis.

Historical research references are not independently
requalified by these derivations.
