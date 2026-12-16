import { defineConfig } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const artifacts = process.env.SP02_BFCACHE_ARTIFACTS_DIR ??
  join(root, "tests/dado-goal-browser/test-results/bfcache");
if (!isAbsolute(artifacts)) throw new Error("SP02_BFCACHE_ARTIFACTS_DIR must be absolute");
const downloads = join(artifacts, "downloads");
mkdirSync(downloads, { recursive: true });

export default defineConfig({
  testDir: ".",
  // Dedicated suffix keeps this qualification out of the ordinary smoke config,
  // whose browser defaults intentionally do not exercise bfcache.
  testMatch: "sp02-bfcache.qualification.mjs",
  outputDir: join(artifacts, "results"),
  fullyParallel: false, workers: 1, retries: 0, timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: [["line"], ["json", { outputFile: join(artifacts, "report.json") }]],
  use: {
    browserName: "chromium", headless: true, reducedMotion: "reduce",
    // Playwright's default disables bfcache. Remove only that testing default;
    // keep the app's ownership, recovery and beforeunload safeguards intact.
    launchOptions: {
      ignoreDefaultArgs: ["--disable-back-forward-cache"],
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),
      downloadsPath: downloads,
    },
    // Avoid tracing/recording instrumentation during lifecycle qualification.
    // The test writes its own trusted-event and notRestoredReasons evidence.
    trace: "off", video: "off", screenshot: "off",
  },
  webServer: {
    command: "python3 -m http.server 4173 --bind 127.0.0.1", cwd: root,
    url: "http://127.0.0.1:4173/web/dado-goal/", reuseExistingServer: false,
    timeout: 15_000,
  },
});
