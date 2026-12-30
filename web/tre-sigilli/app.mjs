import {
  initial, rulesFor, player, legalMoves, applyMove, territoryScore, outcome
} from "./engine.mjs";
import { validateStrategy, difficultyConfiguration } from "./strategies.mjs";
import { analyzeMove, cellControl } from "./guided-analysis.mjs";
import { challengeById, evaluateChallenge, fromPlayer, samePosition } from "./challenge.mjs";

import { initializeLocale, translate, formatMessage, explainAnalysis } from "./i18n.mjs";

const $ = id => document.getElementById(id);
const board = $("board");
let state = initial();
let selected = null;
let mode = "ai";
let aiPending = false;
let aiTimer = null;
const AI_DELAY_MS = 700;
let activeConfig = null;
let activeNorthConfig = null;
let aiWorker = null;
let workerReady = false;
let workerRequestId = 0;
let workerGeneration = 0;
let pendingAiRequest = false;

let guidedEnabled = false;
let suggestion = null;
let suggestionRequestId = null;
let suggestionPosition = null;
let explanationVisible = false;
let lastAnalysis = null;

let activeChallenge = null;
let challengeRequest = null;
let challengeResult = null;
let challengeReplayIndex = 0;
let challengeFailed = false;

const outcomeLabel = value => translate(value === 1 ? "challengeOutcomeWin"
  : value === 0 ? "challengeOutcomeDraw" : "challengeOutcomeLoss");
const difficultyKey = { easy: "challengeEasy", intermediate: "challengeIntermediate",
  advanced: "challengeAdvanced" };

function updateChallenge() {
  const active = mode === "challenge";
  $("challenge-panel").hidden = !active;
  $("board-size").disabled = active;
  $("guided-toggle").disabled = active;
  $("strategy-panel").hidden = active;
  if (!active) return;

  const start = activeChallenge.state;
  $("challenge-objective").textContent = formatMessage("challengeGoal", {
    difficulty: translate(difficultyKey[activeChallenge.difficulty]),
    player: translate(player(start) === "north" ? "ivory" : "terracotta"),
    completed: start.turn,
    remaining: 18 - start.turn,
    objective: outcomeLabel(fromPlayer(start, activeChallenge.utility))
  });
  $("challenge-instruction").textContent = translate("challengeInstruction");
  $("challenge-feedback").textContent = challengeFailed ? translate("challengeError")
    : challengeRequest ? translate("challengePending")
      : challengeResult ? formatMessage(challengeResult.accepted ? "challengeCorrect" : "challengeWrong", {
          objective: outcomeLabel(challengeResult.objective),
          result: outcomeLabel(challengeResult.utility)
        }) : "";
  $("challenge-explanation").textContent = challengeResult
    ? explainAnalysis(challengeResult.analysis) : "";
  $("challenge-next").disabled = !challengeResult ||
    challengeReplayIndex >= challengeResult.line.length;
  $("challenge-replay").textContent = !challengeResult ? ""
    : challengeReplayIndex >= challengeResult.line.length
      ? translate("challengeReplayDone")
      : formatMessage("challengeReplay", {
          step: challengeReplayIndex, total: challengeResult.line.length
        });
}

function requestChallengeMove(move) {
  if (!workerReady || aiWorker === null || challengeRequest || challengeResult || challengeFailed) return;
  challengeRequest = { id: ++workerRequestId, state: structuredClone(state), move };
  try {
    aiWorker.postMessage({ id: challengeRequest.id, type: "challenge",
      challengeId: activeChallenge.id, state: challengeRequest.state, move });
  } catch {
    challengeRequest = null;
    challengeFailed = true;
  }
  selected = null;
  render();
}

function nextChallengeMove() {
  if (mode !== "challenge" || !challengeResult ||
      challengeReplayIndex >= challengeResult.line.length) return;
  playMove(challengeResult.line[challengeReplayIndex++]);
  selected = null;
  render();
}


