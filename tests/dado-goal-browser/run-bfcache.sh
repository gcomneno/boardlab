#!/usr/bin/env bash
set -euo pipefail

browser_tests_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
cd -- "$browser_tests_dir"
if [[ ! -f node_modules/@playwright/test/cli.js ]]; then
  printf '%s\n' 'Existing @playwright/test dependency is missing in tests/dado-goal-browser/node_modules. No installation performed.' >&2
  exit 1
fi

export SP02_BFCACHE_ARTIFACTS_DIR="${SP02_BFCACHE_ARTIFACTS_DIR:-$browser_tests_dir/test-results/bfcache-host}"
if [[ "$SP02_BFCACHE_ARTIFACTS_DIR" != /* ]]; then
  printf '%s\n' 'SP02_BFCACHE_ARTIFACTS_DIR must be an absolute path visible to both Node and Chromium.' >&2
  exit 1
fi
# Snap has a private /tmp. Put profiles, Playwright artifacts and downloads in
# this non-hidden home/workspace directory, shared with the host Node process.
export TMPDIR="$SP02_BFCACHE_ARTIFACTS_DIR/tmp"
mkdir -p -- "$TMPDIR" "$SP02_BFCACHE_ARTIFACTS_DIR/downloads"
export PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH="${PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH:-/snap/bin/chromium}"
exec node ./node_modules/@playwright/test/cli.js test \
  --config=playwright.bfcache.config.mjs "$@"
