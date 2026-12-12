'use strict';

const hallDialog = document.createElement('dialog');
hallDialog.id = 'hall-dialog';
hallDialog.setAttribute('aria-labelledby', 'hall-title');
hallDialog.innerHTML = `
  <div class="hall-top">
  <span>ARK / ARCADE</span>
  <select id="hall-language" aria-label="Lingua / Language">
  <option value="it">Italiano</option>
  <option value="en">English</option>
  </select>
  </div>
  <h2 id="hall-title">HALL OF FAME</h2>
  <p id="hall-scope">
  </p>
  <section class="hall-hero" aria-labelledby="hall-score-label" hidden>
  <span id="hall-score-label">
  </span>
  <strong id="hall-score">
  </strong>
  <span id="hall-maximum">
  </span>
  <div id="hall-record" role="status" hidden>
  </div>
  </section>
  <p id="hall-result" role="status">
  </p>
  <form id="hall-form">
  <label id="hall-label" for="hall-initials">
  </label>
  <div class="hall-entry">
  <div class="hall-slots">
  <div class="hall-slot-display" aria-hidden="true">
  <span>_</span>
  <span>_</span>
  <span>_</span>
  </div>
  <input aria-describedby="hall-label" id="hall-initials" name="initials" maxlength="3" minlength="3" pattern="[A-Z]{3}" autocomplete="off" autocapitalize="characters" spellcheck="false" required>
  </div>
  <button class="action" id="hall-register">
  </button>
  </div>
  </form>
  <nav class="controls" aria-label="Top 10">
  <button class="action" id="hall-daily">
  </button>
  <button class="action" id="hall-all">
  </button>
  </nav>
  <h3 id="hall-board-title">
  </h3>
  <ol id="hall-board">
  </ol>
  <p id="hall-note">
  </p>
  <div class="controls">
  <button class="action" id="hall-replay">
  </button>
  <button class="action secondary" id="hall-close">
  </button>
  </div>
`;
document.body.append(hallDialog);
let hallLanguage = document.documentElement.lang === 'en' ? 'en' : 'it',
  hallDaily = true;