function clearSuggestion() {
  suggestion = null;
  suggestionRequestId = null;
  suggestionPosition = null;
  explanationVisible = false;
  $("guided-explanation").textContent = "";
}

function requestSuggestion() {
  if (!guidedEnabled || mode !== "ai" || aiPending ||
      !workerReady || aiWorker === null ||
      legalMoves(state).length === 0 ||
      player(state) !== "north" ||
      suggestionRequestId !== null) return;

  clearSuggestion();

  suggestionPosition = JSON.stringify(state);
  suggestionRequestId = ++workerRequestId;

  aiWorker.postMessage({
    id: suggestionRequestId,
    type: "suggest",
    state: structuredClone(state)
  });

  $("guided-explanation").textContent = translate("analyzing");
  render();
}

function acceptSuggestion() {
  if (!guidedEnabled || !suggestion || aiPending ||
      mode !== "ai" || legalMoves(state).length === 0 ||
      player(state) !== "north") return;

  const move = suggestion.move;

  if (!legalMoves(state).some(candidate =>
    JSON.stringify(candidate) === JSON.stringify(move))) {
    clearSuggestion();
    render();
    return;
  }

  selected = null;

  if (move.type === "place") {
    tap(move.cell);
  } else {
    tap(move.origin);
    tap(move.destination);
  }
}

function placing() {
  return state.turn < 2 * rulesFor(state).seals;
}

function updateGuide() {
  const active = guidedEnabled && mode === "ai";

  $("guided-controls").hidden = !active;
  $("guided-toggle").textContent = translate(
    active ? "guidedOn" : "guided"
  );
  $("guided-toggle").setAttribute(
    "aria-expanded", String(active)
  );

  if (!active) return;

  $("guided-ai-explanation").textContent = lastAnalysis?.player === "south"
    ? `${translate("aiMoveLabel")} ${explainAnalysis(lastAnalysis)}`
    : "";

  const finished = legalMoves(state).length === 0;
  const humanTurn = !finished && player(state) === "north";
  const ready = humanTurn && !aiPending && workerReady;
  const waiting = suggestionRequestId !== null;

  $("guided-suggest").disabled = !ready || waiting;
  $("guided-explain").disabled = !ready || !suggestion;
  $("guided-accept").disabled = !ready || !suggestion;

  $("guided-instruction").textContent = translate(
    finished ? "guidedFinished"
      : !humanTurn || aiPending ? "guidedWait"
        : placing() ? "guidedPlace" : "guidedSlide"
  );

  if (suggestion && explanationVisible) {
    $("guided-explanation").textContent =
      explainAnalysis(suggestion.analysis);
  }
}


function parseNumber(id) {
  const input = $(id);
  if (!input.value.trim()) throw new Error(formatMessage("requiredParameter", { name: id }));
  return Number(input.value);
}

function selectedConfiguration() {
  const profile = $("difficulty-profile").value;
  if (profile !== "custom") return difficultyConfiguration(profile);
  const algorithm = $("algorithm").value;
  const parameters = {};

  if (algorithm === "alpha_beta" || algorithm === "minimax") {
    parameters.depth = parseNumber("depth");
  } else if (algorithm === "mcts") {
    parameters.simulations = parseNumber("simulations");
    parameters.exploration = parseNumber("exploration");
    parameters.seed = parseNumber("seed");
  } else if (algorithm === "random") {
    parameters.seed = parseNumber("seed");
  }

  return validateStrategy({ algorithm, parameters });
}

function applyDifficulty() {
  const profile = $("difficulty-profile").value;
  if (profile === "custom") return;
  const config = difficultyConfiguration(profile);
  $("algorithm").value = config.algorithm;
  for (const [name, value] of Object.entries(config.parameters)) $(name).value = String(value);
  showStrategyFields();
}

function markCustom() {
  $("difficulty-profile").value = "custom";
  showStrategyFields();
}

function showStrategyFields() {
  const algorithm = $("algorithm").value;
  for (const field of document.querySelectorAll(".strategy-parameter")) {
    field.hidden = !field.dataset.for.split(" ").includes(algorithm);
  }
}

