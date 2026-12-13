import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const URL = "http://127.0.0.1:4173/web/dado-goal/";
const MANAGER = "dado-goal.manager.v1";
const MANAGEMENT = "dado-goal.team-management.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const GENERATION = "dado-goal.global-save-generation.v1";
const JOURNAL = "dado-goal.global-save-transaction.v1";
const UNCHANGED_MULTIPLAYER = '{"seat":2,"note":"synthetic SP-02 import sentinel"}';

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

test("SP-02 import survives a display failure after durable commit", async ({ browser, page }) => {
  const producer = await browser.newContext({ acceptDownloads: true });
  let bytes;
  let expectedClub;
  try {
    const source = await producer.newPage();
    await openGame(source);
    const teamId = await source.locator("#team-0 option").nth(1).getAttribute("value");
    expect(teamId).toBeTruthy();
    await source.locator("#team-0").selectOption(teamId);
    await source.locator("#manager-new-0").click();
    await expect.poll(async () => (await snapshot(source))[MANAGER]).not.toBeNull();
    await source.locator("#manager-disclosure").evaluate(disclosure => { disclosure.open = true; });
    await expect(source.locator("#manager-dashboard")).toBeVisible();
    expectedClub = await source.locator("#manager-club-name").innerText();
    expect(expectedClub).not.toBe("—");

    const downloadPending = source.waitForEvent("download");
    await source.locator("#game-export").evaluate(button => button.click());
    bytes = await readFile(await (await downloadPending).path());
  } finally {
    await producer.close();
  }
  const portable = JSON.parse(bytes.toString("utf8"));
  expect(portable.persistent.manager).not.toBeNull();

  await openGame(page);
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: MULTIPLAYER, value: UNCHANGED_MULTIPLAYER,
  });
  const before = await snapshot(page);
  expect(before[MANAGER]).toBeNull();
  expect(before[JOURNAL]).toBeNull();

  // Throw once from the native value setter used by UI hydration, and only
  // after storage shows the next generation with the journal already cleaned.
  // This changes no app modules and performs no localStorage mutation.
  await page.evaluate(({ manager, generation, journal, previousGeneration }) => {
    const descriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
    if (!descriptor?.set) throw new Error("Missing native input value setter");
    Object.defineProperty(HTMLInputElement.prototype, "value", {
      ...descriptor,
      set(value) {
        const observedGeneration = localStorage.getItem(generation);
        const observedJournal = localStorage.getItem(journal);
        if (this.id === "hands" && observedJournal === null &&
            Number(observedGeneration) === previousGeneration + 1) {
          Object.defineProperty(HTMLInputElement.prototype, "value", descriptor);
          window.sp02RenderFailureObservation = {
            generation: observedGeneration,
            manager: localStorage.getItem(manager),
            journal: observedJournal,
          };
          throw new Error("Synthetic postcommit input render failure");
        }
        descriptor.set.call(this, value);
      },
    });
  }, { manager: MANAGER, generation: GENERATION, journal: JOURNAL, previousGeneration: Number(before[GENERATION]) });

  const dialogPending = page.waitForEvent("dialog").then(async dialog => {
    const message = dialog.message();
    await dialog.accept();
    return message;
  });
  await page.locator("#game-import-file").setInputFiles({
    name: "sp02-render-failure-fixture.json",
    mimeType: "application/json",
    buffer: bytes,
  });
  const message = await dialogPending;
  expect(message).toContain("Il salvataggio potrebbe essere già stato importato.");
  expect(message).toContain("ricarica la pagina");
  await expect(page.locator("#game-save-status")).toHaveText(message);
  await expect(page.locator("#game-export")).toBeDisabled();
  await expect(page.locator("#game-import")).toBeDisabled();
  await expect(page.locator("#manager-new-0")).toBeDisabled();

  const after = await snapshot(page);
  expect(JSON.parse(after[MANAGER])).toEqual(portable.persistent.manager);
  expect(JSON.parse(after[MANAGEMENT])).toEqual(portable.persistent.management);
  expect(after[MULTIPLAYER]).toBe(UNCHANGED_MULTIPLAYER);
  expect(Number(after[GENERATION])).toBe(Number(before[GENERATION]) + 1);
  expect(after[JOURNAL]).toBeNull();
  expect(await page.evaluate(() => window.sp02RenderFailureObservation)).toEqual({
    generation: after[GENERATION], manager: after[MANAGER], journal: null,
  });

  await page.reload();
  await expect(page.locator("#game-import")).toBeEnabled();
  await page.locator("#manager-disclosure").evaluate(disclosure => { disclosure.open = true; });
  await expect(page.locator("#manager-dashboard")).toBeVisible();
  await expect(page.locator("#manager-club-name")).toHaveText(expectedClub);
  expect(await snapshot(page)).toEqual(after);
});
