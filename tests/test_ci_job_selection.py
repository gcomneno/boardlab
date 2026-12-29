"""Exercise the CI selector against real Git history and its workflow guards."""

import json
import os
import re
import subprocess
import sys
from pathlib import Path
from types import SimpleNamespace

import pytest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/select-ci-jobs.py"
ALL = {"android": "true", "kotlin": "true", "dado": "true"}
NONE = dict.fromkeys(ALL, "false")


def git(repo: Path, *args: str) -> str:
    return subprocess.check_output(["git", "-C", str(repo), *args], text=True).strip()


def commit(repo: Path, paths: list[str]) -> str:
    for path in paths:
        target = repo / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("change\n")
    git(repo, "add", ".")
    git(repo, "commit", "-qm", "fixture")
    return git(repo, "rev-parse", "HEAD")


@pytest.fixture
def history(tmp_path: Path) -> tuple[Path, str]:
    repo = tmp_path / "repo"
    repo.mkdir()
    git(repo, "init", "-q")
    git(repo, "config", "user.name", "CI test")
    git(repo, "config", "user.email", "ci@example.invalid")
    return repo, commit(repo, ["src/chrono_oops/original.c"])


def run_selector(repo: Path, base: str, head: str, event: str = "pull_request") -> dict[str, str]:
    event_path = repo.parent / "event.json"
    output = repo.parent / "output"
    event_path.write_text(
        json.dumps({"pull_request": {"base": {"sha": base}, "head": {"sha": head}}})
    )
    output.write_text("")
    result = subprocess.run(
        [sys.executable, str(SCRIPT)],
        cwd=repo,
        check=True,
        capture_output=True,
        text=True,
        env={
            **os.environ,
            "GITHUB_EVENT_NAME": event,
            "GITHUB_EVENT_PATH": str(event_path),
            "GITHUB_OUTPUT": str(output),
        },
    )
    print(result.stdout.strip())
    return dict(line.split("=", 1) for line in output.read_text().splitlines())


@pytest.mark.parametrize(
    ("paths", "expected"),
    [
        (["src/chrono_oops/main.c"], NONE),
        (["web/tre-sigilli/i18n.mjs", "web/tre-sigilli/index.html"], NONE),
        (["research/tre-sigilli/classic-oracle/solver.mjs"], NONE),
        (["research/hyperdomino/exp001/evaluate.py"], NONE),
        (["README.md", "README.it.md", "docs/games/tre-sigilli.md"], NONE),
        ([".github/bilingual-docs.json", "docs/research/tre-sigilli-classic.md"], NONE),
        (["docs/games/dado-goal/distribution-contract.json"], ALL),
        (["research/new-project/evaluate.py"], ALL),
        (["web/new-game/app.mjs"], ALL),
        (["docs/unknown-config.json"], ALL),
        (["web/tre-sigilli/app.mjs", "web/dado-goal/app.mjs"], {**NONE, "dado": "true"}),
        (
            ["research/tre-sigilli/classic-oracle/state.mjs", "kotlin/shared.kt"],
            {**ALL, "dado": "false"},
        ),
        (
            ["docs/games/tre-sigilli.md", "android/app/src/main/AndroidManifest.xml"],
            {**NONE, "android": "true"},
        ),
        (["research/hyperdomino/exp001/evaluate.py", "src/boardlab/games/hyperdomino.py"], ALL),
        (["README.md", "scripts/select-ci-jobs.py"], ALL),
        (["web/dado-goal/app.mjs"], {**NONE, "dado": "true"}),
        (["cloudflare/dado-goal/migrations/0001.sql"], {**NONE, "dado": "true"}),
        (["tests/dado-goal-browser/package-lock.json"], {**NONE, "dado": "true"}),
        (["scripts/sync-football-catalogues.sh"], {**NONE, "dado": "true"}),
        (["android/app/src/androidTest/Test.kt"], {**NONE, "android": "true"}),
        (["android/gradle/wrapper/gradle-wrapper.properties"], {**NONE, "android": "true"}),
        (["android/gradle.lockfile"], {**NONE, "android": "true"}),
        (["kotlin/tre-sigilli/src/main/kotlin/Model.kt"], {**ALL, "dado": "false"}),
        (["tests/fixtures/tre_sigilli/v1.json"], {**ALL, "dado": "false"}),
        (["scripts/check-kotlin-parity.py"], {**NONE, "kotlin": "true"}),
        (["uv.lock"], ALL),
        (["pyproject.toml"], ALL),
        (["src/boardlab/rules.py"], ALL),
        ([".github/workflows/ci.yml"], ALL),
        ([".github/actions/shared/action.yml"], ALL),
        (["scripts/select-ci-jobs.py"], ALL),
        (["unknown-new-input"], ALL),
        (["src/chrono_oops/main.c", "web/dado-goal/app.mjs"], {**NONE, "dado": "true"}),
    ],
)
def test_pr_selection(
    history: tuple[Path, str], paths: list[str], expected: dict[str, str]
) -> None:
    repo, base = history
    head = commit(repo, paths)
    assert run_selector(repo, base, head) == expected