function describeStrategy(config) {
  const { algorithm, parameters } = config;
  if (algorithm === "exact_classic") return translate("exactClassic");
  if (algorithm === "random") {
    return formatMessage("strategyRandom", { seed: parameters.seed });
  }
  if (algorithm === "mcts") {
    return formatMessage("strategyMcts", parameters);
  }
  return formatMessage("strategyDepth", {
    algorithm: algorithm === "minimax" ? "Minimax" : "Alpha-Beta",
    depth: parameters.depth
  });
}

function scheduleAiTurn() {
  if (legalMoves(state).length === 0) {
    aiPending = false;
    render();
    return;
  }

  aiPending = true;
  render();

  aiTimer = window.setTimeout(() => {
    aiTimer = null;
    if (!aiPending) return;

    pendingAiRequest = true;
    try {
      requestAiMove();
    } catch (error) {
      showAiError(error.message);
    }
  }, AI_DELAY_MS);
}

function showAiError(message) {
  if ([activeConfig, activeNorthConfig].some(c => c?.algorithm === "exact_classic"))
    $("strategy-panel").open = true;
  if (mode === "challenge") {
    challengeRequest = null;
    challengeFailed = true;
  }
  $("strategy-error").textContent = formatMessage("aiError", { message });
  aiPending = false;
  pendingAiRequest = false;

  if (aiTimer !== null) {
    window.clearTimeout(aiTimer);
    aiTimer = null;
  }

  if (aiWorker !== null) {
    aiWorker.terminate();
    aiWorker = null;
  }

  workerReady = false;
  render();
}

function requestAiMove() {
  if (!aiPending || !pendingAiRequest || !workerReady ||
      aiWorker === null) return;

  if ((mode !== "ai" && mode !== "ai_vs_ai") ||
      legalMoves(state).length === 0 ||
      (mode === "ai" && player(state) !== "south")) {
    throw new Error("Invalid AI request state");
  }

  pendingAiRequest = false;
  aiWorker.postMessage({
    id: ++workerRequestId,
    type: "choose",
    state: structuredClone(state)
  });
}

function createGameWorker() {
  return new Worker(
    new URL("./strategy-worker.mjs", import.meta.url),
    { type: "module" }
  );
}

