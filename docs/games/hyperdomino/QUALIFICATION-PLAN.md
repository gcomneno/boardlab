# HYPERDOMINO — Qualification Plan

[English](QUALIFICATION-PLAN.md) | [Italiano](QUALIFICATION-PLAN.it.md)

Status: DESIGN_APPROVED.
Implementation qualification: NOT_STARTED.

## Q01 — Mathematical Core

Verify:

- Exactly eight bytes per configuration.
- Valid byte, cell and depth ranges.
- Canonical serialization round trips.
- Correct bit orientation.
- Every operator against independent expected results.
- Inverse transformations.
- Input immutability.
- Deterministic successor generation.
- Rejection of no-effect and invalid actions.
- Conservative Hamming-weight preservation.
- Extended parity preservation.
- Linear cell adjacency and cyclic depth.

Verify the 87 and 95 parameterized action counts.

Execute EXP001 on explicitly defined reduced models.

Reduced-instance evidence does not replace
full-size analytical reasoning or boundary tests.

## Q02 — Game Session

Verify:

- BoardLands Game and Match compatibility.
- Correct single-player outcomes.
- Legal operator restrictions.
- Unit move accounting.
- Victory on the last available move.
- Initial goal satisfaction.
- Budget exhaustion.
- Terminal move rejection.
- Training undo and history restoration.

Undo must restore the relevant complete session state,
not merely the visible configuration.

## Q03 — Level Generation

Verify:

- Deterministic seeded generation.
- Nontrivial published challenges.
- Legal scrambling sequences.
- Verified inverse witnesses.
- Witness compatibility with the actual move budget.
- Restricted-alphabet compatibility.

Never equate scramble length with optimal distance.

## Q04 — Solver Correctness

Verify:

- Exact-distance agreement on tractable fixtures.
- Sound bidirectional search termination.
- Admissibility of exact-search heuristics.
- Correct duplicate-state handling.
- Valid lower and upper bounds.
- Replay of every reported solution witness.
- Explicit resource-limit termination.
- Correct optimality certificates.

Timeout is not proof of impossibility.

## Q05 — Symmetry

Verify:

- Geometric coordinate transformations.
- Position-orbit decomposition.
- Exact combinatorial counts.
- Goal predicates.
- Weight compatibility.
- Generated challenge witnesses.
- Goal-set terminal conditions.

Geometric symmetry does not automatically imply
move-graph automorphism.

## Q06 — Exploration

Verify:

- Extended parity preservation.
- Structural canonicalization invariance.
- Canonicalization idempotence.
- Correct exact-state property detection.
- Distinction between classes and properties.
- Complete discovery-history accounting.
- Prevention of repeated rewards.
- Deterministic score calculation.
- Mandatory mission solvability witnesses.
- Sandbox operation without score or budget.

Do not suppress property detection merely because
a structural equivalence class was visited previously.

Qualify competitive scoring before release.

## Q07 — Python / JavaScript Parity

Use shared language-independent fixtures.

Compare:

- Canonical state serialization.
- Legal parameterized moves.
- Successor configurations.
- Inverse operations.
- Invariants.
- Goal predicates.
- Session outcomes.
- Applicable discovery and reward semantics.

Avoid JavaScript Number for packed 64-bit state values.
Use exact byte-based representations or BigInt.

Every playable Web milestone requires parity for
the functionality included in that milestone.

## Q08 — Regression & Accessibility

Run applicable BoardLands regression suites.

Verify:

- Existing game behavior remains unchanged.
- Keyboard-operable interactions.
- Readable binary configurations.
- Non-colour-only state distinctions.
- Clear legal and illegal move feedback.
- Understandable objective and terminal feedback.
- Localization consistency.
- Responsive presentation.

## Q09 — Scientific Reproducibility

Preserve:

- Frozen protocols.
- Input fixtures and seeds.
- Software revisions.
- Execution environments.
- Raw results.
- Reproduction instructions.
- Negative and inconclusive outcomes.

Follow SCIENTIFIC-RESEARCH-PLAN.md and
SCIENTIFIC-HERITAGE.md.

## Q10 — Human Qualification

Collect gameplay evidence under documented conditions.

Assess:

- Completion rate.
- Completion time.
- Move efficiency.
- Hint usage.
- Perceived difficulty.
- Interaction and accessibility problems.

Do not publish empirically unsupported difficulty
or gameplay-quality claims.

## Gate matrix

| Mission | Required qualification |
|---|---|
| M001 | Complete and consistent canonical specification |
| M002 | Q01 and EXP001 |
| M003 | Q02, Q03, baseline Q04 and applicable Q07 |
| M004 | Q04, EXP002-EXP005 as applicable |
| M005 | Q05 and applicable Q02-Q04 |
| M006 | Q06 and applicable EXP007-EXP012 |
| M007 | Q07 and applicable Q08 |
| M008 | Applicable Q01-Q10 and EXP006 |

## Gate semantics

PASS:
All mandatory criteria supported by recorded evidence.

FAIL:
At least one mandatory criterion is contradicted.

BLOCKED:
Required evidence or prerequisites are missing.

NOT_APPLICABLE:
Criterion excluded with documented justification.

Optional research may be deferred with justification.
Mandatory correctness requirements cannot be waived
merely because qualification is expensive.

## Current status

Specification qualification: PASS.
Application qualification: not started.
Experimental qualification: not started.
Product release qualification: not started.
