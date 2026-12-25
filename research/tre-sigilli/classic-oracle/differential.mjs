import assert from "node:assert/strict";
import { loadOracle, inspectPosition } from "./oracle.mjs";
import { territory } from "./rules.mjs";

const [directory, north, south, completedTurns] = process.argv.slice(2);

assert.equal(process.argv.length, 6);
assert.ok(directory);

for (const value of [north, south, completedTurns]) {
    assert.match(value, /^[0-9]+$/);
}

const northMask = Number(north);
const southMask = Number(south);
const turn = Number(completedTurns);

const oracle = loadOracle(directory);
const p = inspectPosition(oracle, northMask, southMask, turn);
const [northScore, southScore] = territory(northMask, southMask);

const response = {
    northMask,
    southMask,
    turn,
    activePlayer: p.terminal ? null : turn % 2 ? "SOUTH" : "NORTH",
    utilityPerspective: "NORTH",
    structurallyValid: true,
    reachable: p.reachable,
    terminal: p.terminal,
    territorialScores: { NORTH: northScore, SOUTH: southScore },
    terminalUtility: p.terminal ? p.value : null,
    minimaxUtility: p.value,
    legalMoves: p.legalMoves.map(entry => ({
        move: entry.move,
        successorUtility: entry.value
    })),
    optimalMoves: p.optimalMoves
};

console.log(JSON.stringify(response, null, 2));
