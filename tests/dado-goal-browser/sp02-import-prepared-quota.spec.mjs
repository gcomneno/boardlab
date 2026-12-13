import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const URL = "http://127.0.0.1:4173/web/dado-goal/";
const MANAGER = "dado-goal.manager.v1";
const GENERATION = "dado-goal.global-save-generation.v1";
const JOURNAL = "dado-goal.global-save-transaction.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const IMAGE_KEYS = [
  "dado-goal.team-management.v1",
  MANAGER,
  "dado-goal.tournament.v1",
  "dado-goal.tournament-recovery.v1",
  "dado-goal.cup.v1",
  "dado-goal.cup-archive.v1",
  "dado-goal.cup-recovery.v1",
  GENERATION,
  JOURNAL,
  MULTIPLAYER,
];

function snapshot(page) {
  return page.evaluate(keys =>
    Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
  IMAGE_KEYS);
}

test("SP-02 import refused at first journal write preserves every existing saved image", async ({ page }) => {
  await page.goto(URL);
  await expect.poll(() => page.locator("#team-0 option").count())
    .toBeGreaterThan(2);

  const downloadPending = page.waitForEvent("download");
  await page.locator("#game-export").evaluate(button => button.click());
  const bytes = await readFile(await (await downloadPending).path());
  expect(JSON.parse(bytes.toString("utf8")).persistent.manager).toBeNull();
  await expect(page.locator("#game-save-status")).toHaveText("Salvataggio creato.");

  const team = await page.locator("#team-0 option").nth(1).getAttribute("value");
  expect(team).toBeTruthy();
  await page.locator("#team-0").selectOption(team);
  await page.locator("#manager-new-0").click();
  await expect(page.locator("#manager-dashboard")).toBeVisible();
  const club = await page.locator("#manager-club-name").innerText();
  const untouchedMultiplayer = '{"seat":2,"note":"synthetic prepared-quota sentinel"}';
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: MULTIPLAYER, value: untouchedMultiplayer,
  });

  const before = await snapshot(page);
  expect(JSON.parse(before[MANAGER]).club.providerTeamId).toBe(team);
  expect(before[JOURNAL]).toBeNull();

  // Throw before the native write of the first prepared import journal. Unlike
  // a cleanup failure, this cannot have created a durable import decision.
  await page.evaluate(({ keys, journal, manager, generation }) => {
    const set = Storage.prototype.setItem;
    const remove = Storage.prototype.removeItem;
    const watched = new Set(keys);
    const writes = [];
    let fault = null;
    Storage.prototype.setItem = function(key, value) {
      if (this === localStorage) {
        if (key === journal && fault === null) {
          const attempted = JSON.parse(value);
          if (attempted.operation === "import" && attempted.phase === "prepared") {
            fault = {
              beforeManager: attempted.before[manager],
              afterManager: attempted.after[manager],
              beforeGeneration: attempted.before[generation],
              existingJournal: this.getItem(journal),
            };
            throw new DOMException("Synthetic quota refusal before journal storage", "QuotaExceededError");
          }
        }
        if (watched.has(key)) writes.push(["set", key]);
      }
      return set.call(this, key, value);
    };
    Storage.prototype.removeItem = function(key) {
      if (this === localStorage && watched.has(key)) writes.push(["remove", key]);
      return remove.call(this, key);
    };
    window.sp02ReadPreparedQuotaProbe = () => {
      Storage.prototype.setItem = set;
      Storage.prototype.removeItem = remove;
      return { fault, writes };
    };
  }, { keys: IMAGE_KEYS, journal: JOURNAL, manager: MANAGER, generation: GENERATION });

  const diagnostics = [];
  page.on("console", message => {
    if (message.type() === "error") diagnostics.push(message.text());
  });
  const denied = page.waitForEvent("dialog").then(async dialog => {
    const message = dialog.message();
    await dialog.accept();
    return message;
  });
  const input = {
    name: "sp02-prepared-quota-backup.json",
    mimeType: "application/json",
    buffer: bytes,
  };
  await page.locator("#game-import-file").setInputFiles(input);
  expect(await denied).toMatch(/non valido o non supportato/);
  await expect.poll(() => diagnostics.some(text => text.includes("TRANSACTION_ABORTED")))
    .toBe(true);
  await expect(page.locator("#game-save-status")).not.toHaveText("Salvataggio caricato.");
  await expect(page.locator("#game-import")).toBeEnabled();

  expect(await page.evaluate(() => window.sp02ReadPreparedQuotaProbe())).toEqual({
    fault: {
      beforeManager: before[MANAGER],
      afterManager: null,
      beforeGeneration: before[GENERATION],
      existingJournal: null,
    },
    writes: [],
  });
  expect(await snapshot(page)).toEqual(before);

  await page.reload();
  await expect(page.locator("#game-import")).toBeEnabled();
  await page.locator("#manager-disclosure").evaluate(disclosure => { disclosure.open = true; });
  await expect(page.locator("#manager-club-name")).toHaveText(club);
  expect(await snapshot(page)).toEqual(before);

  // The exact same download succeeds after removing the fault; this shows
  // the rejected import was a real replacement, not a validation error or no-op.
  await page.locator("#game-import-file").setInputFiles(input);
  await expect(page.locator("#game-save-status")).toHaveText("Salvataggio caricato.");
  const retried = await snapshot(page);
  expect(retried[MANAGER]).toBeNull();
  expect(retried[JOURNAL]).toBeNull();
  expect(retried[MULTIPLAYER]).toBe(untouchedMultiplayer);
  expect(Number(retried[GENERATION])).toBe(Number(before[GENERATION]) + 1);
});
