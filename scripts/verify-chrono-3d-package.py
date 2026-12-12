#!/usr/bin/env python3
"""Verify archive integrity, executable-relative assets and embedded glTF URIs."""

import base64
import hashlib
import json
import re
import stat
import sys
import zipfile
from pathlib import Path

archive = Path(sys.argv[1]).resolve()
destination = Path(sys.argv[2]).resolve()
repo = Path(__file__).resolve().parents[1]
expected = archive.with_suffix(archive.suffix + ".sha256").read_text().split()[0]
assert hashlib.sha256(archive.read_bytes()).hexdigest() == expected
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None
    for info in z.infolist():
        target = (destination / info.filename).resolve()
        assert target.is_relative_to(destination)
    z.extractall(destination)
    for info in z.infolist():
        if not info.is_dir():
            (destination / info.filename).chmod((info.external_attr >> 16) & 0o777)
root = destination / archive.stem
binary = root / "chrono-oops-3d"
assert binary.stat().st_mode & stat.S_IXUSR
assert binary.read_bytes()[:5] == b"\x7fELF\x02"
assert int.from_bytes(binary.read_bytes()[18:20], "little") == 62
for name in ["LICENSE", "START-3D.txt", "licenses/DejaVu.txt", "licenses/raylib.txt"]:
    assert (root / name).stat().st_size
# Same executable-relative paths used by GetApplicationDirectory(), independent of cwd.
source = (repo / "src/chrono_oops/graphics3d.c").read_text()
paths = re.findall(r'%s(assets/3d/[^"\n]+)', source)
for name in paths:
    asset = root / name
    assert asset.is_file(), name
for asset in (root / "assets/3d").rglob("*.gltf"):
    original = repo / "src/chrono_oops" / asset.relative_to(root)
    assert asset.read_bytes() == original.read_bytes()
    document = json.loads(asset.read_text())
    for section in ["buffers", "images"]:
        for item in document.get(section, []):
            uri = item.get("uri", "")
            if uri.startswith("data:"):
                payload = base64.b64decode(uri.split(",", 1)[1], validate=True)
                if "byteLength" in item:
                    assert len(payload) >= item["byteLength"]
            elif uri:
                assert (asset.parent / uri).is_file()
print(
    f"PASS: SHA-256, ZIP CRC, ELF x86-64, executable mode, {len(paths)} runtime asset paths, glTF data/URIs; extracted to {root}"
)
