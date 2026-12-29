# HYPERDOMINO — Difficulty Model

[English](DIFFICULTY-MODEL.md) | [Italiano](DIFFICULTY-MODEL.it.md)

Status: DESIGN_APPROVED.
Numerical calibration pending.

## Principle

Optimal solution length and human-perceived difficulty
are distinct quantities.

Scramble length is not an optimality certificate.
Computational search effort is not a direct measure
of human cognitive effort.

## Difficulty fingerprint

| Metric | Meaning |
|---|---|
| OPT | Certified minimum solution length |
| SEARCH | Computational search effort |
| BRANCH | Distinct successor branching |
| DECEPTION | Apparently promising but misleading moves |
| DIVERSITY | Operator-family diversity in solutions |

SEARCH depends on solver, heuristic, configuration
and resource policy. Record these with measurements.

DECEPTION and DIVERSITY require operational metric
definitions before quantitative comparison.

No aggregate difficulty score is currently approved.
Weights require empirical calibration.

## Level qualification

Track the following evidence independently:

GENERATED:
Generator provenance and parameters recorded.

SOLVABLE:
A solution witness has been verified.

BOUNDED:
Valid lower and upper solution-length bounds exist.

OPTIMAL_CERTIFIED:
Minimum solution length has been established.

PLAYTESTED:
Human gameplay evidence has been collected.

PLAYTESTED is independent of mathematical qualification.

For Exploration, use objective-specific reward bounds
and certificates rather than shortest-path claims.

## Candidate progression

Tutorial:
Restricted operators and guided objectives.

Beginner:
Small verified challenges.

Intermediate:
Multiple interacting transformations.

Advanced:
Complete mode-specific operator alphabet.

Expert:
Optimization under constrained budgets.

Master:
Certified optimal challenges.

Mode-specific progression is defined in the relevant
game-mode specification.

Difficulty labels remain provisional until qualified.

## Benchmark metrics

- Optimal distance or certified bounds.
- Expanded states.
- Generated successors.
- Duplicate states.
- Effective branching.
- Execution time.
- Peak memory.
- Heuristic tightness.
- Solution operator composition.

Record benchmark seeds, fixtures, solver configuration,
execution environment and resource limits.

## Human playtesting

Candidate observations:

- Completion rate.
- Completion time.
- Moves consumed.
- Excess moves above certified optimum.
- Hint usage.
- Restart frequency.
- Subjective difficulty.

Do not infer human difficulty solely from solver effort.

## Qualification

EXP005: generation and computational difficulty.
EXP006: computational versus human difficulty.
EXP010-EXP011: exploration strategies and scoring.

Difficulty thresholds and scoring calibration remain
unqualified until supported by experimental evidence.