function bindWorker(worker) {
  const generation = workerGeneration;
  workerReady = false;
  workerRequestId = 0;

  worker.onmessage = ({ data }) => {
    if (generation !== workerGeneration || worker !== aiWorker) return;

    if (!data || !Number.isSafeInteger(data.id)) {
      showAiError("Risposta non valida dal motore");
      return;
    }

    if (data.type === "challenge-result") {
      if (mode !== "challenge" || !challengeRequest || data.id !== challengeRequest.id ||
          !samePosition(state, challengeRequest.state)) return;
      try {
        const expected = evaluateChallenge(activeChallenge.id, state, challengeRequest.move);
        // Reject malformed or mismatched results before mutating the board.
        if (JSON.stringify(data.result) !== JSON.stringify(expected)) throw new Error("Invalid challenge response");
        playMove(expected.move);
        challengeResult = expected;
      } catch {
        challengeFailed = true;
      }
      challengeRequest = null;
      render();
      return;
    }

    if (data.type === "configured") {
      if (data.id !== 0) {
        showAiError("Configurazione inattesa");
        return;
      }
      workerReady = true;
      try {
        requestAiMove();
      } catch (error) {
        showAiError(error.message);
      }
      render();
      return;
    }

    if (data.type === "move") {
      if (!aiPending || data.id !== workerRequestId) return;

      try {
        if ((mode !== "ai" && mode !== "ai_vs_ai") ||
            (mode === "ai" && player(state) !== "south")) {
          throw new Error("Risposta IA fuori turno");
        }

        playMove(data.move);
        aiPending = false;

        if (mode === "ai_vs_ai" && legalMoves(state).length > 0) {
          scheduleAiTurn();
        } else {
          render();
        }
      } catch (error) {
        showAiError(error.message);
      }
      return;
    }

    if (data.type === "suggestion") {
      if (data.id !== suggestionRequestId ||
          suggestionPosition !== JSON.stringify(state) ||
          !guidedEnabled || mode !== "ai" || aiPending ||
          legalMoves(state).length === 0 ||
          player(state) !== "north") return;

      suggestionRequestId = null;
      suggestionPosition = null;

      const valid = legalMoves(state).some(move =>
        JSON.stringify(move) === JSON.stringify(data.move)
      );

      if (!valid || !data.explanation || !data.analysis) {
        $("guided-explanation").textContent =
          translate("invalidSuggestion");
        render();
        return;
      }

      suggestion = data;
      $("guided-explanation").textContent =
        translate("suggestionReady");
      render();
      return;
    }

    if (data.type === "error") {
      if (mode === "challenge") {
        if (challengeRequest && data.id === challengeRequest.id) {
          challengeRequest = null;
          challengeFailed = true;
          render();
        }
        return;
      }

      if (data.id === suggestionRequestId) {
        clearSuggestion();
        $("guided-explanation").textContent =
          data.message ?? translate("suggestionUnavailable");
        render();
        return;
      }

      // Ignore errors from requests invalidated by another move.
      if (data.id !== 0 &&
          (!aiPending || data.id !== workerRequestId)) return;

      if (data.code === "EXACT_UNAVAILABLE") {
        $("strategy-panel").open = true;
        showAiError(translate("exactUnavailable"));
      } else {
        showAiError(data.message ?? translate("engineError"));
      }
      return;
    }

    showAiError(translate("unknownCommand"));
  };

  worker.onerror = event => {
    if (generation !== workerGeneration || worker !== aiWorker) return;
    event.preventDefault();
    if (mode === "challenge") {
      challengeRequest = null;
      challengeFailed = true;
      workerReady = false;
      render();
      return;
    }
    showAiError(translate("engineUnavailable"));
  };
}

function playMove(move) {
  const analysis = analyzeMove(state, move);
  state = applyMove(state, move);
  lastAnalysis = analysis;
}

function updateBoardInfo() {
  const { size, seals, turns } = rulesFor(state);
  board.dataset.size = size;
  board.setAttribute("aria-label", formatMessage("board", { size }));
  $("subtitle").textContent = formatMessage("subtitle", { size, seals, turns });
  $("rules-intro").textContent = formatMessage("rulesIntro", { placements: 2 * seals, seals });
  $("rules-end").textContent = formatMessage("rulesEnd", { turns });
}

