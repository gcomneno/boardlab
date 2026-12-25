# Tre Sigilli — Classic strategic oracle qualification

Mission: TS-M002-H
Date: 2026-12-25
Related issue: gcomneno/boardlab#167
Baseline: 55c5a32293b991bfe9e314fa525833f6c99c5b40
Oracle format: V1
Qualification scope: Classic 4x4 only.

## Attribution and independence

Ahmad reported the original strategic findings.
BoardLab independently reconstructed and verified them
using a native JavaScript implementation of the canonical
Python rules.

No external solver source code was downloaded or executed.
Reference results were used only for post-computation comparison.

## Canonical configuration

- Board: 4x4.
- Three seals per side.
- NORTH moves first.
- Six placement turns and up to twelve maneuver turns.
- Orthogonal movement and canonical territorial scoring.
- Early termination when the active player cannot move.
- Terminal utility: -1, 0, +1 from NORTH's perspective.

## Methodology

Two disjoint 16-bit occupancy masks and an explicit turn
identify each structural state.

All structural configurations are enumerated by turn.
The JavaScript rules kernel is compared exhaustively with
the pinned canonical Python implementation.

Backward induction evaluates every legal successor without
heuristic evaluation, pruning or symmetry reduction.

Minimax uses maximum utility for NORTH and minimum for SOUTH.
Terminal utility is determined by territorial scoring.

Uniform random play probabilities are computed by averaging
successor probability vectors over all legal moves.

Forward propagation from the empty board establishes
reachability without continuing terminal states.

A separate recurrence verifier checks every structural state.
It shares the previously qualified rules kernel.

## Exhaustive evidence

| Metric | Result |
|---|---:|
| Structural states | 2138617 |
| Reachable states | 2138569 |
| Unreachable structural states | 48 |
| Verified transitions | 12168496 |
| Structural terminal states | 160208 |
| Verified turn layers | 19/19 |
| Canonical discrepancies | 0 |
| Maximum probability recurrence error | 4.440892098500626e-16 |

All 160160 post-placement configurations are reachable.

## Strategic results

Initial minimax utility: 0.

All sixteen opening moves have minimax utility 0.

Under optimal continuation from post-placement configurations:

| Outcome | Configurations |
|---|---:|
| NORTH win | 28392 |
| Draw | 105532 |
| SOUTH win | 26236 |
| Total | 160160 |

Under independent uniform selection of legal moves:

| Outcome | Probability (%) |
|---|---:|
| NORTH win | 37.4987575467 |
| Draw | 25.1072185207 |
| SOUTH win | 37.3940239326 |

All originally reported reference results are reproduced
at their stated precision.

## Persistent oracle

The V1 format stores seven shared configuration indexes
and nineteen turn-specific layers containing minimax values,
Float64 probability vectors and reachability flags.

Encoding is explicitly little-endian.

- Payload files: 64.
- Payload bytes: 56470830.
- Manifest SHA256:
  26113a00014674509a8db4e2874625f0397d5ddd9a6a915fdc1ab91e39a69d03
- Minimax values compared after loading: 2138617.
- Probability values compared after loading: 6415851.
- Reachability flags compared after loading: 2138617.
- Position queries verified: 8383.
- Independently regenerated files: 65/65 byte-identical,
  including the manifest.

The loader requires no solver execution.

## Observed computational cost

| Operation | Seconds | Peak RSS KiB |
|---|---:|---:|
| Exhaustive canonical parity | 817.20 | Not measured |
| Retrograde solver | 3.90 | 146212 |
| Recurrence and reachability verification | 10.35 | 157624 |
| Oracle generation | 7.74 | 178512 |
| Loading and roundtrip verification | 8.00 | 238520 |
| Oracle regeneration | 8.36 | 179696 |

Standalone oracle loading within the verification run:
0.533 seconds.

Measurements are local observations, not performance guarantees.

## Reproduction

Run from the BoardLab repository root using the pinned
canonical Python source and the research modules.

```sh
LAB=research/tre-sigilli/classic-oracle
sha256sum -c "$LAB/SHA256SUMS"

node "$LAB/parity-export.mjs" full |
    PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$PWD/src" \
    python3 -u "$LAB/parity-check.py"

node "$LAB/verify.mjs"
```

For the parity pipeline, verify both process statuses,
all nineteen layer counts, total coverage and zero discrepancies.

Generate into a new, nonexistent directory:

```sh
TEMP_ROOT=$(mktemp -d)
node "$LAB/persist.mjs" "$TEMP_ROOT/oracle-v1"
diff -qr "$LAB/oracle-v1" "$TEMP_ROOT/oracle-v1"
```

Query through the exported loadOracle and inspectPosition
functions in oracle.mjs.

A position is identified by NORTH mask, SOUTH mask and
completed turn count. Inspect the reachable flag before
using a position as a playable challenge.

## Scientific limitations

- Exact minimax is established for this finite ruleset.
- Probabilities use deterministic Float64 arithmetic,
  not exact rational arithmetic or Monte Carlo simulation.
- Configuration frequencies are not probabilities of
  reaching those configurations during actual play.
- Optimal initial draw does not establish equal human
  winning chances or equal practical difficulty.
- Equal opening minimax values do not imply equivalent
  strategic complexity.
- No conclusions are established for 3x3, 5x5 or 6x6.
- No conclusions are established for alternative turn limits.
- Byte reproducibility was demonstrated in the same local
  environment, not across every supported platform.
- The oracle loader is qualified for trusted local research
  artifacts, not hostile or untrusted inputs.

## Qualification verdict

CANONICAL_PARITY=PASS
MINIMAX_RECURRENCE_GATE=PASS
PROBABILITY_RECURRENCE_GATE=PASS
REACHABILITY_GATE=PASS
REFERENCE_REPRODUCTION_GATE=PASS
ORACLE_REUSABILITY_GATE=PASS
BYTE_REPRODUCIBILITY_GATE=PASS

Scientific qualification: PASS.

Production integration: not performed.
Public communication: pending separate review.
Attribution review: pending human approval.

## Execution environment

```text
v20.20.2
Python 3.14.4
Linux x86_64
```
