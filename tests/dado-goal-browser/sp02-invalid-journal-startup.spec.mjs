import { expect, test } from "@playwright/test";
import {
  GLOBAL_SAVE_TRANSACTION_KEY as JOURNAL,
  GLOBAL_SAVE_TRANSACTION_KEYS as IMAGES,
} from "../../web/dado-goal/global-save-transaction.mjs";

const URL = "http://127.0.0.1:4173/web/dado-goal/";
const MANAGER = "dado-goal.manager.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const INVALID_JOURNAL = '{"phase":"prepared"';

const snapshot = page => page.evaluate(keys =>
  Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
  [...IMAGES, JOURNAL, MULTIPLAYER]);

test("SP-02 malformed startup journal preserves evidence and blocks reset", async ({ page }) => {
  await page.goto(URL);
  await expect.poll(() => page.locator("#team-0 option").count()).toBeGreaterThan(2);
  const team = await page.locator("#team-0 option").nth(1).getAttribute("value");
  expect(team).toBeTruthy();
  await page.locator("#team-0").selectOption(team);
  await page.locator("#manager-new-0").click();
  await expect.poll(async () => (await snapshot(page))[MANAGER]).not.toBeNull();

  await page.evaluate(({ journal, invalid, multiplayer }) => {
    localStorage.setItem(multiplayer, '{"seat":2,"scope":"SP02 invalid journal"}');
    localStorage.setItem(journal, invalid);
  }, { journal: JOURNAL, invalid: INVALID_JOURNAL, multiplayer: MULTIPLAYER });
  const blocked = await snapshot(page);
  expect(blocked[JOURNAL]).toBe(INVALID_JOURNAL);
  const dialogs = [];
  page.on("dialog", async dialog => {
    dialogs.push(dialog.type());
    await dialog.dismiss();
  });
  for (let reload = 0; reload < 2; reload++) {
    const startupError = page.waitForEvent("pageerror", {
      predicate: error => error.message.includes("INVALID_JOURNAL"),
    });
    await page.reload();
    await startupError;
    expect(await page.locator("#team-0 option").count()).toBeLessThan(3);
    await page.locator("#reset-local-data").evaluate(button => button.click());
    expect(dialogs).not.toContain("confirm");
    expect(await snapshot(page)).toEqual(blocked);
  }
  // Controlled fixture repair, not a production recovery procedure.
  await page.evaluate(journal => localStorage.removeItem(journal), JOURNAL);
  await page.reload();
  await expect.poll(() => page.locator("#team-0 option").count()).toBeGreaterThan(2);
  expect(await snapshot(page)).toEqual({ ...blocked, [JOURNAL]: null });
});

