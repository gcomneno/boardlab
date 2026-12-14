import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import {
  GLOBAL_SAVE_GENERATION_KEY as GENERATION,
  GLOBAL_SAVE_TRANSACTION_KEY as JOURNAL,
  GLOBAL_SAVE_TRANSACTION_KEYS as IMAGES,
} from "../../web/dado-goal/global-save-transaction.mjs";

const URL = "http://127.0.0.1:4173/web/dado-goal/";
const MANAGER = "dado-goal.manager.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const SENTINEL = '{"seat":1,"purpose":"SP02 reset import race"}';

async function openGame(page) {
  await page.goto(URL);
  await expect.poll(() => page.locator("#team-0 option").count())
    .toBeGreaterThan(2);
}

function snapshot(page) {
  return page.evaluate(keys =>
    Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
  [...IMAGES, JOURNAL, MULTIPLAYER]);
}

async function createManager(page, teamIndex) {
  const selector = page.locator("#team-0");
  const team = await selector.locator("option").nth(teamIndex).getAttribute("value");
  expect(team).toBeTruthy();
  await selector.selectOption(team);
  await page.locator("#manager-new-0").click();
  await expect(page.locator("#manager-dashboard")).toBeVisible();
  expect(JSON.parse((await snapshot(page))[MANAGER]).club.providerTeamId).toBe(team);
  return team;
}

test("SP-02 staged Reset cannot erase a newly imported save", async ({ browser, page, context }) => {
  let artifact;
  let importedManager;
  const source = await browser.newContext();
  try {
    const exporter = await source.newPage();
    await openGame(exporter);
    await createManager(exporter, 2);
    const pending = exporter.waitForEvent("download");
    await exporter.locator("#game-export").evaluate(button => button.click());
    artifact = await readFile(await (await pending).path());
    importedManager = JSON.parse(artifact.toString("utf8")).persistent.manager;
    expect(importedManager).not.toBeNull();
  } finally {
    await source.close();
  }

  await openGame(page);
  const oldTeam = await createManager(page, 1);
  expect(oldTeam).not.toBe(importedManager.club.providerTeamId);
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value),
    { key: MULTIPLAYER, value: SENTINEL });
  const before = await snapshot(page);
  expect(before[JOURNAL]).toBeNull();

  const reset = await context.newPage();
  try {
    await openGame(reset);
    // Pause only the Reset tab's exclusive commit request after its native
    // shared read. Retain the real production coordinator and Web Locks.
    await reset.evaluate(() => {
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
            window.sp02ReleaseReset = resolve;
          }).then(() => request.call(this, name, options, callback));
        }
        return request.apply(this, arguments);
      };
    });

    reset.once("dialog", dialog => dialog.accept());
    await reset.locator("#reset-local-data").evaluate(button => button.click());
    await expect.poll(() => reset.evaluate(() => typeof window.sp02ReleaseReset))
      .toBe("function");
    expect(await snapshot(page)).toEqual(before);

    await page.locator("#game-import-file").setInputFiles({
      name: "sp02-reset-competing-import.json",
      mimeType: "application/json",
      buffer: artifact,
    });
    await expect(page.locator("#game-save-status")).toHaveText("Salvataggio caricato.");
    const committed = await snapshot(page);
    expect(JSON.parse(committed[MANAGER])).toEqual(importedManager);
    expect(Number(committed[GENERATION])).toBe(Number(before[GENERATION]) + 1);
    expect(committed[JOURNAL]).toBeNull();
    expect(committed[MULTIPLAYER]).toBe(SENTINEL);

    const resetRejected = reset.waitForEvent("dialog").then(async dialog => {
      const result = { type: dialog.type(), message: dialog.message() };
      await dialog.accept();
      return result;
    });
    await reset.evaluate(() => window.sp02ReleaseReset());
    expect(await resetRejected).toMatchObject({
      type: "alert",
      message: expect.stringContaining("Reset non completato."),
    });
    expect(await snapshot(reset)).toEqual(committed);

    await reset.reload();
    await expect(reset.locator("#game-export")).toBeEnabled();
    await reset.locator("#manager-disclosure").evaluate(disclosure => { disclosure.open = true; });
    await expect(reset.locator("#manager-club-name")).toHaveText(importedManager.club.name);
    expect(await snapshot(reset)).toEqual(committed);
  } finally {
    await reset.evaluate(() => window.sp02ReleaseReset?.()).catch(() => {});
    await reset.close();
  }
});
