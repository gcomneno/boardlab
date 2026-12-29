import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { makeExactClassic } from "../web/tre-sigilli/exact-classic.mjs";
import { performance } from "node:perf_hooks";
import { solve } from "../research/tre-sigilli/classic-oracle/solver.mjs";
import { boardKey } from "../research/tre-sigilli/classic-oracle/state.mjs";
import { initial, legalMoves, applyMove, player } from "../web/tre-sigilli/engine.mjs";
import { createStrategy } from "../web/tre-sigilli/strategies.mjs";

const layers = solve();
const exact = makeExactClassic(await readFile(new URL("../web/tre-sigilli/classic-values.bin", import.meta.url)));
function value(state) {
  let n = 0, s = 0;
  state.cells.forEach((v, i) => {
    if (v === "north") n |= 1 << i;
    if (v === "south") s |= 1 << i;
  });
  const layer = layers[state.turn];
  const i = layer.index.lookup.get(boardKey(n, s));
  assert.notEqual(i, undefined);
  return layer.values[i];
}
const perspective = (state, utility) => player(state) === "north" ? utility : -utility;
function prng(seed) {
  let x = seed >>> 0;
  return limit => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return x % limit;
  };
}
const positions = [];
const seen = new Set();
for (let seed = 1; seed <= 16; seed++) {
  let state = initial(), previous = { north: null, south: null };
  const rng = prng(seed * 0x9e3779b9);
  while (legalMoves(state).length) {
    const key = JSON.stringify(state);
    if (!seen.has(key)) {
      seen.add(key);
      positions.push({ seed, state, previous: previous[player(state)] });
    }
    const moves = legalMoves(state);
    const chosen = moves[rng(moves.length)];
    previous[player(state)] = chosen;
    state = applyMove(state, chosen);
  }
}
function configAt(name, seed) {
  if (name === "exact") return {algorithm:"exact_classic",parameters:{}};
  if (name === "random42") return {algorithm:"random",parameters:{seed:42}};
  if (name === "random") return {algorithm:"random",parameters:{seed}};
  if (name.startsWith("alpha")) return {algorithm:"alpha_beta",parameters:{depth:Number(name.at(-1))}};
  if (name === "minimax2") return {algorithm:"minimax",parameters:{depth:2}};
  if (name === "mcts40") return {algorithm:"mcts",parameters:{seed,simulations:40}};
  throw new Error("Unknown profile");
}
const profiles=["random","random42","alpha1","alpha2","alpha3","alpha4","minimax2","mcts40","exact"];
const reports = {};
for (const name of profiles) {
  const roleStats = Object.fromEntries(["north","south"].map(role => [role,{positions:0,optimal:0,discriminating:0,optimalDiscriminating:0,avoidableLosses:0}]));
  const timings = [];
  for (const {seed,state,previous} of positions) {
    const side=player(state);
    const stats=roleStats[side];
    const current=perspective(state,value(state));
    const legal=legalMoves(state);
    const children=legal.map(move => perspective(state,value(applyMove(state,move))));
    const discriminating = children.some(v=>v!==current);
    const config=configAt(name, seed * 32 + state.turn);
    const strategy=createStrategy(config,exact);
    const t=performance.now();
    const move=strategy.choose(state,previous);
    timings.push(performance.now()-t);
    const index=legal.findIndex(m=>JSON.stringify(m)===JSON.stringify(move));
    assert(index>=0);
    const actual=children[index];
    stats.positions++;
    stats.optimal+=Number(actual===current);
    stats.discriminating+=Number(discriminating);
    stats.optimalDiscriminating+=Number(discriminating&&actual===current);
    stats.avoidableLosses+=Number(current>=0&&actual===-1);
  }
  timings.sort((a,b)=>a-b);
  reports[name]={...roleStats, costMs:{median:timings[Math.floor(timings.length/2)],p95:timings[Math.floor(0.95*(timings.length-1))],max:timings.at(-1)}};
}
// Full legal matches complement the sampled position comparisons.
const matches = {};
for (const name of ["random","random42","alpha1","alpha4","exact"]) {
  const outcomes = [];
  for (const role of ["north","south"]) {
    for (const seed of (name === "random" ? [1,2,3,4] : name === "random42" ? [42] : [null])) {
      const perfect = createStrategy(configAt("exact",seed ?? 42),exact);
      const opponent = createStrategy(configAt(name,seed ?? 42),exact);
      let state = initial();
      const last = {north:null,south:null};
      while (legalMoves(state).length) {
        const side = player(state);
        const strategy = side === role ? perfect : opponent;
        const root = value(state);
        const move = strategy.choose(state,last[side]);
        const child = applyMove(state, move);
        if (side === role) assert.equal(value(child),root);
        last[side] = move;
        state = child;
      }
      const result = role === "north" ? value(state) : -value(state);
      assert(result >= 0);
      outcomes.push({role,seed,result:result || 0});
    }
  }
  matches[name] = outcomes;
}
console.log(JSON.stringify({histories:16,uniquePositions:positions.length,profiles:reports,matches},null,2));
