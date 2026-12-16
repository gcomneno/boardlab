import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";
import {
  GLOBAL_SAVE_GENERATION_KEY as GENERATION,
  GLOBAL_SAVE_TRANSACTION_KEY as JOURNAL,
  GLOBAL_SAVE_TRANSACTION_KEYS as IMAGES,
} from "../../web/dado-goal/global-save-transaction.mjs";

const URL = "http://127.0.0.1:4173/web/dado-goal/";
const MANAGEMENT = "dado-goal.team-management.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const SENTINEL = '{"seat":1,"purpose":"SP02 ordinary match race"}';

async function startMatch(page) {
  await page.goto(URL);
  await page.locator("#match-disclosure > summary").click();
  for (const [seat, index] of [[0, 1], [1, 2]]) {
    const team = page.locator("#team-" + seat);
    await expect.poll(() => team.locator("option").count()).toBeGreaterThan(2);
    const value = await team.locator("option").nth(index).getAttribute("value");
    expect(value).toBeTruthy();
    await team.selectOption(value);
  }
  await page.locator(".configuration-panel > details > summary").click();
  await page.locator("#hands").fill("1");
  await page.locator("#new").click();
  await expect(page.locator("#roll")).toBeEnabled();
}

async function finishMatch(page, { stageWrite = false } = {}) {
  const button = page.locator("#roll");
  const phase = page.locator("#phase");
  async function status() {
    if (stageWrite && await page.evaluate(() =>
      typeof window.sp02ReleaseMatchWrite === "function"
    )) return "staged";
    if (await button.isEnabled()) return "ready";
    return (await phase.textContent())?.trim() ===
      (await button.textContent())?.trim() ? "finished" : "rolling";
  }
  for (let action = 0; action < 400; action += 1) {
    await expect.poll(status, { timeout: 15_000 })
      .toMatch(stageWrite ? /^(ready|staged)$/ : /^(ready|finished)$/);
    if (await status() === (stageWrite ? "staged" : "finished")) return;
    await button.click();
  }
  throw new Error("Ordinary match did not finish within 400 dice actions");
}

function snapshot(page) {
  return page.evaluate(keys =>
    Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
  [...IMAGES, JOURNAL, MULTIPLAYER]);
}

test("SP-02 staged ordinary match cannot overwrite imported canonical history", async ({
  browser, page, context,
}) => {
  test.setTimeout(90_000);
  let backup;
  let importedMatch;
  const source = await browser.newContext();
  try {
    const exporter = await source.newPage();
    await startMatch(exporter);
    await finishMatch(exporter);
    const raw = await snapshot(exporter);
    const historical = JSON.parse(raw[MANAGEMENT]).matches;
    expect(historical).toHaveLength(1);
    const pending = exporter.waitForEvent("download");
    await exporter.locator("#game-export").evaluate(button => button.click());
    backup = await readFile(await (await pending).path());
    const exported = JSON.parse(backup.toString("utf8")).persistent.management.matches;
    expect(exported).toEqual(historical);
    [importedMatch] = exported;
  } finally {
    await source.close();
  }

  await page.goto(URL);
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value),
    { key: MULTIPLAYER, value: SENTINEL });
  const before = await snapshot(page);
  expect(before[MANAGEMENT]).toBeNull();
  expect(before[JOURNAL]).toBeNull();

  const stale = await context.newPage();
  try {
    // Drop the storage notification: the stale writer must not depend on it.
    await stale.addInitScript(() => {
      window.addEventListener("storage", event => event.stopImmediatePropagation(), true);
    });
    await startMatch(stale);
    await stale.evaluate(() => {
      const request = LockManager.prototype.request;
      const persistence = "dado-goal.single-player.persistence";
      let readCompleted = false;
      LockManager.prototype.request = function(name, options, callback) {
        if (name === persistence && options?.mode === "shared") {
          return request.call(this, name, options, callback).then(value => {
            readCompleted = true;
            return value;
          });
        }
        if (name === persistence && options?.mode === "exclusive" && readCompleted) {
          LockManager.prototype.request = request;
          return new Promise(resolve => {
            window.sp02ReleaseMatchWrite = resolve;
          }).then(() => request.call(this, name, options, callback)).finally(() => {
            window.sp02MatchWriteSettled = true;
          });
        }
        return request.apply(this, arguments);
      };
    });

    // Stop at the queued write. After import, this runtime must become blocked;
    // its frozen roll UI is no longer a match-completion signal.
    await finishMatch(stale, { stageWrite: true });
    await expect(stale.locator("html")).toHaveAttribute("data-save-runtime", "active");
    expect(await snapshot(page)).toEqual(before);

    await page.locator("#game-import-file").setInputFiles({
      name: "sp02-ordinary-history.json",
      mimeType: "application/json",
      buffer: backup,
    });
    await expect(page.locator("#game-save-status"))
      .toHaveText("Salvataggio caricato.");
    const committed = await snapshot(page);
    expect(JSON.parse(committed[MANAGEMENT]).matches).toEqual([importedMatch]);
    expect(Number(committed[GENERATION])).toBe(Number(before[GENERATION]) + 1);
    expect(committed[JOURNAL]).toBeNull();
    expect(committed[MULTIPLAYER]).toBe(SENTINEL);

    await stale.evaluate(() => window.sp02ReleaseMatchWrite());
    await expect.poll(() => stale.evaluate(() => window.sp02MatchWriteSettled)).toBe(true);
    await expect(stale.locator("html")).toHaveAttribute("data-save-runtime", "blocked");
    await expect(stale.locator("#roll")).toBeDisabled();
    await expect(stale.locator("#game-export")).toBeDisabled();
    await expect(stale.locator("#global-save-reload")).toBeVisible();
    await expect(stale.locator("#global-save-reload")).toBeEnabled();
    expect(await snapshot(stale)).toEqual(committed);

    await stale.reload();
    await expect(stale.locator("html")).toHaveAttribute("data-save-runtime", "active");
    await expect(stale.locator("#game-export")).toBeEnabled();
    expect(await snapshot(stale)).toEqual(committed);
  } finally {
    await stale.evaluate(() => window.sp02ReleaseMatchWrite?.()).catch(() => {});
    await stale.close();
  }
});
