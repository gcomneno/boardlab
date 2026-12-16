import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { bfcacheFixture } from "./support/sp02-bfcache-fixture.mjs";
import {
  GLOBAL_SAVE_GENERATION_KEY as GENERATION,
  GLOBAL_SAVE_TRANSACTION_KEY as JOURNAL,
  GLOBAL_SAVE_TRANSACTION_KEYS as IMAGES,
} from "../../web/dado-goal/global-save-transaction.mjs";

const GAME = "http://127.0.0.1:4173/web/dado-goal/";
const AWAY = "http://127.0.0.1:4173/tests/dado-goal-browser/fixtures/sp02-bfcache-away.html";
const CUP = "dado-goal.cup.v1";
const MANAGEMENT = "dado-goal.team-management.v1";
const source = bfcacheFixture();
const replacement = bfcacheFixture("sp02-bfcache-replacement");
// Match the exact module-level preview call, never a click handler's start().
const appLines = readFileSync(new URL("../../web/dado-goal/app.mjs", import.meta.url), "utf8").split("\n");
const startupLine = appLines.indexOf("start(false);") + 1;
if (!startupLine) throw new Error("Missing module-level preview checkpoint");
const startupFrame = `at ${GAME}app.mjs:${startupLine}:1`;

// Run with playwright.bfcache.config.mjs. No routes, mocked Web Locks, CDP
// lifecycle commands or dispatched PageTransitionEvents are used here.
test.beforeEach(async ({ context }) => {
  await context.addInitScript(({ keys, startupFrame }) => {
    const probe = window.__sp02BF = {
      documentId: crypto.randomUUID(), events: [], draws: 0, drawCalls: [], checkpoints: [], writes: [], errors: [],
    };
    for (const type of ["pageshow", "pagehide"]) {
      window.addEventListener(type, event => {
        probe.events.push({ type, persisted: event.persisted, trusted: event.isTrusted, url: location.href });
        probe.checkpoints.push({ label: `${type}:${event.persisted}`, draws: probe.draws });
      });
    }
    window.addEventListener("error", event => probe.errors.push(event.message));
    window.addEventListener("unhandledrejection", event => probe.errors.push(String(event.reason)));
    // Keep every call, including ordinary preview-roster setup on a new document.
    // Stack evidence distinguishes that setup from gameplay and restoration.
    let previewCheckpointQueued = false;
    Math.random = () => {
      probe.draws += 1;
      const stack = new Error("SP-02 RNG call").stack;
      probe.drawCalls.push({
        draw: probe.draws, stack,
        beforeFirstPageshow: !probe.events.some(event => event.type === "pageshow"),
      });
      if (!previewCheckpointQueued && (stack ?? "").split("\n").some(frame => frame.trim() === startupFrame)) {
        previewCheckpointQueued = true;
        // start(false) is synchronous. Capture its completed setup at the end
        // of this turn, independently of pageshow ordering during module await.
        queueMicrotask(() => probe.checkpoints.push({ label: "preview-setup-complete", draws: probe.draws }));
      }
      return 1 / 12;
    };
    const watched = new Set(keys);
    for (const method of ["setItem", "removeItem"]) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function(key, ...args) {
        if (this === localStorage && watched.has(key)) probe.writes.push({ method, key });
        return original.call(this, key, ...args);
      };
    }
  }, { keys: [...IMAGES, JOURNAL], startupFrame });
});

test.afterEach(async ({ context }, info) => {
  for (const [index, page] of context.pages().entries()) {
    const final = await page.evaluate(() => structuredClone(window.__sp02BF));
    await info.attach(`final-document-${index}`, {
      body: JSON.stringify({ url: page.url(), ...final }, null, 2),
      contentType: "application/json",
    });
    expect(final?.errors ?? []).toEqual([]);
  }
});

async function seed(page) {
  await page.addInitScript(({ cup, management, keys }) => {
    if (sessionStorage.getItem("sp02BFSeeded")) return;
    localStorage.setItem(keys.cup, JSON.stringify(cup));
    localStorage.setItem(keys.management, JSON.stringify(management));
    localStorage.setItem(keys.generation, "7");
    sessionStorage.setItem("sp02BFSeeded", "1");
  }, { ...source, keys: { cup: CUP, management: MANAGEMENT, generation: GENERATION } });
}

async function open(page) {
  await page.goto(GAME);
  await expect(page.locator("#game-import")).toBeEnabled();
  await page.locator("#tournament-disclosure").evaluate(el => { el.open = true; });
  await page.locator(".game-save-panel > details").evaluate(el => { el.open = true; });
}

