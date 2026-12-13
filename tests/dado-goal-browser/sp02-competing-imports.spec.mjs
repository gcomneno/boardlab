import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const URL = "http://127.0.0.1:4173/web/dado-goal/";
const MANAGER = "dado-goal.manager.v1";
const GENERATION = "dado-goal.global-save-generation.v1";
const JOURNAL = "dado-goal.global-save-transaction.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const IMAGE_KEYS = [
  "dado-goal.team-management.v1", MANAGER, "dado-goal.tournament.v1",
  "dado-goal.tournament-recovery.v1", "dado-goal.cup.v1",
  "dado-goal.cup-archive.v1", "dado-goal.cup-recovery.v1",
  GENERATION, JOURNAL, MULTIPLAYER,
];

async function ready(page) {
  await page.goto(URL);
  await expect.poll(() => page.locator("#team-0 option").count()).toBeGreaterThan(2);
}

function snapshot(page) {
  return page.evaluate(keys =>
    Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
  IMAGE_KEYS);
}

async function createManager(page, teamIndex) {
  const team = await page.locator("#team-0 option").nth(teamIndex).getAttribute("value");
  expect(team).toBeTruthy();
  await page.locator("#team-0").selectOption(team);
  await page.locator("#manager-new-0").click();
  await expect(page.locator("#manager-dashboard")).toBeVisible();
  expect(JSON.parse((await snapshot(page))[MANAGER]).club.providerTeamId).toBe(team);
  return team;
}

async function exportSave(page, name) {
  const next = page.waitForEvent("download");
  await page.locator("#game-export").evaluate(button => button.click());
  const buffer = await readFile(await (await next).path());
  await expect(page.locator("#game-save-status")).toHaveText("Salvataggio creato.");
  return { name, mimeType: "application/json", buffer };
}

test("SP-02 two imports staged from one generation admit only the first committed replacement", async ({ browser, context, page }) => {
  const fixture = await browser.newContext({ acceptDownloads: true });
  let obsolete;
  let latest;
  let winningManager;
  try {
    const source = await fixture.newPage();
    await ready(source);
    obsolete = await exportSave(source, "sp02-empty-manager.json");
    expect(JSON.parse(obsolete.buffer.toString()).persistent.manager).toBeNull();
    await createManager(source, 2);
    latest = await exportSave(source, "sp02-new-manager.json");
    winningManager = JSON.parse(latest.buffer.toString()).persistent.manager;
    expect(winningManager).not.toBeNull();
  } finally {
    await fixture.close();
  }

  const winner = await context.newPage();
  try {
    await ready(winner);
    const oldTeam = await createManager(winner, 1);
    expect(oldTeam).not.toBe(winningManager.club.providerTeamId);
    await ready(page);
    const preserve = '{"seat":2,"note":"synthetic competing-import sentinel"}';
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
      key: MULTIPLAYER, value: preserve,
    });
    const before = await snapshot(page);
    expect(before[MANAGER]).not.toBeNull();
    expect(before[JOURNAL]).toBeNull();

    // Pause only the stale tab's exclusive request after real shared admission.
    // The competing import and the resumed request both use the real Web Lock.
    await page.evaluate(() => {
      const request = LockManager.prototype.request;
      const persistence = "dado-goal.single-player.persistence";
      let sharedCompleted = false;
      LockManager.prototype.request = function(name, options, callback) {
        if (name === persistence && options?.mode === "shared") {
          return request.call(this, name, options, callback).then(value => {
            sharedCompleted = true;
            return value;
          });
        }
        if (name === persistence && options?.mode === "exclusive" && sharedCompleted) {
          LockManager.prototype.request = request;
          return new Promise(resolve => {
            window.sp02ResumeOlderImport = resolve;
          }).then(() => request.call(this, name, options, callback));
        }
        return request.apply(this, arguments);
      };
    });

    const rejected = [];
    page.on("console", message => {
      if (message.type() === "error") rejected.push(message.text());
    });
    const rejectedDialog = page.waitForEvent("dialog").then(async dialog => {
      const message = dialog.message();
      await dialog.accept();
      return message;
    });
    await page.locator("#game-import-file").setInputFiles(obsolete);
    await expect.poll(() => page.evaluate(() => typeof window.sp02ResumeOlderImport))
      .toBe("function");
    expect(await snapshot(winner)).toEqual(before);

    // The valid newer import makes the old prepared source generation obsolete.
    await winner.locator("#game-import-file").setInputFiles(latest);
    await expect(winner.locator("#game-save-status")).toHaveText("Salvataggio caricato.");
    const committed = await snapshot(winner);
    expect(JSON.parse(committed[MANAGER])).toEqual(winningManager);
    expect(Number(committed[GENERATION])).toBe(Number(before[GENERATION]) + 1);
    expect(committed[JOURNAL]).toBeNull();
    expect(committed[MULTIPLAYER]).toBe(preserve);
    await winner.locator("#manager-disclosure").evaluate(disclosure => { disclosure.open = true; });
    const winningClub = await winner.locator("#manager-club-name").innerText();
    expect(winningClub).not.toBe("—");

    await page.evaluate(() => window.sp02ResumeOlderImport());
    expect(await rejectedDialog).toMatch(/non valido o non supportato/);
    await expect.poll(() => rejected.some(message => message.includes("STALE_GENERATION")))
      .toBe(true);
    await expect(page.locator("#game-save-status")).not.toHaveText("Salvataggio caricato.");
    expect(await snapshot(page)).toEqual(committed);

    await page.reload();
    await expect(page.locator("#game-import")).toBeEnabled();
    await page.locator("#manager-disclosure").evaluate(disclosure => { disclosure.open = true; });
    await expect(page.locator("#manager-club-name")).toHaveText(winningClub);
    expect(await snapshot(page)).toEqual(committed);
  } finally {
    await page.evaluate(() => window.sp02ResumeOlderImport?.()).catch(() => {});
    await winner.close();
  }
});
