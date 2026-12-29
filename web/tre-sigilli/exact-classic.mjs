import { applyMove, legalMoves, player, validate } from "./engine.mjs";
import { CLASSIC_SHA256 } from "./classic-values-meta.mjs";

// Lexicographic combinadic rank matching classic-oracle/state.mjs combinations.
const choose = Array.from({ length: 17 }, (_, n) =>
  Array.from({ length: 4 }, (_, k) => {
    if (k > n) return 0;
    let v = 1;
    for (let i = 1; i <= k; ++i) v = v * (n - i + 1) / i;
    return v;
  }));
const popcount = mask => {
  let n = 0;
  while (mask) { mask &= mask - 1; n++; }
  return n;
};
const rank = (mask, available, count) => {
  let remaining = popcount(available);
  let result = 0;
  while (count > 0) {
    const bit = available & -available;
    if (!bit) throw new Error("Invalid Classic mask");
    available ^= bit;
    remaining--;
    if (mask & bit) count--;
    else result += choose[remaining][count - 1];
  }
  return result;
};
const FULL = 0xffff;
const layers = Array.from({ length: 19 }, (_, turn) => {
  const north = Math.min(Math.ceil(turn / 2), 3);
  const south = Math.min(Math.floor(turn / 2), 3);
  const stride = choose[16 - north][south];
  return { north, south, stride, count: choose[16][north] * stride };
});
let offset = 0;
for (const layer of layers) {
  layer.offset = offset;
  offset += layer.count;
}
export const ENTRY_COUNT = offset;
export const BYTE_COUNT = Math.ceil(ENTRY_COUNT / 4);

export function classicIndex(north, south, turn) {
  const layer = layers[turn];
  if (!Number.isInteger(turn) || !layer ||
      !Number.isInteger(north) || !Number.isInteger(south) ||
      north < 0 || south < 0 || north > FULL || south > FULL ||
      (north & south) || popcount(north) !== layer.north ||
      popcount(south) !== layer.south) throw new Error("Invalid Classic position");
  return layer.offset + rank(north, FULL, layer.north) * layer.stride +
    rank(south, FULL ^ north, layer.south);
}

export function readValue(bytes, index) {
  if (!Number.isInteger(index) || index < 0 || index >= ENTRY_COUNT)
    throw new Error("Invalid Classic index");
  const code = (bytes[index >> 2] >> ((index & 3) * 2)) & 3;
  if (code === 3) throw new Error("Invalid Classic value");
  return code - 1;
}

export function makeExactClassic(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length !== BYTE_COUNT)
    throw new Error("Invalid Classic table size");

  function value(state) {
    validate(state);
    if (state.cells.length !== 16) throw new Error("Exact strategy requires Classic 4×4");
    let north = 0, south = 0;
    state.cells.forEach((v, i) => {
      if (v === "north") north |= 1 << i;
      else if (v === "south") south |= 1 << i;
    });
    return readValue(bytes, classicIndex(north, south, state.turn));
  }

  return Object.freeze({
    value,
    choose(state) {
      const current = value(state);
      const side = player(state);
      const moves = legalMoves(state);
      if (!moves.length) throw new Error("No legal moves");
      // The first legal move preserving minimax is the deterministic tie-break.
      // Fail closed rather than silently choose a weaker move.
      const move = moves.find(m => value(applyMove(state, m)) === current);
      if (!move) throw new Error(`No exact outcome-preserving move for ${side}`);
      return move;
    }
  });
}

// Only called by the worker when the exact strategy is explicitly selected.
export async function loadExactClassic() {
  const response = await fetch(new URL("./classic-values.bin", import.meta.url));
  if (!response.ok) throw new Error("Classic table unavailable");
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length !== BYTE_COUNT) throw new Error("Invalid Classic table size");
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  const hex = Array.from(digest, b => b.toString(16).padStart(2, "0")).join("");
  if (hex !== CLASSIC_SHA256) throw new Error("Classic table checksum mismatch");
  return makeExactClassic(bytes);
}
