import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const require = createRequire(
  new URL("../../tests/dado-goal-browser/package.json", import.meta.url),
);

const { chromium, expect } = require("@playwright/test");

const fixture = JSON.parse(
  await readFile(new URL("./fixtures.json", import.meta.url), "utf8"),
);

const assets = new Map([
  ["index.html", "text/html; charset=utf-8"],
  ["style.css", "text/css; charset=utf-8"],
  ["app.mjs", "text/javascript; charset=utf-8"],
  ["i18n.mjs", "text/javascript; charset=utf-8"],
  ["engine.mjs", "text/javascript; charset=utf-8"],
  ["reconstruction.mjs", "text/javascript; charset=utf-8"],
  ["levels.json", "application/json"],
]);

const server = createServer(async (request, response) => {
  const path = new URL(request.url, "http://localhost").pathname;
  const name = path === "/" ? "index.html" : path.slice(1);

  if (!assets.has(name)) {
    response.writeHead(404);
    response.end();
    return;
  }

  try {
    const content = await readFile(new URL(`./${name}`, import.meta.url));

    response.writeHead(200, {
      "Content-Type": assets.get(name),
      "Cache-Control": "no-store",
    });

    response.end(content);
  } catch {
    response.writeHead(500);
    response.end();
  }
});

let browser;

try {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });

  const address = `http://127.0.0.1:${server.address().port}/`;

  browser = await chromium.launch({
    headless: true,
    timeout: 10000,
  });

  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });

  page.setDefaultTimeout(5000);

  const errors = [];

  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });

  await page.goto(address);

  await expect(page.locator("#level")).toBeEnabled();
  await expect(page.locator("#level option")).toHaveCount(12);
  await expect(page.locator("#current-board button.bit")).toHaveCount(64);
  await expect(page.locator("#target-board .bit")).toHaveCount(64);

  const bits = page.locator("#current-board button.bit");

  async function checkState(state, target) {
    await expect(page.locator("#current-hex"))
      .toHaveText(state.configuration);

    await expect(page.locator("#remaining"))
      .toHaveText(String(state.remaining));

    await expect(page.locator("#consumed"))
      .toHaveText(String(state.consumed));

    await expect(page.locator("#status"))
      .toHaveAttribute("data-result", state.result ?? "ongoing");

    const expected = [];
    let differences = 0;

    for (let depth = 0; depth < 8; depth++) {
      for (let cell = 0; cell < 8; cell++) {
        const offset = cell * 2;

        const value =
          (parseInt(state.configuration.slice(offset, offset + 2), 16)
            >> (7 - depth)) & 1;

        const goal =
          (parseInt(target.slice(offset, offset + 2), 16)
            >> (7 - depth)) & 1;

        expected.push(String(value));
        differences += Number(value !== goal);
      }
    }

    assert.deepEqual(await bits.allTextContents(), expected);

    await expect(page.locator("#differences"))
      .toHaveText(String(differences));

    await expect(page.locator("#current-board .bit.mismatch"))
      .toHaveCount(differences);
  }

  async function play(move) {
    const index = (move.depth ?? 0) * 8 + move.cell;

    await bits.nth(index).click();

    const control = page.locator(
      `[data-operator="${move.operator}"]`,
    );

    await expect(control).toBeEnabled();
    await control.click();
  }

  let transitions = 0;
  let undoTransitions = 0;

  for (const level of fixture.levels) {
    await page.locator("#level").selectOption(level.id);

    // Also resets the initially selected level.
    await page.locator("#restart").click();

    await expect(page.locator("#target-hex"))
      .toHaveText(level.target);

    await checkState(level.trace[0], level.target);
    await expect(page.locator("#undo")).toBeDisabled();

    for (const [index, move] of level.witness.entries()) {
      await play(move);
      await checkState(level.trace[index + 1], level.target);
      transitions++;
    }

    await expect(page.locator("#status"))
      .toHaveAttribute("data-result", "win");

    await expect(page.locator("[data-operator]:disabled"))
      .toHaveCount(5);

    for (let index = level.witness.length - 1; index >= 0; index--) {
      await page.locator("#undo").click();
      await checkState(level.trace[index], level.target);
      undoTransitions++;
    }

    await expect(page.locator("#undo")).toBeDisabled();

    await play(level.witness[0]);
    await page.locator("#restart").click();
    await checkState(level.trace[0], level.target);

    console.log(`BROWSER_LEVEL_${level.id}=PASS`);
  }

  console.log(`BROWSER_WITNESS_TRANSITIONS=${transitions}`);
  console.log(`BROWSER_UNDO_TRANSITIONS=${undoTransitions}`);

  // A reversible detour consumes the complete budget without
  // reaching the target of the first one-move level.
  const first = fixture.levels[0];

  await page.locator("#level").selectOption(first.id);
  await page.locator("#restart").click();

  const witness = first.witness[0];

  assert.ok(["R_UP", "R_DOWN"].includes(witness.operator));

  const opposite = {
    ...witness,
    operator: witness.operator === "R_UP" ? "R_DOWN" : "R_UP",
  };

  assert.equal(first.budget, 3);

  await play(opposite);
  await play(witness);
  await play(opposite);

  await expect(page.locator("#remaining")).toHaveText("0");

  await expect(page.locator("#status"))
    .toHaveAttribute("data-result", "loss");

  await expect(page.locator("[data-operator]:disabled"))
    .toHaveCount(5);

  await page.locator("#undo").click();

  await expect(page.locator("#status"))
    .toHaveAttribute("data-result", "ongoing");

  console.log("BROWSER_LOSS_AND_RECOVERY=PASS");

  await page.locator("#restart").click();

  await bits.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(bits.nth(1)).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await expect(bits.nth(9)).toBeFocused();

  await expect(bits.nth(9))
    .toHaveAttribute("aria-pressed", "true");

  await expect(page.locator("#selection"))
    .toHaveText("Cella 1 · Profondità 1");

  console.log("KEYBOARD_NAVIGATION=PASS");

  const beforeLanguageChange =
    await page.locator("#current-hex").textContent();

  await page.locator("#language").selectOption("en");

  await expect(page.locator("html")).toHaveAttribute("lang", "en");

  await expect(page.locator("#current-title"))
    .toHaveText("Current configuration");

  await expect(page.locator("#selection"))
    .toHaveText("Cell 1 · Depth 1");

  await expect(page.locator("#current-hex"))
    .toHaveText(beforeLanguageChange);

  await page.locator("#language").selectOption("it");

  await expect(page.locator("html")).toHaveAttribute("lang", "it");

  console.log("BROWSER_LANGUAGE_SWITCH=PASS");

  for (const language of ["it", "en"]) {
    await page.locator("#language").selectOption(language);

    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });

      const layout = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
      }));

      assert.ok(
        layout.content <= layout.viewport + 1,
        `Horizontal overflow at ${width}px (${language}): ${JSON.stringify(layout)}`,
      );

      console.log(`RESPONSIVE_${language}_${width}px=PASS`);
    }
  }

  assert.deepEqual(errors, []);

  console.log("BROWSER_RUNTIME_ERRORS=0");
  console.log("BROWSER_E2E=PASS");
} finally {
  try {
    if (browser) {
      await browser.close();
    }
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}
