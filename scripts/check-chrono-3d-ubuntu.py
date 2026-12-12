#!/usr/bin/env python3
"""Gate the Ubuntu archive on GLIBC <= 2.39 and Xvfb asset loading."""

import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

out = Path(sys.argv[1]).resolve()
destination = Path(sys.argv[2]).resolve()
repo = Path(__file__).resolve().parents[1]
archive = out / "chrono-oops-3d-1.4.0-Linux-x86_64.zip"
subprocess.run(
    [
        sys.executable,
        str(repo / "scripts/verify-chrono-3d-package.py"),
        str(archive),
        str(destination),
    ],
    check=True,
)
root = destination / archive.stem
binary = root / "chrono-oops-3d"
symbols = subprocess.check_output(["readelf", "--version-info", str(binary)], text=True)
versions = {tuple(map(int, v.split("."))) for v in re.findall(r"GLIBC_(\d+(?:\.\d+)+)", symbols)}
assert versions, "No GLIBC requirements found"
maximum = max(versions)
print("Maximum required GLIBC: " + ".".join(map(str, maximum)), flush=True)
assert maximum <= (2, 39), maximum
assert "GLIBC_PRIVATE" not in symbols
for path in root.rglob("*"):
    assert not path.is_symlink(), path
    assert path.stat().st_mode & 0o777 == (0o755 if path.is_dir() or path == binary else 0o644), (
        path
    )
assert (root / "LICENSE").read_bytes() == (repo / "LICENSE").read_bytes()
assert (root / "assets/3d/kenney-nature-kit/License.txt").stat().st_size
assert (root / "licenses/raylib-external/glfw/LICENSE.md").stat().st_size
for path in (repo / "src/chrono_oops/assets/3d").rglob("*"):
    if path.is_file() and path.suffix != ".glb":
        assert (
            root / "assets/3d" / path.relative_to(repo / "src/chrono_oops/assets/3d")
        ).read_bytes() == path.read_bytes(), path
for name in ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf"]:
    assert (root / "assets/3d/fonts" / name).read_bytes() == (
        Path("/usr/share/fonts/truetype/dejavu") / name
    ).read_bytes()
with tempfile.TemporaryDirectory(prefix="chrono-foreign-") as foreign:
    env = dict(os.environ, LIBGL_ALWAYS_SOFTWARE="1", XDG_DATA_HOME=foreign)
    result = subprocess.run(
        ["xvfb-run", "-a", "-s", "-screen 0 1280x720x24", "timeout", "15s", str(binary)],
        cwd=foreign,
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
    )
log = result.stdout
(out / "graphical-launch.log").write_text(log)
assert result.returncode == 124, f"Expected running GUI at timeout, got {result.returncode}"
assert "ERROR:" not in log and "WARNING:" not in log, log
assert "FONT: Data loaded successfully" in log, "No font loading evidence"
for name in [
    "municipality_1985",
    "archive_1985",
    "tower_hydraulic_2025",
    "clerk_1985",
    "explorer_2025",
    "tree_oak",
    "plant_bushDetailed",
]:
    assert any(
        name + ".gltf" in line and "loaded successfully" in line for line in log.splitlines()
    ), name
print(
    "PASS: permissions, source assets, fonts, licenses; GUI stayed running for 15s under Xvfb from foreign cwd with successful asset loading.",
    flush=True,
)
print(f"ZIP: {archive}", flush=True)
print(archive.with_suffix(".zip.sha256").read_text(), flush=True)
