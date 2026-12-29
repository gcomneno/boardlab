# HYPERDOMINO — Exploration

[English](EXPLORATION.md) | [Italiano](EXPLORATION.it.md)

Status: DESIGN_APPROVED.
Scientific techniques and scoring remain candidates.

## Objective

Discover mathematical properties and structural
classes within a finite move budget.

Available operators: R, F, S, T, C.
Global Hamming-weight parity is invariant.

## Session state

- Current configuration.
- Remaining move budget.
- Visited structural classes.
- Discovered properties.
- Awarded combinations and special discoveries.
- Cumulative score.

The session is history-dependent.

## Structural equivalence

Candidate group K = D4 x C2, order 16.

D4 acts geometrically on the square matrix.
C2 acts through global binary complementation.

The canonical representative is the minimum
serialized configuration over the complete orbit.

This equivalence is not assumed to preserve move-graph
adjacency or distances. Solver quotienting requires
separate mathematical qualification.

## Candidate structural descriptors

D01: Population.
D02: Cell population distribution.
D03: Local orbital diversity.
D04: Global symmetry predicates.
D05: Connected components.
D06: Vertical periodicity.
D07: Active/inactive boundary.
D08: Stabilizer cardinality.

Connectivity uses linear cell adjacency and cyclic depth.

Descriptors need not be invariant under K.
Orientation-dependent descriptors must not be cached
solely by canonical class without qualification.

## Initial candidate discovery catalogue

- Uniformity: equal population in every cell.
- Periodicity: a nonconstant cell of period 2 or 4.
- Mirror: vertical or horizontal global symmetry.
- Concentration: at least one fully active cell.
- Checkerboard: adjacent bytes 0xAA and 0x55.
- Fragmentation: at least one cell of weight one.

These are simplified prototype predicates.
Fragmentation is not yet a global connectivity metric.

## Candidate scoring

New exact state: 0.
New structural class: 1.
New property: 10.
New catalogued combination: 25.
New special certified discovery: 50.

Each reward may be acquired only once per mission.

Weights and novelty incentives require qualification
against random-walk and guided-strategy baselines.

The initial state's reward policy and competitive
completion thresholds must be frozen before release.

## Solver

Maximize cumulative discovery value within the budget.

Candidate algorithms:

- Random Walk.
- Greedy Novelty.
- Beam Search.
- Monte Carlo Tree Search.
- Quality-Diversity / MAP-Elites.
- Exhaustive search on reduced geometries.

The complete search state includes discovery history.

## Mission qualification

Any mandatory catalogue completion objective requires
a verified witness covering all required discoveries
within the assigned budget.

A score-maximization mission must not claim optimality
without an appropriate certificate.

## Scientific Sandbox

Non-competitive Exploration variant.
No move budget and no score.
Free experimentation with all five operator families.

## Deferred research

Full Structural Discovery Atlas and advanced
Quality-Diversity methods are non-blocking extensions.
