# Development guide

[English](development.md) | [Italiano](development.it.md)

This guide explains how to prepare and validate BoardLands from a clean
repository clone.

## Requirements

- Git;
- Python 3.12 or later;
- `uv`.

Global installations of Ruff, mypy, or pytest are not required.

## Initial setup

From the directory where you want to store your projects:

```bash
git clone https://github.com/gcomneno/boardlab.git
cd boardlab
uv sync --group dev
```

`uv sync`:

1. creates `.venv` when necessary;
2. installs BoardLab as an editable package;
3. installs the development tools;
4. uses the versions recorded in `uv.lock`.

## Complete validation

Run from the repository root:

```bash
scripts/check-repository.sh
```

This is the canonical entry point for local validation. It runs both
the Python toolchain checks and repository-wide checks concerning
documentation and publishable content.

Validation includes at least:

- Ruff formatting;
- Ruff linting;
- mypy in strict mode;
- pytest;
- bilingual documentation validation;
- publishable-content checks;
- shell script syntax checks;
- Git whitespace checks.

All checks must succeed before creating a commit.

## General CI selection

`.github/workflows/ci.yml` always runs **Select CI jobs** and **Validate
repository**. Validation includes the complete repository checks above and
all seven existing Tre Sigilli JavaScript test modules (`node --test
web/tre-sigilli/*.test.mjs web/tre-sigilli/test.mjs`). These are module checks,
not a real-browser Tre Sigilli smoke test; there is no dedicated Tre Sigilli
browser job. Existing Dado Goal browser coverage is game-specific.

| Job/group | Verified inputs |
| --- | --- |
| Select CI jobs | Immutable PR base/head, whole Git history, complete merge-base diff; selector and workflow remain shared inputs. |
| Validate repository | Whole checkout, Python source/tests/toolchain, documentation and bilingual manifest, Tre Sigilli web test modules and fixtures. |
| Android UI Test M1; Build Android debug APK; Build Android unsigned release APK | `android/`, Gradle configuration/wrapper, shared `kotlin/` domain (`android/app/build.gradle.kts` source set); Tre Sigilli fixtures kept conservative. |
| kotlin-parity | `kotlin/`, `tests/fixtures/tre_sigilli/`, `scripts/check-kotlin-parity.py`, verified compiler. |
| Dado Goal browser smoke | `tests/dado-goal-browser/` harness/lockfile, `web/dado-goal/`, `cloudflare/dado-goal/` Worker and D1 migrations/catalogues/assets; existing Dado script/test classifications retained. |

The Dado smoke serves the repository for the Dado app only; its relative
imports and Worker asset binding refer to the Dado web/Worker trees. Android
build configuration and Kotlin parity consume no Markdown or independent
research/web assets. The separate manual Dado distribution validator scans
README/docs; it is **not** a step of this CI workflow and remains necessary
for distribution changes. Non-Markdown documentation inputs (including the
Dado distribution JSON contract), root/toolchain configuration, new unmapped
research/game trees and shared Python source still run all optional jobs.

Independent paths classified as validation-only are `src/chrono_oops/`
(existing separate-workflow policy), `web/tre-sigilli/`,
`research/tre-sigilli/classic-oracle/`, `research/hyperdomino/exp001/`, root
`README.md` and `README.it.md`, `docs/**/*.md` and the exact
`.github/bilingual-docs.json` manifest. The scientific experiment campaigns
remain separate; normal CI does not qualify the exhaustive research results.
Mixed changes take the union of affected groups; any unclassified input runs
all. In particular, Hyperdomino PR #180 also changes `src/boardlab/` and
`tests/`, so it still selects every job.

The selector prints path-class counts or the first unclassified path, and
always runs everything for non-PR events or incomplete/failed diff detection.
Both sides of renames and all deleted paths are considered. No job IDs, check
names or branch protections are changed; the three Android names, Kotlin
parity name, and Dado Goal browser smoke name accurately identify their scope.

### Historical selection comparison (#172)

PR #171 has 32 changed files (Tre Sigilli web, research, README/docs and
bilingual manifest). Replaying that exact list with the original selector
selects all three optional groups, consistent with [run 51845015155](https://github.com/gcomneno/boardlands/actions/runs/51845015155).
The new selector selects none of the unrelated optional groups: 7 executed
jobs become 2, with validation retained and Tre Sigilli module checks added.
The five omitted historical job log spans were approximately 199 s (unsigned
APK), 424 s (Dado smoke; original issue reports 7m8s), 339 s (Android UI),
151 s (debug APK) and 21 s (Kotlin parity). Their sum, about 18m54s of logged
runner activity, is a **counterfactual estimate**, not measured wall-clock
savings or a new timing run. The new validation has additional Node work;
parallelism, setup and runner queues affect actual elapsed time.

## Automatic formatting

When Ruff reports incorrectly formatted files:

```bash
uv run ruff format .
```

Repeat the complete validation after formatting.

## Updating dependencies

To intentionally update the lock file:

```bash
uv lock --upgrade
uv sync --group dev
```

The `uv.lock` diff must be reviewed and committed together with the
change requiring the update.

## Adding a runtime dependency

```bash
uv add nome-pacchetto
```

Runtime dependencies must be required for BoardLands to operate,
not merely for development.

## Adding a development dependency

```bash
uv add --dev nome-pacchetto
```

Testing, linting, typing, and maintenance tools belong to the
development dependency group.

## Pre-commit checks

First, run the complete validation:

```bash
scripts/check-repository.sh
```

Then explicitly check Git status:

```bash
git diff --check
git status -sb
```

`git diff` does not display untracked files. Always inspect
`git status` before considering the content of a commit complete.

Before the final commit for educational material preparation,
a separate staging audit is also required, limited to the
intended files.
