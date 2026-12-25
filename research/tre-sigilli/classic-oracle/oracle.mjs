import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";

import {
    boardKey,
    decodeKey,
    configurations,
    validate
} from "./state.mjs";

import { transitions } from "./rules.mjs";

export function loadOracle(directory) {
    const manifest = JSON.parse(
        readFileSync(join(directory, "manifest.json"), "utf8")
    );

    assert.equal(
        manifest.format,
        "boardlab-tre-sigilli-classic-oracle"
    );

    assert.equal(manifest.version, 1);
    assert.equal(
        manifest.baseline,
        "55c5a32293b991bfe9e314fa525833f6c99c5b40"
    );

    assert.equal(manifest.boardSize, 4);
    assert.equal(manifest.sealsPerSide, 3);
    assert.equal(manifest.placementTurns, 6);
    assert.equal(manifest.totalTurns, 18);
    assert.equal(manifest.byteOrder, "little-endian");
    assert.equal(manifest.utilityPerspective, "north");

    assert.deepEqual(
        manifest.probabilityOrder,
        ["south", "draw", "north"]
    );

    assert.equal(
        manifest.probabilityPolicy,
        "uniform-over-legal-moves"
    );

    assert.equal(
        manifest.keyEncoding,
        "northMask*65536+southMask"
    );

    assert.equal(manifest.indexes.length, 7);
    assert.equal(manifest.layers.length, 19);
    assert.equal(Object.keys(manifest.files).length, 64);

    const verified = new Set();

    function load(name, expectedName, expectedBytes) {
        assert.equal(name, expectedName);
        assert(!verified.has(name));

        const metadata = manifest.files[name];
        assert(metadata);

        const buffer = readFileSync(join(directory, name));

        assert.equal(buffer.length, expectedBytes);
        assert.equal(buffer.length, metadata.bytes);

        assert.equal(
            createHash("sha256").update(buffer).digest("hex"),
            metadata.sha256
        );

        verified.add(name);

        return buffer;
    }

    const indexes = manifest.indexes.map((entry, turn) => {
        assert.equal(entry.id, turn);

        const buffer = load(
            entry.file,
            `index-${turn}.u32le`,
            entry.states * 4
        );

        const keys = new Uint32Array(entry.states);
        const lookup = new Map();

        let i = 0;

        for (const [north, south] of configurations(turn)) {
            assert(i < entry.states);

            const key = buffer.readUInt32LE(i * 4);

            assert.equal(key, boardKey(north, south));
            assert(!lookup.has(key));

            keys[i] = key;
            lookup.set(key, i);
            i++;
        }

        assert.equal(i, entry.states);

        return { keys, lookup };
    });

    let structuralStates = 0;
    let reachableStates = 0;

    const layers = manifest.layers.map((entry, turn) => {
        assert.equal(entry.turn, turn);
        assert.equal(entry.index, Math.min(turn, 6));

        const index = indexes[entry.index];
        const states = index.keys.length;

        assert.equal(entry.states, states);

        const rawValues = load(
            entry.values,
            `values-${turn}.i8`,
            states
        );

        const rawProbabilities = load(
            entry.probabilities,
            `probabilities-${turn}.f64le`,
            states * 24
        );

        const reachable = load(
            entry.reachability,
            `reachable-${turn}.u8`,
            states
        );

        const values = new Int8Array(states);
        const probabilities = new Float64Array(states * 3);

        let count = 0;

        for (let i = 0; i < states; i++) {
            const value = rawValues.readInt8(i);

            assert(value >= -1 && value <= 1);
            assert(reachable[i] === 0 || reachable[i] === 1);

            values[i] = value;
            count += reachable[i];

            let sum = 0;

            for (let k = 0; k < 3; k++) {
                const j = 3 * i + k;
                const p = rawProbabilities.readDoubleLE(j * 8);

                assert(Number.isFinite(p) && p >= 0 && p <= 1);

                probabilities[j] = p;
                sum += p;
            }

            assert(Math.abs(sum - 1) <= 1e-12);
        }

        assert.equal(count, entry.reachableStates);

        structuralStates += states;
        reachableStates += count;

        return {
            turn,
            index,
            values,
            probabilities,
            reachable
        };
    });

    assert.equal(verified.size, 64);
    assert.equal(structuralStates, manifest.structuralStates);
    assert.equal(reachableStates, manifest.reachableStates);

    return { manifest, layers };
}

export function inspectPosition(oracle, north, south, turn) {
    validate(north, south, turn);

    const layer = oracle.layers[turn];
    const i = layer.index.lookup.get(boardKey(north, south));

    assert.notEqual(i, undefined);

    const value = layer.values[i];
    const legalMoves = [];

    for (const child of transitions(north, south, turn)) {
        const next = oracle.layers[turn + 1];

        const j = next.index.lookup.get(
            boardKey(child.north, child.south)
        );

        assert.notEqual(j, undefined);

        const childValue = next.values[j];

        legalMoves.push({
            move: child.move,
            value: childValue,
            optimal: childValue === value
        });
    }

    return {
        north,
        south,
        turn,
        reachable: Boolean(layer.reachable[i]),
        terminal: legalMoves.length === 0,
        utilityPerspective: "north",
        value,
        probabilities: {
            south: layer.probabilities[3 * i],
            draw: layer.probabilities[3 * i + 1],
            north: layer.probabilities[3 * i + 2]
        },
        legalMoves,
        optimalMoves: legalMoves
            .filter(entry => entry.optimal)
            .map(entry => entry.move)
    };
}
