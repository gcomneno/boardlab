import {
  Operator,
  bit,
  createMove,
} from "./engine.mjs";

import {
  createLevel,
} from "./reconstruction.mjs";

import {
  SymmetrySession,
  ExplorationSession,
  ScientificSandbox,
} from "./sessions.mjs";

import { discoverProperties } from "./structure.mjs";
import { GameplaySession } from "./gameplay.mjs";

import { translate } from "./i18n.mjs";

const byId = (id) => document.getElementById(id);
const operatorButtons = [...document.querySelectorAll("[data-operator]")];

let language = "it";
let levels = [];
let mode = "reconstruction";
let catalogues = {};

const modeKeys = {
  reconstruction: "mode",
  symmetry: "symmetry",
  exploration: "exploration",
  sandbox: "sandbox",
};
let session = null;
let selectedCell = 0;
let selectedDepth = 0;
let loadFailed = false;

const currentBits = [];
const targetBits = [];

function t(key, values) {
  return translate(language, key, values);
}

function coordinate(text) {
  const element = document.createElement("span");
  element.className = "coordinate";
  element.textContent = text;
  return element;
}

function buildBoard(container, interactive, collection) {
  container.replaceChildren(coordinate("↓ / →"));

  for (let cell = 0; cell < 8; cell++) {
    container.append(coordinate(String(cell)));
  }

  for (let depth = 0; depth < 8; depth++) {
    container.append(coordinate(String(depth)));

    for (let cell = 0; cell < 8; cell++) {
      const element = document.createElement(
        interactive ? "button" : "span",
      );

      element.className = "bit";
      element.dataset.half = depth % 2 === 0 ? "upper" : "lower";

      if (interactive) {
        element.type = "button";
        element.disabled = true;

        element.addEventListener("click", () => {
          selectedCell = cell;
          selectedDepth = depth;
          render();
        });

        element.addEventListener("keydown", (event) => {
          const directions = {
            ArrowLeft: [-1, 0],
            ArrowRight: [1, 0],
            ArrowUp: [0, -1],
            ArrowDown: [0, 1],
          };

          if (!Object.hasOwn(directions, event.key)) {
            return;
          }

          event.preventDefault();

          const [dc, dd] = directions[event.key];

          selectedCell = Math.max(0, Math.min(7, cell + dc));
          selectedDepth = Math.max(0, Math.min(7, depth + dd));

          render();

          currentBits[selectedDepth * 8 + selectedCell].element.focus();
        });
      }

      collection.push({ element, cell, depth });
      container.append(element);
    }
  }
}

function updateBoard(collection, configuration, interactive) {
  let differences = 0;

  for (const { element, cell, depth } of collection) {
    const value = bit(configuration, cell, depth);
    const mismatch = mode === "reconstruction"
      ? value !== bit(session.level.target, cell, depth)
      : mode === "symmetry" &&
        session.state.feedback.violatingPositions.includes(cell * 8 + depth);
    const selected =
      cell === selectedCell && depth === selectedDepth;

    element.textContent = String(value);

    element.classList.toggle("one", value === 1);
    element.classList.toggle("zero", value === 0);
    element.classList.toggle("mismatch", interactive && mismatch);
    element.classList.toggle(
      "selected-column",
      interactive && cell === selectedCell,
    );
    element.classList.toggle("selected", interactive && selected);

    const label = t("bitLabel", {
      cell, depth, value: t(value === 1 ? "markedHalf" : "emptyHalf"),
    }) +
      (interactive && mismatch
        ? t(mode === "symmetry" ? "mixedLabel" : "mismatchLabel")
        : "");

    if (interactive) {
      element.disabled = false;
      element.tabIndex = selected ? 0 : -1;
      element.setAttribute("aria-label", label);
      element.setAttribute("aria-pressed", String(selected));
    } else {
      element.title = label;
    }

    differences += Number(mismatch);
  }

  return differences;
}

function selectedMove(operator) {
  try {
    return createMove(
      operator,
      selectedCell,
      operator === Operator.T ? selectedDepth : null,
    );
  } catch {
    return null;
  }
}

function sameMove(first, second) {
  return first.operator === second.operator &&
    first.cell === second.cell &&
    first.depth === second.depth;
}

