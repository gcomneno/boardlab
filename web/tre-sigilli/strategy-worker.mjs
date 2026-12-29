import { evaluateChallenge } from "./challenge.mjs";
import { player } from "./engine.mjs";
import { createStrategy } from "./strategies.mjs";
import {
  analyzeMove, explainMoveItalian
} from "./guided-analysis.mjs";
let strategies = null;
let previousMoves;

// The tutor is independent from the configured opponent.
// It has no mutable random state.
const tutor = createStrategy({
  algorithm: "alpha_beta",
  parameters: { depth: 2 }
});

self.onmessage = ({ data }) => {
  const id = data?.id;

  try {
    if (!data || !Number.isSafeInteger(id) || id < 0) {
      throw new Error("Invalid request identifier");
    }

    if (data.type === "configure") {
      const south = createStrategy(data.config);
      const north = data.northConfig == null ? south : createStrategy(data.northConfig);
      strategies = { north, south };
      previousMoves = { north: null, south: null };
      self.postMessage({
        id,
        type: "configured",
        config: south.config
      });
      return;
    }

    if (data.type === "choose") {
      if (strategies === null) {
        throw new Error("Strategy not configured");
      }

      const side = player(data.state);
      const move = strategies[side].choose(data.state, previousMoves[side]);
      previousMoves[side] = move;
      self.postMessage({ id, type: "move", move });
      return;
    }

    if (data.type === "challenge") {
      const result = evaluateChallenge(data.challengeId, data.state, data.move);
      self.postMessage({ id, type: "challenge-result", result });
      return;
    }

    if (data.type === "suggest") {
      const move = tutor.choose(data.state);
      const analysis = analyzeMove(data.state, move);

      self.postMessage({
        id,
        type: "suggestion",
        move,
        analysis,
        explanation: explainMoveItalian(analysis)
      });
      return;
    }

    throw new Error("Unknown worker command");
  } catch (error) {
    self.postMessage({
      id: Number.isSafeInteger(id) ? id : null,
      type: "error",
      message: error instanceof Error
        ? error.message
        : "Unknown worker error"
    });
  }
};
