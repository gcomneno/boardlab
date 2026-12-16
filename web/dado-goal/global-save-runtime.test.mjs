import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createContext, runInContext } from "node:vm";
import { createGlobalSaveRuntime } from "./global-save-runtime.mjs";
import { createGlobalSaveCoordinator, SINGLE_PLAYER_PERSISTENCE_LOCK } from "./global-save-coordinator.mjs";
import { GLOBAL_SAVE_TRANSACTION_KEY as JOURNAL,
  GLOBAL_SAVE_GENERATION_KEY as GENERATION } from "./global-save-transaction.mjs";
import { createManagementDocument, loadManagement, saveManagement,
  MANAGEMENT_STORAGE_KEY as MANAGEMENT } from "./team-management-store.mjs";
import { newMatch, applyRoll } from "./engine.mjs";
import { matchClock } from "./match-clock.mjs";
import { createRollEvent } from "./roll-event.mjs";
import { createCupDocument, createCupShootoutCoordinator, CUP_STORAGE_KEY as CUP } from "./cup-store.mjs";
import { completeCupFixture } from "./cup.mjs";
import { createMatchRecord } from "./team-history.mjs";

const deferred = () => {
  let resolve;
  const promise = new Promise(done => { resolve = done; });
  return { promise, resolve };
};

// Node coordination harness only; browser pageshow.persisted is qualified separately.
class Locks {
  tails = new Map();
  request(name, options, callback) {
    const previous = this.tails.get(name) ?? Promise.resolve();
    const next = previous.then(() => {
      if (options.signal?.aborted) throw options.signal.reason;
      return callback({ name, mode: options.mode });
    });
    this.tails.set(name, next.catch(() => {}));
    return next;
  }
}
function setup(initial = {}) {
  const data = new Map(Object.entries(initial));
  const writes = [];
  let fault = null;
  let pending = false;
  const storage = {
    getItem: key => data.get(key) ?? null,
    setItem(key, value) { fault?.("set", key); writes.push([key, value]); data.set(key, value); },
    removeItem(key) { fault?.("remove", key); writes.push([key, null]); data.delete(key); },
  };
  const locks = new Locks();
  const make = () => createGlobalSaveCoordinator({ locks, storage, hasPendingAttempt: () => pending });
  const raw = make();
  const states = [];
  const runtime = createGlobalSaveRuntime(raw, { generation: Number(initial[GENERATION] ?? 0),
    onState: state => states.push(state) });
  return { storage, data, writes, locks, raw, other: make(), states, runtime, api: runtime.coordinator,
    setFault: value => { fault = value; }, setPending: value => { pending = value; } };
}
const plan = (snapshot, changes) => ({ transactionId: "runtime-test", operation: "import",
  expectedGeneration: snapshot.generation, changes });
const replacement = JSON.stringify(createManagementDocument());

test("a fresh read cannot admit an older runtime to a replacement generation", async () => {
  const h = setup();
  const expected = await h.other.read();
  await h.other.transact(expected, plan(expected, { [MANAGEMENT]: replacement }));
  const committed = [...h.data];
  h.writes.length = 0;
  await assert.rejects(h.api.read(() => assert.fail("obsolete runtime projected")), { code: "STALE_GENERATION" });
  assert.equal(h.runtime.active, false);
  assert.deepEqual(h.states, ["blocked"]);
  assert.deepEqual([...h.data], committed);
  assert.deepEqual(h.writes, []);
});

test("generation is checked again at the actual write slot before the command draws or writes", async () => {
  const h = setup();
  const expected = await h.api.read();
  const other = await h.other.read();
  await h.other.transact(other, plan(other, { [MANAGEMENT]: replacement }));
  h.writes.length = 0;
  await assert.rejects(h.api.write(expected, () => assert.fail("obsolete command invoked")), { code: "STALE_GENERATION" });
  assert.equal(h.runtime.active, false);
  assert.deepEqual(h.writes, []);
});

