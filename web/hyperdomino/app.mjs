import {
  Operator,
  bit,
  createMove,
} from "./engine.mjs";

import {
  createLevel,
  ReconstructionSession,
} from "./reconstruction.mjs";

import { translate } from "./i18n.mjs";

const byId = (id) => document.getElementById(id);
const operatorButtons = [...document.querySelectorAll("[data-operator]")];

let language = "it";
let levels = [];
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
    const targetValue = bit(session.level.target, cell, depth);
    const mismatch = value !== targetValue;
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

    const label = t("bitLabel", { cell, depth, value }) +
      (interactive && mismatch ? t("mismatchLabel") : "");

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

  updateBoard(targetBits, session.level.target, false);

  byId("remaining").textContent = String(state.remaining);
  byId("consumed").textContent = String(state.consumed);
  byId("differences").textContent = String(differences);

  byId("current-hex").textContent = state.configuration;
  byId("target-hex").textContent = session.level.target;

  byId("selection").textContent = t("selection", {
    cell: selectedCell,
    depth: selectedDepth,
  });

  const legal = session.legalMoves();

  status.dataset.result = state.result ?? "ongoing";

  status.textContent = t(
    state.result ?? (legal.length === 0 ? "stuck" : "ongoing"),
  );

  for (const button of operatorButtons) {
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
    option.textContent = `${level.id} · ${t("tier")} ${level.tier}`;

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

  session = new ReconstructionSession(level);
  selectedCell = 0;
  selectedDepth = 0;

  render();
}

byId("language").addEventListener("change", (event) => {
  language = event.target.value === "en" ? "en" : "it";
  localize();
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

    levels = catalog.levels;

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
