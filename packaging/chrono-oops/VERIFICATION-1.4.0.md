# ChronoOops! 1.4.0 — verification, 2026-12-12

Worktree `chrono-oops-release-3d`, base `d1cbca7`. CMake version upgraded
from 1.3.0 to 1.4.0. Proposed tag `chrono-oops-v1.4.0`, not created.
Local tags and GitHub `git/refs/tags` checked: ChronoOops tags are
`chrono-oops-v1.0.0`, `chrono-oops-v1.1.0`, `chrono-oops-v1.2.0`;
GitHub releases have the same ChronoOops versions. No v1.4.0 conflict.
The untagged 1.3.0 baseline is documented in issue #136 and CMake;
1.4.0 is a coherent next minor version. Recheck before tagging.

## Reused evidence

[Issue #136](https://github.com/gcomneno/boardlab/issues/136) is closed.
[PR #150](https://github.com/gcomneno/boardlab/pull/150) merged as
`b86feee0bd679407b9f098fbb12c6f4733123f46`, present in this worktree.
It records Release build, 23 tests (wins, recovery, timeout, resize,
REPLAY persistence, Missions 001–003 regressions) and accepted desktop
playtests for Missions 004–005. Its SDL2 coverage was pending CI at the
time; no new SDL2 qualification is inferred here.

## Reproduce

With CMake, C compiler, Python 3, DejaVu fonts and X11/OpenGL development
libraries installed:

```sh
cmake -S src/chrono_oops -B build/chrono-3d-release \
  -DCMAKE_BUILD_TYPE=Release -DCHRONO_ENABLE_3D=ON
scripts/package-chrono-3d.sh
(cd dist && sha256sum -c chrono-oops-3d-1.4.0-Linux-x86_64.zip.sha256)
```

Shell network is unavailable here. The actual configure reused an existing
raylib 5.5 checkout, commit `c1ab645ca298a2801097931d1079b10ff7eb9df8`, adding:

```sh
-DFETCHCONTENT_SOURCE_DIR_CHRONO_RAYLIB=/home/baltimora/Progetti/labs/boardlab-worktrees/chrono-3d-p2/build-chrono-3d-p2-raylib/_deps/chrono_raylib-src
```

For installed raylib, supply `CHRONO_RAYLIB_LICENSE` pointing to its LICENSE,
with adjacent `src/external` available for third-party notices. Font paths
are configurable using `CHRONO_FONT_DIR` and `CHRONO_FONT_LICENSE`.
The script reuses CMake, runs CTest, packages only the `Runtime3D` component
with CPack ZIP, computes SHA-256 and verifies extraction. Timestamps may
change between runs; byte-identical ZIPs are not promised.
Existing Runtime CLI/SDL2 install rules and workflows are preserved.
No external tag, release, upload or publication was performed.

## Previous candidate results (Ubuntu 26.04)

- Ubuntu 26.04.1 LTS, Linux x86-64, Release build succeeded; 23/23 tests passed.
- SDL2 development dependencies absent: no new SDL2 runtime qualification.
- Logs: `/tmp/chrono-release-config.log`, `/tmp/chrono-release-package.log`.
  Upstream raylib audio compiler warnings did not prevent the build.
- ZIP: `dist/chrono-oops-3d-1.4.0-Linux-x86_64.zip`.
- SHA-256: `90bf614ac53698f1b245610b9d365fc4edf10f07bacb8269436ad6915bbed6df`.
- ZIP CRC, SHA-256, ELF x86-64 and executable permissions passed.
- Nine executable-relative asset paths from `graphics3d.c` resolve in
  extraction. glTF files match source, embedded data and URI references
  validate. Fonts are bundled. These are filesystem/data checks;
  graphical asset loading still needs the desktop check below.
- MIT, raylib, external dependency source notices, DejaVu and Kenney CC0
  licenses included. `ldd` resolves libc/libm; GLFW dynamically loads
  graphics libraries. `objdump` reports GLIBC_2.43 as highest required
  version. Older Linux distributions are unqualified.
- Launch from `/tmp` using the extracted binary's absolute path failed:
  sandbox denies display access (`X11: Failed to open display :0`,
  `Failed to initialize GLFW`), followed by exit 139. Log:
  `/tmp/chrono-release-launch.log`. No successful graphical launch of
  this new archive is claimed.

## Exact desktop check

After packaging, execute in a host desktop terminal:

```sh
cd /tmp
/home/baltimora/Progetti/labs/boardlab-worktrees/chrono-oops-release-3d/build/chrono-3d-release/package-check/chrono-oops-3d-1.4.0-Linux-x86_64/chrono-oops-3d
```

Check menu, IT/EN text, fonts, dioramas, Missions 001–005, resize, REPLAY
and persistence; inspect asset-loading messages in the terminal.
This deliberately launches with a working directory outside the package.
Windows/macOS 3D distribution remains unqualified without tested packages.


## Ubuntu 24.04 fallback — prepared, not executed

Docker 29.9.2 client is present, but `docker info` fails with permission
 denied on `/var/run/docker.sock`; Podman is absent. No host packages,
 daemon configuration or group memberships were changed. No Ubuntu 24.04
 artifact or new SHA-256 is claimed in this session.

Previous ZIP and checksum are preserved separately in
`dist/previous-ubuntu-26.04-glibc-2.43/`, with SHA-256
`90bf614ac53698f1b245610b9d365fc4edf10f07bacb8269436ad6915bbed6df`.
The original files in `dist/` are also unchanged. Existing 23/23 test
 evidence above is reused; no gameplay code changed.

Workflow: `.github/workflows/chrono-oops-3d-ubuntu-24.04.yml`.
It uses `ubuntu-24.04`, separate `build/chrono-3d-ubuntu-24.04` and
`dist/ubuntu-24.04`, existing CPack Runtime3D packaging and raylib 5.5.
Dependencies are installed only on the disposable GitHub runner.
The packaging script runs CTest again as part of the existing process.
The artifact is uploaded only after the verification gate succeeds:
ZIP CRC/SHA-256, ELF x86-64, GLIBC maximum <= 2.39, permissions,
source asset/font equality and license presence, then a 15-second Mesa
software-rendered Xvfb launch from a temporary directory outside the repo.
All seven loaded glTF names and successful font loading must appear,
with no warning/error messages. Timeout 124 means the GUI remained alive;
it does not qualify human interaction, resize or campaign playthrough.
Evidence logs are uploaded even on failure. No successful Xvfb launch is
claimed before the workflow runs.

Local validation: Python compilation and shell syntax pass. Running the
new gate against the previous ZIP passed its existing archive checks and
correctly rejected maximum GLIBC 2.43 before attempting graphical launch.

### Exact activation after the next commit/push step

No commit, push, tag, dispatch or publication has been performed here.
The workflow and all untracked packaging/scripts plus the CMake change
must be included in the future commit on `release/chrono-oops-3d`.
Opening a PR to the default branch runs the workflow automatically because
it has a `pull_request` trigger. This also works before the workflow is
on the default branch. For manual activation, once this workflow exists
on the default branch and the target branch has been pushed:

```sh
gh workflow run chrono-oops-3d-ubuntu-24.04.yml --repo gcomneno/boardlab --ref release/chrono-oops-3d
gh run list --repo gcomneno/boardlab --workflow chrono-oops-3d-ubuntu-24.04.yml --branch release/chrono-oops-3d --limit 5
# Set RUN_ID to the numeric ID of that run:
RUN_ID=<run-id>
gh run watch "$RUN_ID" --repo gcomneno/boardlab --exit-status
gh run download "$RUN_ID" --repo gcomneno/boardlab --name chrono-oops-3d-1.4.0-ubuntu-24.04-x86_64 --dir dist/ubuntu-24.04
gh run download "$RUN_ID" --repo gcomneno/boardlab --name chrono-oops-3d-ubuntu-24.04-evidence --dir dist/ubuntu-24.04/evidence
(cd dist/ubuntu-24.04 && sha256sum -c chrono-oops-3d-1.4.0-Linux-x86_64.zip.sha256)
cat dist/ubuntu-24.04/evidence/verification.txt
```

Expected new ZIP path: `dist/ubuntu-24.04/chrono-oops-3d-1.4.0-Linux-x86_64.zip`.
Its SHA-256 will be in the adjacent `.zip.sha256` and CI verification log;
it cannot be determined before building. Update numerical release
requirements only from that successful report.

Exact desktop check after downloading a successful artifact (Python
verifier restores executable permissions lost by Python ZIP extraction):

```sh
cd /home/baltimora/Progetti/labs/boardlab-worktrees/chrono-oops-release-3d
python3 scripts/verify-chrono-3d-package.py dist/ubuntu-24.04/chrono-oops-3d-1.4.0-Linux-x86_64.zip /tmp/chrono-oops-ubuntu-24.04-check
cd /tmp
/tmp/chrono-oops-ubuntu-24.04-check/chrono-oops-3d-1.4.0-Linux-x86_64/chrono-oops-3d
```

This requires access to the user's desktop display. Review IT/EN text,
fonts, dioramas, Missions 001–005, resize and REPLAY/persistence manually.
