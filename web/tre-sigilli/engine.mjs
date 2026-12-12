const presets = [
  Object.freeze({ size: 4, seals: 3, turns: 18 }),
  Object.freeze({ size: 5, seals: 4, turns: 24 }),
  Object.freeze({ size: 6, seals: 5, turns: 30 })
];

// The cell count uniquely identifies a preset, even after worker cloning.
// Keep the original { cells, turn } wire format and 4×4 fixtures.
export function rulesFor(s) {
  const rules = presets.find(p => p.size ** 2 === s?.cells?.length);
  if (!rules) throw new Error("Invalid game state");
  return rules;
}

export function initial(size = 4) {
  if (!presets.some(p => p.size === size)) throw new RangeError("Invalid board size");
  return { cells: Array(size ** 2).fill(null), turn: 0 };
}

export function validate(s) {
  const { seals, turns } = rulesFor(s);
  if (!Array.isArray(s.cells) || !Number.isInteger(s.turn) ||
      s.turn < 0 || s.turn > turns) {
    throw new Error("Invalid game state");
  }
  let north = 0, south = 0;
  for (const cell of s.cells) {
    if (cell === "north") north++;
    else if (cell === "south") south++;
    else if (cell !== null) throw new Error("Invalid game state");
  }
  if (north !== Math.min(Math.ceil(s.turn / 2), seals) ||
      south !== Math.min(Math.floor(s.turn / 2), seals)) {
    throw new Error("Invalid game state");
  }
}

export const player = s => s.turn % 2 === 0 ? "north" : "south";

export function adjacent(a, b, size = 4) {
  return Math.abs(Math.floor(a / size) - Math.floor(b / size)) +
         Math.abs(a % size - b % size) === 1;
}

// Sorted neighbors preserve the row-major tie break in the search algorithms.
const neighbors = new Map(presets.map(({ size }) => {
  const cells = Array.from({ length: size ** 2 }, (_, i) => i);
  return [cells.length, cells.map(i => cells.filter(j => adjacent(i, j, size)))];
}));

export function legalMoves(s) {
  validate(s);
  const { turns, seals } = rulesFor(s);
  if (s.turn === turns) return [];
  if (s.turn < 2 * seals) {
    return s.cells.flatMap((owner, cell) =>
      owner === null ? [{ type: "place", cell }] : []);
  }
  const moves = [];
  for (let origin = 0; origin < s.cells.length; origin++) {
    if (s.cells[origin] !== player(s)) continue;
    for (const destination of neighbors.get(s.cells.length)[origin]) {
      if (s.cells[destination] === null) {
        moves.push({ type: "slide", origin, destination });
      }
    }
  }
  return moves;
}

export const terminal = s => legalMoves(s).length === 0;

export function applyMove(s, move) {
  const legal = legalMoves(s).some(m =>
    m.type === move?.type &&
    (m.type === "place"
      ? m.cell === move.cell
      : m.origin === move.origin && m.destination === move.destination)
  );
  if (!legal) throw new Error("Illegal move");
  const cells = [...s.cells];
  if (move.type === "place") {
    cells[move.cell] = player(s);
  } else {
    cells[move.origin] = null;
    cells[move.destination] = player(s);
  }
  const next = { cells, turn: s.turn + 1 };
  validate(next);
  return next;
}

export function influence(s, cell) {
  validate(s);
  if (!Number.isInteger(cell) || cell < 0 || cell >= s.cells.length) {
    throw new Error("Invalid cell");
  }
  return countInfluence(s, cell);
}

function countInfluence(s, cell) {
  const counts = { north: 0, south: 0 };
  if (s.cells[cell] !== null) counts[s.cells[cell]]++;
  for (const origin of neighbors.get(s.cells.length)[cell]) {
    const owner = s.cells[origin];
    if (owner !== null) counts[owner]++;
  }
  return counts;
}

export function territoryScore(s) {
  validate(s);
  const score = { north: 0, south: 0 };
  for (let i = 0; i < s.cells.length; i++) {
    const n = countInfluence(s, i);
    if (n.north > n.south) score.north++;
    if (n.south > n.north) score.south++;
  }
  return score;
}

export function outcome(s) {
  if (!terminal(s)) return null;
  const score = territoryScore(s);
  return score.north === score.south
    ? "draw"
    : score.north > score.south ? "north" : "south";
}

export function chooseMove(s, depth = 2, previousMove = null) {
  if (!Number.isInteger(depth) || depth < 1) {
    throw new Error("Invalid depth");
  }
  const moves = legalMoves(s);
  if (moves.length === 0) throw new Error("No legal moves");
  // Search an immediate reversal last. Strict improvement still wins, and
  // a pruned bound is never mistaken for a tie at the root.
  if (previousMove?.type === "slide") {
    const reverse = moves.findIndex(m => m.origin === previousMove.destination &&
      m.destination === previousMove.origin);
    if (reverse >= 0) moves.push(...moves.splice(reverse, 1));
  }
  const root = player(s);

  function evaluate(position) {
    const result = outcome(position);
    if (result !== null) {
      if (result === "draw") return 0;
      return result === root ? Infinity : -Infinity;
    }
    const score = territoryScore(position);
    const diff = score.north - score.south;
    return root === "north" ? diff : -diff;
  }

  function search(position, remaining, lower, upper) {
    if (outcome(position) !== null || remaining === 0) {
      return evaluate(position);
    }
    const maximizing = player(position) === root;
    let alpha = lower, beta = upper;
    let best = maximizing ? -Infinity : Infinity;
    for (const move of legalMoves(position)) {
      const value = search(applyMove(position, move), remaining - 1, alpha, beta);
      if (maximizing) {
        best = Math.max(best, value);
        alpha = Math.max(alpha, best);
      } else {
        best = Math.min(best, value);
        beta = Math.min(beta, best);
      }
      if (alpha >= beta) break;
    }
    return best;
  }

  let bestMove = moves[0], bestValue = -Infinity, alpha = -Infinity;
  for (const move of moves) {
    const value = search(applyMove(s, move), depth - 1, alpha, Infinity);
    if (value > bestValue) {
      bestValue = value;
      bestMove = move;
    }
    alpha = Math.max(alpha, bestValue);
  }
  return bestMove;
}
