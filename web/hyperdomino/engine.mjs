export const CELL_COUNT = 8;
export const DEPTH_COUNT = 8;

export const Operator = Object.freeze({
  R_UP: "R_UP",
  R_DOWN: "R_DOWN",
  F: "F",
  S: "S",
  T: "T",
  C: "C",
});

export const Universe = Object.freeze({
  CONSERVATIVE: "conservative",
  EXTENDED: "extended",
});

const operators = Object.freeze(Object.values(Operator));

function validateUniverse(universe) {
  if (!Object.values(Universe).includes(universe)) {
    throw new RangeError("Invalid universe");
  }
}

function validateIndex(value, maximum) {
  if (!Number.isInteger(value) || value < 0 || value > maximum) {
    throw new RangeError("Invalid index");
  }
}

export function normalizeConfiguration(configuration) {
  if (
    typeof configuration !== "string" ||
    configuration.length !== 16 ||
    !/^[0-9a-fA-F]{16}$/.test(configuration)
  ) {
    throw new TypeError("Expected sixteen hexadecimal characters");
  }

  return configuration.toLowerCase();
}

function decode(configuration) {
  const normalized = normalizeConfiguration(configuration);

  return Uint8Array.from(
    normalized.match(/../g),
    (value) => Number.parseInt(value, 16),
  );
}

function encode(cells) {
  return Array.from(
    cells,
    (value) => value.toString(16).padStart(2, "0"),
  ).join("");
}

export function weight(configuration) {
  let total = 0;

  for (let value of decode(configuration)) {
    while (value !== 0) {
      value &= value - 1;
      total += 1;
    }
  }

  return total;
}

export function parity(configuration) {
  return weight(configuration) % 2;
}

export function bit(configuration, cell, depth) {
  validateIndex(cell, CELL_COUNT - 1);
  validateIndex(depth, DEPTH_COUNT - 1);

  return (decode(configuration)[cell] >>> (7 - depth)) & 1;
}

export function createMove(operator, cell, depth = null) {
  if (!operators.includes(operator)) {
    throw new RangeError("Invalid operator");
  }

  const adjacent = operator === Operator.S || operator === Operator.T;

  validateIndex(cell, adjacent ? CELL_COUNT - 2 : CELL_COUNT - 1);

  if (operator === Operator.T) {
    validateIndex(depth, DEPTH_COUNT - 1);
  } else if (depth !== null) {
    throw new RangeError("Unexpected depth");
  }

  return Object.freeze({ operator, cell, depth });
}

function validateMove(move) {
  if (
    move === null ||
    typeof move !== "object" ||
    !Object.hasOwn(move, "depth")
  ) {
    throw new TypeError("Invalid move");
  }

  if (move.depth === undefined) {
    throw new TypeError("Undefined depth");
  }

  return createMove(move.operator, move.cell, move.depth);
}

export function parameterizedMoves(
  universe = Universe.CONSERVATIVE,
) {
  validateUniverse(universe);

  const moves = [];

  for (const operator of operators) {
    if (
      operator === Operator.C &&
      universe === Universe.CONSERVATIVE
    ) {
      continue;
    }

    const adjacent = operator === Operator.S || operator === Operator.T;
    const count = adjacent ? CELL_COUNT - 1 : CELL_COUNT;

    for (let cell = 0; cell < count; cell += 1) {
      if (operator === Operator.T) {
        for (let depth = 0; depth < DEPTH_COUNT; depth += 1) {
          moves.push(createMove(operator, cell, depth));
        }
      } else {
        moves.push(createMove(operator, cell));
      }
    }
  }

  return Object.freeze(moves);
}

export function inverseMove(move) {
  const { operator, cell, depth } = validateMove(move);

  if (operator === Operator.R_UP) {
    return createMove(Operator.R_DOWN, cell);
  }

  if (operator === Operator.R_DOWN) {
    return createMove(Operator.R_UP, cell);
  }

  return createMove(operator, cell, depth);
}

function transform(configuration, move) {
  const cells = decode(configuration);
  const { operator, cell, depth } = move;
  const value = cells[cell];

  switch (operator) {
    case Operator.R_UP:
      cells[cell] = ((value << 1) | (value >>> 7)) & 255;
      break;

    case Operator.R_DOWN:
      cells[cell] = (value >>> 1) | ((value & 1) << 7);
      break;

    case Operator.F: {
      let reversed = 0;

      for (let index = 0; index < DEPTH_COUNT; index += 1) {
        reversed = (reversed << 1) | ((value >>> index) & 1);
      }

      cells[cell] = reversed;
      break;
    }

    case Operator.S:
      cells[cell] = cells[cell + 1];
      cells[cell + 1] = value;
      break;

    case Operator.T: {
      const mask = 1 << (7 - depth);

      if (((value ^ cells[cell + 1]) & mask) !== 0) {
        cells[cell] ^= mask;
        cells[cell + 1] ^= mask;
      }

      break;
    }

    case Operator.C:
      cells[cell] = value ^ 255;
      break;

    default:
      throw new RangeError("Invalid operator");
  }

  return encode(cells);
}

export function applyMove(
  configuration,
  move,
  universe = Universe.CONSERVATIVE,
) {
  const normalized = normalizeConfiguration(configuration);
  const validated = validateMove(move);

  validateUniverse(universe);

  if (
    validated.operator === Operator.C &&
    universe === Universe.CONSERVATIVE
  ) {
    throw new RangeError("Operator outside universe");
  }

  const successor = transform(normalized, validated);

  if (successor === normalized) {
    throw new RangeError("Ineffective move");
  }

  return successor;
}

export function successors(
  configuration,
  universe = Universe.CONSERVATIVE,
) {
  const normalized = normalizeConfiguration(configuration);
  const result = [];

  for (const move of parameterizedMoves(universe)) {
    const successor = transform(normalized, move);

    if (successor !== normalized) {
      result.push(Object.freeze({ move, successor }));
    }
  }

  return Object.freeze(result);
}

export function legalMoves(
  configuration,
  universe = Universe.CONSERVATIVE,
) {
  return Object.freeze(
    successors(configuration, universe).map(({ move }) => move),
  );
}
