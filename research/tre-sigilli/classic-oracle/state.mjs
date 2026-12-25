export const SIZE = 4;
export const CELLS = 16;
export const FULL_MASK = 0xffff;
export const SEALS = 3;
export const PLACEMENT_TURNS = 6;
export const TOTAL_TURNS = 18;

export function popcount(mask) {
    let count = 0;
    while (mask) {
        mask &= mask - 1;
        count++;
    }
    return count;
}

export function countsFor(turn) {
    if (!Number.isInteger(turn) || turn < 0 || turn > TOTAL_TURNS) {
        throw new RangeError("Invalid turn");
    }

    return [
        Math.min(Math.ceil(turn / 2), SEALS),
        Math.min(Math.floor(turn / 2), SEALS)
    ];
}

export function validate(north, south, turn) {
    const [n, s] = countsFor(turn);

    for (const mask of [north, south]) {
        if (!Number.isInteger(mask) || mask < 0 || mask > FULL_MASK) {
            throw new RangeError("Invalid mask");
        }
    }

    if ((north & south) !== 0 ||
        popcount(north) !== n ||
        popcount(south) !== s) {
        throw new RangeError("Invalid occupancy");
    }
}

export function boardKey(north, south) {
    return north * 65536 + south;
}

export function decodeKey(key) {
    if (!Number.isInteger(key) || key < 0 || key > 0xffffffff) {
        throw new RangeError("Invalid board key");
    }

    return [Math.floor(key / 65536), key % 65536];
}

export function* combinations(available, count) {
    if (count === 0) {
        yield 0;
        return;
    }

    if (popcount(available) < count) return;

    while (available) {
        const bit = available & -available;
        available ^= bit;

        for (const rest of combinations(available, count - 1)) {
            yield bit | rest;
        }
    }
}

export function* configurations(turn) {
    const [n, s] = countsFor(turn);

    for (const north of combinations(FULL_MASK, n)) {
        const available = FULL_MASK ^ north;

        for (const south of combinations(available, s)) {
            yield [north, south];
        }
    }
}