test("the actual ordinary final roll clears rolling after import blocks its staged history write", async () => {
  const h = setup();
  const staged = deferred();
  const release = deferred();
  const request = h.locks.request.bind(h.locks);
  let stageWrite = true;
  let writeSignal;
  h.locks.request = (name, options, callback) => {
    if (stageWrite && name === SINGLE_PLAYER_PERSISTENCE_LOCK && options.mode === "exclusive") {
      stageWrite = false;
      writeSignal = options.signal;
      staged.resolve();
      return release.promise.then(() => request(name, options, callback));
    }
    return request(name, options, callback);
  };
  const teams = ["Home", "Away"].map(name => ({
    provider: "test", providerTeamId: name.toLowerCase(), name, players: [],
  }));
  let draws = 0;
  const ui = createContext({
    structuredClone, createMatchRecord, createManagementDocument, loadManagement, saveManagement,
    applyRoll, matchClock, createRollEvent,
    globalSaveRuntime: h.runtime, globalSaveCoordinator: h.api,
    window: { localStorage: h.storage }, crypto: { randomUUID: () => "stale-match" },
    state: { ...newMatch(1), hands: [1, 0], player: 1 },
    matchStarted: true, isRolling: false, matchRecorded: false,
    cupState: null, tournamentState: null, managerState: null, activeTournamentFixtureId: null,
    managementState: createManagementDocument(), selectedMatchTeams: teams,
    names: teams.map(team => team.name), rosters: [[], []], refereeStates: [{}, {}],
    extraordinaryState: {}, rollEvents: [], matchEvents: [], commentaryEnabled: false,
    autoRunning: false, autoConfig: null,
    rollFace() { draws += 1; return "Passaggio intercettato!"; },
    animateRoll: async () => {}, evaluateHandEvent: () => null,
    evaluateExtraordinaryEvent: () => null, managerTournamentTeamId: () => null,
    cupOwnershipOptions: () => ({}), matchStatistics: () => ({}),
    render() {}, renderTournament() {}, renderManagerDashboard() {},
    showMessage() {}, markGlobalSaveDirty() {},
  });
  // Execute the production roll and ordinary-history adapter, with real engine,
  // persistence stores, runtime and coordinators. The face is deterministic;
  // presentation and auxiliary event/statistics generation are stubbed.
  const source = readFileSync(new URL("./app.mjs", import.meta.url), "utf8");
  runInContext(source.slice(source.indexOf("async function recordCompletedMatch()"),
    source.indexOf("function managerPlayerPosition(")) +
    source.slice(source.indexOf("async function roll()"), source.indexOf("async function runAuto()")), ui);
  const rolling = ui.roll();
  try {
    await staged.promise;
    assert.equal(ui.state.phase, "finished");
    assert.equal(ui.isRolling, true, "final roll is awaiting its persistence attempt");
    assert.equal(ui.matchRecorded, true);
    assert.equal(h.storage.getItem(MANAGEMENT), null);
    const importer = createGlobalSaveRuntime(h.other, { generation: 0 });
    const expected = await importer.coordinator.read();
    const imported = createMatchRecord({ matchId: "imported-match", playedAt: "original",
      home: teams[0], away: teams[1], homeGoals: 2, awayGoals: 1 });
    const management = JSON.stringify(createManagementDocument({ matches: [imported] }));
    await importer.coordinator.transact(expected, plan(expected, { [MANAGEMENT]: management }));
    assert.equal(importer.active, true);
    assert.equal(importer.generation, 1);
    const committed = [...h.data];
    h.writes.length = 0;
    release.resolve();
    await rolling;
    assert.equal(h.runtime.active, false);
    assert.deepEqual(h.states, ["blocked"]);
    assert.equal(writeSignal.aborted, true);
    assert.equal(writeSignal.reason.code, "STALE_GENERATION");
    assert.equal(ui.isRolling, false, "cancellation does not strand internal rolling state");
    assert.equal(ui.state.phase, "finished");
    assert.equal(await ui.roll(), false);
    assert.equal(draws, 1, "blocked runtime cannot draw again");
    assert.deepEqual(h.writes, []);
    assert.deepEqual([...h.data], committed);
    assert.equal(h.storage.getItem(MANAGEMENT), management);
    assert.equal(h.storage.getItem(JOURNAL), null);
  } finally {
    release.resolve();
    await rolling;
  }
});

