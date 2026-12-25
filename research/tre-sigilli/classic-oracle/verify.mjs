import assert from "node:assert/strict";
import { solve, query } from "./solver.mjs";
import { boardKey, decodeKey } from "./state.mjs";
import { legalTransitions, territory } from "./rules.mjs";

const layers = solve();

const reachable = layers.map(
    layer => new Uint8Array(layer.values.length)
);

reachable[0][layers[0].index.lookup.get(0)] = 1;

let totalStates = 0;
let totalTransitions = 0;
let totalReachable = 0;
let totalTerminals = 0;
let maxProbabilityError = 0;

const tolerance = 1e-12;

for (let turn = 0; turn <= 18; turn++) {
    const layer = layers[turn];

    let layerReachable = 0;
    let layerTerminals = 0;
    let layerTransitions = 0;

    for (let i = 0; i < layer.values.length; i++) {
        const [north, south] = decodeKey(layer.index.keys[i]);

        const moves = legalTransitions(north, south, turn);

        const actual = layer.values[i];
        const probabilities = layer.probabilities.subarray(
            3 * i, 3 * i + 3
        );

        const context = `turn=${turn} north=${north} south=${south}`;

        assert([-1, 0, 1].includes(actual), context);

        if (reachable[turn][i]) layerReachable++;

        layerTransitions += moves.length;

        let expected;
        let expectedProbabilities;

        if (moves.length === 0) {
            const [n, s] = territory(north, south);

            expected = Math.sign(n - s);

            expectedProbabilities = [-1, 0, 1].map(
                value => Number(value === expected)
            );

            layerTerminals++;
        } else {
            const next = layers[turn + 1];

            const indexes = moves.map(move => {
                const index = next.index.lookup.get(
                    boardKey(move.north, move.south)
                );

                assert.notEqual(index, undefined, context);

                if (reachable[turn][i]) {
                    reachable[turn + 1][index] = 1;
                }

                return index;
            });

            const values = indexes.map(j => next.values[j]);

            expected = turn % 2 === 0
                ? Math.max(...values)
                : Math.min(...values);

            expectedProbabilities = [0, 1, 2].map(k =>
                indexes.reduce(
                    (sum, j) =>
                        sum + next.probabilities[3 * j + k]
                            / indexes.length,
                    0
                )
            );
        }

        assert.equal(actual, expected, context);

        for (let k = 0; k < 3; k++) {
            const error = Math.abs(
                probabilities[k] - expectedProbabilities[k]
            );

            assert(Number.isFinite(probabilities[k]), context);
            assert(probabilities[k] >= 0, context);
            assert(probabilities[k] <= 1, context);
            assert(error <= tolerance, context);

            maxProbabilityError = Math.max(
                maxProbabilityError, error
            );
        }

        assert(
            Math.abs(
                probabilities[0] +
                probabilities[1] +
                probabilities[2] - 1
            ) <= tolerance,
            context
        );
    }

    totalStates += layer.values.length;
    totalReachable += layerReachable;
    totalTransitions += layerTransitions;
    totalTerminals += layerTerminals;

    console.log(
        `TURN=${turn}` +
        ` STRUCTURAL=${layer.values.length}` +
        ` REACHABLE=${layerReachable}` +
        ` UNREACHABLE=${layer.values.length - layerReachable}` +
        ` TRANSITIONS=${layerTransitions}` +
        ` TERMINALS=${layerTerminals}`
    );
}

assert.equal(totalStates, 2138617);
assert.equal(totalTransitions, 12168496);
assert.equal(totalTerminals, 160208);

assert.equal(
    reachable[6].reduce((sum, flag) => sum + flag, 0),
    160160
);

console.log(`STRUCTURAL_STATES=${totalStates}`);
console.log(`REACHABLE_STATES=${totalReachable}`);
console.log(`UNREACHABLE_STATES=${totalStates - totalReachable}`);
console.log(`VERIFIED_TRANSITIONS=${totalTransitions}`);
console.log(`VERIFIED_TERMINALS=${totalTerminals}`);
console.log(`MAX_PROBABILITY_ERROR=${maxProbabilityError}`);
console.log("MINIMAX_RECURRENCE_GATE=PASS");
console.log("PROBABILITY_RECURRENCE_GATE=PASS");
console.log("REACHABILITY_GATE=PASS");

// Reference values are used only after solving and verification.

const initial = query(layers, 0, 0, 0);

assert.equal(initial.value, 0);
assert.equal(initial.optimalMoves.length, 16);

for (const move of legalTransitions(0, 0, 0)) {
    assert.equal(
        query(layers, move.north, move.south, 1).value,
        0
    );
}

const distribution = [0, 0, 0];

for (const value of layers[6].values) {
    distribution[value + 1]++;
}

assert.deepEqual(distribution, [26236, 105532, 28392]);

assert.equal(
    (100 * initial.probabilities.north).toFixed(5),
    "37.49876"
);

assert.equal(
    (100 * initial.probabilities.draw).toFixed(5),
    "25.10722"
);

assert.equal(
    (100 * initial.probabilities.south).toFixed(5),
    "37.39402"
);

console.log("REFERENCE_REPRODUCTION_GATE=PASS");
