import {
  Operator,
  Universe,
  normalizeConfiguration,
  weight,
  applyMove,
  legalMoves as coreLegalMoves,
} from "./engine.mjs";

import {
  Outcome,
  CONSERVATIVE_OPERATORS,
} from "./reconstruction.mjs";

import {
  SymmetryGoal,
  DiscoveryProperty,
  weightCompatible,
  symmetryFeedback,
  canonicalConfiguration,
  discoverProperties,
} from "./structure.mjs";

function budgetValue(value) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("Invalid budget");
  }
  return value;
}

function immutableSet(values) {
  return Object.freeze([...new Set(values)].sort());
}

function containsAll(values, required) {
  return required.every((value) => values.includes(value));
}

function properties(values) {
  if (!Array.isArray(values)) {
    throw new TypeError("Expected property array");
  }

  if (values.some(
    (value) => !Object.values(DiscoveryProperty).includes(value),
  )) {
    throw new RangeError("Invalid discovery property");
  }

  return immutableSet(values);
}

export function createSymmetryLevel({
  initial,
  goal,
  allowedOperators,
  budget,
}) {
  const start = normalizeConfiguration(initial);

  if (!Object.values(SymmetryGoal).includes(goal)) {
    throw new RangeError("Invalid symmetry goal");
  }

  if (!Array.isArray(allowedOperators)) {
    throw new TypeError("Expected operator array");
  }

  const allowed = immutableSet(allowedOperators);

  if (allowed.some(
    (operator) => !CONSERVATIVE_OPERATORS.includes(operator),
  )) {
    throw new RangeError("Invalid symmetry alphabet");
  }

  if (
    allowed.includes(Operator.R_UP) !==
    allowed.includes(Operator.R_DOWN)
  ) {
    throw new RangeError("Rotation alphabet must be reversible");
  }

  if (!weightCompatible(goal, weight(start))) {
    throw new RangeError("Weight incompatible with symmetry goal");
  }

  return Object.freeze({
    initial: start,
    goal,
    allowedOperators: allowed,
    budget: budgetValue(budget),
  });
}

export function createExplorationMission({
  initial,
  budget,
  requiredProperties = [],
  combinations = [],
}) {
  if (!Array.isArray(combinations)) {
    throw new TypeError("Expected combination array");
  }

  const keys = combinations.map((combination) => {
    const values = properties(combination);

    if (values.length < 2) {
      throw new RangeError("Invalid property combination");
    }

    return values.join(",");
  });

  return Object.freeze({
    initial: normalizeConfiguration(initial),
    budget: budgetValue(budget),
    requiredProperties: properties(requiredProperties),
    combinations: Object.freeze(
      immutableSet(keys).map(
        (key) => Object.freeze(key.split(",")),
      ),
    ),
  });
}

class HistorySession {
  #state;
  #history = [];
  #initialState;
  #advance;
  #legal;

  constructor(initialState, advance, legal) {
    this.#initialState = initialState;
    this.#advance = advance;
    this.#legal = legal;
    this.#state = initialState();
  }

  get state() {
    return this.#state;
  }