test("suspending the document cancels a queued write and retains the old epoch", async () => {
  const h = setup();
  const expected = await h.api.read();
  const entered = deferred();
  const release = deferred();
  const holder = h.locks.request(SINGLE_PLAYER_PERSISTENCE_LOCK, { mode: "exclusive" }, async () => {
    entered.resolve();
    await release.promise;
  });
  await entered.promise;
  const queued = h.api.write(expected, () => assert.fail("hidden document wrote"));
  const rejected = assert.rejects(queued, { code: "RUNTIME_SUSPENDED" });
  h.runtime.suspend();
  release.resolve();
  await holder;
  await rejected;
  assert.deepEqual(h.writes, []);
  h.runtime.resume(await h.raw.recover());
  assert.equal(h.runtime.active, true);
  assert.deepEqual(h.states, ["suspended", "active"]);
  assert.equal((await h.api.read()).generation, 0);
});

test("resume rejects a new epoch even when replacement domain bytes are identical", async () => {
  const h = setup({ [MANAGEMENT]: replacement });
  h.runtime.suspend();
  const snapshot = await h.raw.recover();
  // An archive/import/reset epoch can change independently of this runtime's domains.
  h.data.set(GENERATION, "1");
  assert.throws(() => h.runtime.resume({ ...snapshot, generation: 1 }), { code: "STALE_GENERATION" });
  assert.equal(h.runtime.active, false);
  assert.throws(() => h.runtime.resume(snapshot), { code: "STALE_GENERATION" });
  assert.deepEqual(h.writes, []);
});

test("an admitted own replacement advances the epoch, including committed cleanup recovery", async () => {
  const h = setup();
  const snapshot = await h.api.read();
  h.setFault((method, key) => {
    if (method === "remove" && key === JOURNAL) throw new Error("cleanup unavailable");
  });
  const receipt = await h.api.transact(snapshot, plan(snapshot, { [MANAGEMENT]: replacement }));
  assert.equal(receipt.status, "committed");
  assert.equal(receipt.cleanupPending, true);
  h.setFault(null);
  assert.equal((await h.api.recover()).generation, 1);
  h.runtime.suspend();
  h.runtime.resume(await h.raw.recover());
  assert.equal((await h.api.read()).generation, 1);
  assert.equal(h.storage.getItem(JOURNAL), null);
  assert.ok(!h.states.includes("blocked"));
});

function shootoutHarness() {
  const teams = Array.from({ length: 4 }, (_, i) => ({ provider: "test", providerTeamId: `team-${i}`, name: `Team ${i}` }));
  let cup = createCupDocument({ cupId: "runtime-cup", participants: teams });
  const matches = [];
  for (const fixture of cup.fixtures) {
    const match = createMatchRecord({ matchId: fixture.fixtureId, playedAt: "original",
      home: teams.find(team => team.providerTeamId === fixture.homeProviderTeamId),
      away: teams.find(team => team.providerTeamId === fixture.awayProviderTeamId), homeGoals: 0, awayGoals: 0 });
    matches.push(match);
    cup = completeCupFixture(cup, fixture.fixtureId, match.matchId);
  }
  const h = setup({ [CUP]: JSON.stringify(cup), [MANAGEMENT]: JSON.stringify(createManagementDocument({ matches })) });
  const run = h.api.bindWriter(storage => createCupShootoutCoordinator(storage, matches, { ownsLock: () => true }));
  const lock = { name: `dado-goal.cup:${cup.cupId}`, mode: "exclusive" };
  return { ...h, cup, matches, teams, run, lock };
}

