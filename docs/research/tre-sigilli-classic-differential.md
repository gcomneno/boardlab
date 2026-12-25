# Classic Tre Sigilli — Independent differential verification

[English](tre-sigilli-classic-differential.md) | [Italiano](tre-sigilli-classic-differential.it.md)

## Status

- Mission: TS-M003-E.
- Tracking issue: #167.
- Protocol: v1.0.
- External comparison: NOT_EXECUTED.
- External participation: VOLUNTARY.
- Financial commitment: NONE.

Ahmad reported the initial strategic findings.
BoardLab independently reconstructed and qualified its own solver.
Agreement with the reported aggregate results does not constitute
a completed position-by-position comparison between the two solvers.

## Canonical reference

- Classic 4x4, three seals per player.
- Six placement turns and twelve possible maneuver turns.
- NORTH moves first.
- Canonical Python baseline:
  `55c5a32293b991bfe9e314fa525833f6c99c5b40`.
- [Canonical rules](../games/tre-sigilli.md).
- [Scientific qualification](../../research/tre-sigilli/classic-oracle/qualification.md).

The canonical rules, rather than either solver, resolve disagreements.

## Position exchange

Exchange JSON records containing:

- `northMask`: unsigned 16-bit integer.
- `southMask`: unsigned 16-bit integer.
- `turn`: completed turns, from 0 through 18.
- `activePlayer`: NORTH or SOUTH for nonterminal positions,
  null for terminal positions.
- `utilityPerspective`: NORTH.

Cell indices are zero-based, row-major, from 0 through 15.
Bit i represents cell i. Occupancy masks must not overlap.
NORTH is the nominal side to move on even completed turns;
SOUTH on odd completed turns.

Structural validity and reachability are distinct properties.
Unreachable positions must be identified separately and excluded
from claims about actual play.

Example request:

```json
{
  "northMask": 0,
  "southMask": 0,
  "turn": 0,
  "activePlayer": "NORTH",
  "utilityPerspective": "NORTH"
}
```

## Response contract

For each position, independently report:

- Structural validity and reachability, when established.
- Terminal status.
- Territorial scores for NORTH and SOUTH.
- Complete legal move set.
- Terminal utility, or null for nonterminal positions.
- Exact minimax utility.
- Exact minimax utility of each legal successor.
- Complete optimal move set, when available.

Placement moves use `{"type":"place","cell":i}`.
Maneuver moves use
`{"type":"slide","origin":i,"destination":j}`.

Utilities are -1 for a SOUTH win, 0 for a draw,
and +1 for a NORTH win.
Territorial score differences are not minimax utilities.

Move sets are compared independently of enumeration order.
Different selected moves are equivalent when both preserve
the same optimal minimax outcome.

## Comparison campaign

1. Verify ruleset, coordinate mapping and utility perspective.
2. Compare the initial position and all sixteen first placements.
3. Compare representative placement and maneuver positions.
4. Include terminal ties, territorial wins and early blocking.
5. Include positions with multiple optimal alternatives.
6. Extend coverage to completed-placement configurations and
   additional reachable positions as resources permit.
7. Record exact coverage, exclusions and solver versions.

Early blocking ends the game but does not automatically imply defeat.
The terminal result is determined by territorial scoring.

Each participant computes results independently.
No implementation source code is exchanged, downloaded or executed.

## Discrepancy handling

For every disagreement, retain:

- Canonical position and ruleset identifier.
- Both independently produced responses.
- Solver versions and reproduction instructions.
- Classification: encoding, legality, scoring, terminal condition,
  minimax value, reachability or optimal-move equivalence.
- Minimal reproducible counterexample, when established.
- Resolution against the canonical rules.
- Independently verified correction and retest result.

A smaller counterexample must preserve the disputed behavior.
Neither solver is presumed authoritative.

Unresolved discrepancies prevent qualification of affected claims.
Previously frozen evidence must remain intact; corrections require
a separately documented qualification revision.

## Local reproduction

From the repository root, using the qualified Node.js environment:

```sh
LAB=research/tre-sigilli/classic-oracle
node "$LAB/differential.mjs" "$LAB/oracle-v1" 0 0 0
node "$LAB/differential.mjs" "$LAB/oracle-v1" 7 57344 18
```

Arguments are the oracle directory, NORTH mask, SOUTH mask and
completed turns. Numeric arguments use decimal notation.

The adapter produces the normalized JSON response described above.
Invalid structural inputs are rejected rather than evaluated.
It does not modify the frozen solver or oracle.

For a source-only checkout, regenerate the oracle according to the
[reproduction instructions](../../research/tre-sigilli/classic-oracle/README.md)
and pass the generated directory instead.

## Discrepancy register

No external position-level comparison has been executed.
No external discrepancies have been evaluated or resolved.

## Independence and publication

Participation is voluntary and is not a mandatory dependency
of BoardLab's independently qualified research.

No commission, expenditure or disclosure of private correspondence
is authorized by this protocol.

External comparison results require documented evidence and
separate review before public communication.