  get history() {
    return Object.freeze([...this.#history]);
  }

  get canUndo() {
    return this.#history.length > 0;
  }

  get isTerminal() {
    return this.#state.result !== null || this.#state.remaining === 0;
  }

  legalMoves() {
    if (this.isTerminal) {
      return Object.freeze([]);
    }

    return Object.freeze(this.#legal(this.#state));
  }

  play(move) {
    if (this.isTerminal) {
      throw new RangeError("Terminal session");
    }

    const next = this.#advance(this.#state, move);

    this.#history.push(this.#state);
    this.#state = next;

    return next;
  }

  undo() {
    if (!this.canUndo) {
      throw new RangeError("No previous state");
    }

    this.#state = this.#history.pop();
    return this.#state;
  }

  restart() {
    this.#state = this.#initialState();
    this.#history = [];
    return this.#state;
  }
}

function symmetryState(level, configuration, consumed, manual = false) {
  const remaining = level.budget - consumed;
  const feedback = symmetryFeedback(configuration, level.goal);

  return Object.freeze({
    configuration,
    consumed,
    remaining,
    feedback,
    result: manual ? null : feedback.goalSatisfied
      ? Outcome.WIN
      : remaining === 0
        ? Outcome.LOSS
        : null,
  });
}

export class SymmetrySession extends HistorySession {
  #level;

  constructor(specification, { manual = false } = {}) {
    const level = createSymmetryLevel(specification);

    super(
      () => symmetryState(level, level.initial, 0, manual),

      (state, move) => {
        if (!level.allowedOperators.includes(move?.operator)) {
          throw new RangeError("Operator outside level alphabet");
        }

        return symmetryState(
          level,
          applyMove(state.configuration, move),
          state.consumed + 1,
          manual,
        );
      },

      (state) => coreLegalMoves(state.configuration).filter(
        (move) => level.allowedOperators.includes(move.operator),
      ),
    );

    this.#level = level;
  }

  get level() {
    return this.#level;
  }
}

function satisfiedCombinations(mission, discovered) {
  return immutableSet(
    mission.combinations
      .filter((combination) => containsAll(discovered, combination))
      .map((combination) => combination.join(",")),
  );
}

function explorationState(
  mission,
  configuration,
  consumed,
  visitedClasses,
  discoveredProperties,
  awardedCombinations,
  score,
  manual = false,
) {
  const remaining = mission.budget - consumed;

  const completed =
    mission.requiredProperties.length > 0 &&
    containsAll(discoveredProperties, mission.requiredProperties);

  return Object.freeze({
    configuration,
    consumed,
    remaining,
    visitedClasses,
    discoveredProperties,
    awardedCombinations,
    score,
    completed,
    result: manual ? null : completed
      ? Outcome.WIN
      : remaining === 0
        ? Outcome.LOSS
        : null,
  });
}

export class ExplorationSession extends HistorySession {
  #mission;

  constructor(specification, { manual = false } = {}) {
    const mission = createExplorationMission(specification);

    super(
      () => {
        const discovered = discoverProperties(mission.initial);

        return explorationState(
          mission,
          mission.initial,
          0,
          immutableSet([canonicalConfiguration(mission.initial)]),
          discovered,
          satisfiedCombinations(mission, discovered),
          0,
          manual,
        );
      },

      (previous, move) => {
        const configuration = applyMove(
          previous.configuration,
          move,
          Universe.EXTENDED,
        );

        const canonical = canonicalConfiguration(configuration);

        const visited = immutableSet([
          ...previous.visitedClasses,
          canonical,
        ]);

        const discovered = immutableSet([
          ...previous.discoveredProperties,
          ...discoverProperties(configuration),
        ]);

        const combinations = satisfiedCombinations(
          mission,
          discovered,
        );

        const reward =
          visited.length - previous.visitedClasses.length +
          10 * (
            discovered.length - previous.discoveredProperties.length
          ) +
          25 * (
            combinations.length - previous.awardedCombinations.length
          );

        return explorationState(
          mission,
          configuration,
          previous.consumed + 1,
          visited,
          discovered,
          combinations,
          previous.score + reward,
          manual,
        );
      },

      (state) => coreLegalMoves(
        state.configuration,
        Universe.EXTENDED,
      ),
    );

    this.#mission = mission;
  }

  get mission() {
    return this.#mission;
  }

  get completed() {
    return this.state.completed;
  }
}

function sandboxState(configuration, consumed) {
  return Object.freeze({
    configuration,
    consumed,
    result: null,
  });
}

export class ScientificSandbox extends HistorySession {
  constructor(initial) {
    const start = normalizeConfiguration(initial);

    super(
      () => sandboxState(start, 0),

      (state, move) => sandboxState(
        applyMove(state.configuration, move, Universe.EXTENDED),
        state.consumed + 1,
      ),

      (state) => coreLegalMoves(
        state.configuration,
        Universe.EXTENDED,
      ),
    );
  }
}
