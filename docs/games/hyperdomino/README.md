# HYPERDOMINO

[English](README.md) | [Italiano](README.it.md)

Global Binary Reconfiguration Game.

- Ecosystem: BoardLands.
- Mission: HYPERDOMINO-M001.
- Specification version: 0.1.
- Primary platform: Web.
- Reference implementation: Python.
- Web implementation: JavaScript.
- Implementation status: IMPLEMENTED.
- Product qualification: PASS_WITH_LIMITATIONS.
- Publication status: PENDING.
- Specification freeze: FROZEN.

## Game modes

1. Reconstruction.
2. Symmetry.
3. Exploration.

## Canonical documentation

- GAME-DESIGN.md
- MATHEMATICAL-MODEL.md
- OPERATOR-CONTRACT.md
- RECONSTRUCTION.md
- SYMMETRY.md
- EXPLORATION.md
- SOLVER-MODEL.md
- DIFFICULTY-MODEL.md
- SCIENTIFIC-RESEARCH-PLAN.md
- SCIENTIFIC-HERITAGE.md
- IMPLEMENTATION-ROADMAP.md
- QUALIFICATION-PLAN.md

## Founding principle

You cannot simply change what you see.
You must reconfigure what you possess.

Scientific heritage must be preserved, including
negative and inconclusive experimental results.

## Current product status

The web release candidate includes all three game modes,
25 verified levels and an unrestricted scientific sandbox.

The permanent Domino display groups 64 independent bits
into 32 visual tiles. Numeric display is no longer offered.
The underlying mathematical representation is unchanged.

Select a tile half, then apply an available operator.
R rotates a column, F reverses its depth, S swaps adjacent
columns, T swaps adjacent bits at the selected depth,
and C complements a column in extended modes.

Press DOMINO! to confirm the objective explicitly.
An incorrect confirmation does not consume moves.
If the budget is exhausted, confirm the board or undo.
A confirmed victory completes the attempt.

The efficiency score is awarded only after confirmed victory.
It is the integer floor of 1000 multiplied by the remaining
budget plus one, divided by the original budget plus one
plus the number of undone moves.

Undo restores the move budget but reduces the final score.
Restart resets the attempt and its counters.
Exploration retains its separate scientific discovery accounting.
The unrestricted sandbox has no efficiency score.

Automated browser qualification passed for all 25 levels,
including explicit confirmation, scoring, undo and restart.
Keyboard navigation, simulated touch and responsive checks passed.
Human acceptance was reported as PASS.

Human difficulty calibration remains incomplete.
Competitive scoring is not qualified.
Historical negative research results remain valid.

## Specification freeze record

- Frozen version: 0.1.
- Freeze timestamp: 2026-12-29T05:33:43+00:00.
- Canonical documents: 13/13.
- Mission registry: 8/8.
- Experiment registry: 12/12.
- HYPERDOMINO-M001: COMPLETED.
- Specification qualification: PASS.
- Mathematical implementation: NOT_STARTED.
- Experimental qualification: NOT_STARTED.
- Historical research: NOT_REQUALIFIED.
- Next mission: HYPERDOMINO-M002.

This freeze establishes the approved design baseline.
It does not certify unimplemented functionality,
candidate research techniques or competitive scoring.
