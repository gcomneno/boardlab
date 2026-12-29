# HYPERDOMINO — Symmetry

[English](SYMMETRY.md) | [Italiano](SYMMETRY.it.md)

Status: DESIGN_APPROVED.

## Objective

Reach any configuration satisfying an assigned
symmetry predicate within a move budget.

Available operators: R, F, S, T.

## Coordinates

x: cell index, 0..7.
z: depth index, 0..7.

## Geometric transformations

Vertical mirror: (x,z) -> (x,7-z).
Horizontal mirror: (x,z) -> (7-x,z).
Central symmetry: (x,z) -> (7-x,7-z).
Diagonal symmetry: (x,z) -> (z,x).
Quarter turn: (x,z) -> (7-z,x).

Double mirror requires both mirror predicates.
Full D4 requires invariance under the square's
complete geometric symmetry group.

These transformations define goal predicates,
not additional playable operators.

## Goal set

Fix(H) contains configurations invariant under
every transformation in the assigned group H.

WIN: current configuration belongs to Fix(H).
LOSS: budget exhausted without satisfying the goal.

Evaluate victory before budget exhaustion.

## Reachability

Every position orbit must have a constant binary value.
Consequently the attainable weights are the subset sums
of the position-orbit cardinalities.

With the complete conservative alphabet, weight
compatibility guarantees unbounded reachability.
It does not guarantee reachability within a given budget.

## Exact combinatorial counts

The number of fixed configurations at weight w is
the coefficient of t^w in:

    product over position orbits O of (1 + t^|O|)

The following counts supersede earlier design estimates.

| Symmetry | Weight constraint | Configurations at weight 32 |
|---|---|---:|
| Vertical Mirror | Even | 601080390 |
| Horizontal Mirror | Even | 601080390 |
| Central Symmetry | Even | 601080390 |
| Double Mirror | Multiple of 4 | 12870 |
| Diagonal Symmetry | Any | 4965766470 |
| Quarter Turn | Multiple of 4 | 12870 |
| Full D4 | Multiple of 4 | 150 |

## Generation

Construct a compatible symmetric target.
Apply effective reversible scrambling moves.
Reject initially satisfied goals.
Retain and verify the inverse witness.

## Solver

Minimize distance to the goal set, not to an arbitrary
individual symmetric configuration.

Use symmetry violations and orbit defects as candidate
heuristic information.

## Difficulty

Qualify the proposed progression experimentally.
Geometric complexity does not establish game difficulty.

## Deferred extension

Antisymmetry: sigma(X) equals complement(X).
Requires even-length position cycles and weight 32.
Not part of the initial implementation.
