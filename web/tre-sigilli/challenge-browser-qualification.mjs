import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { challenges } from "./challenge-fixtures.mjs";
import { applyMove } from "./engine.mjs";

const require = createRequire(new URL("../../tests/dado-goal-browser/package.json", import.meta.url));
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "@playwright/test");
const types = { html: "text/html", css: "text/css", mjs: "text/javascript", svg: "image/svg+xml" };
const server = createServer(async (req, res) => {
  const name = new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  const type = types[name.split(".").at(-1)];
  if (!type || !/^(?:assets\/visual-edition\/)?[a-zA-Z0-9._-]+$/.test(name)) {
    res.writeHead(404).end(); return;
  }
  try {
    const content = await readFile(new URL(name, import.meta.url));
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" });
    res.end(content);
  } catch { res.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE || undefined });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("requestfailed", r => errors.push(r.url() + ": " + r.failure()?.errorText));
  page.on("response", r => { if (r.status() >= 400 && !r.url().endsWith("/favicon.ico")) errors.push(r.url() + ": " + r.status()); });
  // Intercept delivery only in this test, leaving the real worker and computation intact.
  await page.addInitScript(() => {
    window.__holdChallenge = false;
    window.__held = [];
    const Native = window.Worker;
    window.Worker = class extends Native {
      set onmessage(handler) {
        super.onmessage = event => {
          if (window.__holdChallenge && event.data?.type === "challenge-result") {
            window.__held.push(() => handler(event));
          } else handler(event);
        };
      }
    };
  });
  const url = `http://127.0.0.1:${server.address().port}/`;
  await page.goto(url);
  const el = selector => page.locator(selector);
  const cell = i => el("#board .cell").nth(i);
  const occupancy = () => el("#board .cell").evaluateAll(cells => cells.map(c =>
    c.querySelector(".seal.north") ? "north" : c.querySelector(".seal.south") ? "south" : null));
  async function move(m) {
    if (m.type === "place") await cell(m.cell).click();
    else {
      await cell(m.origin).click();
      await cell(m.destination).click();
    }
  }
  async function waitText(selector, pattern) {
    await page.waitForFunction(([selector, source]) => new RegExp(source).test(document.querySelector(selector).textContent),
      [selector, pattern.source]);
  }
  await el("#language").selectOption("en");
  await el("#mode").selectOption("challenge");
  assert.equal(await el("#board-size").inputValue(), "4");
  assert(await el("#board-size").isDisabled());
  assert(await el("#strategy-panel").isHidden());
  assert(await el("#guided-toggle").isDisabled());
  let checked = 0;
  let demonstration = 0;
  for (const challenge of challenges) {
    await el("#challenge-id").selectOption(challenge.id);
    assert.deepEqual(await occupancy(), challenge.state.cells);
    assert((await el("#challenge-objective").textContent()).includes(`${challenge.state.turn}/18`));
    const opponent = challenge.state.turn % 2 === 0 ? "south" : "north";
    await cell(challenge.state.cells.indexOf(opponent)).click();
    assert.deepEqual(await occupancy(), challenge.state.cells);
    assert.equal(await el("#challenge-feedback").textContent(), "");
    for (const choice of challenge.choices) {
      await el("#challenge-retry").click();
      assert.deepEqual(await occupancy(), challenge.state.cells);
      await move(choice.move);
      const accepted = choice.utility === challenge.utility;
      await waitText("#challenge-feedback", accepted ? /Correct!/ : /changes the proven outcome/);
      assert.deepEqual(await occupancy(), applyMove(challenge.state,choice.move).cells);
      assert(await cell(0).isDisabled());
      checked++;
    }
    const choice = challenge.choices.find(c => c.utility === challenge.utility);
    await el("#challenge-retry").click();
    await move(choice.move);
    await waitText("#challenge-feedback", /Correct!/);
    let s = applyMove(challenge.state, choice.move);
    for (const step of choice.line) {
      await el("#challenge-next").click();
      s = applyMove(s, step);
      assert.deepEqual(await occupancy(), s.cells);
      demonstration++;
    }
    assert(await el("#challenge-next").isDisabled());
    await waitText("#challenge-replay", /Demonstration complete/);
    await el("#language").selectOption("it");
    await waitText("#challenge-feedback", /Corretto!/);
    await waitText("#challenge-replay", /Dimostrazione completata/);
    await el("#language").selectOption("en");
  }
  // Old worker deliveries are harmless after reset, and after leaving challenge mode.
  const challenge = challenges[0];
  await el("#challenge-id").selectOption(challenge.id);
  for (const action of ["retry", "local"]) {
    await page.evaluate(() => { window.__holdChallenge = true; });
    await move(challenge.choices[0].move);
    await page.waitForFunction(() => window.__held.length === 1);
    if (action === "retry") await el("#challenge-retry").click();
    else await el("#mode").selectOption("local");
    const snapshot = await occupancy();
    await page.evaluate(() => { window.__held.shift()(); window.__holdChallenge = false; });
    assert.deepEqual(await occupancy(), snapshot);
    if (action === "retry") assert.equal(await el("#challenge-feedback").textContent(), "");
  }
  assert(await el("#challenge-panel").isHidden());
  assert(!(await el("#board-size").isDisabled()));
  await el("#board-size").selectOption("5");
  await el("#new").click();
  assert.equal(await el("#board .cell").count(),25);
  await cell(0).click();
  assert.equal((await occupancy())[0],"north");
  await el("#board-size").selectOption("4");
  await el("#new").click();
  await el("#mode").selectOption("ai");
  await cell(0).click();
  await page.waitForFunction(() => document.querySelectorAll(".seal.south").length === 1);
  await el("#guided-toggle").click();
  await el("#guided-suggest").click();
  await waitText("#guided-explanation", /Suggested move highlighted/);
  await el("#guided-accept").click();
  await page.waitForFunction(() => document.querySelectorAll(".seal.south").length === 1);
  await el("#mode").selectOption("ai_vs_ai");
  await page.waitForFunction(() => document.querySelectorAll(".seal.north").length >= 1);
  await el("#mode").selectOption("challenge");
  assert.equal(await el("#board .cell").count(),16);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  await page.setViewportSize({ width: 1280, height: 900 });
  await el("#challenge-id").selectOption("placement-choice");
  const desktop = challenges[2];
  await move(desktop.choices.find(c => c.utility === desktop.utility).move);
  await waitText("#challenge-feedback", /Correct!/);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  assert.deepEqual(errors, []);
  console.log(`BROWSER_CHOICES=${checked} DEMONSTRATION_STEPS=${demonstration} STALE_RESPONSES=2`);
  console.log("BROWSER_MODES_LOCAL_AI_GUIDED_AI_VS_AI=PASS");
  console.log("BROWSER_MOBILE_AND_DESKTOP_VIEWPORT_EN_IT=PASS");
  console.log("CHALLENGE_BROWSER_QUALIFICATION=PASS");
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