function render() {
  const status = byId("status");

  if (!session) {
    status.textContent = t(loadFailed ? "error" : "loading");
    return;
  }

  const state = session.state;

  const differences = updateBoard(
    currentBits,
    state.configuration,
    true,
  );

  const reconstruction = mode === "reconstruction";
  const symmetry = mode === "symmetry";
  const exploration = mode === "exploration";
  const sandbox = mode === "sandbox";

  byId("target-panel").hidden = !reconstruction;
  byId("mission-feedback").hidden = reconstruction;
  byId("mismatch-legend").hidden = !reconstruction && !symmetry;
  byId("mode-label").textContent = t(modeKeys[mode]);

  if (reconstruction) {
    updateBoard(targetBits, session.level.target, false);
    byId("target-hex").textContent = session.level.target;
  }

  byId("remaining").textContent = sandbox ? "∞" : String(state.remaining);
  byId("consumed").textContent = String(state.consumed);
  byId("undone-metric").hidden = sandbox;
  byId("score-metric").hidden = sandbox;
  byId("undone").textContent = String(state.undone ?? 0);
  byId("score").textContent = String(state.efficiency ?? "—");
  byId("domino").hidden = sandbox;
  byId("domino").disabled = sandbox || session.isTerminal;

  const discovered = exploration
    ? state.discoveredProperties
    : sandbox
      ? discoverProperties(state.configuration)
      : [];

  byId("feedback-label").textContent = t(
    reconstruction ? "differences" : symmetry ? "mixedOrbits" : "discoveries",
  );

  byId("differences").textContent = String(
    reconstruction ? differences
      : symmetry ? state.feedback.mixedOrbits.length
      : discovered.length,
  );

  byId("mission-title").textContent = symmetry
    ? t(`goal_${session.level.goal}`)
    : exploration
      ? t("requiredProperties")
      : t("sandbox");

  byId("mission-description").textContent = symmetry
    ? t("symmetryHelp")
    : exploration
      ? session.mission.requiredProperties.map(
          (property) => t(`property_${property}`),
        ).join(" · ")
      : t("sandboxHelp");

  byId("discovery-summary").textContent = symmetry
    ? t("defect", { count: state.feedback.orbitDefect })
    : reconstruction ? "" : t("discovered", {
        properties: discovered.map(
          (property) => t(`property_${property}`),
        ).join(" · ") || "—",
      });

  byId("current-hex").textContent = state.configuration;

  byId("legend").querySelector('[data-i18n="mismatch"]').textContent =
    t(symmetry ? "mixedOrbit" : "mismatch");

  document.querySelector('[data-i18n="rulesText"]').textContent =
    t(reconstruction ? "rulesText" : `${mode}Rules`) +
    (sandbox ? "" : " " + t("confirmationRules"));

  byId("selection").textContent = t("selection", {
    cell: selectedCell,
    depth: selectedDepth,
  });

  const legal = session.legalMoves();

  status.dataset.result = state.result ?? "ongoing";

  status.textContent = t(
    state.result ??
      (state.rejected ? "confirmationRejected"
        : !sandbox && state.remaining === 0 ? "confirmationRequired"
        : legal.length === 0 ? "stuck"
        : mode === "reconstruction" ? "ongoing" : `${mode}Ongoing`),
  );

  for (const button of operatorButtons) {
    button.hidden = button.dataset.operator === Operator.C &&
      mode !== "exploration" && mode !== "sandbox";

    const move = selectedMove(button.dataset.operator);

    button.disabled = move === null ||
      !legal.some((candidate) => sameMove(candidate, move));

    button.title = t(button.disabled ? "unavailable" : "available");
  }

  byId("undo").disabled = !session.canUndo;
  byId("restart").disabled = false;
}

function renderLevelOptions() {
  const selector = byId("level");
  const previous = selector.value;

  selector.replaceChildren();

  for (const level of levels) {
    const option = document.createElement("option");

    option.value = level.id;
    option.textContent = mode === "reconstruction"
      ? `${level.id} · ${t("tier")} ${level.tier}`
      : mode === "symmetry"
        ? `${level.id} · ${t(`goal_${level.goal}`)}`
        : mode === "exploration"
          ? `${level.id} · ${level.requiredProperties.map(
              (property) => t(`property_${property}`),
            ).join(" + ")}`
          : t("sandbox");

    selector.append(option);
  }

  if (levels.some((level) => level.id === previous)) {
    selector.value = previous;
  }
}

