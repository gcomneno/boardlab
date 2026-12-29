import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  Operator,
  createMove,
  legalMoves,
} from "./engine.mjs";

import {
  createLevel,
  ReconstructionSession,
  Outcome,
} from "./reconstruction.mjs";

const fixture = JSON.parse(
  readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"),
);

const baseLevel = {
  initial: "8000000000000000",
  target: "0100000000000000",
  allowedOperators: [Operator.R_UP, Operator.R_DOWN],
  budget: 1,
};

for (const level of fixture.levels) {
  test(`Python session parity: ${level.id}`, () => {
    const session = new ReconstructionSession(level);

    assert.equal(level.trace.length, level.witness.length + 1);
    assert.equal(level.upperBound, level.witness.length);
    assert.deepEqual(session.state, level.trace[0]);
    assert.equal(session.canUndo, false);

    for (const [index, move] of level.witness.entries()) {
      assert.equal(session.isTerminal, false);

      assert.deepEqual(
        session.legalMoves(),
        legalMoves(session.state.configuration).filter(
          (candidate) =>
            level.allowedOperators.includes(candidate.operator),
        ),
      );

      assert.ok(
        session.legalMoves().some(
          (candidate) =>
            JSON.stringify(candidate) === JSON.stringify(move),
        ),
      );

      assert.deepEqual(
        session.play(move),
        level.trace[index + 1],
      );

      assert.deepEqual(
        session.history,
        level.trace.slice(0, index + 1),
      );
    }

    assert.equal(session.state.result, Outcome.WIN);
    assert.equal(session.isTerminal, true);
    assert.deepEqual(session.legalMoves(), []);

    const terminal = session.state;

    assert.throws(() => session.play(level.witness[0]));
    assert.equal(session.state, terminal);

    for (let index = level.witness.length - 1; index >= 0; index--) {
      assert.equal(session.canUndo, true);
      assert.deepEqual(session.undo(), level.trace[index]);
      assert.deepEqual(session.history, level.trace.slice(0, index));
    }

    assert.equal(session.canUndo, false);
    assert.throws(() => session.undo());

    session.play(level.witness[0]);
    assert.deepEqual(session.restart(), level.trace[0]);
    assert.deepEqual(session.history, []);
  });
}

test("last move wins before budget exhaustion", () => {
  const session = new ReconstructionSession(baseLevel);

  session.play(createMove(Operator.R_UP, 0));

  assert.equal(session.state.remaining, 0);
  assert.equal(session.state.result, Outcome.WIN);
});

test("budget exhaustion loses and undo restores ongoing state", () => {
  const session = new ReconstructionSession(baseLevel);
  const initial = session.state;

  session.play(createMove(Operator.R_DOWN, 0));

  assert.equal(session.state.remaining, 0);
  assert.equal(session.state.result, Outcome.LOSS);
  assert.deepEqual(session.legalMoves(), []);
  assert.throws(() => session.play(createMove(Operator.R_UP, 0)));

  assert.equal(session.undo(), initial);
  assert.equal(session.isTerminal, false);
  assert.equal(session.state.remaining, 1);
});

test("initial goal takes precedence over zero budget", () => {
  const session = new ReconstructionSession({
    ...baseLevel,
    target: baseLevel.initial,
    budget: 0,
  });

  assert.equal(session.state.result, Outcome.WIN);
  assert.deepEqual(session.legalMoves(), []);
});

test("unsolved zero-budget level loses immediately", () => {
  const session = new ReconstructionSession({
    ...baseLevel,
    budget: 0,
  });

  assert.equal(session.state.result, Outcome.LOSS);
  assert.deepEqual(session.legalMoves(), []);
});

test("empty alphabet does not imply a terminal result", () => {
  const session = new ReconstructionSession({
    ...baseLevel,
    allowedOperators: [],
  });

  assert.equal(session.isTerminal, false);
  assert.deepEqual(session.legalMoves(), []);
});

test("illegal moves preserve state and history", () => {
  const session = new ReconstructionSession(baseLevel);
  const initial = session.state;

  for (const move of [
    createMove(Operator.C, 0),
    createMove(Operator.F, 0),
    createMove(Operator.R_UP, 1),
    { operator: Operator.R_UP, cell: 8, depth: null },
    { operator: Operator.R_UP, cell: 0, depth: 1 },
    {},
    null,
  ]) {
    assert.throws(() => session.play(move));
    assert.equal(session.state, initial);
    assert.deepEqual(session.history, []);
    assert.equal(session.canUndo, false);
  }
});

test("level validation rejects invalid population and alphabet", () => {
  for (const changes of [
    { target: "ff00000000000000" },
    { initial: "invalid" },
    { allowedOperators: [Operator.C] },
    { allowedOperators: [Operator.R_UP] },
    { allowedOperators: [Operator.R_DOWN] },
    { allowedOperators: ["UNKNOWN"] },
    { allowedOperators: null },
    { allowedOperators: "R_UP" },
  ]) {
    assert.throws(() => createLevel({ ...baseLevel, ...changes }));
  }
});

test("budget must be a nonnegative safe integer", () => {
  for (const budget of [
    -1, 0.5, true, "1", null, undefined,
    NaN, Infinity, Number.MAX_SAFE_INTEGER + 1,
  ]) {
    assert.throws(() => createLevel({ ...baseLevel, budget }));
  }
});

test("level and session snapshots are immutable", () => {
  const input = {
    ...baseLevel,
    allowedOperators: [...baseLevel.allowedOperators],
  };

  const session = new ReconstructionSession(input);

  input.allowedOperators.push(Operator.C);
  input.budget = 100;

  assert.equal(session.level.budget, 1);
  assert.deepEqual(
    session.level.allowedOperators,
    baseLevel.allowedOperators,
  );

  assert.ok(Object.isFrozen(session.level));
  assert.ok(Object.isFrozen(session.level.allowedOperators));
  assert.ok(Object.isFrozen(session.state));
  assert.ok(Object.isFrozen(session.history));

  session.play(createMove(Operator.R_UP, 0));

  assert.ok(Object.isFrozen(session.history[0]));
  assert.throws(() => { session.state.consumed = 0; });
  assert.throws(() => { session.history.pop(); });
});
