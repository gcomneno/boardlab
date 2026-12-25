import { once } from "node:events";
import { configurations } from "./state.mjs";
import {
    legalTransitions,
    territory,
    outcome
} from "./rules.mjs";

const mode = process.argv[2] ?? "pilot";

if (!["pilot", "full"].includes(mode)) {
    throw new Error("Invalid parity mode");
}

for (let turn = 0; turn <= 18; turn++) {
    let index = 0;

    for (const [north, south] of configurations(turn)) {
        const selected =
            mode === "full" ||
            turn <= 6 ||
            index % 257 === 0;

        index++;

        if (!selected) continue;

        const successors = legalTransitions(north, south, turn);

        const record = {
            north,
            south,
            turn,
            territory: territory(north, south),
            terminal: successors.length === 0,
            outcome: outcome(north, south, turn),
            successors
        };

        if (!process.stdout.write(JSON.stringify(record) + "\n")) {
            await once(process.stdout, "drain");
        }
    }
}
