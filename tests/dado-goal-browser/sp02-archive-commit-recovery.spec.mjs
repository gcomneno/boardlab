import { expect, test } from "@playwright/test";
import { createCupDocument } from "../../web/dado-goal/cup-store.mjs";
import { advanceCupIfReady, completeCupFixture } from "../../web/dado-goal/cup.mjs";
import { createMatchRecord } from "../../web/dado-goal/team-history.mjs";
import { createManagementDocument } from "../../web/dado-goal/team-management-store.mjs";
import {
  GLOBAL_SAVE_GENERATION_KEY as GENERATION,
  GLOBAL_SAVE_TRANSACTION_KEY as JOURNAL,
  GLOBAL_SAVE_TRANSACTION_KEYS as IMAGES,
} from "../../web/dado-goal/global-save-transaction.mjs";

const CUP = "dado-goal.cup.v1";
const ARCHIVE = "dado-goal.cup-archive.v1";
const CUP_RECOVERY = "dado-goal.cup-recovery.v1";
const MANAGEMENT = "dado-goal.team-management.v1";
const MULTIPLAYER = "dado-goal.multiplayer-seat.v1";
const SENTINEL = '{"seat":1,"purpose":"SP02 archive interruption"}';

const teams = Array.from({ length: 4 }, (_, i) => ({
  provider: "test",
  providerTeamId: "team-" + i,
  name: "Team " + i,
  players: Array.from({ length: 11 }, (_, p) => ({
    provider: "test",
    providerPlayerId: "player-" + i + "-" + p,
    name: "Player " + p,
    position: p === 0 ? "Goalkeeper" : p < 5 ? "Defender" : p < 9 ? "Midfielder" : "Attacker",
    shirtNumber: p + 1,
  })),
}));

function completedCup(id) {
  let cup = createCupDocument({ cupId: id, participants: teams });
  const matches = [];
  for (let round = 1; round <= 2; round += 1) {
    for (const fixture of cup.fixtures.filter(row => row.round === round)) {
      const match = createMatchRecord({
        matchId: id + ":" + fixture.fixtureId,
        playedAt: "2026-12-13",
        home: teams.find(team => team.providerTeamId === fixture.homeProviderTeamId),
        away: teams.find(team => team.providerTeamId === fixture.awayProviderTeamId),
        homeGoals: 1,
        awayGoals: 0,
      });
      matches.push(match);
      cup = completeCupFixture(cup, fixture.fixtureId, match.matchId);
    }
    cup = advanceCupIfReady(cup, matches).cup;
  }
  expect(cup.championProviderTeamId).toBeTruthy();
  return { cup, matches };
}

function snapshot(page) {
  return page.evaluate(keys =>
    Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])),
  [...IMAGES, JOURNAL, MULTIPLAYER]);
}

async function openCupPanel(page) {
  await page.locator("#tournament-disclosure")
    .evaluate(element => { element.open = true; });
}

test("SP-02 committed Cup archive cleanup survives repeated browser reload", async ({ page }) => {
  const prior = completedCup("synthetic-prior-archive");
  const current = completedCup("synthetic-current-cup");
  const source = {
    [MANAGEMENT]: JSON.stringify(createManagementDocument({
      matches: [...prior.matches, ...current.matches],
    })),
    [CUP]: JSON.stringify(current.cup),
    [ARCHIVE]: JSON.stringify([prior.cup]),
    [GENERATION]: "8",
    [MULTIPLAYER]: SENTINEL,
  };
  // Only this test's fresh browser context receives deterministic domain data.
  await page.addInitScript(entries => {
    if (sessionStorage.getItem("sp02ArchiveSeeded")) return;
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, value);
    sessionStorage.setItem("sp02ArchiveSeeded", "1");
  }, source);

  await page.goto("http://127.0.0.1:4173/web/dado-goal/");
  await openCupPanel(page);
  await expect(page.locator("#tournament-close")).toBeEnabled();
  const before = await snapshot(page);
  expect(before[JOURNAL]).toBeNull();
  expect(before[CUP_RECOVERY]).toBeNull();

  // Leave the genuine committed marker in storage, without touching any write
  // before commit. Reload discards the synthetic storage fault.
  await page.evaluate(journalKey => {
    const removeItem = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function(key) {
      if (this === localStorage && key === journalKey) {
        const marker = JSON.parse(this.getItem(key));
        if (marker?.operation === "archive" && marker.phase === "committed") {
          throw new DOMException("Synthetic archive cleanup unavailable", "QuotaExceededError");
        }
      }
      return removeItem.call(this, key);
    };
  }, JOURNAL);

  page.on("dialog", dialog => dialog.accept());
  await page.locator("#tournament-close").click();
  await expect.poll(async () => JSON.parse((await snapshot(page))[JOURNAL])?.phase)
    .toBe("committed");

  const pending = await snapshot(page);
  const marker = JSON.parse(pending[JOURNAL]);
  expect(marker.operation).toBe("archive");
  expect(marker.before).toEqual(Object.fromEntries(IMAGES.map(key => [key, before[key]])));
  expect(marker.after).toEqual(Object.fromEntries(IMAGES.map(key => [key, pending[key]])));
  expect(pending[CUP]).toBeNull();
  expect(pending[CUP_RECOVERY]).toBeNull();
  expect(JSON.parse(pending[ARCHIVE])).toEqual([prior.cup, current.cup]);
  expect(pending[MANAGEMENT]).toBe(before[MANAGEMENT]);
  expect(pending[MULTIPLAYER]).toBe(SENTINEL);
  expect(pending[GENERATION]).toBe("9");

  for (let reload = 0; reload < 2; reload += 1) {
    await page.reload();
    await expect.poll(async () => (await snapshot(page))[JOURNAL]).toBeNull();
    await openCupPanel(page);
    await expect(page.locator("#cup-archive")).toBeVisible();
    expect(await snapshot(page)).toEqual({ ...pending, [JOURNAL]: null });
  }
});
