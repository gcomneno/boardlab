import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { messages, translate } from "./i18n.mjs";

test("player copy uses tile terminology in Italian and English", async () => {
  const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /\bbits?\b/i);
  assert.deepEqual(Object.keys(messages.it).sort(), Object.keys(messages.en).sort());
  for (const dictionary of Object.values(messages)) {
    for (const message of Object.values(dictionary)) {
      assert.doesNotMatch(message, /\bbits?\b/i);
    }
  }
  assert.equal(translate("it", "differences"), "Tessere differenti");
  assert.equal(translate("en", "differences"), "Different tiles");
  assert.match(translate("it", "subtitle"), /Trentadue tessere/);
  assert.match(translate("en", "subtitle"), /Thirty-two tiles/);
  assert.match(translate("it", "rulesText"), /per metà di tessera/);
  assert.match(translate("en", "rulesText"), /per tile half/);
  assert.equal(translate("it", "bitLabel", { cell: 0, depth: 1, value: translate("it", "markedHalf") }),
    "Cella 0, profondità 1, metà di tessera: Punto");
  assert.equal(translate("en", "bitLabel", { cell: 0, depth: 1, value: translate("en", "emptyHalf") }),
    "Cell 0, depth 1, tile half: Blank");
});
