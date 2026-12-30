import assert from "node:assert/strict";
import { boardKey, decodeKey } from "../classic-oracle/state.mjs";
import { territory, transitions } from "../classic-oracle/rules.mjs";
import { solve } from "../classic-oracle/solver.mjs";

// Separate raw territorial recurrence; do not alter the qualified oracle.
const normalized = solve();
const index = normalized[6].index;
const raw = [];
const count = index.keys.length;
assert.equal(count, 160160);
let signDiscrepancies = 0;
let visited = 0;
let edges = 0;
for (let turn = 18; turn >= 6; --turn) {
    const values = new Int8Array(count);
    for (let i = 0; i < count; ++i) {
        const [north, south] = decodeKey(index.keys[i]);
        let best = turn % 2 === 0 ? -17 : 17;
        let moves = 0;
        for (const child of transitions(north, south, turn)) {
            const j = index.lookup.get(boardKey(child.north, child.south));
            assert.notEqual(j, undefined);
            best = turn % 2 === 0
                ? Math.max(best, raw[turn + 1][j])
                : Math.min(best, raw[turn + 1][j]);
            moves++;
        }
        if (!moves) {
            const [n, s] = territory(north, south);
            best = n - s;
        }
        assert(Number.isInteger(best) && best >= -16 && best <= 16);
        values[i] = best;
        signDiscrepancies += Number(Math.sign(best) !== normalized[turn].values[i]);
        edges += moves;
    }
    raw[turn] = values;
    visited += count;
}

// D4: rotations of original/reflected square, all seven nonidentity maps.
const maps = [];
for (let reflection = 0; reflection < 2; ++reflection) {
    for (let rotation = 0; rotation < 4; ++rotation) {
        if (!reflection && !rotation) continue;
        maps.push(Array.from({ length: 16 }, (_, cell) => {
            let r = cell >> 2;
            let c = cell & 3;
            if (reflection) c = 3 - c;
            for (let k = 0; k < rotation; ++k) [r, c] = [c, 3 - r];
            return r * 4 + c;
        }));
    }
}
const transform = (mask, map) => {
    let result = 0;
    for (let i = 0; i < 16; ++i) {
        if (mask & (1 << i)) result |= 1 << map[i];
    }
    return result;
};
let d4Pairs = 0;
let d4Violations = 0;
let swapViolations = 0;
let scoreSwapViolations = 0;
let sum = 0;
let min = 17;
let max = -17;
let witness = null;
const histogram = {};
for (let i = 0; i < count; ++i) {
    const [north, south] = decodeKey(index.keys[i]);
    const v = raw[6][i];
    min = Math.min(min, v);
    max = Math.max(max, v);
    sum += v;
    histogram[v] = (histogram[v] ?? 0) + 1;
    const swapped = index.lookup.get(boardKey(south, north));
    assert.notEqual(swapped, undefined);
    swapViolations += Number(v !== -raw[6][swapped]);
    const [n, s] = territory(north, south);
    const [sn, ss] = territory(south, north);
    scoreSwapViolations += Number(n !== ss || s !== sn);
    for (const map of maps) {
        const other = index.lookup.get(boardKey(
            transform(north, map), transform(south, map),
        ));
        assert.notEqual(other, undefined);
        d4Violations += Number(v !== raw[6][other]);
        d4Pairs++;
    }
    if (!witness) {
        const byOutcome = [];
        const byMargin = [];
        for (const child of transitions(north, south, 6)) {
            const j = index.lookup.get(boardKey(child.north, child.south));
            if (normalized[7].values[j] === normalized[6].values[i])
                byOutcome.push({ move: child.move, margin: raw[7][j] });
            if (raw[7][j] === v) byMargin.push(child.move);
        }
        if (byOutcome.length > byMargin.length)
            witness = { northMask: north, southMask: south, turn: 6,
                activePlayer: "NORTH", utilityPerspective: "NORTH",
                normalized: normalized[6].values[i], raw: v, byOutcome, byMargin };
    }
}

assert.equal(signDiscrepancies, 0);
assert(witness);
console.log(JSON.stringify({ visited, edges, population: count, min, max,
    sum, mean: sum / count, histogram, signDiscrepancies, swapViolations,
    d4Pairs, d4Violations, scoreSwapViolations, witness }, null, 2));