const snapshot = page => page.evaluate(keys =>
  Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)])), [...IMAGES, JOURNAL]);
const probe = page => page.evaluate(() => structuredClone(window.__sp02BF));
async function checkpoint(page, label, info) {
  const evidence = await page.evaluate(label => {
    const probe = window.__sp02BF;
    probe.checkpoints.push({ label, draws: probe.draws });
    return structuredClone(probe);
  }, label);
  await info.attach(label, { body: JSON.stringify(evidence, null, 2), contentType: "application/json" });
  return evidence;
}

function expectZeroDrawDelta(before, after) {
  expect(after.documentId, "RNG deltas require the same document").toBe(before.documentId);
  expect(after.draws - before.draws, "No new RNG calls in this checkpoint interval").toBe(0);
  expect(after.drawCalls.slice(before.drawCalls.length)).toEqual([]);
}

function expectOnlyStartupRosterDraws(evidence) {
  expect(evidence.drawCalls).toHaveLength(evidence.draws);
  const unexpected = evidence.drawCalls.filter(call => {
    const frames = (call.stack ?? "").split("\n").map(frame => frame.trim());
    return !frames.includes(startupFrame) ||
      !frames.some(frame => /at pickIndex \(.*\/match-roster\.mjs:\d+:\d+\)/.test(frame)) ||
      !frames.some(frame => /at createRoster \(.*\/match-roster\.mjs:\d+:\d+\)/.test(frame)) ||
      !frames.some(frame => /at createMatchRoster \(.*\/catalogue-roster\.mjs:\d+:\d+\)/.test(frame)) ||
      !frames.some(frame => /at start \(.*\/app\.mjs:\d+:\d+\)/.test(frame));
  });
  expect(unexpected, "Zero unexpected gameplay draws, including during reload startup").toEqual([]);
  const setup = evidence.checkpoints.find(point => point.label === "preview-setup-complete");
  expect(setup, "The exact module-level preview must have completed").toBeDefined();
  expect(evidence.draws - setup.draws, "Zero draws after initial document setup").toBe(0);
}
const attempts = page => page.evaluate(key =>
  JSON.parse(localStorage.getItem(key)).shootoutSessions["r1-p1"].attempts, CUP);
const held = (page, cup = source.cup) => page.evaluate(async name =>
  (await navigator.locks.query()).held.filter(lock => lock.name === name), `dado-goal.cup:${cup.cupId}`);

async function navigateAway(page) {
  // A real clicked link gives both documents independent session-history entries.
  await page.evaluate(href => {
    const link = document.createElement("a");
    link.id = "sp02-navigate-away";
    link.href = href;
    link.textContent = "Navigate away for SP-02";
    document.body.prepend(link);
  }, AWAY);
  await page.locator("#sp02-navigate-away").click();
  await expect(page).toHaveURL(AWAY);
}

async function traverse(page, direction, expectedDocument, info, label) {
  await page[direction]({ waitUntil: "commit" });
  await expect(page).toHaveURL(direction === "goForward" ? AWAY : GAME);
  await expect.poll(() => page.evaluate(() =>
    window.__sp02BF?.events.at(-1)?.type,
  )).toBe("pageshow");
  const evidence = await page.evaluate(() => ({
    ...structuredClone(window.__sp02BF),
    navigation: performance.getEntriesByType("navigation").map(entry => ({
      type: entry.type,
      notRestoredReasons: entry.notRestoredReasons?.toJSON?.() ?? entry.notRestoredReasons ?? null,
    })),
    userAgent: navigator.userAgent,
  }));
  await info.attach(label, { body: JSON.stringify(evidence, null, 2), contentType: "application/json" });
  expect(evidence.documentId, "A reload is not bfcache restoration; see attached notRestoredReasons")
    .toBe(expectedDocument.documentId);
  const restored = evidence.events.at(-1);
  expect(restored, "Authentic pageshow.persisted is required; unavailable bfcache is a failed qualification")
    .toMatchObject({ type: "pageshow", persisted: true, trusted: true });
  expect(evidence.events).toContainEqual(expect.objectContaining({ type: "pagehide", persisted: true, trusted: true }));
  expect(evidence.errors).toEqual([]);
  return evidence;
}

