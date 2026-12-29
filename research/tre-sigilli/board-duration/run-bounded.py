"""Run the frozen research campaign once under a hard wall/RSS monitor."""

from __future__ import annotations

import json
import resource
import subprocess
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
LIMIT_BYTES = 512 * 1024 * 1024
LIMIT_SECONDS = 120
evidence = HERE / "EVIDENCE.jsonl"
status = HERE / "RESOURCE.json"
if evidence.exists() or status.exists():
    raise SystemExit("Evidence already exists; preserve the first execution.")
start = time.monotonic()
peak = 0
reason = "COMPLETED"
with evidence.open("x", encoding="utf-8") as out:
    process = subprocess.Popen(
        [
            "node",
            "--max-old-space-size=320",
            "--expose-gc",
            str(HERE / "run.mjs"),
        ],
        stdout=out,
    )
    try:
        while process.poll() is None:
            elapsed = time.monotonic() - start
            try:
                status_text = Path(f"/proc/{process.pid}/status").read_text(encoding="utf-8")
                for line in status_text.splitlines():
                    if line.startswith(("VmHWM:", "VmRSS:")):
                        peak = max(peak, int(line.split()[1]) * 1024)
            except FileNotFoundError:
                pass
            if elapsed >= LIMIT_SECONDS or peak > LIMIT_BYTES:
                reason = "WALL_LIMIT" if elapsed >= LIMIT_SECONDS else "RSS_LIMIT"
                process.kill()
                break
            time.sleep(0.05)
    finally:
        if process.poll() is None:
            process.kill()
        rc = process.wait()
elapsed = time.monotonic() - start
peak = max(peak, resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss * 1024)
if reason == "COMPLETED":
    if elapsed > LIMIT_SECONDS:
        reason = "WALL_LIMIT"
    elif peak > LIMIT_BYTES:
        reason = "RSS_LIMIT"
    elif rc != 0:
        reason = "PROCESS_FAILED"
result = {
    "status": reason,
    "exitCode": rc,
    "elapsedSeconds": elapsed,
    "peakRssBytes": peak,
    "wallLimitSeconds": LIMIT_SECONDS,
    "rssLimitBytes": LIMIT_BYTES,
}
with status.open("x", encoding="utf-8") as out:
    json.dump(result, out, indent=2)
    out.write("\n")
print(json.dumps(result, indent=2))
raise SystemExit(0 if reason == "COMPLETED" else 1)