test("a retained failed shot survives suspension and renewed ownership without another draw", async () => {
  const h = shootoutHarness();
  const { cup, run, lock } = h;
  let retained, command;
  let draws = 0;
  await h.api.withCupOwnership(lock, async ownership => {
    const started = await run(await h.api.read(), ({ component }) => component.startCupShootout({ cupId: cup.cupId, round: 1, pair: 1 }), { ownership });
    retained = started.snapshot;
    const session = Object.values(started.value.shootoutSessions)[0];
    command = { cupId: cup.cupId, shootoutId: session.shootoutId, expectedRevision: 0,
      attemptId: JSON.stringify([cup.cupId, "r1-p1", 1]) };
    h.setFault((method, key) => { if (method === "set" && key === CUP) throw new Error("quota"); });
    await assert.rejects(run(retained, ({ component }) => component.confirmCupShootoutAttempt(command,
      { random: () => { draws += 1; return 0; } }), { ownership }), { code: "CUP_SHOOTOUT_SAVE_FAILED" });
    h.setPending(true);
  });
  const before = [...h.data];
  h.runtime.suspend();
  h.writes.length = 0;
  h.runtime.resume(await h.raw.recover());
  assert.deepEqual([...h.data], before);
  assert.deepEqual(h.writes, []);
  assert.equal(draws, 1);
  await assert.rejects(h.api.read(), { code: "PENDING_ATTEMPT" });
  h.setFault(null);
  await h.api.withCupOwnership(lock, async ownership => {
    const retried = await run(retained, ({ component }) => component.retryCupShootoutSave(), { ownership });
    assert.equal(retried.value.disposition, "committed");
    assert.equal(Object.values(retried.value.cup.shootoutSessions)[0].attempts.length, 1);
    assert.equal(draws, 1);
  });
});

test("a pending old shot cannot retry into a replacement Cup or consume randomness", async () => {
  const h = shootoutHarness();
  const { cup, run, lock } = h;
  let retained;
  let draws = 0;
  await h.api.withCupOwnership(lock, async ownership => {
    const started = await run(await h.api.read(), ({ component }) => component.startCupShootout({ cupId: cup.cupId, round: 1, pair: 1 }), { ownership });
    retained = started.snapshot;
    const session = Object.values(started.value.shootoutSessions)[0];
    h.setFault((method, key) => { if (method === "set" && key === CUP) throw new Error("quota"); });
    await assert.rejects(run(retained, ({ component }) => component.confirmCupShootoutAttempt({
      cupId: cup.cupId, shootoutId: session.shootoutId, expectedRevision: 0,
      attemptId: JSON.stringify([cup.cupId, "r1-p1", 1]),
    }, { random: () => { draws += 1; return 0; } }), { ownership }), { code: "CUP_SHOOTOUT_SAVE_FAILED" });
    h.setPending(true);
  });
  h.runtime.suspend();
  h.setFault(null);
  // Another document has its own pending-attempt adapter after ownership release.
  const other = createGlobalSaveCoordinator({ locks: h.locks, storage: h.storage, hasPendingAttempt: () => false });
  const expected = await other.read();
  const replacementCup = createCupDocument({ cupId: "replacement-cup", participants: h.teams });
  await other.transact(expected, plan(expected, { [CUP]: JSON.stringify(replacementCup) }));
  const committed = [...h.data];
  h.writes.length = 0;
  const restored = await h.raw.recover();
  assert.throws(() => h.runtime.resume(restored), { code: "STALE_GENERATION" });
  function retry() {
    return run(retained, ({ component }) => component.retryCupShootoutSave());
  }
  assert.throws(retry, { code: "STALE_GENERATION" });
  assert.equal(draws, 1);
  assert.deepEqual([...h.data], committed);
  assert.deepEqual(h.writes, []);
});

test("malformed recovery cannot resume or mutate the saved document", async () => {
  const h = setup();
  h.runtime.suspend();
  h.data.set(JOURNAL, "malformed journal");
  const before = [...h.data];
  await assert.rejects(h.raw.recover().catch(cause => {
    h.runtime.block(cause);
    throw cause;
  }));
  assert.equal(h.runtime.active, false);
  assert.deepEqual([...h.data], before);
  assert.deepEqual(h.writes, []);
});
