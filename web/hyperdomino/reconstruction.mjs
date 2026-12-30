import {
  Operator,
  normalizeConfiguration,
  weight,
  applyMove,
  legalMoves as coreLegalMoves,
} from "./engine.mjs";

export const Outcome = Object.freeze({
  WIN: "win",
  LOSS: "loss",
});

export const CONSERVATIVE_OPERATORS = Object.freeze([
  Operator.R_UP,
  Operator.R_DOWN,
  Operator.F,
  Operator.S,
  Operator.T,
]);

export function createLevel({
  initial,
  target,
  allowedOperators,
  budget,
}) {
  const start = normalizeConfiguration(initial);
  const goal = normalizeConfiguration(target);

  if (weight(start) !== weight(goal)) {
    throw new RangeError("Population mismatch");
  }

  if (!Number.isSafeInteger(budget) || budget < 0) {
    throw new RangeError("Invalid budget");
  }

  if (!Array.isArray(allowedOperators)) {
    throw new TypeError("Expected operator array");
  }

  const allowed = [...new Set(allowedOperators)];

  if (
    allowed.some(
      (operator) => !CONSERVATIVE_OPERATORS.includes(operator),
    )
  ) {
    throw new RangeError("Invalid reconstruction alphabet");
  }

  if (
    allowed.includes(Operator.R_UP) !==
    allowed.includes(Operator.R_DOWN)
  ) {
    throw new RangeError("Rotation alphabet must be reversible");
  }

  return Object.freeze({
    initial: start,
    target: goal,
    allowedOperators: Object.freeze(allowed),
    budget,
  });
}

function createState(level, configuration, consumed, manual = false) {
  const remaining = level.budget - consumed;

  const result = manual ? null :
    configuration === level.target
      ? Outcome.WIN
      : remaining === 0
        ? Outcome.LOSS
        : null;

  return Object.freeze({
    configuration,
    consumed,
    remaining,
    result,
  });
}

export class ReconstructionSession {
  #level;
  #state;
  #history = [];

  #manual;

  constructor(level, { manual = false } = {}) {
    this.#manual = manual;
    this.#level = createLevel(level);
    this.#state = createState(
      this.#level,
      this.#level.initial,
      0,
      this.#manual,
    );
  }

  get level() {
    return this.#level;
  }

  get state() {
    return this.#state;
  }

  get canUndo() {
    return this.#history.length > 0;
  }

  get history() {
    return Object.freeze([...this.#history]);
  }

  get isTerminal() {
    return this.#state.result !== null || this.#state.remaining === 0;
  }

  legalMoves() {
    if (this.isTerminal) {
      return Object.freeze([]);
    }

    return Object.freeze(
      coreLegalMoves(this.#state.configuration).filter(
        (move) =>
          this.#level.allowedOperators.includes(move.operator),
      ),
    );
  }

  play(move) {
    if (this.isTerminal) {
      throw new RangeError("Terminal session");
    }

    if (
      move === null ||
      typeof move !== "object" ||
      !this.#level.allowedOperators.includes(move.operator)
    ) {
      throw new RangeError("Operator outside level alphabet");
    }

    const successor = applyMove(
      this.#state.configuration,
      move,
    );

    const next = createState(
      this.#level,
      successor,
      this.#state.consumed + 1,
      this.#manual,
    );

    this.#history.push(this.#state);
    this.#state = next;

    return this.#state;
  }

  undo() {
    if (!this.canUndo) {
      throw new RangeError("No previous state");
    }

    this.#state = this.#history.pop();

    return this.#state;
  }

  restart() {
    this.#state = createState(
      this.#level,
      this.#level.initial,
      0,
      this.#manual,
    );

    this.#history = [];

    return this.#state;
  }
}
