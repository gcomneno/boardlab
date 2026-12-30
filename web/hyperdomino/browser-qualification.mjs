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
  ["structure.mjs", "text/javascript; charset=utf-8"],
  ["sessions.mjs", "text/javascript; charset=utf-8"],
  ["gameplay.mjs", "text/javascript; charset=utf-8"],
  ["structure-levels.json", "application/json"],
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
  await expect(page.locator("#feedback-label")).toHaveText("Tessere differenti");
  await expect(page.locator('[data-i18n="swapBits"]')).toHaveText("Scambia metà di tessera");
  await expect(bits.first()).toHaveAttribute("aria-label", /metà di tessera: (Punto|Vuoto)/);

  async function checkState(state, target) {
    await expect(page.locator("#current-hex"))
      .toHaveText(state.configuration);

    await expect(page.locator("#remaining"))
      .toHaveText(String(state.remaining));

    await expect(page.locator("#consumed"))
      .toHaveText(String(state.consumed));

    await expect(page.locator("#status"))
      .toHaveAttribute("data-result", "ongoing");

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
      .toHaveAttribute("data-result", "ongoing");

    await expect(page.locator("#score")).toHaveText("—");
    await expect(page.locator("#domino")).toBeEnabled();

    for (let index = level.witness.length - 1; index >= 0; index--) {
      await page.locator("#undo").click();
      await checkState(level.trace[index], level.target);
      undoTransitions++;
    }

    await expect(page.locator("#undo")).toBeDisabled();

    await expect(page.locator("#undone"))
      .toHaveText(String(level.witness.length));

    for (const move of level.witness) {
      await play(move);
    }

    await page.locator("#domino").click();

    await expect(page.locator("#status"))
      .toHaveAttribute("data-result", "win");

    const expectedScore = Math.floor(
      1000 * (level.budget + 1 - level.witness.length) /
      (level.budget + 1 + level.witness.length),
    );

    await expect(page.locator("#score"))
      .toHaveText(String(expectedScore));

    await expect(page.locator("#undo")).toBeDisabled();
    await expect(page.locator("#domino")).toBeDisabled();
    await expect(page.locator("[data-operator]:visible:enabled"))
      .toHaveCount(0);

    await page.locator("#restart").click();
    await checkState(level.trace[0], level.target);
    await expect(page.locator("#undone")).toHaveText("0");
    await expect(page.locator("#score")).toHaveText("—");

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

  await page.locator("#domino").click();

  await expect(page.locator("#status"))
    .toHaveAttribute("data-result", "ongoing");

  await expect(page.locator("#consumed")).toHaveText("0");
  await expect(page.locator("#score")).toHaveText("—");

  console.log("BROWSER_WRONG_CONFIRMATION=PASS");

  await play(opposite);
  await play(witness);
  await play(opposite);

  await expect(page.locator("#remaining")).toHaveText("0");

  await expect(page.locator("#status"))
    .toHaveAttribute("data-result", "ongoing");

  await expect(page.locator("#domino")).toBeEnabled();
  await page.locator("#domino").click();

  await expect(page.locator("#status"))
    .toHaveAttribute("data-result", "loss");

  await expect(page.locator("[data-operator]:visible:disabled"))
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
  await expect(page.locator("#feedback-label")).toHaveText("Different tiles");
  await expect(page.locator('[data-i18n="swapBits"]')).toHaveText("Swap tile halves");
  await expect(bits.first()).toHaveAttribute("aria-label", /tile half: (Dot|Blank)/);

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


  const structural = JSON.parse(
    await readFile(
      new URL("./structure-fixtures.json", import.meta.url),
      "utf8",
    ),
  );

  const touch = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });

  touch.setDefaultTimeout(5000);

  touch.on("pageerror", (error) => errors.push(error.message));
  touch.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  await touch.goto(address);
  await expect(touch.locator("#mode")).toBeEnabled();

  const touchBits = touch.locator("#current-board button.bit");

  async function tapMove(move) {
    await touchBits.nth(
      (move.depth ?? 0) * 8 + move.cell,
    ).tap();

    const control = touch.locator(
      `[data-operator="${move.operator}"]`,
    );

    await expect(control).toBeEnabled();
    await control.tap();
  }

  async function checkStructuralState(state, mode) {
    await expect(touch.locator("#current-hex"))
      .toHaveText(state.configuration);

    await expect(touch.locator("#remaining"))
      .toHaveText(String(state.remaining));

    await expect(touch.locator("#consumed"))
      .toHaveText(String(state.consumed));

    await expect(touch.locator("#status"))
      .toHaveAttribute("data-result", "ongoing");

    const expected = [];

    for (let depth = 0; depth < 8; depth++) {
      for (let cell = 0; cell < 8; cell++) {
        const value = parseInt(
          state.configuration.slice(cell * 2, cell * 2 + 2), 16,
        );

        expected.push(String((value >> (7 - depth)) & 1));
      }
    }

    assert.deepEqual(await touchBits.allTextContents(), expected);

    if (mode === "symmetry") {
      await expect(touch.locator("#differences"))
        .toHaveText(String(state.feedback.mixedOrbits.length));

      const highlighted = await touchBits.evaluateAll(
        (elements) => elements.flatMap((element, index) =>
          element.classList.contains("mismatch")
            ? [(index % 8) * 8 + Math.floor(index / 8)]
            : [],
        ).sort((a, b) => a - b),
      );

      assert.deepEqual(
        highlighted,
        state.feedback.violatingPositions,
      );
    } else {
      await expect(touch.locator("#differences"))
        .toHaveText(String(state.discoveredProperties.length));
    }
  }

  let touchTransitions = 0;
  let touchUndos = 0;

  for (const mode of ["symmetry", "exploration"]) {
    await touch.locator("#mode").selectOption(mode);

    await expect(touch.locator("#target-panel")).toBeHidden();

    await expect(touch.locator("#level option"))
      .toHaveCount(structural[mode].length);

    const complement = touch.locator('[data-operator="C"]');

    if (mode === "symmetry") {
      await expect(complement).toBeHidden();
    } else {
      await expect(complement).toBeVisible();
    }

    for (const entry of structural[mode]) {
      await touch.locator("#level").selectOption(entry.id);
      await touch.locator("#restart").tap();

      await checkStructuralState(entry.trace[0], mode);

      for (const [index, move] of entry.witness.entries()) {
        await tapMove(move);
        await checkStructuralState(entry.trace[index + 1], mode);
        touchTransitions++;
      }

      await expect(touch.locator("#status"))
        .toHaveAttribute("data-result", "ongoing");

      await expect(touch.locator("#score")).toHaveText("—");
      await expect(touch.locator("#domino")).toBeEnabled();

      for (let index = entry.witness.length - 1; index >= 0; index--) {
        await touch.locator("#undo").tap();
        await checkStructuralState(entry.trace[index], mode);
        touchUndos++;
      }

      await expect(touch.locator("#undo")).toBeDisabled();

      await expect(touch.locator("#undone"))
        .toHaveText(String(entry.witness.length));

      for (const move of entry.witness) {
        await tapMove(move);
      }

      await touch.locator("#domino").tap();

      await expect(touch.locator("#status"))
        .toHaveAttribute("data-result", "win");

      const expectedScore = Math.floor(
        1000 * (entry.budget + 1 - entry.witness.length) /
        (entry.budget + 1 + entry.witness.length),
      );

      await expect(touch.locator("#score"))
        .toHaveText(String(expectedScore));

      await expect(touch.locator("#undo")).toBeDisabled();
      await expect(touch.locator("#domino")).toBeDisabled();
      await expect(touch.locator("[data-operator]:visible:enabled"))
        .toHaveCount(0);

      await touch.locator("#restart").tap();
      await checkStructuralState(entry.trace[0], mode);
      await expect(touch.locator("#undone")).toHaveText("0");
      await expect(touch.locator("#score")).toHaveText("—");

      console.log(`TOUCH_LEVEL_${entry.id}=PASS`);
    }
  }

  await touch.locator("#mode").selectOption("sandbox");

  await expect(touch.locator("#remaining")).toHaveText("∞");
  await expect(touch.locator("#domino")).toBeHidden();
  await expect(touch.locator("#score-metric")).toBeHidden();
  await expect(touch.locator("#undone-metric")).toBeHidden();
  await expect(touch.locator("#target-panel")).toBeHidden();

  const sandboxInitial = await touch.locator("#current-hex").textContent();

  await tapMove({ operator: "C", cell: 0, depth: null });

  await expect(touch.locator("#current-hex"))
    .toHaveText("ff00000000000000");

  await expect(touch.locator("#status"))
    .toHaveAttribute("data-result", "ongoing");

  await touch.locator("#undo").tap();

  await expect(touch.locator("#current-hex"))
    .toHaveText(sandboxInitial);

  console.log("TOUCH_SANDBOX=PASS");

  for (const mode of [
    "reconstruction", "symmetry", "exploration", "sandbox",
  ]) {
    await touch.locator("#mode").selectOption(mode);

    for (const language of ["it", "en"]) {
      const before = await touch.locator("#current-hex").textContent();

      await touch.locator("#language").selectOption(language);

      await expect(touch.locator("html"))
        .toHaveAttribute("lang", language);

      await expect(touch.locator("#current-hex")).toHaveText(before);

      for (const width of [320, 390, 768, 1280]) {
        await touch.setViewportSize({ width, height: 844 });

        const layout = await touch.evaluate(() => {
          const rect = (selector) =>
            document.querySelector(selector).getBoundingClientRect();

          return {
            viewport: document.documentElement.clientWidth,
            content: document.documentElement.scrollWidth,
            boardBottom: rect("#current-board").bottom,
            boardRight: rect("#current-board").right,
            controlsLeft: rect(".controls").left,
            targetRight: rect("#target-panel").right,
            controlsTop: rect(".controls").top,
            targetTop: rect("#target-panel").top,
            targetHidden: document.querySelector("#target-panel").hidden,
            minimumOperatorHeight: Math.min(
              ...Array.from(
                document.querySelectorAll("[data-operator]:not([hidden])"),
                (element) => element.getBoundingClientRect().height,
              ),
            ),
          };
        });

        assert.ok(
          layout.content <= layout.viewport + 1,
          `Overflow: ${mode}/${language}/${width}`,
        );

        if (width >= 1050) {
          assert.ok(
            layout.controlsLeft >= layout.boardRight - 1,
            `Board/operator overlap: ${mode}/${language}/${width}`,
          );

          if (!layout.targetHidden) {
            assert.ok(
              layout.controlsLeft >= layout.targetRight - 1,
              `Target/operator overlap: ${mode}/${language}/${width}`,
            );
          }
        } else {
          assert.ok(
            layout.controlsTop >= layout.boardBottom - 1,
            `Mobile control order: ${mode}/${language}/${width}`,
          );
        }
        assert.ok(layout.minimumOperatorHeight >= 44);

        if (width <= 720 && !layout.targetHidden) {
          assert.ok(layout.controlsTop < layout.targetTop);
        }

        console.log(`TOUCH_LAYOUT_${mode}_${language}_${width}=PASS`);
      }
    }
  }

  for (const mode of [
    "reconstruction", "symmetry", "exploration", "sandbox",
  ]) {
    await touch.locator("#mode").selectOption(mode);

    await expect(touch.locator("#visual-style")).toHaveCount(0);
    await expect(touch.locator("#current-hex")).toBeHidden();
    await expect(touch.locator("#target-hex")).toBeHidden();

    await expect(touch.locator("#current-board .bit"))
      .toHaveCount(64);

    await expect(touch.locator('#current-board .bit[data-half="upper"]'))
      .toHaveCount(32);

    await expect(touch.locator('#current-board .bit[data-half="lower"]'))
      .toHaveCount(32);

    const appearance = await touchBits.evaluateAll(elements =>
      elements.map(element => ({
        label: element.getAttribute("aria-label"),
        color: getComputedStyle(element).color,
        value: element.textContent,
        dot: getComputedStyle(element, "::before").content,
      })),
    );

    for (const item of appearance) {
      assert.ok(item.label);
      assert.ok(["0", "1"].includes(item.value));
      assert.ok(
        ["transparent", "rgba(0, 0, 0, 0)"].includes(item.color),
        "Numeric bit must not be visible",
      );

      if (item.value === "1") {
        assert.notEqual(item.dot, "none");
        assert.notEqual(item.dot, "normal");
      }
    }

    console.log(`DOMINO_ONLY_${mode}=PASS`);
  }

  console.log("DOMINO_ONLY_GATE=PASS");
  console.log("BROWSER_EXPLICIT_CONFIRMATIONS=25");
  console.log("BROWSER_SCORE_VERIFICATIONS=25");

  console.log(`TOUCH_WITNESS_TRANSITIONS=${touchTransitions}`);
  console.log(`TOUCH_UNDO_TRANSITIONS=${touchUndos}`);
  console.log("MULTIMODE_TOUCH_SIMULATION=PASS");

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
