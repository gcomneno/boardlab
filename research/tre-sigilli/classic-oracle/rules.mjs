import {
    CELLS,
    FULL_MASK,
    PLACEMENT_TURNS,
    TOTAL_TURNS,
    popcount,
    validate
} from "./state.mjs";

export const NORTH = 1;
export const SOUTH = -1;
export const DRAW = 0;

export const NEIGHBORS = Object.freeze(
    Array.from({ length: CELLS }, (_, cell) => {
        let mask = 0;

        if (cell >= 4) mask |= 1 << (cell - 4);
        if (cell < 12) mask |= 1 << (cell + 4);
        if (cell % 4 !== 0) mask |= 1 << (cell - 1);
        if (cell % 4 !== 3) mask |= 1 << (cell + 1);

        return mask;
    })
);

export const INFLUENCE = Object.freeze(
    NEIGHBORS.map((mask, cell) => mask | (1 << cell))
);

export function* bits(mask) {
    while (mask) {
        const bit = mask & -mask;
        mask ^= bit;
        yield bit;
    }
}

export function cellIndex(bit) {
    return 31 - Math.clz32(bit);
}

export function activeSide(turn) {
    return turn % 2 === 0 ? NORTH : SOUTH;
}

// Internal kernel: callers must supply validated states.
export function* transitions(north, south, turn) {
    if (turn === TOTAL_TURNS) return;

    const empty = FULL_MASK ^ (north | south);
    const isNorth = activeSide(turn) === NORTH;

    if (turn < PLACEMENT_TURNS) {
        for (const destination of bits(empty)) {
            yield {
                move: {
                    type: "place",
                    cell: cellIndex(destination)
                },
                north: isNorth ? north | destination : north,
                south: isNorth ? south : south | destination,
                turn: turn + 1
            };
        }

        return;
    }

    const own = isNorth ? north : south;

    for (const origin of bits(own)) {
        const from = cellIndex(origin);

        for (const destination of bits(NEIGHBORS[from] & empty)) {
            const moved = own ^ origin ^ destination;

            yield {
                move: {
                    type: "slide",
                    origin: from,
                    destination: cellIndex(destination)
                },
                north: isNorth ? moved : north,
                south: isNorth ? south : moved,
                turn: turn + 1
            };
        }
    }
}

export function legalTransitions(north, south, turn) {
    validate(north, south, turn);
    return Array.from(transitions(north, south, turn));
}

export function territory(north, south) {
    let northScore = 0;
    let southScore = 0;

    for (const mask of INFLUENCE) {
        const n = popcount(north & mask);
        const s = popcount(south & mask);

        if (n > s) northScore++;
        if (s > n) southScore++;
    }

    return [northScore, southScore];
}

export function utility(north, south) {
    const [n, s] = territory(north, south);
    return n > s ? NORTH : n < s ? SOUTH : DRAW;
}

export function terminal(north, south, turn) {
    validate(north, south, turn);
    return transitions(north, south, turn).next().done;
}

export function outcome(north, south, turn) {
    if (!terminal(north, south, turn)) return null;
    return utility(north, south);
}