def test_diagnostic_reasons(history: tuple[Path, str], capsys: pytest.CaptureFixture[str]) -> None:
    repo, base = history
    head = commit(repo, ["README.md", "web/tre-sigilli/app.mjs", "web/dado-goal/app.mjs"])
    assert run_selector(repo, base, head) == {**NONE, "dado": "true"}
    diagnostics = capsys.readouterr().out
    assert "Selection: documentation (repository validation): 1 path(s)" in diagnostics
    assert (
        "Selection: Tre Sigilli web (module tests in repository validation): 1 path(s)"
        in diagnostics
    )
    assert "Selection: Dado Goal: 1 path(s)" in diagnostics

    unknown = commit(repo, ["unknown-shared-input"])
    assert run_selector(repo, head, unknown) == ALL
    assert "Unclassified or shared input 'unknown-shared-input'" in capsys.readouterr().out


def test_rename_between_newly_classified_and_shared_inputs(history: tuple[Path, str]) -> None:
    repo, _ = history
    head = commit(repo, ["src/shared.mjs"])
    (repo / "web/tre-sigilli").mkdir(parents=True)
    git(repo, "mv", "src/shared.mjs", "web/tre-sigilli/shared.mjs")
    git(repo, "commit", "-qm", "move shared input to independent subtree")
    assert run_selector(repo, head, git(repo, "rev-parse", "HEAD")) == ALL

    before_delete = commit(repo, ["web/dado-goal/deleted.mjs"])
    git(repo, "rm", "web/dado-goal/deleted.mjs")
    git(repo, "commit", "-qm", "delete Dado input")
    assert run_selector(repo, before_delete, git(repo, "rev-parse", "HEAD")) == {
        **NONE,
        "dado": "true",
    }


def test_push_runs_everything(history: tuple[Path, str]) -> None:
    repo, base = history
    head = commit(repo, ["src/chrono_oops/main.c"])
    assert run_selector(repo, base, head, "push") == ALL


@pytest.mark.parametrize("problem", ["missing-head", "shallow", "empty", "unrelated"])
def test_incomplete_diff_runs_everything(history: tuple[Path, str], problem: str) -> None:
    repo, base = history
    head = commit(repo, ["src/chrono_oops/main.c"])
    if problem == "missing-head":
        head = "0" * 40
    elif problem == "shallow":
        (repo / ".git/shallow").write_text(base + "\n")
    elif problem == "empty":
        head = base
    else:
        git(repo, "checkout", "--orphan", "unrelated")
        git(repo, "commit", "-qm", "unrelated root")
        head = git(repo, "rev-parse", "HEAD")
    assert run_selector(repo, base, head) == ALL


def test_detection_error_runs_everything(
    history: tuple[Path, str], monkeypatch: pytest.MonkeyPatch
) -> None:
    repo, base = history
    head = commit(repo, ["src/chrono_oops/main.c"])
    monkeypatch.setenv("PATH", "/nonexistent")
    assert run_selector(repo, base, head) == ALL


def test_rename_checks_both_paths(history: tuple[Path, str]) -> None:
    repo, _ = history
    head = commit(repo, ["kotlin/shared.kt"])
    git(repo, "mv", "kotlin/shared.kt", "src/chrono_oops/moved.kt")
    git(repo, "commit", "-qm", "move out of Kotlin")
    assert run_selector(repo, head, git(repo, "rev-parse", "HEAD")) == {**ALL, "dado": "false"}
    before_delete = git(repo, "rev-parse", "HEAD")
    git(repo, "rm", "src/chrono_oops/moved.kt")
    git(repo, "commit", "-qm", "delete")
    assert run_selector(repo, before_delete, git(repo, "rev-parse", "HEAD")) == NONE


def test_diff_uses_merge_base_without_file_limit(history: tuple[Path, str]) -> None:
    repo, base = history
    # Main advances independently: its unrelated changes are not PR changes.
    advanced_base = commit(repo, ["shared-input"])
    git(repo, "checkout", "--detach", base)
    paths = [f"src/chrono_oops/file-{i}.c" for i in range(3100)]
    head = commit(repo, paths + ["web/dado-goal/app.mjs"])
    assert run_selector(repo, advanced_base, head) == {**NONE, "dado": "true"}


def test_workflow_guards_run_on_selector_failure() -> None:
    workflow = (ROOT / ".github/workflows/ci.yml").read_text()
    jobs = dict(re.findall(r"^  ([\w-]+):\n(.*?)(?=^  [\w-]+:|\Z)", workflow, re.M | re.S))
    assert "needs:" not in jobs["validate"] and "    if:" not in jobs["validate"]
    assert "run: scripts/check-repository.sh" in jobs["validate"]
    assert (
        "run: node --test web/tre-sigilli/*.test.mjs web/tre-sigilli/test.mjs" in jobs["validate"]
    )
    for job in (
        "android-ui-test",
        "android-debug-apk",
        "android-release-unsigned",
        "kotlin-parity",
        "dado-goal-browser-smoke",
    ):
        assert "    needs: changes\n" in jobs[job]
        match = re.search(r"if: >-\s+\$\{\{ (.*?) \}\}", jobs[job], re.S)
        assert match
        expression = match[1].replace("&&", "and").replace("||", "or")
        expression = " ".join(expression.split())
        for event in ("push", "pull_request"):
            for result in ("success", "failure", "cancelled", "skipped"):
                for output in ("true", "false", "", "invalid"):
                    context = {
                        "always": lambda: True,
                        "github": SimpleNamespace(event_name=event),
                        "needs": SimpleNamespace(
                            changes=SimpleNamespace(
                                result=result,
                                outputs=SimpleNamespace(android=output, kotlin=output, dado=output),
                            )
                        ),
                    }
                    actual = eval(expression, {"__builtins__": {}}, context)
                    assert actual == (
                        event != "pull_request" or result != "success" or output != "false"
                    )
