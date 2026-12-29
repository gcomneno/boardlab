# HYPERDOMINO — Solver Model

[English](SOLVER-MODEL.md) | [Italiano](SOLVER-MODEL.it.md)

Status: DESIGN_APPROVED.
Implementation and experimental qualification pending.

## Graph model

Implicit undirected configuration graph.
Every effective legal transformation has unit cost.
Every transformation has an inverse.

Maximum parameterized branching:

- Conservative alphabet: 87.
- Extended alphabet: 95.

Actual distinct successor counts depend on the state
and available operator subset.

Never materialize the complete 64-bit state space.

## Optimization objectives

Reconstruction:
Minimize distance to an exact target.

Symmetry:
Minimize distance to any state satisfying the goal.

Exploration:
Maximize cumulative discovery reward within budget.
Search state includes discovery history.

## Solver portfolio

| Algorithm | Role |
|---|---|
| BFS | Exact reference on tractable instances |
| Bidirectional BFS | Exact single-target search |
| A* | Heuristic shortest-path search |
| IDA* | Memory-conscious shortest-path search |
| Beam Search | Approximate search and hints |
| Scramble Inverse | Verified solution upper bound |

Exact algorithms require correct termination,
duplicate handling and applicable heuristic contracts.

Bidirectional search requires a sound frontier
termination condition. Symmetry goal-set initialization
may be prohibitively expensive.

## Reconstruction heuristics

### H01 — Hamming Lower Bound

H01(X,Y) = ceil(Hamming(X,Y) / 16).

A conservative move changes at most 16 positions.
The bound is admissible under unit move costs.

### H02 — Column Population Bound

Project each state onto eight cell populations.

R and F preserve the population vector.
S exchanges adjacent populations.
T transfers one unit between adjacent populations.

Candidate abstraction:
Compute shortest-path distances in the projected graph.

Elementary bound:
ceil(L1(population(X), population(Y)) / 16).

### H03 — Orbital Structure Bound

Classify individual bytes under the local dihedral
group D8, of order 16.

R and F preserve local orbit classes.
S preserves their multiset.
T may change two local orbit classes.

Elementary bound:
ceil(L1(orbit_histogram(X), orbit_histogram(Y)) / 4).

Do not automatically include complementation in the
conservative local equivalence relation.

### H04 — Pattern Database

Candidate abstractions:

- Cell populations.
- Local orbit classes.
- Selected binary positions.
- Aggregate structural distributions.

Every concrete transition must project to a transition
or path whose abstract cost does not exceed its cost.

Memory and construction costs require benchmarking.

### H05 — Composite Heuristic

Combine qualified admissible bounds using maximum.

Additive combinations require a separate proof,
such as a valid cost-partitioning argument.

## Symmetry heuristics

### H06 — Symmetry Violation Bound

For an assigned symmetry sigma:

V(X) = Hamming(X, sigma(X)).
H06(X) = ceil(V(X) / 32).

A conservative move changes at most 16 positions.
The violation measure changes by at most 32.

### H07 — Orbit Defect Bound

For each position orbit O, let w_O be its population.

D(X) = sum(min(w_O, |O| - w_O)).
H07(X) = ceil(D(X) / 16).

Candidate strengthening:
Require preservation of global Hamming weight
when computing the nearest invariant configuration.

## Exploration solver

History-dependent finite-budget reward optimization.

Candidate strategies:

- Random Walk.
- Greedy Novelty.
- Beam Search.
- Monte Carlo Tree Search.
- Quality-Diversity.
- Exhaustive reduced-instance search.

Structural equivalence must not be used to merge
search states unless preservation of transitions,
objectives and reward history is established.

## Solver result contract

Report:

- Search outcome and termination reason.
- Verified solution witness, when available.
- Lower and upper bounds, when available.
- Optimality certification status.
- Search effort and resource consumption.

Distinguish a proven absence of solutions from
budget exhaustion, timeout or resource limits.

A resource-limited search returning no solution
does not establish mathematical impossibility.

Hints must identify whether they are certified,
heuristic or derived from a known witness.

## Architecture

Keep solvers independent of the UI and Rules Engine.
Consume legal transitions through the rules contract.
Reuse BoardLands Strategy where applicable.

## Qualification

H01-H07 require implementation-level validation.
Abstract heuristics require admissibility verification.
EXP001-EXP005 provide the principal qualification path.
Exploration strategies are qualified in EXP007-EXP012.
