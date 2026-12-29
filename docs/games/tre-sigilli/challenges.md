# Strategic challenges — Classic 4×4

[English](challenges.md) | [Italiano](challenges.it.md)

Issue #168. The new **Strategic challenges** mode is a bounded one-move
exercise, not a complete exact-opponent mode. It is separate from local,
computer, guided and computer-vs-computer play; no game rules have changed.

## Play

Select Strategic challenges in the mode selector and choose an exercise.
The board starts at the documented completed turn, with the appropriate
side to move. Choose one move that preserves the proven attainable outcome.
The game accepts every optimal alternative, not only a selected solution.

| Exercise | Completed turns | Remaining budget | Side | Objective | Legal / optimal choices |
|---|---:|---:|---|---|---:|
| Forced win | 16 | 2 | Ivory | Win | 9 / 2 |
| Save the draw | 13 | 5 | Terracotta | Draw | 6 / 2 |
| Placement choice | 5 | 13 | Terracotta | Draw | 11 / 4 |

The order is a **short / intermediate / long horizon** progression,
according to remaining turns (2, 5, 13). Each fixture has at least two
optimal choices and at most half of its legal choices are optimal.
These criteria are testable structural proxies, not measured human
difficulty. A longer horizon is not proof of greater human difficulty.

After selecting a legal move, feedback reports its exact eventual outcome
under optimal play, separately from the guided explanation of its immediate
territorial effects. A non-optimal choice is a valid move with a worse
outcome. Use Retry to restart, or Next demonstration move to follow one
optimal continuation for **both** sides, including counterplay, to its
actual terminal score. The demonstration is illustrative, not every
continuation nor a fully interactive exact opponent. Illegal moves do not
advance the challenge.

## Qualification

The generator reuses the [qualified Classic oracle](../../../research/tre-sigilli/classic-oracle/README.md)
and existing web rules engine. It searches at most 4000 deterministic legal
histories from the empty board, retains the first qualifying fixture for
each exercise and validates the whole legal move set, territorial scores,
each optimal alternative and each full illustrative line. Histories and
zero-based row-major positions are explicit in the generated module.
The normalized utility is ternary (win/draw/loss); no raw territorial
margin is substituted as the strategic objective.

The persistent oracle is not loaded by the browser. The generated static
module is about 26 KB and available offline after loading; worker evaluation
is isolated from heuristic opponent state. Reset or a mode change
invalidates stale worker responses. The initial guided suggestion button
also refreshes when its worker becomes ready, correcting the pre-existing
disabled-on-opening behavior.

Reproduce the exact fixture and test the modes:

```sh
node scripts/generate-tre-sigilli-challenges.mjs --check
node --test web/tre-sigilli/*.test.mjs web/tre-sigilli/test.mjs
python3 scripts/check-bilingual-docs.py
```

The browser qualification uses Playwright, available through the existing
repository browser test dependencies. With an installed compatible Chromium:

```sh
node web/tre-sigilli/challenge-browser-qualification.mjs
```

Optional environment variables: `PLAYWRIGHT_MODULE` for an explicitly
installed Playwright module and `CHROMIUM_EXECUTABLE` for its compatible
browser executable. Actual qualification used Chromium 149.0.7827.55 with
Playwright 1.61.1, Node v24.24.0, Linux x86_64. All 26 legal choices,
8 accepted alternatives, 18 inferior choices, 165 legal demonstration
steps were verified by the automated Node checks. Browser checks cover all
26 choices, 17 demonstration steps, two late worker deliveries after reset
and mode exit, language changes, mobile-sized and desktop viewports and
the existing four play modes. Physical phone, Safari, other browser
engines and public deployment are not qualified by this exercise.