async function expectHalfPair(page, cup = source.cup) {
  const fixture = cup.fixtures[0];
  const away = cup.participants.find(team => team.providerTeamId === fixture.awayProviderTeamId).name;
  await expect(page.locator("#cup-shootout-sequence li")).toHaveCount(11);
  await expect(page.locator("#cup-shootout-score")).toContainText("6 – 5");
  await expect(page.locator("#cup-shootout-turn")).toContainText(`Nessun vincitore prima del rigore di ${away}.`);
}

async function importReplacement(page) {
  const before = await probe(page);
  await page.locator("#game-import-file").setInputFiles({
    name: "sp02-bfcache-replacement.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(replacement.portable)),
  });
  await expect(page.locator("#game-save-status")).toHaveText("Salvataggio caricato.");
  await expect(page.locator("#cup-shootout-kick")).toBeEnabled();
  expectZeroDrawDelta(before, await probe(page));
  expect(await held(page, replacement.cup), "The enabled imported Cup must have real ownership").toHaveLength(1);
}

async function dispatchStaleCommands(page) {
  await page.evaluate(() => {
    for (const id of ["roll", "reset-local-data", "cup-shootout-kick", "cup-shootout-retry"]) {
      // Exercise registered listeners even though the rendered control is disabled.
      document.getElementById(id).dispatchEvent(new MouseEvent("click", { bubbles: true }));
    }
  });
}

test("SP-02 authentic back/forward traversal preserves Cup ownership and exact shootout", async ({ page, context }, info) => {
  await seed(page);
  await open(page);
  await expect(page.locator("#cup-shootout-kick")).toBeEnabled();
  await expectHalfPair(page);
  const initial = await probe(page);
  const initialStorage = await snapshot(page);
  const initialLock = await held(page);
  expect(initialLock).toHaveLength(1);
  const reader = await context.newPage();
  await open(reader);
  await expect(reader.locator("#cup-shootout-kick")).toBeDisabled();

  await navigateAway(page);
  const awayDocument = await probe(page);
  await expect.poll(() => held(reader)).toEqual([]);
  await reader.locator("#cup-storage-retry").click();
  await expect(reader.locator("#cup-shootout-kick")).toBeEnabled();
  const readerLock = await held(reader);
  expect(readerLock).toHaveLength(1);
  expect(readerLock[0].clientId).not.toBe(initialLock[0].clientId);

  const restored = await traverse(page, "goBack", initial, info, "owner-restored-with-foreign-owner");
  await expect(page.locator("#cup-storage-status")).toContainText("sola lettura");
  await expect(page.locator("#cup-shootout-kick")).toBeDisabled();
  await expectHalfPair(page);
  expect(restored.draws).toBe(initial.draws);
  expect(await snapshot(page)).toEqual(initialStorage);
  expect((await probe(page)).writes).toEqual(initial.writes);
  expect(await held(page)).toEqual(readerLock);

  // One deliberate new kick in the actual owner, then return ownership to the
  // restored original document. Restoring/reloading the Cup must never kick.
  const beforeKick = await probe(reader);
  await reader.locator("#cup-shootout-kick").click();
  await expect.poll(async () => (await attempts(reader)).length).toBe(12);
  await expect(reader.locator("#cup-shootout")).toHaveAttribute("aria-busy", "false");
  const afterKick = await probe(reader);
  expect(afterKick.draws).toBe(beforeKick.draws + 1);
  expect(afterKick.writes.slice(beforeKick.writes.length)).toEqual([{ method: "setItem", key: CUP }]);
  const continued = await snapshot(reader);
  expect({ ...continued, [CUP]: initialStorage[CUP] }).toEqual(initialStorage);
  const continuedAttempts = await attempts(reader);
  expect(continuedAttempts.slice(0, 11)).toEqual(source.cup.shootoutSessions["r1-p1"].attempts);
  expect(new Set(continuedAttempts.map(attempt => attempt.attemptId)).size).toBe(12);
  await navigateAway(reader);
  await expect.poll(() => held(page)).toEqual([]);
  await page.locator("#cup-storage-retry").click();
  await expect(page.locator("#cup-shootout-kick")).toBeEnabled();
  await expect(page.locator("#cup-shootout-sequence li")).toHaveCount(12);
  await expect(page.locator("#cup-shootout-score")).toContainText("6 – 6");
  expect((await probe(page)).draws).toBe(initial.draws);
  expect(await snapshot(page)).toEqual(continued);

  await traverse(page, "goForward", awayDocument, info, "forward-restored-destination");
  await expect.poll(() => held(reader)).toEqual([]);
  await traverse(page, "goBack", initial, info, "second-back-restored-owner");
  await expect(page.locator("#cup-shootout-kick")).toBeEnabled();
  expect(await snapshot(page)).toEqual(continued);
  expect((await probe(page)).draws).toBe(initial.draws);
  expect((await probe(page)).writes).toEqual(initial.writes);
  expect((await held(page))[0].clientId).toBe(initialLock[0].clientId);
});

