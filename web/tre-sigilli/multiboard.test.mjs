import assert from "node:assert/strict";
import {
  initial, rulesFor, applyMove, influence, legalMoves, outcome, territoryScore
} from "./engine.mjs";
import { analyzeMove, cellControl } from "./guided-analysis.mjs";
import { createStrategy } from "./strategies.mjs";

const place = cell => ({ type: "place", cell });
const slide = (origin, destination) => ({ type: "slide", origin, destination });

assert.deepEqual(initial(), initial(4));
assert.throws(() => initial(7));

for (const [size, seals, turns] of [[4, 3, 18], [5, 4, 24], [6, 5, 30]]) {
  const empty = initial(size);
  const last = size * size - 1;
  assert.deepEqual(rulesFor(empty), { size, seals, turns });
  assert.equal(legalMoves(empty).length, last + 1);
  assert.throws(() => influence(empty, last + 1));
  assert.throws(() => applyMove(empty, place(-1)));

  const corner = applyMove(empty, place(last));
  assert.deepEqual(territoryScore(corner), { north: 3, south: 0 });
  assert.equal(cellControl(corner, last - size), "north");
  assert.equal(cellControl(corner, last - size - 1), "neutral");
  assert.deepEqual(analyzeMove(empty, place(last)).changedCells.map(c => c.cell),
    [last - size, last - 1, last]);
  const contested = applyMove(corner, place(last - 1));
  assert.equal(cellControl(contested, last), "contested");
  assert.equal(cellControl(contested, last - 1), "contested");
  assert.deepEqual(territoryScore(contested), { north: 1, south: 2 });

  // Fill the top and bottom rows symmetrically, leaving column zero free.
  let state = empty;
  for (let i = 0; i < seals; i++) {
    for (const cell of [size - 1 - i, last - i]) {
      assert.equal(legalMoves(state).length, size * size - state.turn);
      assert.ok(legalMoves(state).every(move => move.type === "place"));
      state = applyMove(state, place(cell));
    }
  }
  const moves = legalMoves(state);
  assert.ok(moves.every(move => move.type === "slide"));
  assert.throws(() => applyMove(state, place(0)));
  assert.throws(() => applyMove(state, slide(size - 1, size))); // row wrap
  assert.throws(() => applyMove(state, slide(size - 1, 2 * size - 2))); // diagonal
  for (const config of [
    { algorithm: "random", parameters: { seed: 42 } },
    { algorithm: "minimax", parameters: { depth: 1 } },
    { algorithm: "alpha_beta", parameters: { depth: 1 } },
    { algorithm: "mcts", parameters: { simulations: 4, seed: 42 } }
  ]) {
    const move = createStrategy(config).choose(state);
    assert.deepEqual(createStrategy(config).choose(state), move);
    assert.ok(moves.some(m => m.origin === move.origin && m.destination === move.destination));
  }

  // Repeat a legal four-turn cycle to isolate the turn limit from early blocking.
  const top = size - 1;
  const cycle = [
    slide(top, top + size), slide(last, last - size),
    slide(top + size, top), slide(last - size, last)
  ];
  for (let i = 0; i < turns - 2 * seals; i++) {
    assert.equal(outcome(state), null);
    state = applyMove(state, cycle[i % 4]);
  }
  assert.equal(state.turn, turns);
  assert.equal(outcome(state), "draw");
  assert.deepEqual(legalMoves(state), []);
  assert.throws(() => applyMove(state, cycle[0]));
}

// Each pair places one North seal in the corner and one South seal around it.
for (const [size, placements] of [
  [4, [0, 2, 1, 5, 4, 8]],
  [5, [0, 2, 1, 7, 5, 10, 6, 11]],
  [6, [0, 3, 1, 8, 2, 12, 6, 13, 7, 35]]
]) {
  const blocked = placements.reduce((s, cell) => applyMove(s, place(cell)), initial(size));
  assert.deepEqual(legalMoves(blocked), []);
  assert.equal(outcome(blocked), "south");
}

console.log("MULTIBOARD_GATE=PASS");
