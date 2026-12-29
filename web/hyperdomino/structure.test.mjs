import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  canonicalConfiguration,
  stabilizerCardinality,
  discoverProperties,
  symmetryFeedback,
  weightCompatible,
  cellPeriod,
} from "./structure.mjs";

import {
  SymmetrySession,
  ExplorationSession,
  ScientificSandbox,
} from "./sessions.mjs";

const read = (name) => JSON.parse(
  readFileSync(new URL(name, import.meta.url), "utf8"),
);

const fixture = read("./structure-fixtures.json");
const catalogue = read("./structure-levels.json");

for (const entry of fixture.structures) {
  test(`Structural parity: ${entry.configuration}`, () => {
    const configuration = entry.configuration;

    assert.equal(
      canonicalConfiguration(configuration),
      entry.canonical,
    );

    assert.equal(
      canonicalConfiguration(entry.canonical),
      entry.canonical,
    );

    assert.equal(
      stabilizerCardinality(configuration),
      entry.stabilizer,
    );

    assert.deepEqual(
      discoverProperties(configuration),
      entry.properties,
    );

    for (const [goal, feedback] of Object.entries(entry.goals)) {
      assert.deepEqual(
        symmetryFeedback(configuration, goal),
        feedback,
      );
    }
  });
}

test("All 256 byte periods", () => {
  for (const [value, expected] of fixture.periods.entries()) {
    assert.equal(cellPeriod(value), expected);
  }
});

for (const [goal, weights] of Object.entries(
  fixture.compatibleWeights,
)) {
  test(`Weight compatibility: ${goal}`, () => {
    for (const [weight, expected] of weights.entries()) {
      assert.equal(weightCompatible(goal, weight), expected);
    }
  });
}

function replay(Session, entry) {
  const session = new Session(entry);

  assert.deepEqual(session.state, entry.trace[0]);

  for (const [index, move] of entry.witness.entries()) {
    assert.ok(session.legalMoves().some(
      (candidate) =>
        candidate.operator === move.operator &&
        candidate.cell === move.cell &&
        candidate.depth === move.depth,
    ));

    assert.deepEqual(
      session.play(move),
      entry.trace[index + 1],
    );
  }

  assert.equal(session.isTerminal, true);
  assert.deepEqual(session.legalMoves(), []);
  assert.throws(() => session.play(entry.witness[0]));

  for (let index = entry.witness.length - 1; index >= 0; index--) {
    assert.deepEqual(session.undo(), entry.trace[index]);
  }

  assert.equal(session.canUndo, false);
  assert.throws(() => session.undo());
  assert.deepEqual(session.restart(), entry.trace[0]);
}

for (const entry of fixture.symmetry) {
  test(`Symmetry witness: ${entry.id}`, () => {
    replay(SymmetrySession, entry);
    assert.equal(entry.trace.at(-1).result, "win");
  });
}

for (const entry of [
  ...fixture.exploration,
  ...fixture.controls,
]) {
  test(`Exploration parity: ${entry.id}`, () => {
    replay(ExplorationSession, entry);
  });
}

test("Public catalogue contains verified challenges only", () => {
  for (const mode of ["symmetry", "exploration"]) {
    assert.deepEqual(
      catalogue[mode],
      fixture[mode].map(({ witness, trace, ...entry }) => entry),
    );

    for (const entry of fixture[mode]) {
      assert.equal(entry.trace.at(-1).result, "win");
    }
  }

  assert.equal(catalogue.symmetry.length, 7);
  assert.equal(catalogue.exploration.length, 6);
});

test("Sandbox reference trace and complete undo", () => {
  const { initial, move, trace } = fixture.sandbox;
  const session = new ScientificSandbox(initial);

  for (let index = 1; index < trace.length; index++) {
    assert.equal(session.play(move).configuration, trace[index]);
    assert.equal(session.state.consumed, index);
    assert.equal(session.isTerminal, false);
    assert.equal("score" in session.state, false);
    assert.equal("remaining" in session.state, false);
  }

  for (let index = trace.length - 2; index >= 0; index--) {
    assert.equal(session.undo().configuration, trace[index]);
    assert.equal(session.state.consumed, index);
  }

  assert.equal(session.canUndo, false);
  assert.equal(session.restart().configuration, initial);
});
