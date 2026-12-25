# Tre Sigilli — Scientific qualification of Classic 4×4

[English](tre-sigilli-classic.md) | [Italiano](tre-sigilli-classic.it.md)

> Victory is built, not rolled.

- **Research date:** 25 December 2026
- **Research campaign:** TS-M002
- **Ruleset:** Classic v0.2
- **Status:** Computationally verified; not peer-reviewed.

## Abstract

Tre Sigilli is a deterministic, two-player, perfect-information
strategy game. Exhaustive computational analysis establishes
that its Classic 4×4 initial position has a draw as its
game-theoretic outcome.

All sixteen initial placements preserve that outcome under
optimal continuation.

## Attribution

Ahmad is credited with the initial discovery of the reported
strategic results. BoardLab independently reconstructed and
verified those results using a separately developed JavaScript
solver, without downloading or executing Ahmad's source code.

Agreement with the reported aggregate results does not constitute
a direct position-by-position comparison with Ahmad's solver.

## Scope and method

The analysis concerns exclusively the canonical Classic rules:
four-by-four board, three seals per participant, six placement
turns and up to twelve maneuver turns.

The reference Python model is pinned to commit
`55c5a32293b991bfe9e314fa525833f6c99c5b40`.

The independent solver uses exhaustive backward induction.
Terminal utility is +1 for a NORTH victory, 0 for a draw,
and -1 for a SOUTH victory. Utility is distinct from territorial
score. Immobilization does not imply automatic defeat.

Uniform random play is evaluated through probability propagation,
not Monte Carlo sampling.

## Results

| Measurement | Result |
|---|---:|
| Initial minimax value | 0 |
| Initial placements with value 0 | 16/16 |
| Structurally valid states | 2,138,617 |
| Reachable states | 2,138,569 |
| Unreachable structural states | 48 |
| Legal transitions verified | 12,168,496 |
| Canonical model discrepancies | 0 |

### Completed-placement configurations

All 160,160 distinct completed-placement configurations are
reachable. Their outcomes under optimal continuation are:

| Outcome | Configurations |
|---|---:|
| NORTH victory | 28,392 |
| Draw | 105,532 |
| SOUTH victory | 26,236 |
| Total | 160,160 |

### Uniform random legal play

Starting from the empty board, each participant independently
selects uniformly among the legal moves available at each turn.

| Outcome | Probability |
|---|---:|
| NORTH victory | 37.49876% |
| Draw | 25.10722% |
| SOUTH victory | 37.39402% |

Probabilities are calculated using Float64 arithmetic and
rounded here to five decimal places in percentage units.

The maximum observed probability recurrence error was
4.440892098500626e-16, below the verification tolerance of 1e-12.

## Interpretation

Neither participant can force a victory from the initial
position against an optimal opponent. Both can guarantee
at least a draw through optimal play.

All initial placements preserve the game-theoretic draw,
but subsequent decisions can change the attainable outcome.

The game is therefore solved with respect to win, draw and
loss under the specified finite ruleset.

## Limitations

- Configuration frequencies are not probabilities of actual matches.
- Equal opening values do not imply equal strategic difficulty.
- A game-theoretic draw does not establish equal human winning chances.
- Random-play probabilities do not measure human skill or heuristic AI.
- No conclusion is established for other board sizes or turn limits.
- Binary reproducibility was verified in the same local environment.
- Direct differential comparison with Ahmad remains voluntary and pending.

## Reproducibility

The authoritative technical report, implementation, verification
methods and integrity manifest are maintained in the
[Classic oracle laboratory](../../research/tre-sigilli/classic-oracle/qualification.md).

The reusable oracle supports exact outcome queries and identification
of all moves preserving the optimal attainable outcome.

The oracle is a research artifact, not a production AI integration.

## Conclusion

Classic Tre Sigilli has a verified game-theoretic draw from its
initial position. Its strategic decisions can be studied through
a reproducible exhaustive outcome oracle.

This provides a scientific foundation for future challenge modes,
graduated AI opponents and controlled board-size experiments.
