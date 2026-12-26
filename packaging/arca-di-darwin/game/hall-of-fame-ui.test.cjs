const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const H = require('./hall-of-fame');

function screen(entries = [], run = null) {
  const nodes = new Map();
  const makeNode = () => ({
    value: '', selectionStart: 0, hidden: false, children: [],
    classList: { add() {}, toggle(name, value) { this[name] = value; } },
    setAttribute() {}, addEventListener() {},
    append(child) { this.children.push(child); },
    replaceChildren() { this.children = []; }
  });
  const get = id => {
    if (!nodes.has(id)) nodes.set(id, makeNode());
    return nodes.get(id);
  };
  const slots = [makeNode(), makeNode(), makeNode()];
  const dialog = makeNode();
  dialog.querySelector = get;
  dialog.querySelectorAll = () => slots;
  const context = vm.createContext({
    document: { createElement: tag => tag === 'dialog' ? dialog : makeNode(),
      documentElement: { lang: 'it' }, body: { append() {} } },
    $: get, ArkHall: { ...H, read: () => ({ entries }) },
    hallRun: run, completedChapters: new Set(), scenarios: Array(6),
    localStorage: {}, setInterval() {}
  });
  // Keep the VM's local day aligned with the fixed leaderboard fixture.
  vm.runInContext(`
    Date = class extends Date {
      constructor(...args) {
        super(...(args.length ? args : [2026, 11, 12, 12]));
      }
      static now() {
        return new this().getTime();
      }
    };
  `, context);
  vm.runInContext(fs.readFileSync(__dirname + '/hall-of-fame-ui.js', 'utf8'), context);
  return { get, slots, run: code => vm.runInContext(code, context) };
}
const candidate = { id: 'new', score: 1000, day: '2026-12-12', registeredAt: 20 };
test('hero and leaderboard numbers and dates follow selected locale', () => {
  const ui = screen([{ ...candidate, id: 'old', initials: 'ABC' }], candidate);
  ui.run('renderHall()');
  assert.equal(ui.get('hall-score').textContent, '1.000');
  assert.equal(ui.get('hall-maximum').textContent, '/ 1.000');
  assert.equal(ui.get('hall-board').children[0].children[2].textContent, '1.000');
  assert.match(ui.run("hallDate('2026-12-12')"), /12 dic 2026/);
  ui.run("hallLanguage = 'en'; renderHall()");
  assert.equal(ui.get('hall-score').textContent, '1,000');
  assert.equal(ui.get('hall-maximum').textContent, '/ 1,000');
  assert.equal(ui.run("hallDate('2026-12-12')"), 'Dec 12, 2026');
});
test('record banner preserves first, higher, tied and registered record semantics', () => {
  for (const [entries, expected] of [
    [[], true],
    [[{ ...candidate, id: 'old', score: 900, registeredAt: 10 }], true],
    [[{ ...candidate, id: 'old', registeredAt: 10 }], false],
    [[{ ...candidate, initials: 'ABC' }], true],
    [[{ ...candidate, initials: 'ABC' }, { ...candidate, id: 'old', registeredAt: 10 }], false]
  ]) {
    const ui = screen(entries, candidate);
    ui.run('renderHall()');
    assert.equal(!ui.get('hall-record').hidden, expected);
  }
  const ui = screen();
  ui.run('renderHall()');
  assert.equal(ui.get('hall-record').hidden, true);
});
test('native input sanitizes pasted initials and updates visual slots', () => {
  const ui = screen();
  const input = ui.get('hall-initials');
  input.value = 'a1bc';
  input.selectionStart = 3;
  input.oninput({ target: input });
  assert.equal(input.value, 'ABC');
  assert.deepEqual(ui.slots.map(slot => slot.textContent), ['A', 'B', 'C']);
  assert.equal(ui.slots[2].classList['hall-active'], true);
});

test('initials belong to the candidate and survive locale, tabs and reopening', () => {
  const ui = screen([], candidate);
  ui.run('renderHall()');
  const input = ui.get('hall-initials');
  input.value = 'AR';
  input.oninput({ target: input });
  ui.get('hall-language').onchange({ target: { value: 'en' } });
  ui.get('hall-all').onclick();
  ui.get('hall-daily').onclick();
  // Reopening, and a cancelled restart, leave the candidate unchanged.
  ui.run('hallRun = { ...hallRun }; renderHall()');
  assert.equal(input.value, 'AR');
  assert.deepEqual(ui.slots.map(slot => slot.textContent), ['A', 'R', '_']);
  ui.run('hallRun = { ...hallRun, id: "second-campaign" }; renderHall()');
  assert.equal(input.value, '');
  assert.deepEqual(ui.slots.map(slot => slot.textContent), ['_', '_', '_']);
});
