import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import { Operator, createMove } from "./engine.mjs";
import { GameplaySession, efficiencyScore } from "./gameplay.mjs";

const level = {
  initial: "8000000000000000",
  target: "4000000000000000",
  allowedOperators: [Operator.R_UP, Operator.R_DOWN],
  budget: 4,
};

const session = (overrides = {}) =>
  new GameplaySession("reconstruction", { ...level, ...overrides });

function solve(game) {
  game.play(createMove(Operator.R_DOWN, 0));
  assert.equal(game.state.configuration, level.target);
}

test("Scoring reference values", () => {
  assert.equal(efficiencyScore(6, 0, 0), 1000);
  assert.equal(efficiencyScore(6, 2, 0), 714);
  assert.equal(efficiencyScore(6, 2, 3), 500);
  assert.equal(efficiencyScore(6, 6, 0), 142);
  assert.equal(efficiencyScore(0, 0, 0), 1000);
});

test("Scoring bounds and monotonicity", () => {
  let checks = 0;

  for (let b = 0; b <= 64; b++) {
    for (let m = 0; m <= b; m++) {
      for (let u = 0; u <= 64; u++) {
        const score = efficiencyScore(b, m, u);

        assert.ok(Number.isInteger(score));
        assert.ok(score >= 0 && score <= 1000);
        assert.ok(efficiencyScore(b, m, u + 1) <= score);

        if (m < b) {
          assert.ok(efficiencyScore(b, m + 1, u) <= score);
        }

        checks++;
      }
    }
  }

  console.log(`SCORING_PROPERTY_CASES=${checks}`);
});

test("Invalid scoring counters are rejected", () => {
  for (const args of [
    [-1, 0, 0], [4, -1, 0], [4, 5, 0],
    [4, 1, -1], [4, 1.5, 0], [Infinity, 0, 0],
    [4, 1, NaN], [4, 1, "2"],
  ]) {
    assert.throws(() => efficiencyScore(...args));
  }
});

test("Winning configuration requires explicit confirmation", () => {
  const game = session();

  solve(game);
  assert.equal(game.state.result, null);
  assert.equal(game.state.efficiency, null);
  assert.ok(game.legalMoves().length > 0);

  game.confirm();

  assert.equal(game.state.result, "win");
  assert.equal(game.state.efficiency, 800);
  assert.equal(game.canUndo, false);
  assert.equal(game.legalMoves().length, 0);
  assert.throws(() => game.undo());
  assert.equal(game.confirm().efficiency, 800);
});

test("Undo cannot erase attempted moves", () => {
  const game = session();

  solve(game);
  game.undo();

  assert.equal(game.state.consumed, 0);
  assert.equal(game.state.attempted, 1);
  assert.equal(game.state.undone, 1);

  solve(game);
  game.confirm();

  assert.equal(game.state.attempted, 2);
  assert.equal(game.state.consumed, 1);
  assert.equal(game.state.undone, 1);
  assert.equal(game.state.efficiency, 666);
});

test("Wrong confirmation does not consume moves", () => {
  const game = session();

  game.confirm();
  game.confirm();

  assert.equal(game.state.result, null);
  assert.equal(game.state.rejected, true);
  assert.equal(game.state.attempted, 0);
  assert.equal(game.state.efficiency, null);

  solve(game);

  assert.equal(game.state.rejected, false);
  game.confirm();
  assert.equal(game.state.result, "win");
});

test("Last available move can still be confirmed", () => {
  const game = session({ budget: 1 });

  solve(game);

  assert.equal(game.state.remaining, 0);
  assert.equal(game.state.result, null);
  assert.equal(game.legalMoves().length, 0);

  game.confirm();

  assert.equal(game.state.result, "win");
  assert.equal(game.state.efficiency, 500);
});

test("Exhausted unsuccessful board permits recovery", () => {
  const game = session({ budget: 1 });

  game.play(createMove(Operator.R_UP, 0));

  assert.equal(game.state.result, null);
  assert.equal(game.state.remaining, 0);
  assert.throws(() => game.play(createMove(Operator.R_DOWN, 0)));
  assert.equal(game.state.attempted, 1);

  game.confirm();

  assert.equal(game.state.result, "loss");
  assert.equal(game.state.efficiency, null);

  game.undo();

  assert.equal(game.state.result, null);
  assert.equal(game.state.undone, 1);

  solve(game);
  game.confirm();

  assert.equal(game.state.result, "win");
  assert.equal(game.state.efficiency, 333);
});

test("Illegal and ineffective moves do not count", () => {
  const game = session();

  assert.throws(() => game.play(createMove(Operator.R_UP, 1)));
  assert.throws(() => game.play(createMove(Operator.C, 0)));
  assert.equal(game.state.attempted, 0);
  assert.equal(game.state.consumed, 0);
});

test("Restart clears gameplay counters and result", () => {
  const game = session();

  solve(game);
  game.undo();
  solve(game);
  game.confirm();
  game.restart();

  assert.equal(game.state.configuration, level.initial);
  assert.equal(game.state.attempted, 0);
  assert.equal(game.state.undone, 0);
  assert.equal(game.state.consumed, 0);
  assert.equal(game.state.result, null);
  assert.equal(game.state.efficiency, null);
  assert.equal(game.canUndo, false);
});

test("Initially solved zero-budget level needs confirmation", () => {
  const game = session({
    initial: level.target,
    budget: 0,
  });

  assert.equal(game.state.result, null);
  game.confirm();
  assert.equal(game.state.result, "win");
  assert.equal(game.state.efficiency, 1000);
});

const fixtures = JSON.parse(readFileSync(
  new URL("./structure-fixtures.json", import.meta.url),
  "utf8",
));

for (const mode of ["symmetry", "exploration"]) {
  for (const entry of fixtures[mode]) {
    test(`${mode} ${entry.id}: witness and explicit confirmation`, () => {
      const game = new GameplaySession(mode, entry);

      for (const move of entry.witness) {
        game.play(move);
        assert.equal(game.state.result, null);
        assert.equal(game.state.efficiency, null);
      }

      assert.equal(game.state.attempted, entry.witness.length);

      if (mode === "exploration") {
        assert.equal(game.state.score, entry.trace.at(-1).score);
      }

      game.confirm();

      assert.equal(game.state.result, "win");
      assert.equal(
        game.state.efficiency,
        efficiencyScore(entry.budget, entry.witness.length, 0),
      );
    });
  }
}
