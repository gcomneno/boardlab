import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  Operator,
  Universe,
  normalizeConfiguration,
  parameterizedMoves,
  createMove,
  applyMove,
  inverseMove,
  successors,
  legalMoves,
  weight,
  parity,
  bit,
} from "./engine.mjs";

const fixture = JSON.parse(
  readFileSync(new URL("./fixtures.json", import.meta.url), "utf8"),
);

test("reference fixture contract", () => {
  assert.equal(fixture.schemaVersion, 1);

  assert.deepEqual(fixture.geometry, {
    cells: 8,
    depth: 8,
    depthZero: "msb",
    cellAdjacency: "linear",
    depthAdjacency: "cyclic",
  });

  assert.equal(fixture.transitions.length, 24);

  assert.equal(
    fixture.transitions.reduce(
      (total, entry) => total + entry.legal.length,
      0,
    ),
    786,
  );

  assert.equal(fixture.levels.length, 12);
});

for (const entry of fixture.transitions) {
  const {
    configuration,
    universe,
    parameterized,
    legal,
  } = entry;

  test(`Python parity: ${configuration} / ${universe}`, () => {
    assert.equal(
      normalizeConfiguration(configuration.toUpperCase()),
      configuration,
    );

    assert.equal(weight(configuration), entry.weight);
    assert.equal(parity(configuration), entry.parity);

    const binary = configuration
      .match(/../g)
      .map((value) =>
        Number.parseInt(value, 16).toString(2).padStart(8, "0"),
      );

    for (let cell = 0; cell < 8; cell += 1) {
      for (let depth = 0; depth < 8; depth += 1) {
        assert.equal(
          bit(configuration, cell, depth),
          Number(binary[cell][depth]),
        );
      }
    }

    assert.deepEqual(
      parameterizedMoves(universe),
      parameterized,
    );

    assert.deepEqual(
      legalMoves(configuration, universe),
      legal.map(({ move }) => move),
    );

    assert.deepEqual(
      successors(configuration, universe),
      legal.map(({ move, successor }) => ({ move, successor })),
    );

    const effective = new Map(
      legal.map((item) => [JSON.stringify(item.move), item]),
    );

    for (const move of parameterized) {
      const expected = effective.get(JSON.stringify(move));

      if (!expected) {
        assert.throws(() =>
          applyMove(configuration, move, universe),
        );
        continue;
      }

      const successor = applyMove(configuration, move, universe);

      assert.equal(successor, expected.successor);
      assert.notEqual(successor, configuration);

      assert.deepEqual(inverseMove(move), expected.inverse);

      assert.equal(
        applyMove(successor, expected.inverse, universe),
        configuration,
      );

      assert.equal(parity(successor), entry.parity);

      if (universe === Universe.CONSERVATIVE) {
        assert.equal(weight(successor), entry.weight);
      }
    }
  });
}

test("parameterized action counts and uniqueness", () => {
  for (const [universe, expected] of [
    [Universe.CONSERVATIVE, 87],
    [Universe.EXTENDED, 95],
  ]) {
    const moves = parameterizedMoves(universe);

    assert.equal(moves.length, expected);
    assert.equal(
      new Set(moves.map((move) => JSON.stringify(move))).size,
      expected,
    );
  }
});

test("invalid configurations and indices are rejected", () => {
  for (const invalid of [
    null, undefined, true, 123, [],
    "", "000000000000000", "00000000000000000",
    "g000000000000000", "000000000000000\n",
  ]) {
    assert.throws(() => normalizeConfiguration(invalid));
  }

  for (const invalid of [-1, 8, 1.5, true, "1", null, NaN]) {
    assert.throws(() => createMove(Operator.R_UP, invalid));
    assert.throws(() => createMove(Operator.T, 0, invalid));
    assert.throws(() => bit("8000000000000000", invalid, 0));
    assert.throws(() => bit("8000000000000000", 0, invalid));
  }
});

test("operator and universe boundaries", () => {
  const configuration = "8000000000000000";

  assert.throws(() => createMove("UNKNOWN", 0));
  assert.throws(() => createMove(Operator.S, 7));
  assert.throws(() => createMove(Operator.T, 7, 0));
  assert.throws(() => createMove(Operator.T, 0));
  assert.throws(() => createMove(Operator.F, 0, 1));
  assert.throws(() => parameterizedMoves("UNKNOWN"));

  assert.throws(() =>
    applyMove(configuration, createMove(Operator.C, 0)),
  );

  for (const invalid of [
    null,
    {},
    { operator: Operator.R_UP, cell: 0 },
    { operator: Operator.R_UP, cell: 0, depth: undefined },
    { operator: Operator.T, cell: 0, depth: null },
  ]) {
    assert.throws(() => applyMove(configuration, invalid));
  }
});

test("public transition values are immutable", () => {
  const configuration = "8000000000000000";
  const move = createMove(Operator.R_UP, 0);

  assert.ok(Object.isFrozen(move));
  assert.ok(Object.isFrozen(parameterizedMoves()));
  assert.ok(Object.isFrozen(legalMoves(configuration)));

  const transitions = successors(configuration);

  assert.ok(Object.isFrozen(transitions));

  for (const transition of transitions) {
    assert.ok(Object.isFrozen(transition));
    assert.ok(Object.isFrozen(transition.move));
  }

  assert.throws(() => { move.cell = 7; }, TypeError);
  assert.equal(applyMove(configuration, move), "0100000000000000");
  assert.equal(configuration, "8000000000000000");
});