test("SP-02 authentic restored ordinary runtime and Reset cannot overwrite replacement import", async ({ page, context }, info) => {
  await open(page);
  await expect.poll(() => page.locator("#team-0 option").count()).toBeGreaterThan(2);
  await page.locator(".configuration-panel > details").evaluate(el => { el.open = true; });
  for (const [seat, index] of [[0, 1], [1, 2]]) {
    const value = await page.locator(`#team-${seat} option`).nth(index).getAttribute("value");
    await page.locator(`#team-${seat}`).selectOption(value);
  }
  await page.locator("#hands").fill("1");
  await page.locator("#random-hands").uncheck();
  await page.locator("#match-disclosure").evaluate(el => { el.open = true; });
  const beforeStart = await checkpoint(page, "ordinary-before-deliberate-start", info);
  expectOnlyStartupRosterDraws(beforeStart);
  await page.locator("#new").click();
  await expect(page.locator("#roll")).toBeEnabled();
  const initial = await checkpoint(page, "ordinary-before-navigation", info);
  // Both selected teams use catalogue rosters, so this deliberate start draws nothing.
  expectZeroDrawDelta(beforeStart, initial);
  const before = await snapshot(page);
  await navigateAway(page);
  const importer = await context.newPage();
  await open(importer);
  await importReplacement(importer);
  const committed = await snapshot(importer);
  expect(Number(committed[GENERATION])).toBe(Number(before[GENERATION]) + 1);
  expect(committed[JOURNAL]).toBeNull();
  expect(JSON.parse(committed[CUP])).toEqual(replacement.cup);
  const restored = await traverse(page, "goBack", initial, info, "stale-runtime-after-import");
  await expect(page.locator("#global-save-reload")).toBeEnabled();
  await expect(page.locator("#roll")).toBeDisabled();
  await expect(page.locator("#reset-local-data")).toBeDisabled();
  const admitted = await checkpoint(page, "ordinary-after-restore-admission", info);
  expectZeroDrawDelta(initial, admitted);
  const dialogs = [];
  page.on("dialog", async dialog => { dialogs.push(dialog.message()); await dialog.dismiss(); });
  await dispatchStaleCommands(page);
  const stale = await checkpoint(page, "ordinary-after-stale-commands", info);
  expectZeroDrawDelta(admitted, stale);
  expect(dialogs).toEqual([]);
  expect(await snapshot(page)).toEqual(committed);
  expect((await probe(page)).writes).toEqual(initial.writes);
  expect((await probe(page)).draws).toBe(initial.draws);
  expect(restored.draws).toBe(initial.draws);

  await navigateAway(importer);
  await page.locator("#global-save-reload").click();
  await page.locator("#tournament-disclosure").evaluate(el => { el.open = true; });
  await expect(page.locator("#cup-shootout-kick")).toBeEnabled();
  await expect(page.locator("#cup-shootout-kick")).toBeVisible();
  await expectHalfPair(page, replacement.cup);
  expect(await snapshot(page)).toEqual(committed);
  const reloaded = await checkpoint(page, "replacement-after-explicit-reload", info);
  expect(reloaded.documentId, "The requested reload must create a new document").not.toBe(initial.documentId);
  expect(reloaded.events[0]).toMatchObject({ type: "pageshow", persisted: false, trusted: true });
  expectOnlyStartupRosterDraws(reloaded);
});

async function pendingAttempt(page) {
  await seed(page);
  await open(page);
  await expect(page.locator("#cup-shootout-kick")).toBeEnabled();
  const before = await probe(page);
  await page.evaluate(key => {
    const set = Storage.prototype.setItem;
    let injected = false;
    Storage.prototype.setItem = function(name, value) {
      if (this === localStorage && name === key && !injected) {
        injected = true;
        throw new DOMException("Synthetic failed attempt write", "QuotaExceededError");
      }
      return set.call(this, name, value);
    };
  }, CUP);
  await page.locator("#cup-shootout-kick").click();
  await expect(page.locator("#cup-shootout-retry")).toBeVisible();
  await expect(page.locator("#cup-shootout-retry")).toBeEnabled();
  expect((await probe(page)).draws).toBe(before.draws + 1);
  expect(await attempts(page)).toEqual(source.cup.shootoutSessions["r1-p1"].attempts);
  const initial = await probe(page);
  // Accept the real safeguard if this Chromium displays a beforeunload prompt.
  // If that makes the page ineligible for bfcache, traversal fails honestly.
  page.on("dialog", dialog => dialog.accept());
  await navigateAway(page);
  return initial;
}

