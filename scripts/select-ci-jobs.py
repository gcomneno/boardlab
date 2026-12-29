#!/usr/bin/env python3
"""Select general CI jobs; uncertainty always runs every check.

Use the event's immutable PR endpoints and a full local Git diff instead of
the truncated file lists returned by GitHub's compare/list-files APIs.
Only explicitly mapped job inputs and independent validation-only paths are
classified; new or shared infrastructure paths fall back to running everything.
"""

import json
import os
import re
import subprocess
from collections import Counter
from pathlib import Path

GROUPS = ("android", "kotlin", "dado")


def git(*args: str) -> str:
    return subprocess.check_output(["git", *args], text=True)


def changed_paths() -> list[str]:
    event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text())
    pr = event["pull_request"]
    base, head = pr["base"]["sha"], pr["head"]["sha"]
    for sha in (base, head):
        if not isinstance(sha, str) or not re.fullmatch(r"[0-9a-f]{40}", sha):
            raise ValueError("Invalid event commit")
        git("cat-file", "-e", f"{sha}^{{commit}}")
    if git("rev-parse", "--is-shallow-repository").strip() != "false":
        raise ValueError("Incomplete history")
    ancestors = git("merge-base", "--all", base, head).splitlines()
    if len(ancestors) != 1:
        raise ValueError("Missing or ambiguous merge base")
    # No rename detection: both sides of renames/copies must affect selection.
    diff = git(
        "diff", "--no-ext-diff", "--no-renames", "--name-only", "-z", ancestors[0], head, "--"
    )
    if not diff or not diff.endswith("\0"):
        raise ValueError("Empty or malformed diff")
    return diff[:-1].split("\0")


def validation_only(path: str) -> str | None:
    if path.startswith("src/chrono_oops/"):
        return "ChronoOops (separate workflows)"
    if path.startswith("web/tre-sigilli/"):
        return "Tre Sigilli web (module tests in repository validation)"
    if path.startswith(("research/tre-sigilli/classic-oracle/", "research/hyperdomino/exp001/")):
        return "isolated research"
    if path in ("README.md", "README.it.md", ".github/bilingual-docs.json") or (
        path.startswith("docs/") and path.endswith(".md")
    ):
        return "documentation (repository validation)"
    return None


def select(paths: list[str]) -> dict[str, bool]:
    selected = dict.fromkeys(GROUPS, False)
    reasons: Counter[str] = Counter()
    if not paths:
        print("No established paths; running all jobs")
        return dict.fromkeys(GROUPS, True)
    for path in paths:
        independent = validation_only(path)
        if independent is not None:
            reasons[independent] += 1
        elif path.startswith("android/"):
            # Includes Gradle wrapper, build configuration, tests and lockfiles.
            selected["android"] = True
            reasons["Android"] += 1
        elif path.startswith(("kotlin/", "tests/fixtures/tre_sigilli/")):
            # Android compiles the same Kotlin domain sources as parity.
            selected["android"] = selected["kotlin"] = True
            reasons["Kotlin and Android shared domain/fixtures"] += 1
        elif path == "scripts/check-kotlin-parity.py":
            selected["kotlin"] = True
            reasons["Kotlin parity harness"] += 1
        elif path.startswith(
            (
                "web/dado-goal/",
                "cloudflare/dado-goal/",
                "tests/dado-goal-browser/",
                "tests/test_dado_goal",
            )
        ) or path in (
            "scripts/check-dado-goal-distribution.py",
            "scripts/sync-football-catalogues.sh",
        ):
            # Worker, migrations, public assets, harness, npm lockfile, scripts.
            selected["dado"] = True
            reasons["Dado Goal"] += 1
        else:
            # CI/actions, shared Python/domain inputs, root configuration and
            # lockfiles, or any unclassified input: impact is uncertain.
            print(f"Unclassified or shared input {path!r}; running all jobs")
            return dict.fromkeys(GROUPS, True)
    for reason, count in sorted(reasons.items()):
        print(f"Selection: {reason}: {count} path(s)")
    return selected


def main() -> None:
    selected = dict.fromkeys(GROUPS, True)
    if os.environ.get("GITHUB_EVENT_NAME") == "pull_request":
        try:
            selected = select(changed_paths())
        except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
            print(f"Cannot establish complete PR diff; running all jobs: {error}")
    else:
        print("Not a pull request; running all jobs")
    # Publish only after detection completes. A crash or failed checkout also
    # runs all jobs through their always()/result/output guards in ci.yml.
    with Path(os.environ["GITHUB_OUTPUT"]).open("a") as output:
        for group, enabled in selected.items():
            line = f"{group}={str(enabled).lower()}"
            print(line)
            output.write(line + "\n")


if __name__ == "__main__":
    main()
