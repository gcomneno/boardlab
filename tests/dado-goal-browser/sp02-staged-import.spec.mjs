import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const URL = "http://127.0.0.1:4173/web/dado-goal/";
const MANAGER = "dado-goal.manager.v1";
const MANAGEMENT = "dado-goal.team-management.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const GENERATION = "dado-goal.global-save-generation.v1";
const JOURNAL = "dado-goal.global-save-transaction.v1";

async function openGame(page) {
  await page.goto(URL);
  await expect.poll(() => page.locator("#team-0 option").count())
    .toBeGreaterThan(2);
}

function snapshot(page) {
  return page.evaluate(keys =>
    Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
  [MANAGER, MANAGEMENT, MULTIPLAYER, GENERATION, JOURNAL]);
}

test("SP-02 staged import cannot replace a Manager save committed by another tab", async ({ context, page }) => {
  await openGame(page);
  const writer = await context.newPage();

  try {
    await openGame(writer);
    const multiplayer = '{"seat":1,"note":"synthetic staged-import sentinel"}';
    await writer.evaluate(({ key, value }) => localStorage.setItem(key, value), {
      key: MULTIPLAYER, value: multiplayer,
    });
    const initial = await snapshot(page);
    expect(initial[MANAGER]).toBeNull();
    expect(initial[JOURNAL]).toBeNull();

    // Export the current empty Manager slot through the supported UI; importing
    // this legitimate backup would clear a Manager career if the fence were wrong.
    const downloadPending = page.waitForEvent("download");
    await page.locator("#game-export").evaluate(button => button.click());
    const bytes = await readFile(await (await downloadPending).path());
    expect(JSON.parse(bytes.toString("utf8")).persistent.manager).toBeNull();
    await expect(page.locator("#game-save-status")).toHaveText("Salvataggio creato.");

    // In the import tab only, pause the real exclusive lock request after its
    // real shared snapshot read returns. The coordinator and native locks still
    // enforce admission; no storage or application function is replaced.
    await page.evaluate(() => {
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
            window.sp02ReleaseStagedImport = resolve;
          }).then(() => request.call(this, name, options, callback));
        }
        return request.apply(this, arguments);
      };
    });

    const rejected = [];
    page.on("console", message => {
      if (message.type() === "error") rejected.push(message.text());
    });
    const dialogPending = page.waitForEvent("dialog").then(async dialog => {
      const message = dialog.message();
      await dialog.accept();
      return message;
    });

    await page.locator("#game-import-file").setInputFiles({
      name: "sp02-staged-import-backup.json",
      mimeType: "application/json",
      buffer: bytes,
    });
    await expect.poll(() => page.evaluate(() =>
      typeof window.sp02ReleaseStagedImport
    )).toBe("function");
    expect(await snapshot(writer)).toEqual(initial);

    // Normal UI write by a different tab, while the stale import is queued.
    const team = await writer.locator("#team-0 option").nth(1).getAttribute("value");
    expect(team).toBeTruthy();
    await writer.locator("#team-0").selectOption(team);
    await writer.locator("#manager-new-0").click();
    await expect(writer.locator("#manager-dashboard")).toBeVisible();

    const committed = await snapshot(writer);
    expect(JSON.parse(committed[MANAGER]).club.providerTeamId).toBe(team);
    expect(committed[MANAGEMENT]).toBe(initial[MANAGEMENT]);
    expect(committed[GENERATION]).toBe(initial[GENERATION]);
    expect(committed[JOURNAL]).toBeNull();
    expect(committed[MULTIPLAYER]).toBe(multiplayer);
    const club = await writer.locator("#manager-club-name").innerText();

    await page.evaluate(() => window.sp02ReleaseStagedImport());
    expect(await dialogPending).toMatch(/non valido o non supportato/);
    await expect.poll(() => rejected.some(message => message.includes("SOURCE_MISMATCH")))
      .toBe(true);
    await expect(page.locator("#game-save-status")).not.toHaveText("Salvataggio caricato.");
    expect(await snapshot(page)).toEqual(committed);

    await page.reload();
    await expect(page.locator("#game-import")).toBeEnabled();
    await page.locator("#manager-disclosure").evaluate(disclosure => { disclosure.open = true; });
    await expect(page.locator("#manager-club-name")).toHaveText(club);
    expect(await snapshot(page)).toEqual(committed);
  } finally {
    await page.evaluate(() => window.sp02ReleaseStagedImport?.()).catch(() => {});
    await writer.close();
  }
});
