import {
    mkdirSync,
    writeFileSync
} from "node:fs";

import { join } from "node:path";
import { createHash } from "node:crypto";
import { solve } from "./solver.mjs";
import { boardKey, decodeKey } from "./state.mjs";
import { transitions } from "./rules.mjs";

const output = process.argv[2];

if (!output) {
    throw new Error("Output directory required");
}

const layers = solve();

const reachable = layers.map(
    layer => new Uint8Array(layer.values.length)
);

reachable[0][layers[0].index.lookup.get(0)] = 1;

for (let turn = 0; turn < 18; turn++) {
    const layer = layers[turn];
    const next = layers[turn + 1];

    for (let i = 0; i < layer.values.length; i++) {
        if (!reachable[turn][i]) continue;

        const [north, south] = decodeKey(layer.index.keys[i]);

        for (const child of transitions(north, south, turn)) {
            const j = next.index.lookup.get(
                boardKey(child.north, child.south)
            );

            if (j === undefined) {
                throw new Error("Missing successor");
            }

            reachable[turn + 1][j] = 1;
        }
    }
}

mkdirSync(output);

const manifest = {
    format: "boardlab-tre-sigilli-classic-oracle",
    version: 1,
    baseline: "55c5a32293b991bfe9e314fa525833f6c99c5b40",
    boardSize: 4,
    sealsPerSide: 3,
    placementTurns: 6,
    totalTurns: 18,
    byteOrder: "little-endian",
    utilityPerspective: "north",
    probabilityOrder: ["south", "draw", "north"],
    probabilityPolicy: "uniform-over-legal-moves",
    keyEncoding: "northMask*65536+southMask",
    structuralStates: 0,
    reachableStates: 0,
    indexes: [],
    layers: [],
    files: {}
};

function save(name, buffer) {
    writeFileSync(join(output, name), buffer, { flag: "wx" });

    manifest.files[name] = {
        bytes: buffer.length,
        sha256: createHash("sha256").update(buffer).digest("hex")
    };
}

for (let turn = 0; turn <= 6; turn++) {
    const keys = layers[turn].index.keys;
    const buffer = Buffer.alloc(keys.length * 4);

    for (let i = 0; i < keys.length; i++) {
        buffer.writeUInt32LE(keys[i], i * 4);
    }

    const file = `index-${turn}.u32le`;

    save(file, buffer);

    manifest.indexes.push({
        id: turn,
        states: keys.length,
        file
    });
}

for (const layer of layers) {
    const turn = layer.turn;
    const states = layer.values.length;

    const values = Buffer.alloc(states);
    const probabilities = Buffer.alloc(states * 24);
    const flags = Buffer.from(reachable[turn]);

    for (let i = 0; i < states; i++) {
        values.writeInt8(layer.values[i], i);
    }

    for (let i = 0; i < states * 3; i++) {
        probabilities.writeDoubleLE(
            layer.probabilities[i], i * 8
        );
    }

    const valueFile = `values-${turn}.i8`;
    const probabilityFile = `probabilities-${turn}.f64le`;
    const reachabilityFile = `reachable-${turn}.u8`;

    save(valueFile, values);
    save(probabilityFile, probabilities);
    save(reachabilityFile, flags);

    const reachableCount = flags.reduce(
        (sum, flag) => sum + flag, 0
    );

    manifest.structuralStates += states;
    manifest.reachableStates += reachableCount;

    manifest.layers.push({
        turn,
        index: Math.min(turn, 6),
        states,
        reachableStates: reachableCount,
        values: valueFile,
        probabilities: probabilityFile,
        reachability: reachabilityFile
    });

    console.log(
        `TURN=${turn}` +
        ` STATES=${states}` +
        ` REACHABLE=${reachableCount}` +
        ` PERSISTENCE=PASS`
    );
}

if (
    manifest.structuralStates !== 2138617 ||
    manifest.reachableStates !== 2138569
) {
    throw new Error("Unexpected state coverage");
}

writeFileSync(
    join(output, "manifest.json"),
    JSON.stringify(manifest, null, 2) + "\n",
    { flag: "wx" }
);

console.log(`STRUCTURAL_STATES=${manifest.structuralStates}`);
console.log(`REACHABLE_STATES=${manifest.reachableStates}`);
console.log(`PAYLOAD_FILES=${Object.keys(manifest.files).length}`);
console.log(
    "PAYLOAD_BYTES=" +
    Object.values(manifest.files).reduce(
        (sum, file) => sum + file.bytes, 0
    )
);
console.log("FORMAT_VERSION=1");
console.log("PERSISTENCE_GATE=PASS");