function localize() {
  document.documentElement.lang = language;

  for (const element of document.querySelectorAll("[data-i18n]")) {
    element.textContent = t(element.dataset.i18n);
  }

  renderLevelOptions();
  render();
}

function startLevel(id) {
  const level = levels.find((candidate) => candidate.id === id);

  if (!level) {
    throw new RangeError("Unknown level");
  }

  session = mode === "sandbox"
    ? new ScientificSandbox(level.initial)
    : new GameplaySession(mode, level);
  selectedCell = 0;
  selectedDepth = 0;

  render();
}

byId("language").addEventListener("change", (event) => {
  language = event.target.value === "en" ? "en" : "it";
  localize();
});

byId("mode").addEventListener("change", (event) => {
  mode = event.target.value;
  levels = catalogues[mode];
  renderLevelOptions();
  startLevel(levels[0].id);
});

byId("level").addEventListener("change", (event) => {
  startLevel(event.target.value);
});

byId("restart").addEventListener("click", () => {
  if (session) {
    session.restart();
    selectedCell = 0;
    selectedDepth = 0;
    render();
  }
});

byId("domino").addEventListener("click", () => {
  if (session && mode !== "sandbox" && !session.isTerminal) {
    session.confirm();
    render();
  }
});

byId("undo").addEventListener("click", () => {
  if (session?.canUndo) {
    session.undo();
    render();
  }
});

for (const button of operatorButtons) {
  button.addEventListener("click", () => {
    if (!session || button.disabled) {
      return;
    }

    try {
      session.play(selectedMove(button.dataset.operator));
      render();
    } catch (error) {
      console.error(error);
      byId("status").textContent = t("moveError");
    }
  });
}

async function initialize() {
  buildBoard(byId("current-board"), true, currentBits);
  buildBoard(byId("target-board"), false, targetBits);

  localize();

  try {
    const response = await fetch(
      new URL("./levels.json", import.meta.url),
    );

    if (!response.ok) {
      throw new Error(`Catalog HTTP ${response.status}`);
    }

    const catalog = await response.json();

    if (
      catalog.schemaVersion !== 1 ||
      !Array.isArray(catalog.levels) ||
      catalog.levels.length === 0
    ) {
      throw new Error("Invalid level catalog");
    }

    const ids = new Set();

    for (const level of catalog.levels) {
      createLevel(level);

      if (
        typeof level.id !== "string" ||
        ids.has(level.id) ||
        !Number.isInteger(level.tier)
      ) {
        throw new Error("Invalid catalog entry");
      }

      ids.add(level.id);
    }

    const structuralResponse = await fetch(
      new URL("./structure-levels.json", import.meta.url),
    );

    if (!structuralResponse.ok) {
      throw new Error(`Catalog HTTP ${structuralResponse.status}`);
    }

    const structural = await structuralResponse.json();

    if (structural.schemaVersion !== 1) {
      throw new Error("Invalid structural catalog");
    }

    for (const [key, Session] of [
      ["symmetry", SymmetrySession],
      ["exploration", ExplorationSession],
      ["sandbox", ScientificSandbox],
    ]) {
      if (!Array.isArray(structural[key]) || !structural[key].length) {
        throw new Error(`Missing catalog: ${key}`);
      }

      const identifiers = new Set();

      for (const entry of structural[key]) {
        if (typeof entry.id !== "string" || identifiers.has(entry.id)) {
          throw new Error("Invalid structural catalog identifier");
        }

        identifiers.add(entry.id);
        new Session(key === "sandbox" ? entry.initial : entry);
      }
    }

    catalogues = {
      reconstruction: catalog.levels,
      symmetry: structural.symmetry,
      exploration: structural.exploration,
      sandbox: structural.sandbox,
    };

    levels = catalogues.reconstruction;
    byId("mode").disabled = false;

    renderLevelOptions();
    byId("level").disabled = false;

    startLevel(levels[0].id);
  } catch (error) {
    console.error(error);
    loadFailed = true;
    render();
  }
}

initialize();
