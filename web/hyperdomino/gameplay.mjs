import { Outcome, ReconstructionSession } from "./reconstruction.mjs";
import { SymmetrySession, ExplorationSession } from "./sessions.mjs";

export function efficiencyScore(budget, consumed, undone) {
  if (
    ![budget, consumed, undone].every(Number.isSafeInteger) ||
    budget < 0 || consumed < 0 || consumed > budget || undone < 0
  ) {
    throw new RangeError("Invalid scoring counters");
  }

  const b = BigInt(budget);
  const m = BigInt(consumed);
  const u = BigInt(undone);

  return Number(1000n * (b + 1n - m) / (b + 1n + u));
}

export class GameplaySession {
  #session;
  #mode;
  #attempted = 0;
  #result = null;
  #rejected = false;

  constructor(mode, specification) {
    const Session = {
      reconstruction: ReconstructionSession,
      symmetry: SymmetrySession,
      exploration: ExplorationSession,
    }[mode];

    if (!Session) {
      throw new RangeError("Invalid gameplay mode");
    }

    this.#mode = mode;
    this.#session = new Session(specification, { manual: true });
  }

  get level() {
    return this.#session.level;
  }

  get mission() {
    return this.#session.mission;
  }

  get budget() {
    return (this.level ?? this.mission).budget;
  }

  get state() {
    const state = this.#session.state;
    const undone = this.#attempted - state.consumed;

    return Object.freeze({
      ...state,
      attempted: this.#attempted,
      undone,
      result: this.#result,
      rejected: this.#rejected,
      efficiency: this.#result === Outcome.WIN
        ? efficiencyScore(this.budget, state.consumed, undone)
        : null,
    });
  }

  get isTerminal() {
    return this.#result !== null;
  }

  get canUndo() {
    return this.#result !== Outcome.WIN && this.#session.canUndo;
  }

  legalMoves() {
    return this.isTerminal
      ? Object.freeze([])
      : this.#session.legalMoves();
  }

  play(move) {
    if (this.isTerminal) {
      throw new RangeError("Terminal gameplay session");
    }

    if (this.#attempted === Number.MAX_SAFE_INTEGER) {
      throw new RangeError("Move counter exhausted");
    }

    this.#session.play(move);
    this.#attempted++;
    this.#rejected = false;

    return this.state;
  }

  undo() {
    if (!this.canUndo) {
      throw new RangeError("Undo unavailable");
    }

    this.#session.undo();
    this.#result = null;
    this.#rejected = false;

    return this.state;
  }

  restart() {
    this.#session.restart();
    this.#attempted = 0;
    this.#result = null;
    this.#rejected = false;

    return this.state;
  }

  confirm() {
    if (this.isTerminal) {
      return this.state;
    }

    const state = this.#session.state;
    const satisfied = this.#mode === "reconstruction"
      ? state.configuration === this.level.target
      : this.#mode === "symmetry"
        ? state.feedback.goalSatisfied
        : state.completed;

    if (satisfied) {
      this.#result = Outcome.WIN;
      this.#rejected = false;
    } else {
      this.#rejected = true;

      if (state.remaining === 0) {
        this.#result = Outcome.LOSS;
      }
    }

    return this.state;
  }
}
