# Tre Sigilli — measurable opponent profiles

[English](difficulty.md) | [Italiano](difficulty.it.md)

Issue #169. Existing Strategy Lab algorithms and their independent worker
state remain available. These presets apply to the computer/Terracotta;
the North strategy is separately selectable in computer-vs-computer mode.
Changes take effect on New game. Manually changing the algorithm or its
parameters returns to Custom configuration.

## Profiles

| Level | Behavioral and computational contract |
|---|---|
| Explorer | Uniform legal random move, fixed default seed 42. The seeded sequence is local to the opponent. |
| Tactical | Alpha-beta, depth 1, immediate territorial evaluation with terminal outcomes prioritized. |
| Strategic | Alpha-beta, depth 4, same evaluation and a larger bounded search. |
| Perfect Classic | Exact ternary outcome lookup, first row-major legal move preserving optimal outcome; no search depth or random seed. Classic 4×4 only. |

These are measured configuration profiles, not guaranteed human difficulty
levels. A larger depth or budget need not improve every position. The
existing Minimax, Alpha-beta, MCTS and Random custom options are unchanged.
The exact option is also directly available in the algorithm selector.
Perfect is not an available opponent on experimental board sizes; select
another strategy or Classic. Missing or corrupt data results in an explicit
error and no fallback to a weaker strategy.

## Evidence of relative strength

The bounded reproducible screening evaluates 273 unique legal-history
positions from 16 deterministic complete or early-ending histories,
129 NORTH and 144 SOUTH to move. The existing algorithms were evaluated
before selecting the presets. The score is a ternary minimax outcome, not
immediate territory, raw territorial margin, or prediction of human skill.

| Profile/configuration | NORTH optimal / 129 | SOUTH optimal / 144 | Avoidable losses / 273 | Move latency p95 (ms) |
|---|---:|---:|---:|---:|
| Explorer (seed 42) | 72 | 88 | 72 | 0.004 |
| Tactical (depth 1) | 104 | 118 | 22 | 0.220 |
| Alpha-beta depth 2 | 105 | 119 | 24 | 0.459 |
| Alpha-beta depth 3 | 104 | 125 | 23 | 2.851 |
| Strategic (depth 4) | 112 | 127 | 18 | 13.704 |
| Minimax depth 2 | 105 | 118 | 25 | 0.862 |
| MCTS 40 simulations | 95 | 120 | 30 | 1.807 |
| Perfect Classic | 129 | 144 | 0 | 0.027 |

Optimal means the selected successor preserves the attainable outcome in
the exact normalized oracle. An avoidable loss means a draw or win was
attainable but the chosen successor has a forced loss. For 193 positions
with at least one inferior alternative the optimal choices were 80, 142,
159 and 193 for Explorer, Tactical, Strategic and Perfect respectively.
The remaining states include positions where every legal choice is
outcome-equivalent. Timings are local warm Node v24.24.0 observations,
not portable latency guarantees. The sample supports a relative ranking
of these four chosen profiles on these positions, not statistical
generalization to human play. Minimax and MCTS remain selectable;
depths 2 and 3 are not marketed as separate ordered difficulty levels.

Complete games checked the exact player on both sides versus each fixed
deterministic preset, plus the Random algorithm using seeds 1–4. None of
the exact player's outcomes was a loss. Exact vs exact was a draw;
these games illustrate the exhaustive strategic invariant, not an
independent measurement of human winning chances. Full deterministic data
and measured costs are in
[evidence.json](../../../research/tre-sigilli/classic-difficulty/evidence.json).

## Exact Classic representation and proof

The [qualified Classic oracle](../../../research/tre-sigilli/classic-oracle/README.md)
was reused, without changing its objective or rerunning the historic
canonical Python parity campaign.

The packed table stores all 2,138,617 structural values (including the
48 known unreachable states), two bits per entry, 0/1/2 for NORTH loss,
draw, win; code 3 is invalid. The 19 turn layers and lexicographic
combination indexes are computed arithmetically. No persisted index,
probability vectors, search cache or second rules engine is used.
The binary size is 534,655 bytes (286,359 bytes measured with gzip, not
a promise of actual hosting compression). The browser fetches it only
when explicitly configuring an exact opponent and verifies its SHA-256
before use. Steady retained value-table payload is 534,655 bytes;
transient fetch/digest and worker runtime overhead exist, and total peak
browser memory was not measured.

The generator compares every rank and value to the regenerated oracle.
A separate exhaustive web-engine check compares all legal move sets
on all structural states (12,168,496 legal edges), verifies the selected
successor's occupancy and turn, its oracle value, and all 160,208
terminal outcomes. All 1,978,409 nonterminal positions have a legal
first row-major move preserving the exact attainable outcome.
The initial value is a draw, so choosing such a move at every turn
guarantees at least a draw from the initial position as either side,
against any legal opponent. It also preserves the optimal attainable
outcome at each later position. It is not a guarantee of victory.

The actual Chromium 149.0.7827.55 browser test, Playwright 1.61.1,
Linux x86_64, measured 44.1 ms cold worker configuration via local HTTP,
18 moves in an exact-vs-exact draw, warm worker message p95 1.4 ms
(max 1.8 ms), excluding the intentional UI move delay. No value-table
request occurs in ordinary modes. Interrupting a real table fetch and
resetting the mode preserves the replacement board; same-length corrupt
data fails integrity verification without any substitute strategy.
The experimental-board guard, custom strategy, guided play, challenge
mode and EN/IT error path were exercised. These are local desktop-browser
observations with mobile-sized layout smoke, not network/CDN performance
or physical smartphone/Safari qualification. Production deployment is
separate.

## Reproduction

```sh
node scripts/benchmark-tre-sigilli-profiles.mjs
node scripts/generate-tre-sigilli-exact.mjs --check --full-choices
node --test web/tre-sigilli/*.test.mjs web/tre-sigilli/test.mjs
python3 scripts/check-bilingual-docs.py
```

With Playwright installed through the existing browser test dependencies
and compatible Chromium:

```sh
node web/tre-sigilli/exact-browser-qualification.mjs
```

Optional `PLAYWRIGHT_MODULE` and `CHROMIUM_EXECUTABLE` select an
explicitly installed compatible test module and browser. Qualification
logs: [all-state choice](../../../research/tre-sigilli/classic-difficulty/ALL-STATE.log)
and [browser](../../../research/tre-sigilli/classic-difficulty/BROWSER.log).