function render() {
  const { size, turns } = rulesFor(state);
  const moves = legalMoves(state);
  const result = outcome(state);
  const score = lastAnalysis?.scoreAfter ?? territoryScore(state);
  $("north-score").textContent = score.north;
  $("south-score").textContent = score.south;

  for (const side of ["north", "south"]) {
    const delta = lastAnalysis?.scoreDelta[side];
    $(`${side}-delta`).textContent =
      delta === undefined ? "" : delta > 0 ? `+${delta}` : String(delta);
  }

  const playerName = side =>
    translate(side === "north" ? "ivory" : "terracotta");

  if (result !== null) {
    $("status").textContent = result === "draw"
      ? translate("gameDraw")
      : formatMessage("gameWin", { player: playerName(result) });
    $("hint").textContent = translate("gameAgain");
  } else if (aiPending) {
    $("status").textContent = translate("gameThinking");
    $("hint").textContent = translate("gameWait");
  } else {
    $("status").textContent = formatMessage("gameTurn", {
      turn: state.turn + 1, turns, player: playerName(player(state))
    });
    $("hint").textContent = translate(
      placing() ? "gamePlace" : "gameSlide"
    );
  }

  const targets = new Set(
    placing()
      ? moves.map(m => m.cell)
      : selected === null
        ? moves.map(m => m.origin)
        : moves.filter(m => m.origin === selected).map(m => m.destination)
  );

  updateGuide();
  updateChallenge();
  const challengeLocked = mode === "challenge" && (
    challengeRequest !== null || challengeResult !== null || challengeFailed || !workerReady
  );
  if (challengeLocked && result === null) $("hint").textContent = translate("challengeLocked");
  const focused = Array.from(board.children).indexOf(document.activeElement);
  const last = lastAnalysis?.move;
  board.replaceChildren();
  for (let i = 0; i < state.cells.length; i++) {
    const row = Math.floor(i / size);
    const column = i % size;
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "cell";
    if ((row + column) % 2) cell.classList.add("dark");
    if (i === selected) cell.classList.add("selected");

    if (guidedEnabled && suggestion) {
      const hint = suggestion.move;

      if (hint.type === "place" && hint.cell === i) {
        cell.classList.add("guided-target");
      } else if (hint.type === "slide") {
        if (hint.origin === i) cell.classList.add("guided-origin");
        if (hint.destination === i) cell.classList.add("guided-target");
      }
    }
    if (targets.has(i) && result === null && !aiPending &&
        mode !== "ai_vs_ai" && !challengeLocked) cell.classList.add("legal");
    cell.disabled = aiPending || mode === "ai_vs_ai" || challengeLocked;

    const occupant = state.cells[i];
    const control = cellControl(state, i);
    cell.dataset.control = control;
    const label = formatMessage("cell", {
      row: row + 1,
      column: column + 1,
      occupant: occupant === null ? translate("free") : playerName(occupant)
    });
    const details = [label, translate(`control_${control}`)];
    if (last && (i === last.origin || i === (last.cell ?? last.destination))) {
      const marker = document.createElement("span");
      marker.className = i === last.origin ? "last-origin" : "last-destination";
      marker.setAttribute("aria-hidden", "true");
      cell.append(marker);
      details.push(translate(marker.className));
    }
    cell.setAttribute("aria-label", details.join(", "));
    cell.setAttribute("aria-pressed", String(i === selected));

    if (occupant !== null) {
      const seal = document.createElement("span");
      seal.className = `seal ${occupant}`;
      seal.setAttribute("aria-hidden", "true");
      cell.append(seal);
    }

    cell.addEventListener("click", () => tap(i));
    board.append(cell);
  }
  if (focused >= 0) board.children[focused]?.focus({ preventScroll: true });
}

function tap(cell) {
  const moves = legalMoves(state);
  if (mode === "challenge" && (challengeRequest || challengeResult || challengeFailed || !workerReady)) return;
  if (aiPending || !moves.length || mode === "ai_vs_ai" ||
      (mode === "ai" && player(state) !== "north")) return;

  let move = null;
  if (placing()) {
    move = moves.find(m => m.type === "place" && m.cell === cell);
  } else {
    if (selected !== null) {
      move = moves.find(m => m.type === "slide" &&
        m.origin === selected && m.destination === cell);
    }
    if (!move) {
      selected = moves.some(m => m.origin === cell) ? cell : null;
      render();
      return;
    }
  }

  if (!move) return;
  if (mode === "challenge") {
    requestChallengeMove(move);
    return;
  }
  clearSuggestion();
  playMove(move);
  selected = null;

  if (mode === "ai" && legalMoves(state).length > 0) {
    if (player(state) !== "south") throw new Error("Invalid AI turn");

    scheduleAiTurn();
    return;
  }

  render();
}

function updateStrategyDescription() {
  $("strategy-active").textContent = mode === "ai_vs_ai"
    ? formatMessage("activeAiVsAi", {
        north: describeStrategy(activeNorthConfig),
        south: describeStrategy(activeConfig)
      })
    : activeConfig
      ? formatMessage("activeAi", {
          strategy: describeStrategy(activeConfig)
        })
      : translate("activeLocal");
}

