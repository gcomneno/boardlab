# HYPERDOMINO — Game Design

[English](GAME-DESIGN.md) | [Italiano](GAME-DESIGN.it.md)

## Status

DESIGN_APPROVED — implementation not started.

## Product identity

Single-player, deterministic, complete-information
global binary reconfiguration game.

Eight physical cells contain eight binary depth levels
each, forming one interacting 64-bit system.

## Reconstruction

Reach an exact target configuration within a move budget.
Available operator families: R, F, S, T.

## Symmetry

Reach any configuration satisfying an assigned
mathematical symmetry predicate within a move budget.
Available operator families: R, F, S, T.

## Exploration

Discover structural classes, mathematical properties
and catalogued combinations within a move budget.
Available operator families: R, F, S, T, C.

The game state includes discovery history.

Scientific Sandbox is a non-competitive Exploration
variant without budget or score.

## Common rules

- Every effective transformation costs one move.
- No-effect transformations are illegal.
- Terminal sessions reject further moves.
- No randomness during gameplay.
- Undo is available in training sessions.
- Generated challenges require verified solvability.
- Optimality claims require explicit certification.

## User experience

Use a common board and operator interface.
Provide mode-specific objectives and feedback.
Keep all 64 positions readable.
Do not rely exclusively on colour.
Support move previews where practical.
Support internationalization and guided analysis.

## Product scope

MVP 0.1: Reconstruction.
MVP 0.2: Reconstruction and Symmetry.
Release 1.0: all three modes and Scientific Sandbox.

Desktop, Android, antisymmetry, advanced pattern
databases and full Quality-Diversity atlas are deferred
or non-blocking extensions.
