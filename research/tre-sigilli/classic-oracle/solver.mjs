import {
    configurations,
    boardKey,
    decodeKey,
    validate,
    PLACEMENT_TURNS,
    TOTAL_TURNS
} from "./state.mjs";

import {
    transitions,
    utility,
    activeSide,
    NORTH
} from "./rules.mjs";

function createIndex(turn) {
    const keys = Uint32Array.from(
        Array.from(
            configurations(turn),
            ([north, south]) => boardKey(north, south)
        )
    );

    const lookup = new Map();

    for (let i = 0; i < keys.length; i++) {
        if (lookup.has(keys[i])) {
            throw new Error("Duplicate board key");
        }

        lookup.set(keys[i], i);
    }

    return { keys, lookup };
}

export function solve(onLayer = () => {}) {
    const indexes = Array.from(
        { length: PLACEMENT_TURNS + 1 },
        (_, turn) => createIndex(turn)
    );

    const layers = new Array(TOTAL_TURNS + 1);

    for (let turn = TOTAL_TURNS; turn >= 0; turn--) {
        const index = indexes[Math.min(turn, PLACEMENT_TURNS)];
        const size = index.keys.length;

        const values = new Int8Array(size);
        const probabilities = new Float64Array(size * 3);

        const next = layers[turn + 1];
        const maximize = activeSide(turn) === NORTH;

        let terminalCount = 0;
        let transitionCount = 0;
        let maxNormalizationError = 0;

        for (let i = 0; i < size; i++) {
            const [north, south] = decodeKey(index.keys[i]);

            let best = maximize ? -2 : 2;
            let count = 0;

            const sums = [0, 0, 0];

            for (const child of transitions(north, south, turn)) {
                if (!next) {
                    throw new Error("Unexpected terminal transition");
                }

                const j = next.index.lookup.get(
                    boardKey(child.north, child.south)
                );

                if (j === undefined) {
                    throw new Error("Missing successor");
                }

                const value = next.values[j];

                best = maximize
                    ? Math.max(best, value)
                    : Math.min(best, value);

                for (let k = 0; k < 3; k++) {
                    sums[k] += next.probabilities[3 * j + k];
                }

                count++;
            }

            transitionCount += count;

            if (count === 0) {
                best = utility(north, south);
                probabilities[3 * i + best + 1] = 1;
                terminalCount++;
            } else {
                for (let k = 0; k < 3; k++) {
                    probabilities[3 * i + k] = sums[k] / count;
                }
            }

            if (![-1, 0, 1].includes(best)) {
                throw new Error("Invalid minimax utility");
            }

            values[i] = best;

            let sum = 0;

            for (let k = 0; k < 3; k++) {
                const p = probabilities[3 * i + k];

                if (!Number.isFinite(p) || p < 0 || p > 1) {
                    throw new Error("Invalid probability");
                }

                sum += p;
            }

            maxNormalizationError = Math.max(
                maxNormalizationError,
                Math.abs(sum - 1)
            );
        }

        if (maxNormalizationError > 1e-12) {
            throw new Error("Probability normalization failure");
        }

        layers[turn] = {
            turn,
            index,
            values,
            probabilities
        };

        onLayer({
            turn,
            states: size,
            terminals: terminalCount,
            transitions: transitionCount,
            maxNormalizationError
        });
    }

    return layers;
}

export function query(layers, north, south, turn) {
    validate(north, south, turn);

    const layer = layers[turn];
    const i = layer.index.lookup.get(boardKey(north, south));

    if (i === undefined) {
        throw new Error("Position not indexed");
    }

    const value = layer.values[i];
    const optimalMoves = [];

    for (const child of transitions(north, south, turn)) {
        const next = layers[turn + 1];
        const j = next.index.lookup.get(
            boardKey(child.north, child.south)
        );

        if (j === undefined) {
            throw new Error("Missing successor");
        }

        if (next.values[j] === value) {
            optimalMoves.push(child.move);
        }
    }

    return {
        value,
        probabilities: {
            south: layer.probabilities[3 * i],
            draw: layer.probabilities[3 * i + 1],
            north: layer.probabilities[3 * i + 2]
        },
        optimalMoves
    };
}
