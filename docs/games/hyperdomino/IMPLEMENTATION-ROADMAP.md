# HYPERDOMINO — Implementation Roadmap

[English](IMPLEMENTATION-ROADMAP.md) | [Italiano](IMPLEMENTATION-ROADMAP.it.md)

Status: DESIGN_APPROVED.

## Architecture

HYPERDOMINO is a native BoardLands game.

Python provides the reference implementation.
JavaScript provides the primary Web implementation.

Reuse existing BoardLands contracts:

- Game.
- Match.
- Outcome.
- Strategy, where applicable.

Keep the generic engine unchanged unless a proven
requirement justifies a separately approved extension.

Use Tre Sigilli as the Web interaction, localization
and guided-analysis reference.

Evaluate existing puzzle and CSP components only
where their contracts match actual requirements.

Use Arca di Darwin as a future desktop packaging
reference.

Android and Kotlin integration are deferred.

## Component boundaries

1. Mathematical Core.
2. Rules Engine.
3. Level Generator.
4. Solver.
5. Difficulty Evaluator.
6. Game Session.
7. Presentation and interaction layer.

Rules and mathematical semantics must remain
independent of rendering and solver strategies.

## Mission registry

### M001 — Foundations & Specification

Status: COMPLETED.

Deliverables:

- Mathematical model.
- Operator contract.
- Three game-mode specifications.
- Solver and difficulty models.
- Scientific heritage and research plan.
- Implementation and qualification plans.

Gate: SPECIFICATION_FREEZE_GATE.

### M002 — Mathematical Core Implementation

Implement:

- Immutable configuration representation.
- Canonical serialization.
- Six parameterized operator types.
- Operator validation and effective-move filtering.
- Hamming weight and parity invariants.
- Deterministic successor generation.

Qualify through unit tests and EXP001.

Gate: CORE_QUALIFICATION_GATE.

### M003 — Reconstruction Engine

Implement:

- BoardLands Game integration.
- Reconstruction sessions and terminal conditions.
- Restricted operator alphabets.
- Reversible level generation.
- Verified solvability witnesses.
- BFS and bidirectional BFS references.
- Training and undo semantics.

Produce an initial playable Web Reconstruction
vertical slice with applicable parity checks.

Gate: RECONSTRUCTION_QUALIFICATION_GATE.

### M004 — Solver & Difficulty

Implement and qualify:

- A* and IDA*.
- Applicable admissible heuristics.
- Search limits and result certificates.
- Difficulty fingerprints.
- Reproducible benchmarks.

Experiments: EXP002-EXP005.

Advanced pattern databases are conditional
on demonstrated benefit.

Gate: SOLVER_DIFFICULTY_QUALIFICATION_GATE.

### M005 — Symmetry Engine

Implement:

- Geometric transformations.
- Seven initial symmetry goals.
- Weight compatibility checks.
- Solvable challenge generation.
- Goal-set search.
- Symmetry-specific feedback.

Gate: SYMMETRY_QUALIFICATION_GATE.

### M006 — Exploration Engine

Implement:

- Extended operator alphabet.
- History-dependent sessions.
- Structural canonicalization.
- Discovery catalogue.
- Qualified structural descriptors.
- Reward accounting.
- Scientific Sandbox.

Experiments: EXP007-EXP012.

Freeze competitive scoring and initial-state reward
semantics before competitive release.

Advanced Quality-Diversity integration is optional.

Gate: EXPLORATION_QUALIFICATION_GATE.

### M007 — Web Integration

Consolidate:

- JavaScript mathematical and rules parity.
- Common board interaction.
- All three game modes.
- Localization.
- Accessible controls and feedback.
- Guided analysis.
- Solver worker integration where justified.

Do not postpone initial Web playability until M007.
Earlier vertical slices require their own parity checks.

Gate: WEB_INTEGRATION_GATE.

### M008 — Product Qualification

Complete:

- Regression testing.
- Cross-language parity qualification.
- Human playtesting.
- Accessibility verification.
- User documentation.
- Scientific evidence consolidation.
- Release preparation.

Experiment: EXP006.

Gate: PRODUCT_RELEASE_GATE.

## Release milestones

MVP 0.1:
Playable Reconstruction with verified levels.

MVP 0.2:
Playable Reconstruction and Symmetry.

Release 1.0:
All three modes, qualified discovery catalogue
and Scientific Sandbox.

Each release requires the applicable qualification
gates, regardless of mission numbering.

## Deferred extensions

- Desktop packaging.
- Android and Kotlin integration.
- Antisymmetry.
- Advanced pattern databases.
- Full Structural Discovery Atlas.
- Advanced Quality-Diversity integration.

Deferred extensions must not block a correctly
qualified minimum viable product.

## Change control

Specification changes after M001 require explicit
documentation and impact assessment.

Do not silently alter approved mathematical semantics.

Commit, push and release operations remain subject
to the applicable repository workflow.