test("SP-02 authentic restoration retains a failed shootout candidate across foreign ownership and retries without another draw", async ({ page, context }, info) => {
  const initial = await pendingAttempt(page);
  const reader = await context.newPage();
  await open(reader);
  await expect(reader.locator("#cup-shootout-kick")).toBeEnabled();
  await traverse(page, "goBack", initial, info, "pending-candidate-restored");
  await expect(page.locator("#cup-shootout-retry")).toBeDisabled();
  await expect(page.locator("#cup-storage-status")).toContainText("sola lettura");
  await navigateAway(reader);
  await expect.poll(() => held(page)).toEqual([]);
  await page.locator("#cup-storage-retry").click();
  await expect(page.locator("#cup-shootout-retry")).toBeEnabled();
  await expectHalfPair(page);
  await expect(page.locator("#cup-shootout-kick")).toBeDisabled();
  const blocked = await snapshot(page);
  // Pending-save import/export protections must still hold after restoration.
  const downloads = [];
  page.on("download", download => downloads.push(download.suggestedFilename()));
  const exportDenied = page.waitForEvent("dialog", { predicate: dialog => dialog.type() === "alert" });
  await page.locator("#game-export").evaluate(button => button.click());
  await exportDenied;
  await expect(page.locator("#game-save-status")).toHaveText("Esportazione non completata.");
  const importDenied = page.waitForEvent("dialog", { predicate: dialog => dialog.type() === "alert" });
  await page.locator("#game-import-file").setInputFiles({
    name: "blocked-pending-replacement.json", mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(replacement.portable)),
  });
  await importDenied;
  await expect(page.locator("#game-import-file")).toHaveValue("");
  expect(downloads).toEqual([]);
  expect(await snapshot(page)).toEqual(blocked);
  expect((await probe(page)).draws).toBe(initial.draws);
  expect((await probe(page)).writes).toEqual(initial.writes);
  await page.locator("#cup-shootout-retry").click();
  await expect.poll(async () => (await attempts(page)).length).toBe(12);
  await expect(page.locator("#cup-shootout-retry")).toBeHidden();
  const saved = await attempts(page);
  expect(saved.slice(0, 11)).toEqual(source.cup.shootoutSessions["r1-p1"].attempts);
  expect(saved[11]).toMatchObject({ team: "away", face: "GOAL!" });
  expect(new Set(saved.map(attempt => attempt.attemptId)).size).toBe(12);
  expect((await probe(page)).draws).toBe(initial.draws);
  expect((await snapshot(page))[GENERATION]).toBe(blocked[GENERATION]);
  expect((await probe(page)).writes.slice(initial.writes.length)).toEqual([{ method: "setItem", key: CUP }]);
});

test("SP-02 authentic stale pending candidate cannot write into a replacement Cup", async ({ page, context }, info) => {
  const initial = await pendingAttempt(page);
  const before = await snapshot(page);
  const importer = await context.newPage();
  await open(importer);
  await importReplacement(importer);
  const committed = await snapshot(importer);
  expect(Number(committed[GENERATION])).toBe(Number(before[GENERATION]) + 1);
  expect(committed[JOURNAL]).toBeNull();
  const replacementLock = await held(importer, replacement.cup);
  expect(replacementLock).toHaveLength(1);
  await traverse(page, "goBack", initial, info, "pending-candidate-fenced-after-import");
  await expect(page.locator("#global-save-reload")).toBeEnabled();
  await expect(page.locator("#cup-shootout-retry")).toBeDisabled();
  await dispatchStaleCommands(page);
  expect(await snapshot(page)).toEqual(committed);
  expect((await probe(page)).draws).toBe(initial.draws);
  expect((await probe(page)).writes).toEqual(initial.writes);
  expect(JSON.parse(committed[CUP])).toEqual(replacement.cup);
  expect(await held(page, replacement.cup)).toEqual(replacementLock);
});
