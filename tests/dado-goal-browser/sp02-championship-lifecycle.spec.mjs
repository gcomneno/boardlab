import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

const GAME_URL = "http://127.0.0.1:4173/web/dado-goal/";
const TOURNAMENT_KEY = "dado-goal.tournament.v1";

async function prepareSelection(page) {
  await page.locator("#tournament-disclosure > summary")
    .evaluate(element => {
      element.parentElement.open = true;
    });

  const participants = page.locator("#tournament-participants");

  await expect.poll(() => participants.locator("option").count())
    .toBeGreaterThan(3);

  const values = await participants.locator("option").evaluateAll(
    options => options
      .filter(option => option.value && option.textContent?.trim())
      .slice(0, 4)
      .map(option => option.value),
  );

  expect(values).toHaveLength(4);
  await participants.selectOption(values);
}

async function createChampionship(page) {
  await prepareSelection(page);
  await page.locator("#tournament-create")
    .evaluate(button => button.click());
}

async function persistedChampionship(page) {
  return page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
  }, TOURNAMENT_KEY);
}

async function abandonChampionship(page) {
  page.once("dialog", dialog => dialog.accept());
  await page.locator("#tournament-close")
    .evaluate(button => button.click());
}

test("7F stale tab cannot replace an existing championship", async ({
  page, context,
}) => {
  await page.goto(GAME_URL);

  const stale = await context.newPage();
  try {
    await stale.goto(GAME_URL);
    await prepareSelection(stale);

    await createChampionship(page);

    await expect.poll(() => persistedChampionship(page))
      .not.toBeNull();

    const canonical = await persistedChampionship(page);

    // This page still believes no competition exists.
    await stale.locator("#tournament-create")
      .evaluate(button => button.click());

    await expect.poll(() => persistedChampionship(stale))
      .toEqual(canonical);

    expect(await persistedChampionship(page)).toEqual(canonical);
    await expect(stale.locator("#tournament-error"))
      .not.toHaveText("");
  } finally {
    await stale.close();
  }
});

test("7F stale abandonment cannot erase a replacement championship", async ({
  page, context,
}) => {
  await page.goto(GAME_URL);
  await createChampionship(page);

  await expect.poll(() => persistedChampionship(page))
    .not.toBeNull();

  const original = await persistedChampionship(page);
  expect(original).not.toBeNull();

  const stale = await context.newPage();
  try {
    await stale.goto(GAME_URL);
    await expect(stale.locator("#tournament-dashboard"))
      .toHaveJSProperty("hidden", false);

    await abandonChampionship(page);
    await expect.poll(() => persistedChampionship(page))
      .toBeNull();

    await createChampionship(page);

    await expect.poll(() => persistedChampionship(page))
      .not.toBeNull();

    const replacement = await persistedChampionship(page);
    expect(replacement.championshipId)
      .not.toBe(original.championshipId);

    // The stale tab still holds the original championship in memory.
    await abandonChampionship(stale);

    await expect.poll(() => persistedChampionship(page))
      .toEqual(replacement);

    await expect(stale.locator("#tournament-error"))
      .not.toHaveText("");
  } finally {
    await stale.close();
  }
});

test("SP-02 staged championship abandonment cannot erase an imported replacement", async ({
  browser, page, context,
}) => {
  const keys = [
    "dado-goal.team-management.v1", "dado-goal.manager.v1", TOURNAMENT_KEY,
    "dado-goal.tournament-recovery.v1", "dado-goal.cup.v1",
    "dado-goal.cup-archive.v1", "dado-goal.cup-recovery.v1",
    "dado-goal.global-save-generation.v1",
    "dado-goal.global-save-transaction.v1",
    "dado-goal.multiplayer-seat.v1",
  ];
  const generation = keys[7];
  const journal = keys[8];
  const multiplayer = keys[9];
  const sentinel = '{"seat":1,"purpose":"SP02 championship import test"}';
  const snapshot = tab => tab.evaluate(storageKeys => Object.fromEntries(
    storageKeys.map(key => [key, localStorage.getItem(key)]),
  ), keys);
  let replacement;
  let backup;
  const source = await browser.newContext();
  try {
    const exporter = await source.newPage();
    await exporter.goto(GAME_URL);
    await createChampionship(exporter);
    await expect.poll(() => persistedChampionship(exporter)).not.toBeNull();
    const pending = exporter.waitForEvent("download");
    await exporter.locator("#game-export").evaluate(button => button.click());
    backup = await readFile(await (await pending).path());
    replacement = JSON.parse(backup.toString("utf8")).persistent.tournament;
    expect(replacement.championshipId)
      .toBe((await persistedChampionship(exporter)).championshipId);
  } finally {
    await source.close();
  }

  await page.goto(GAME_URL);
  await createChampionship(page);
  await expect.poll(() => persistedChampionship(page)).not.toBeNull();
  const original = await persistedChampionship(page);
  expect(original.championshipId).not.toBe(replacement.championshipId);
  await page.evaluate(({ key, value }) => localStorage.setItem(key, value),
    { key: multiplayer, value: sentinel });
  const before = await snapshot(page);
  expect(before[journal]).toBeNull();

  const stale = await context.newPage();
  try {
    await stale.goto(GAME_URL);
    await expect(stale.locator("#tournament-dashboard"))
      .toHaveJSProperty("hidden", false);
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
            window.sp02ReleaseAbandonment = resolve;
          }).then(() => request.call(this, name, options, callback));
        }
        return request.apply(this, arguments);
      };
    });

    await abandonChampionship(stale);
    await expect.poll(() => stale.evaluate(() =>
      typeof window.sp02ReleaseAbandonment
    )).toBe("function");
    expect(await snapshot(page)).toEqual(before);

    // Import wins while the old championship writer awaits exclusive access.
    await page.locator("#game-import-file").setInputFiles({
      name: "sp02-championship-replacement.json",
      mimeType: "application/json",
      buffer: backup,
    });
    await expect(page.locator("#game-save-status"))
      .toHaveText("Salvataggio caricato.");
    const committed = await snapshot(page);
    expect(JSON.parse(committed[TOURNAMENT_KEY])).toEqual(replacement);
    expect(Number(committed[generation])).toBe(Number(before[generation]) + 1);
    expect(committed[journal]).toBeNull();
    expect(committed[multiplayer]).toBe(sentinel);

    await stale.evaluate(() => window.sp02ReleaseAbandonment());
    await expect(stale.locator("#tournament-error"))
      .toContainText("Impossibile abbandonare il campionato");
    expect(await snapshot(stale)).toEqual(committed);

    await stale.reload();
    await expect(stale.locator("#tournament-dashboard"))
      .toHaveJSProperty("hidden", false);
    expect(await snapshot(stale)).toEqual(committed);
  } finally {
    await stale.evaluate(() => window.sp02ReleaseAbandonment?.()).catch(() => {});
    await stale.close();
  }
});
