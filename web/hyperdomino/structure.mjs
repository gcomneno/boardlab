import {
  normalizeConfiguration,
  bit,
} from "./engine.mjs";

export const SymmetryGoal = Object.freeze({
  VERTICAL_MIRROR: "VERTICAL_MIRROR",
  HORIZONTAL_MIRROR: "HORIZONTAL_MIRROR",
  CENTRAL_SYMMETRY: "CENTRAL_SYMMETRY",
  DOUBLE_MIRROR: "DOUBLE_MIRROR",
  DIAGONAL_SYMMETRY: "DIAGONAL_SYMMETRY",
  QUARTER_TURN: "QUARTER_TURN",
  FULL_D4: "FULL_D4",
});

export const DiscoveryProperty = Object.freeze({
  UNIFORMITY: "uniformity",
  PERIODICITY: "periodicity",
  MIRROR: "mirror",
  CONCENTRATION: "concentration",
  CHECKERBOARD: "checkerboard",
  FRAGMENTATION: "fragmentation",
});

const transformations = Object.freeze({
  vertical: (x, z) => [x, 7 - z],
  horizontal: (x, z) => [7 - x, z],
  central: (x, z) => [7 - x, 7 - z],
  diagonal: (x, z) => [z, x],
  quarter: (x, z) => [7 - z, x],
});

const generators = Object.freeze({
  [SymmetryGoal.VERTICAL_MIRROR]: ["vertical"],
  [SymmetryGoal.HORIZONTAL_MIRROR]: ["horizontal"],
  [SymmetryGoal.CENTRAL_SYMMETRY]: ["central"],
  [SymmetryGoal.DOUBLE_MIRROR]: ["vertical", "horizontal"],
  [SymmetryGoal.DIAGONAL_SYMMETRY]: ["diagonal"],
  [SymmetryGoal.QUARTER_TURN]: ["quarter"],
  [SymmetryGoal.FULL_D4]: ["quarter", "vertical"],
});

function goalGenerators(goal) {
  if (!Object.hasOwn(generators, goal)) {
    throw new RangeError("Unknown symmetry goal");
  }
  return generators[goal];
}

function encode(bytes) {
  return Array.from(
    bytes,
    (value) => value.toString(16).padStart(2, "0"),
  ).join("");
}

function decode(configuration) {
  return normalizeConfiguration(configuration)
    .match(/../g)
    .map((value) => Number.parseInt(value, 16));
}

export function transformConfiguration(configuration, transformation) {
  const source = normalizeConfiguration(configuration);

  if (!Object.hasOwn(transformations, transformation)) {
    throw new RangeError("Unknown transformation");
  }

  const transform = transformations[transformation];
  const result = new Uint8Array(8);

  for (let x = 0; x < 8; x++) {
    for (let z = 0; z < 8; z++) {
      if (bit(source, x, z)) {
        const [nx, nz] = transform(x, z);
        result[nx] |= 1 << (7 - nz);
      }
    }
  }

  return encode(result);
}

export function satisfiesGoal(configuration, goal) {
  const source = normalizeConfiguration(configuration);

  return goalGenerators(goal).every(
    (generator) => transformConfiguration(source, generator) === source,
  );
}

export function positionOrbits(goal) {
  const maps = goalGenerators(goal).map(
    (generator) => transformations[generator],
  );

  const visited = new Set();
  const orbits = [];

  for (let position = 0; position < 64; position++) {
    if (visited.has(position)) continue;

    const orbit = new Set([position]);
    const queue = [position];

    for (const current of queue) {
      const x = Math.floor(current / 8);
      const z = current % 8;

      for (const transform of maps) {
        const [nx, nz] = transform(x, z);
        const next = nx * 8 + nz;

        if (!orbit.has(next)) {
          orbit.add(next);
          queue.push(next);
        }
      }
    }

    for (const member of orbit) visited.add(member);

    orbits.push(Object.freeze([...orbit].sort((a, b) => a - b)));
  }

  return Object.freeze(orbits);
}

export function weightCompatible(goal, population) {
  if (!Number.isInteger(population) || population < 0 || population > 64) {
    throw new RangeError("Invalid population");
  }

  let possible = new Set([0]);

  for (const orbit of positionOrbits(goal)) {
    possible = new Set([
      ...possible,
      ...Array.from(possible, (value) => value + orbit.length),
    ]);
  }

  return possible.has(population);
}

export function symmetryFeedback(configuration, goal) {
  const source = normalizeConfiguration(configuration);
  const violatingPositions = [];
  const mixedOrbits = [];
  let orbitDefect = 0;

  for (const orbit of positionOrbits(goal)) {
    const ones = orbit.reduce(
      (sum, position) => sum + bit(
        source, Math.floor(position / 8), position % 8,
      ),
      0,
    );

    if (ones > 0 && ones < orbit.length) {
      mixedOrbits.push(Object.freeze(
        orbit.map((position) => Object.freeze([
          Math.floor(position / 8), position % 8,
        ])),
      ));
      orbitDefect += Math.min(ones, orbit.length - ones);
      violatingPositions.push(...orbit);
    }
  }

  return Object.freeze({
    goalSatisfied: mixedOrbits.length === 0,
    mixedOrbits: Object.freeze(mixedOrbits),
    orbitDefect,
    violatingPositions: Object.freeze(
      violatingPositions.sort((a, b) => a - b),
    ),
  });
}

export function structuralOrbit(configuration) {
  const images = new Set();
  let rotated = normalizeConfiguration(configuration);

  for (let turn = 0; turn < 4; turn++) {
    const reflected = transformConfiguration(rotated, "vertical");

    for (const image of [rotated, reflected]) {
      images.add(image);
      images.add(encode(decode(image).map((value) => value ^ 255)));
    }

    rotated = transformConfiguration(rotated, "quarter");
  }

  return Object.freeze([...images].sort());
}

export function canonicalConfiguration(configuration) {
  return structuralOrbit(configuration)[0];
}

export function stabilizerCardinality(configuration) {
  return 16 / structuralOrbit(configuration).length;
}

export function cellPeriod(value) {
  if (!Number.isInteger(value) || value < 0 || value > 255) {
    throw new RangeError("Invalid byte");
  }

  const bits = value.toString(2).padStart(8, "0");

  for (const period of [1, 2, 4, 8]) {
    if (bits === bits.slice(0, period).repeat(8 / period)) {
      return period;
    }
  }

  throw new Error("Unreachable byte period");
}

export function discoverProperties(configuration) {
  const source = normalizeConfiguration(configuration);
  const cells = decode(source);
  const populations = cells.map(
    (value) => value.toString(2).replaceAll("0", "").length,
  );

  const found = [];
  const P = DiscoveryProperty;

  if (new Set(populations).size === 1) {
    found.push(P.UNIFORMITY);
  }

  if (cells.some((value) => [2, 4].includes(cellPeriod(value)))) {
    found.push(P.PERIODICITY);
  }

  if (
    satisfiesGoal(source, SymmetryGoal.VERTICAL_MIRROR) ||
    satisfiesGoal(source, SymmetryGoal.HORIZONTAL_MIRROR)
  ) {
    found.push(P.MIRROR);
  }

  if (cells.includes(255)) {
    found.push(P.CONCENTRATION);
  }

  if (cells.slice(0, -1).some(
    (value, index) =>
      (value === 0xaa && cells[index + 1] === 0x55) ||
      (value === 0x55 && cells[index + 1] === 0xaa),
  )) {
    found.push(P.CHECKERBOARD);
  }

  if (populations.includes(1)) {
    found.push(P.FRAGMENTATION);
  }

  return Object.freeze(found.sort());
}