function reset(size = rulesFor(state).size) {
  let nextState;
  const nextMode = $("mode").value;
  let nextConfig = null;
  let nextNorthConfig = null;
  let nextWorker = null;
  let nextChallenge = null;

  try {
    if (nextMode === "challenge") {
      nextChallenge = challengeById($("challenge-id").value);
      nextState = structuredClone(nextChallenge.state);
      nextWorker = createGameWorker();
    } else {
      nextState = initial(size);
    }
    if (nextMode === "ai" || nextMode === "ai_vs_ai") {
      nextConfig = selectedConfiguration();
      if (nextMode === "ai_vs_ai") {
        nextNorthConfig = validateStrategy({
          algorithm: $("north-algorithm").value
        });
      }
      if (size !== 4 && [nextConfig, nextNorthConfig].some(c => c?.algorithm === "exact_classic"))
        throw new Error(translate("exactClassicOnly"));
      nextWorker = createGameWorker();
    }
  } catch (error) {
    $("strategy-panel").open = true;
    $("strategy-error").textContent = error.message;
    return;
  }

  if (aiTimer !== null) {
    window.clearTimeout(aiTimer);
    aiTimer = null;
  }

  // Invalidate all callbacks from the previous match.
  workerGeneration++;

  if (aiWorker !== null) {
    aiWorker.terminate();
  }

  aiWorker = nextWorker;
  aiPending = false;
  pendingAiRequest = false;
  clearSuggestion();
  lastAnalysis = null;
  $("guided-ai-explanation").textContent = "";
  mode = nextMode;
  activeChallenge = nextChallenge;
  challengeRequest = null;
  challengeResult = null;
  challengeReplayIndex = 0;
  challengeFailed = false;
  if (mode === "challenge") $("board-size").value = "4";
  activeConfig = nextConfig;
  activeNorthConfig = nextNorthConfig;
  state = nextState;
  updateBoardInfo();
  selected = null;

  $("strategy-error").textContent = "";
  updateStrategyDescription();

  if (aiWorker !== null) {
    // Capture the generation assigned to this active worker.
    // The worker's listener is installed below by bindWorker().
    bindWorker(aiWorker);
    if (mode === "challenge") {
      // The immutable challenge evaluator requires no opponent configuration.
      workerReady = true;
    } else {
      aiWorker.postMessage({
        id: 0,
        type: "configure",
        config: activeConfig,
        northConfig: activeNorthConfig
      });
    }
  }

  if (mode === "ai_vs_ai") {
    scheduleAiTurn();
  } else {
    render();
  }
}

$("challenge-id").addEventListener("change", () => reset(4));
$("challenge-retry").addEventListener("click", () => reset(4));
$("challenge-next").addEventListener("click", nextChallengeMove);

$("guided-toggle").addEventListener("click", () => {
  guidedEnabled = !guidedEnabled;
  if (guidedEnabled) $("mode").value = "ai";
  reset();
});

$("guided-suggest").addEventListener("click", requestSuggestion);

$("guided-explain").addEventListener("click", () => {
  if (!suggestion) return;
  explanationVisible = true;
  updateGuide();
});

$("guided-accept").addEventListener("click", acceptSuggestion);

function showTerritory() {
  board.classList.toggle("show-territory", $("territory").checked);
}

$("territory").addEventListener("change", showTerritory);
showTerritory();
$("new").addEventListener("click", () => reset(Number($("board-size").value)));
$("mode").addEventListener("change", () => {
  if ($("mode").value !== "ai") guidedEnabled = false;
  $("ai-vs-ai-settings").hidden = $("mode").value !== "ai_vs_ai";
  reset();
});
$("difficulty-profile").addEventListener("change", applyDifficulty);
$("algorithm").addEventListener("change", markCustom);
for (const name of ["depth", "simulations", "exploration", "seed"])
  $(name).addEventListener("input", markCustom);
initializeLocale(() => {
  updateBoardInfo();
  updateStrategyDescription();
  render();

  if (suggestionRequestId !== null) {
    $("guided-explanation").textContent = translate("analyzing");
  } else if (suggestion && !explanationVisible) {
    $("guided-explanation").textContent = translate("suggestionReady");
  }
});
showStrategyFields();
$("ai-vs-ai-settings").hidden = $("mode").value !== "ai_vs_ai";
reset();
