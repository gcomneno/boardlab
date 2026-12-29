# HYPERDOMINO — Scientific Research Plan

[English](SCIENTIFIC-RESEARCH-PLAN.md) | [Italiano](SCIENTIFIC-RESEARCH-PLAN.it.md)

Status: PROPOSED.
Experiments executed: 0/12.

## Research policy

Separate mathematical correctness, computational
efficiency and human gameplay quality.

Freeze experimental protocols before execution.
Preserve positive, negative and inconclusive results.
Do not promote candidate techniques without evidence.
Scientific extensions must not unnecessarily block
the minimum viable product.

## Experiment registry

### EXP001 — Exhaustive Mathematical Qualification

Mission: M002.

Enumerate tractable reduced geometries.
Verify operator semantics, inverse transformations,
invariants, reachable components and orbit cardinalities.

Compare observed components against applicable
analytical predictions.

Reduced geometries require explicit parameterization.
The extended parity theorem must not be generalized
automatically to arbitrary cell depths.

Acceptance: no unexplained mathematical discrepancy.

### EXP002 — Comparative Solver Benchmark

Mission: M004.

Compare BFS, bidirectional BFS, A* and IDA*
on identical reproducible instances.

Measure solution length, expanded states, generated
successors, execution time and peak memory.

Acceptance: agreement on certified optimal distances
for instances completed by exact comparators.

### EXP003 — Heuristic Qualification

Mission: M004.

Evaluate H01-H07 against exact distances on tractable
instances and applicable mathematical proofs.

Measure admissibility, tightness, evaluation cost
and reduction in search effort.

Acceptance: no admissibility violations for heuristics
promoted to exact-search use.

### EXP004 — Pattern Database Qualification

Mission: M004.

Compare population, orbital and positional abstractions
against elementary admissible heuristics.

Include database construction, storage and lookup costs.

Acceptance: demonstrated correctness and quantified
cost-benefit trade-offs.

Advanced databases remain non-blocking extensions.

### EXP005 — Level Generation and Difficulty

Mission: M004.

Evaluate reversible scrambling, witness verification,
optimal-distance distributions and difficulty fingerprints.

Measure duplicates, trivial instances, generation cost
and operator-family diversity.

Acceptance: every published challenge has a verified
witness compatible with its rules and budget.

### EXP006 — Human Difficulty Qualification

Mission: M008.

Compare computational difficulty indicators against
human gameplay observations.

Measure completion rate, completion time, move count,
hint usage and subjective difficulty.

Acceptance: difficulty labels supported by evidence,
with limitations explicitly documented.

### EXP007 — Structural Canonicalization

Mission: M006.

Qualify the candidate equivalence group D4 x C2.

Verify orbit membership, canonical representative
invariance, idempotence and equivalence discrimination.

Test separately whether transformations preserve
the move graph, distances and discovery objectives.

Acceptance: correct structural classification.
Solver quotienting requires additional qualification.

### EXP008 — Structural Descriptor Qualification

Mission: M006.

Evaluate D01-D08 for correctness, discrimination,
redundancy and computational cost.

Distinguish orientation-dependent descriptors from
invariants of the chosen equivalence group.

Acceptance: deterministic, documented descriptors
with verified mathematical semantics.

### EXP009 — Discovery Reachability

Mission: M006.

Verify catalogue predicates, compatibility with parity
and reachability within mission-specific budgets.

Acceptance: every mandatory discovery mission has
a verified complete witness.

### EXP010 — Exploration Strategy Benchmark

Mission: M006.

Compare Random Walk, Greedy Novelty, Beam Search
and candidate Monte Carlo Tree Search strategies.

Use identical initial states, move budgets and
documented computational resource policies.

Measure property coverage, structural diversity,
reward, runtime and memory.

Acceptance: quantified comparison against random
exploration, including unsuccessful strategies.

### EXP011 — Scoring Model Qualification

Mission: M006.

Evaluate novelty incentives, reward weights,
catalogued combinations and repeated-reward prevention.

Test whether random movement can exploit the score.
Compare property-guided and random strategies.

Acceptance: scoring rewards meaningful discovery
rather than movement volume alone.

### EXP012 — Quality-Diversity Qualification

Mission: M006.

Evaluate candidate MAP-Elites-inspired archives
against simpler exploration baselines.

Measure descriptor-space coverage, archive diversity,
quality, reproducibility and computational cost.

Acceptance: documented benefit or negative result.
Full Quality-Diversity integration is non-blocking.

## Common experimental contract

Each experiment must record:

- Hypothesis and scope.
- Frozen protocol and comparators.
- Input fixtures and random seeds.
- Resource limits and stopping conditions.
- Software revision and execution environment.
- Raw measurements and derived results.
- Reproducibility instructions.
- Limitations and final scientific disposition.

Resource-limited or inconclusive results must not
be represented as proofs of impossibility.

## Scientific dispositions

CANDIDATE_UNQUALIFIED:
Proposed technique without sufficient evidence.

QUALIFIED:
Evidence supports the explicitly stated claim.

REJECTED:
Evidence contradicts the stated hypothesis.

INCONCLUSIVE:
Available evidence does not establish a disposition.

DEFERRED:
Investigation postponed without scientific rejection.

## Product boundary

EXP001 and applicable correctness qualifications
are mandatory for their implementation milestones.

Advanced heuristic, scoring and archive techniques
may be rejected or deferred without blocking a
simpler correctly qualified product implementation.
