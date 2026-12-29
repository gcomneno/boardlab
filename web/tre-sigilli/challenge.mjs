import { challenges } from "./challenge-fixtures.mjs";
import { legalMoves, player } from "./engine.mjs";
import { analyzeMove } from "./guided-analysis.mjs";

export { challenges };

export function challengeById(id) {
  const challenge = challenges.find(entry => entry.id === id);
  if (!challenge) throw new Error("Unknown challenge");
  return challenge;
}

export function samePosition(a, b) {
  return a?.turn === b?.turn && Array.isArray(a?.cells) &&
    a.cells.length === b?.cells?.length && a.cells.every((cell, i) => cell === b.cells[i]);
}

function sameMove(a, b) {
  if (a?.type !== b?.type) return false;
  return a.type === "place" ? a.cell === b.cell
    : a.type === "slide" && a.origin === b.origin && a.destination === b.destination;
}

export function fromPlayer(state, utility) {
  return utility === 0 ? 0 : player(state) === "north" ? utility : -utility;
}

export function evaluateChallenge(id, state, move) {
  const challenge = challengeById(id);
  if (!samePosition(state, challenge.state)) throw new Error("Wrong challenge position");
  if (!legalMoves(state).some(candidate => sameMove(candidate, move)))
    throw new Error("Illegal challenge move");
  const choice = challenge.choices.find(candidate => sameMove(candidate.move, move));
  if (!choice) throw new Error("Unqualified challenge move");
  return {
    move: choice.move,
    accepted: choice.utility === challenge.utility,
    utility: fromPlayer(state, choice.utility),
    objective: fromPlayer(state, challenge.utility),
    analysis: analyzeMove(state, move),
    line: choice.line
  };
}
