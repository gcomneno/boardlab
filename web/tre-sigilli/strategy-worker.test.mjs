import assert from "node:assert/strict";

import {
  initial, legalMoves, applyMove, player
} from "./engine.mjs";

import { createStrategy } from "./strategies.mjs";

const responses = [];
globalThis.self = {
  postMessage(message) {
    responses.push(message);
  }
};

await import("./strategy-worker.mjs");

function send(data) {
  self.onmessage({ data });
  return responses.at(-1);
}

let checks = 0;

const configurations = [
  { algorithm: "random", parameters: { seed: 42 } },
  { algorithm: "minimax", parameters: { depth: 2 } },
  { algorithm: "alpha_beta", parameters: { depth: 2 } },
  {
    algorithm: "mcts",
    parameters: {
      simulations: 40,
      exploration: Math.SQRT2,
      seed: 42
    }
  }
];

for (const config of configurations) {
  const expected = createStrategy(config);

  const configured = send({
    id: checks,
    type: "configure",
    config
  });

  assert.equal(configured.type, "configured");
  assert.deepEqual(configured.config, expected.config);
  checks++;

  let state = initial();

  for (let turn = 0; turn < 4; turn++) {
    const snapshot = structuredClone(state);

    const response = send({
      id: checks,
      type: "choose",
      state
    });

    assert.equal(response.type, "move");
    assert.deepEqual(response.move, expected.choose(state));
    assert.deepEqual(state, snapshot);

    assert(
      legalMoves(state).some(move =>
        JSON.stringify(move) === JSON.stringify(response.move)
      )
    );

    state = applyMove(state, response.move);
    checks++;
  }
}

function playMatch(size, northConfig, config) {
  const expected = { north: createStrategy(northConfig), south: createStrategy(config) };
  const reply = send({ id: checks++, type: "configure", config, northConfig });
  assert.equal(reply.type, "configured");
  const moves = [];
  let state = initial(size);
  while (legalMoves(state).length) {
    const response = send({ id: checks++, type: "choose", state });
    assert.equal(response.type, "move");
    assert.deepEqual(response.move, expected[player(state)].choose(state),
      `${size}×${size} turn ${state.turn} ${player(state)}`);
    moves.push(response.move);
    state = applyMove(state, response.move);
  }
  return moves;
}

const random = { algorithm: "random", parameters: { seed: 42 } };
const zero = { algorithm: "random", parameters: { seed: 0 } };
const mcts = { algorithm: "mcts", parameters: { simulations: 8, seed: 17 } };
for (const size of [4, 5, 6]) {
  for (const [north, south] of [[random, random], [zero, zero], [mcts, random]]) {
    const moves = playMatch(size, north, south);
    assert.deepEqual(playMatch(size, north, south), moves);
    if (north === zero) {
      // Always choosing the first legal placement would fill cells 0, 1, 2, ...
      assert.ok(moves.some((move, i) => move.type === "place" && move.cell !== i),
        "seed 0 must not lock the generator at zero");
    }
  }
}

// Switching back to one strategy must discard the previous North opponent.
send({ id: checks++, type: "configure", config: random });
const opening = initial();
assert.deepEqual(send({ id: checks++, type: "choose", state: opening }).move,
  createStrategy(random).choose(opening));

// Both sides must remember their own last slide, independently of the tutor.
const alpha = { algorithm: "alpha_beta", parameters: { depth: 2 } };
function alphaMatch() {
  send({ id: 0, type: "configure", config: alpha, northConfig: alpha });
  const previous = { north: null, south: null };
  const ai = createStrategy(alpha);
  let state = initial();
  let changed = 0;
  while (legalMoves(state).length) {
    const side = player(state);
    const expected = ai.choose(state, previous[side]);
    const suggestion = send({ id: checks++, type: "suggest", state });
    assert.deepEqual(suggestion.move, ai.choose(state));
    const reply = send({ id: checks++, type: "choose", state });
    assert.deepEqual(reply.move, expected);
    if (expected.type === "slide" && expected.origin !== suggestion.move.origin) changed++;
    previous[side] = reply.move;
    state = applyMove(state, reply.move);
  }
  assert.ok(changed > 0);
  return state;
}
assert.deepEqual(alphaMatch(), alphaMatch());

const invalid = send({
  id: checks,
  type: "configure",
  config: {
    algorithm: "mcts",
    parameters: { simulations: 0 }
  }
});

assert.equal(invalid.type, "error");
checks++;

const unknown = send({
  id: checks,
  type: "unexpected"
});

assert.equal(unknown.type, "error");
checks++;

console.log(`STRATEGY_WORKER_PROTOCOL_ASSERTIONS=${checks}`);
console.log("STRATEGY_WORKER_PROTOCOL_GATE=PASS");