let hallInitialsCandidateId = null;
const hallText = {
  it: {
    scope: 'Solo campagne complete su questo dispositivo. Offline, nessun account. Le sigle non identificano una persona.',
    daily: 'Top 10 del giorno',
    all: 'Top 10 di sempre',
    initials: 'Tre iniziali A–Z',
    register: 'Registra',
    replay: 'Gioca ancora',
    close: 'Chiudi',
    empty: 'Nessun risultato registrato.',
    error: 'Archivio non disponibile o danneggiato. Risultato non salvato.',
    saved: 'Risultato registrato',
    legacy: 'Le campagne precedenti non vengono registrate retroattivamente.',
    pending: 'Completa tutte le sei missioni per partecipare.',
    no: 'Fuori dalle Top 10.',
    score: 'Punteggio finale',
    best: 'Record precedente del dispositivo',
    record: 'NUOVO RECORD!',
    note: 'Conserviamo le ultime 1.000 registrazioni e la Top 10 assoluta. La data è quella locale del completamento.',
    place: 'Posizione',
    initialBest: 'Record precedente con queste sigle',
    registered: 'Campagna già registrata.'
  },
  en: {
    scope: 'Completed campaigns on this device only. Offline, no accounts. Initials do not identify a person.',
    daily: 'Daily Top 10',
    all: 'All-time Top 10',
    initials: 'Three initials A–Z',
    register: 'Register',
    replay: 'Play again',
    close: 'Close',
    empty: 'No registered results.',
    error: 'Storage unavailable or damaged. Result not saved.',
    saved: 'Result registered',
    legacy: 'Older campaigns are not registered retroactively.',
    pending: 'Complete all six missions to qualify.',
    no: 'Outside both Top 10 lists.',
    score: 'Final score',
    best: 'Previous device best',
    record: 'NEW RECORD!',
    note: 'We retain the latest 1,000 registrations plus the all-time Top 10. Dates use local time at completion.',
    place: 'Placement',
    initialBest: 'Previous best with these initials',
    registered: 'Campaign already registered.'
  }
};
function hallStorage() {
  try {
    return localStorage;
  } catch (e) {
    return {
      getItem() {
        throw e;
      }
    };
  }
}
function hallNumber(value) {
  return new Intl.NumberFormat(hallLanguage === 'it' ? 'it-IT' : 'en-US', {
    useGrouping: true
  }).format(value);
}
function hallDate(day) {
  const [year, month, date] = day.split('-').map(Number);
  return new Intl.DateTimeFormat(hallLanguage === 'it' ? 'it-IT' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  }).format(new Date(year, month - 1, date));
}
function syncHallSlots() {
  const input = $('hall-initials');
  const active = Math.min(input.selectionStart ?? input.value.length, 2);
  hallDialog.querySelectorAll('.hall-slot-display span').forEach((slot, index) => {
    slot.textContent = input.value[index] || '_';
    slot.classList.toggle('hall-active', index === active);
  });
}
function renderHall() {
  const candidateId = hallRun?.id ?? null;
  if (candidateId !== hallInitialsCandidateId) {
    $('hall-initials').value = '';
    hallInitialsCandidateId = candidateId;
    syncHallSlots();
  }
  const t = hallText[hallLanguage],
    data = ArkHall.read(hallStorage());
  hallDialog.lang = hallLanguage;
  for (const [id, key] of [['scope', 'scope'], ['label', 'initials'], ['register', 'register'], ['daily', 'daily'], ['all', 'all'], ['replay', 'replay'], ['close', 'close'], ['note', 'note']]) $('hall-' + id).textContent = t[key];
  $('hall-language').value = hallLanguage;
  $('hall-daily').setAttribute('aria-pressed', String(hallDaily));
  $('hall-all').setAttribute('aria-pressed', String(!hallDaily));
  $('hall-board-title').textContent = hallDaily ? `${t.daily} · ${hallDate(ArkHall.dateKey(new Date()))}` : t.all;
  const list = ArkHall.top(data.entries, hallDaily ? ArkHall.dateKey(new Date()) : undefined);
  $('hall-board').replaceChildren();
  list.forEach((entry, i) => {
    const li = document.createElement('li');
    li.className = 'hall-row';
    const values = [String(i + 1).padStart(2, '0'), entry.initials, hallNumber(entry.score), hallDate(entry.day)];
    ['rank', 'name', 'points', 'date'].forEach((column, index) => {
      const cell = document.createElement('span');
      cell.className = 'hall-' + column;
      cell.textContent = values[index];
      li.append(cell);
    });
    if (entry.id === hallRun?.id) {
      li.classList.add('hall-current');
      li.setAttribute('aria-current', 'true');
    }
    $('hall-board').append(li);
  });
  if (!list.length) {
    const li = document.createElement('li');
    li.textContent = t.empty;
    $('hall-board').append(li);
  }
  const done = hallRun && (data.receipt === hallRun.id || data.entries.some(e => e.id === hallRun.id));
  $('hall-form').hidden = data.error || !hallRun || done || !ArkHall.qualifies(data.entries, hallRun);
  const hero = hallDialog.querySelector('.hall-hero');
  hero.hidden = !hallRun;
  $('hall-score-label').textContent = t.score;
  $('hall-score').textContent = hallRun ? hallNumber(hallRun.score) : '';
  $('hall-maximum').textContent = `/ ${hallNumber(1000)}`;
  $('hall-record').hidden = true;
  const announceRecord = (best, score) => {
    $('hall-record').hidden = false;
    $('hall-record').textContent = t.record + (best === null ? '' : ` +${hallNumber(score - best)}`);
  };
  let message = data.error ? t.error : !hallRun ? completedChapters.size === scenarios.length ? t.legacy : t.pending : `${t.score}: ${hallNumber(hallRun.score)} · ${hallDate(hallRun.day)}. `;
  if (hallRun && !data.error) {
    if (done) {
      message += t.registered;
      const current = data.entries.find(e => e.id === hallRun.id);
      if (current) {
        const previous = data.entries.filter(e => e.id !== current.id && e.registeredAt <= current.registeredAt);
        const best = previous.length ? Math.max(...previous.map(e => e.score)) : null;
        if (best !== null) message += ` ${t.best}: ${hallNumber(best)}.`;
        if (best === null || current.score > best) announceRecord(best, current.score);
        const same = previous.filter(e => e.initials === current.initials);
        if (same.length) message += ` ${t.initialBest} (${current.initials}): ${hallNumber(Math.max(...same.map(e => e.score)))}.`;
      }
      const rank = list.findIndex(e => e.id === hallRun.id);
      if (rank >= 0) message += ` ${t.place}: ${rank + 1}.`;
    } else {
      const best = data.entries.length ? Math.max(...data.entries.map(e => e.score)) : null;
      if (best !== null) message += `${t.best}: ${hallNumber(best)}. `;
      if (best === null || hallRun.score > best) announceRecord(best, hallRun.score);
      if (!ArkHall.qualifies(data.entries, hallRun)) message += t.no;
    }
  }
  $('hall-result').textContent = message;
  syncHallSlots();
}
function openHall() {
  renderHall();
  if (!hallDialog.open) hallDialog.showModal();
}
$('hall-open').onclick = openHall;
$('hall-close').onclick = () => hallDialog.close();
$('hall-language').onchange = e => {
  hallLanguage = e.target.value;
  renderHall();
};
$('hall-daily').onclick = () => {
  hallDaily = true;
let hallInitialsCandidateId = null;
  renderHall();
};
$('hall-all').onclick = () => {
  hallDaily = false;
  renderHall();
};
$('hall-initials').oninput = e => {
  e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3);
  syncHallSlots();
};
for (const event of ['focus', 'click', 'keyup', 'select']) {
  $('hall-initials').addEventListener(event, syncHallSlots);
}
$('hall-form').onsubmit = e => {
  e.preventDefault();
  const result = ArkHall.register(hallStorage(), hallRun, $('hall-initials').value);
  renderHall();
  if (!result.ok && result.reason !== 'duplicate') $('hall-result').textContent = hallText[hallLanguage].error;
};
$('hall-replay').onclick = () => {
  $('reset').click();
  if (!completedChapters.size) {
    hallDialog.close();
    $('final-complete-dialog').close();
  }
};
// Re-evaluate the viewed day after clock/timezone changes and midnight.
setInterval(() => {
  if (hallDialog.open) renderHall();
}, 30000);
