import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { challenges, challengeById, evaluateChallenge, fromPlayer } from "./challenge.mjs";
import { initial, legalMoves, applyMove, player, outcome } from "./engine.mjs";

const replies = [];
globalThis.self = { postMessage: reply => replies.push(reply) };
await import("./strategy-worker.mjs");
let id = 0;
const send = data => {
  const prior = replies.length;
  self.onmessage({ data: { id: id++, ...data } });
  assert.equal(replies.length, prior + 1);
  return replies.at(-1);
};

assert.deepEqual(challenges.map(c => c.id), ["forced-win","draw-saving","placement-choice"]);
assert.deepEqual(challenges.map(c => 18 - c.state.turn), [2,5,13]);
assert.deepEqual(challenges.map(c => c.difficulty), ["easy","intermediate","advanced"]);
assert.deepEqual(challenges.map(c => fromPlayer(c.state,c.utility)), [1,0,0]);
assert.equal(challenges[2].state.turn, 5);
assert.equal(player(challenges[2].state), "south");
let acceptedCount = 0;
let wrongCount = 0;
let lineMoves = 0;
for (const c of challenges) {
  assert.deepEqual(c.history.reduce(applyMove, initial()), c.state);
  assert.deepEqual(c.choices.map(x => x.move), legalMoves(c.state));
  const optimalCount = c.choices.filter(x => x.utility === c.utility).length;
  assert(optimalCount >= 2 && optimalCount * 2 <= c.choices.length);
  for (const choice of c.choices) {
    const start = structuredClone(c.state);
    const result = evaluateChallenge(c.id, start, choice.move);
    const workerResult = send({ type: "challenge", challengeId: c.id, state: start, move: choice.move });
    assert.equal(workerResult.type, "challenge-result");
    assert.deepEqual(workerResult.result, result);
    assert.deepEqual(start, c.state);
    assert.equal(result.accepted, choice.utility === c.utility);
    if (result.accepted) acceptedCount++;
    else wrongCount++;
    let next = applyMove(start, choice.move);
    for (const move of result.line) {
      next = applyMove(next, move);
      lineMoves++;
    }
    assert.equal(outcome(next), choice.utility === 0 ? "draw" : choice.utility === 1 ? "north" : "south");
  }
  assert.throws(() => evaluateChallenge(c.id,c.state,{type:"place",cell:99}));
  assert.equal(send({type:"challenge",challengeId:c.id,state:c.state,move:{type:"place",cell:99}}).type,"error");
  assert.equal(send({type:"challenge",challengeId:c.id,state:initial(5),move:c.choices[0].move}).type,"error");
  // A malformed request cannot poison later valid requests.
  assert.equal(send({type:"challenge",challengeId:c.id,state:c.state,move:c.choices[0].move}).type,"challenge-result");
}
assert.throws(() => challengeById("unknown"));
const generator = fileURLToPath(new URL("../../scripts/generate-tre-sigilli-challenges.mjs", import.meta.url));
const oracleCheck = execFileSync(process.execPath,[generator,"--check"],{encoding:"utf8",timeout:60000});
assert.match(oracleCheck,/CHALLENGE_ORACLE_FIXTURES=PASS/);
console.log(oracleCheck.trim());
console.log({acceptedCount,wrongCount,lineMoves});
console.log("CHALLENGE_WORKER_AND_REACHABILITY=PASS");
