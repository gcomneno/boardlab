# HYPERDOMINO — Reconstruction

[English](RECONSTRUCTION.md) | [Italiano](RECONSTRUCTION.it.md)

Status: DESIGN_APPROVED.

## Objective

Reach an exact target configuration within a move budget.

## Session

- Initial configuration.
- Target configuration.
- Allowed operator subset of R, F, S, T.
- Move budget.
- Current configuration and consumed moves.
- Session status.

## Terminal conditions

WIN: current configuration equals target.
LOSS: budget exhausted without reaching target.

Evaluate victory before budget exhaustion.
Reject further moves in terminal sessions.

## Level generation

Start from a target configuration and apply a sequence
of effective reversible moves.

The inverse sequence provides a solvability witness
and an upper bound on the optimal solution length.

Reject trivial challenges.
Record the generator seed and operator subset.
Verify the witness against the actual game rules.
The scramble length is not an optimality certificate.

## Difficulty progression

Candidate progression:

- Tutorial: R.
- Beginner: R, F.
- Intermediate: R, F, S.
- Advanced: R, F, S, T.
- Expert: optimization challenges.
- Master: certified optimal challenges.

Difficulty labels require qualification.

## Solver

Shortest-path search on the configuration graph.
Use BFS and bidirectional BFS as initial references.
A*, IDA* and stronger heuristics follow in M004.
