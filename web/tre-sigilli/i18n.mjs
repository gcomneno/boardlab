export const supportedLocales = Object.freeze(["en", "it"]);

export const messages = Object.freeze({
  en: {
    difficultyLabel: "Opponent level (Terracotta)",
    difficultyCustom: "Custom configuration",
    difficultyCasual: "Explorer · random",
    difficultyTactical: "Tactical · depth 1",
    difficultyStrategic: "Strategic · depth 4",
    difficultyPerfect: "Perfect · Classic 4×4 only",
    difficultyHelp: "The levels were compared experimentally; they do not measure human difficulty. Perfect preserves the optimal outcome on Classic 4×4 only.",
    exactClassic: "Exact · Classic 4×4",
    exactClassicOnly: "The exact strategy is available only on Classic 4×4. Choose Classic or another strategy.",
    exactUnavailable: "The exact Classic table could not be loaded or verified. No substitute strategy was used. Start a new game to retry.",
    challengeMode: "Strategic challenges",
    challengeHeading: "Strategic challenges — Classic 4×4",
    challengeLabel: "Challenge",
    challengeWin: "1 · Forced win",
    challengeDraw: "2 · Save the draw",
    challengePlacement: "3 · Placement choice",
    challengeEasy: "Short horizon",
    challengeIntermediate: "Intermediate horizon",
    challengeAdvanced: "Long horizon",
    challengeGoal: "{difficulty} · Play as {player}. Completed turns: {completed}/18. Remaining turns: {remaining}. Objective: {objective}.",
    challengeOutcomeWin: "win",
    challengeOutcomeDraw: "draw",
    challengeOutcomeLoss: "loss",
    challengeInstruction: "Choose one legal move that preserves the proven outcome. Every optimal alternative is accepted.",
    challengePending: "Checking the move…",
    challengeCorrect: "Correct! This move preserves the proven {objective}.",
    challengeWrong: "This move changes the proven outcome to {result}; try another choice.",
    challengeRetry: "Retry challenge",
    challengeNext: "Next demonstration move",
    challengeReplay: "Illustrative optimal continuation from your chosen move: {step}/{total}. Both sides play optimally. This is one line, not every possible continuation.",
    challengeReplayDone: "Demonstration complete. Actual terminal result is shown on the board.",
    challengeChoose: "Choose a challenge and play one move.",
    challengeError: "Challenge unavailable. Retry to restart this exercise.",
    challengeLocked: "Use Retry or Next demonstration move to continue.",
    randomOption: "Random",
    explainPlace: "Place a seal on square {cell}.",
    explainSlide: "Move the seal from square {origin} to square {destination}.",
    explainScore: "Territory after the move: Ivory {north} ({northDelta}), Terracotta {south} ({southDelta}).",
    explainZero: "No squares change control immediately.",
    explainOne: "One square changes control immediately.",
    explainMany: "{count} squares change control immediately.",
    explainDisclaimer: "This is the immediate territorial consequence, not a guarantee of victory.",
    guidedOn: "Exit guided play",
    guidedFinished: "Game over. Compare the players' territories.",
    guidedWait: "Watch the computer's response.",
    aiMoveLabel: "Computer move analyzed:",
    guidedPlace: "Place a seal on an empty square. You can ask for a suggestion or play on your own.",
    guidedSlide: "Move one of your seals to an adjacent empty square.",
    analyzing: "Analyzing the position…",
    invalidSuggestion: "Invalid suggestion.",
    suggestionReady: "Suggested move highlighted. You can follow it or play freely.",
    suggestionUnavailable: "Suggestion unavailable",
    aiError: "AI error: {message}",
    engineError: "Engine error",
    unknownCommand: "Unknown engine command",
    engineUnavailable: "Unable to run the engine",
    requiredParameter: "Required parameter: {name}",
    strategyRandom: "Random · seed {seed}",
    strategyMcts: "MCTS · {simulations} simulations · UCT {exploration} · seed {seed}",
    strategyDepth: "{algorithm} · depth {depth}",
    activeAi: "Active opponent: {strategy}",
    activeLocal: "Mode: two local players",
    activeAiVsAi: "Ivory: {north} · Terracotta: {south}",

    scienceSummary: "The science behind Classic 4×4",
    scienceMotto: "Victory is built, not rolled.",
    scienceResult: "Exhaustive computational analysis shows that both players can guarantee a draw through optimal play. All sixteen opening moves preserve that outcome.",
    scienceStrategy: "There are no dice or random events. Your decisions determine the position, and mistakes can change the attainable outcome.",
    scienceLimits: "These findings concern Classic 4×4 only. They do not establish equal human winning chances or the strategic balance of experimental boards.",
    scienceCredit: "Initial findings: Ahmad. Independent computational verification: BoardLab.",
    scienceLink: "Explore the scientific research on GitHub",
    title: "Tre Sigilli — Play free",
    description: "Tre Sigilli: a free browser strategy game.",
    subtitle: "{size}×{size} · {seals} seals each · Up to {turns} turns",
    boardSize: "Board for the next game",
    classicBoard: "4×4 · Classic",
    experimentalFive: "5×5 · Experimental",
    experimentalSix: "6×6 · Experimental",
    settings: "Game settings",
    language: "Language",
    mode: "Mode",
    aiMode: "Against the computer",
    localMode: "Two players",
    aiVsAiMode: "Computer vs computer",
    northAlgorithm: "Ivory strategy",
    northStrategyHelp: "Ivory uses the algorithm defaults. Terracotta uses the settings below.",
    newGame: "New game",
    strategySummary: "Configure artificial intelligence",
    strategyHelp: "Choose an algorithm and its settings, then press New game to apply them.",
    algorithm: "Algorithm",
    depth: "Search depth (1–4)",
    simulations: "MCTS simulations (1–3000)",
    exploration: "UCT exploration (≥ 0)",
    seed: "Random seed (0–4294967295)",
    guided: "Try the game",
    suggest: "Suggest a move",
    explain: "Why this move?",
    accept: "Play suggested move",
    game: "Game",
    board: "{size} by {size} board",
    ivory: "Ivory",
    terracotta: "Terracotta",
    gameTurn: "Turn {turn} of {turns} · {player}",
    gameDraw: "Game over · Draw",
    gameWin: "Game over · {player} wins!",
    gameAgain: "Press New game to play again.",
    gameThinking: "The computer is thinking…",
    gameWait: "Your move is complete. Wait for the response.",
    gamePlace: "Choose an empty square to place a seal.",
    gameSlide: "Select your seal, then an adjacent empty square.",
    territory: "Show territory",
    control_north: "controlled by Ivory",
    control_south: "controlled by Terracotta",
    control_contested: "contested",
    control_neutral: "neutral",
    "last-origin": "last move origin",
    "last-destination": "last move destination",
    cell: "Row {row}, column {column}, {occupant}",
    free: "empty",
    rulesSetup: "Choose the classic 4×4 board or an experimental 5×5 or 6×6 board. Your choice takes effect when you press “New game”.",
    rulesIntro: "Ivory starts. For the first {placements} turns, players alternate placing one seal on an empty square until each has placed {seals} seals.",
    rulesMoves: "Then select one of your seals and move it one square horizontally or vertically onto an empty square.",
    rulesHeading: "Who controls a square?",
    rulesPoints: "Each square you control is worth 1 point, even when empty.",
    rulesInfluence: "Count the seals on the square itself and directly above, below, left and right. Whoever has more seals controls it. Diagonals do not count.",
    rulesExample: "Two Ivory seals and one Terracotta seal give Ivory the point. Equal influence scores nothing.",
    rulesLegend: "How do I read the board?",
    rulesControl: "Turn on “Show territory”. A circle in the corner marks Ivory control and a square marks Terracotta control. Stripes indicate a tie. Neutral squares have neither a corner marker nor stripes.",
    rulesLast: "A solid outline marks where the last seal landed. If it moved, a dashed outline shows where it started.",
    rulesCurrent: "Your score shows how many squares you control now. The change since the last move appears beside it. A score of 5 with +2 means you previously controlled 3.",
    rulesFinish: "How do I win?",
    rulesEnd: "The game ends after {turns} turns in total or when the player to move has no legal move.",
    rulesWinner: "Whoever controls more squares wins, even if they are blocked. Equal scores mean a draw.",
    rulesGuide: "To practise, “Try the game” starts a new match against the computer. Ask for a suggestion and press “Why this move?” to see its effects.",
    footer: "Free · Offline after loading · No account · GiadaWare",
    rules: "How to play?"
  },
  it: {
    difficultyLabel: "Livello avversario (Terracotta)",
    difficultyCustom: "Configurazione personalizzata",
    difficultyCasual: "Esploratore · casuale",
    difficultyTactical: "Tattico · profondità 1",
    difficultyStrategic: "Strategico · profondità 4",
    difficultyPerfect: "Perfetto · solo Classico 4×4",
    difficultyHelp: "I livelli sono confrontati sperimentalmente; non misurano la difficoltà umana. Perfetto preserva l'esito ottimale soltanto nel Classico 4×4.",
    exactClassic: "Esatto · Classico 4×4",
    exactClassicOnly: "La strategia esatta è disponibile soltanto nel Classico 4×4. Scegli il Classico o un'altra strategia.",
    exactUnavailable: "Impossibile caricare o verificare la tabella esatta del Classico. Non è stata usata una strategia sostitutiva. Avvia una nuova partita per riprovare.",
    challengeMode: "Sfide strategiche",
    challengeHeading: "Sfide strategiche — Classico 4×4",
    challengeLabel: "Sfida",
    challengeWin: "1 · Vittoria forzata",
    challengeDraw: "2 · Salva il pareggio",
    challengePlacement: "3 · Scelta di piazzamento",
    challengeEasy: "Orizzonte breve",
    challengeIntermediate: "Orizzonte intermedio",
    challengeAdvanced: "Orizzonte lungo",
    challengeGoal: "{difficulty} · Giochi come {player}. Turni completati: {completed}/18. Turni rimanenti: {remaining}. Obiettivo: {objective}.",
    challengeOutcomeWin: "vittoria",
    challengeOutcomeDraw: "pareggio",
    challengeOutcomeLoss: "sconfitta",
    challengeInstruction: "Scegli una mossa legale che preservi l'esito dimostrato. Sono accettate tutte le alternative ottimali.",
    challengePending: "Verifica della mossa…",
    challengeCorrect: "Corretto! La mossa preserva l'esito dimostrato: {objective}.",
    challengeWrong: "La mossa cambia l'esito dimostrato in {result}; prova un'altra scelta.",
    challengeRetry: "Riprova la sfida",
    challengeNext: "Prossima mossa della dimostrazione",
    challengeReplay: "Continuazione ottimale esemplificativa dalla tua mossa: {step}/{total}. Entrambi giocano in modo ottimale. È una linea, non tutte le possibili continuazioni.",
    challengeReplayDone: "Dimostrazione completata. L'esito terminale effettivo è mostrato sulla scacchiera.",
    challengeChoose: "Scegli una sfida e gioca una mossa.",
    challengeError: "Sfida non disponibile. Riprova per riavviare l'esercizio.",
    challengeLocked: "Usa Riprova o Prossima mossa della dimostrazione per continuare.",
    randomOption: "Casuale",
    explainPlace: "Colloca un sigillo nella casella {cell}.",
    explainSlide: "Sposta il sigillo dalla casella {origin} alla casella {destination}.",
    explainScore: "Territorio dopo la mossa: Avorio {north} (variazione {northDelta}), Terracotta {south} (variazione {southDelta}).",
    explainZero: "Nessuna casella cambia controllo immediatamente.",
    explainOne: "Una casella cambia controllo immediatamente.",
    explainMany: "{count} caselle cambiano controllo immediatamente.",
    explainDisclaimer: "Questa è la conseguenza territoriale immediata, non una garanzia di vittoria.",
    guidedOn: "Esci dalla prova guidata",
    guidedFinished: "Partita conclusa. Confronta i territori dei giocatori.",
    guidedWait: "Osserva la risposta del computer.",
    aiMoveLabel: "Analisi della mossa del computer:",
    guidedPlace: "Colloca un sigillo in una casella vuota. Puoi chiedere un suggerimento oppure giocare da solo.",
    guidedSlide: "Sposta un tuo sigillo in una casella ortogonalmente adiacente e libera.",
    analyzing: "Analizzo la posizione…",
    invalidSuggestion: "Suggerimento non valido.",
    suggestionReady: "Mossa evidenziata. Puoi seguirla o giocare liberamente.",
    suggestionUnavailable: "Suggerimento non disponibile",
    aiError: "Errore IA: {message}",
    engineError: "Errore del motore",
    unknownCommand: "Comando sconosciuto dal motore",
    engineUnavailable: "Impossibile eseguire il motore",
    requiredParameter: "Parametro obbligatorio: {name}",
    strategyRandom: "Casuale · seed {seed}",
    strategyMcts: "MCTS · {simulations} simulazioni · UCT {exploration} · seed {seed}",
    strategyDepth: "{algorithm} · profondità {depth}",
    activeAi: "Avversario attivo: {strategy}",
    activeLocal: "Modalità: due giocatori locali",
    activeAiVsAi: "Avorio: {north} · Terracotta: {south}",

    scienceSummary: "La scienza dietro il Classico 4×4",
    scienceMotto: "La vittoria si costruisce, non si sorteggia.",
    scienceResult: "L'analisi computazionale esaustiva dimostra che entrambi i giocatori possono garantirsi il pareggio giocando in maniera ottimale. Tutte le sedici aperture preservano tale esito.",
    scienceStrategy: "Non ci sono dadi o eventi casuali. Le tue decisioni determinano la posizione e gli errori possono cambiare l'esito ottenibile.",
    scienceLimits: "Questi risultati riguardano soltanto il Classico 4×4. Non dimostrano uguali probabilità di vittoria fra esseri umani né l'equilibrio delle scacchiere sperimentali.",
    scienceCredit: "Risultati iniziali: Ahmad. Verifica computazionale indipendente: BoardLab.",
    scienceLink: "Esplora la ricerca scientifica su GitHub",
    title: "Tre Sigilli — Gioca gratis",
    description: "Tre Sigilli: gioco strategico gratuito, direttamente nel browser.",
    subtitle: "{size}×{size} · {seals} sigilli a testa · Fino a {turns} turni",
    boardSize: "Scacchiera per la prossima partita",
    classicBoard: "4×4 · Classica",
    experimentalFive: "5×5 · Sperimentale",
    experimentalSix: "6×6 · Sperimentale",
    settings: "Impostazioni partita",
    language: "Lingua",
    mode: "Modalità",
    aiMode: "Contro il computer",
    localMode: "Due giocatori",
    aiVsAiMode: "Computer contro computer",
    northAlgorithm: "Strategia Avorio",
    northStrategyHelp: "Avorio usa i parametri predefiniti. Terracotta usa quelli configurati qui sotto.",
    newGame: "Nuova partita",
    strategySummary: "Configura l'intelligenza artificiale",
    strategyHelp: "Scegli l'algoritmo e i parametri, poi premi Nuova partita per applicarli.",
    algorithm: "Algoritmo",
    depth: "Profondità di ricerca (1–4)",
    simulations: "Simulazioni MCTS (1–3000)",
    exploration: "Esplorazione UCT (≥ 0)",
    seed: "Seed casuale (0–4294967295)",
    guided: "Prova il gioco",
    suggest: "Suggerisci una mossa",
    explain: "Perché questa mossa?",
    accept: "Gioca la mossa suggerita",
    game: "Partita",
    board: "Scacchiera {size} per {size}",
    ivory: "Avorio",
    terracotta: "Terracotta",
    gameTurn: "Turno {turn} di {turns} · {player}",
    gameDraw: "Partita terminata · Pareggio",
    gameWin: "Partita terminata · Vince {player}!",
    gameAgain: "Premi Nuova partita per giocare ancora.",
    gameThinking: "Il computer sta pensando…",
    gameWait: "La tua mossa è stata eseguita. Attendi la risposta.",
    gamePlace: "Scegli una casella vuota per collocare un sigillo.",
    gameSlide: "Seleziona un tuo sigillo, poi una casella adiacente libera.",
    territory: "Mostra territorio",
    control_north: "controllata da Avorio",
    control_south: "controllata da Terracotta",
    control_contested: "contesa",
    control_neutral: "neutrale",
    "last-origin": "partenza ultima mossa",
    "last-destination": "arrivo ultima mossa",
    cell: "Riga {row}, colonna {column}, {occupant}",
    free: "libera",
    rulesSetup: "Scegli la scacchiera classica 4×4 o una delle due sperimentali, 5×5 e 6×6. La scelta si applica quando premi «Nuova partita».",
    rulesIntro: "Inizia Avorio. Nei primi {placements} turni alternatevi e posate un sigillo su una casella libera fino a collocarne {seals} a testa.",
    rulesMoves: "Poi seleziona un tuo sigillo e spostalo di una casella in orizzontale o verticale. La destinazione deve essere libera.",
    rulesHeading: "Chi controlla una casella?",
    rulesPoints: "Ogni casella controllata vale 1 punto, anche se è vuota.",
    rulesInfluence: "Conta i sigilli sulla casella e sulle vicine in alto, in basso, a destra e a sinistra. Chi ne ha di più la controlla. Le diagonali sono escluse.",
    rulesExample: "Con due sigilli Avorio e uno Terracotta, il punto va ad Avorio. A parità di influenza nessuno segna.",
    rulesLegend: "Come si legge la scacchiera?",
    rulesControl: "Attiva «Mostra territorio». Guarda l’angolo in alto a sinistra di ogni casella. Il cerchio indica Avorio, il quadrato Terracotta. Le caselle a righe sono contese. Quelle senza simbolo nell’angolo né righe sono neutrali.",
    rulesLast: "Il bordo continuo indica dove è arrivato l’ultimo sigillo giocato. Se è stato spostato, il bordo tratteggiato indica da dove è partito.",
    rulesCurrent: "Il punteggio mostra quante caselle controlli ora. Il numero accanto indica la variazione dopo l’ultima mossa. Se leggi 5 con +2, prima ne controllavi 3.",
    rulesFinish: "Come si vince?",
    rulesEnd: "La partita finisce dopo {turns} turni complessivi o quando chi è di turno non può muovere.",
    rulesWinner: "Vince chi controlla più caselle, anche se è rimasto bloccato. A parità di punti si pareggia.",
    rulesGuide: "Per fare pratica, «Prova il gioco» avvia una nuova partita contro il computer. Chiedi un suggerimento e premi «Perché questa mossa?» per scoprirne gli effetti.",
    footer: "Gratuito · Offline dopo il caricamento · Nessun account · GiadaWare",
    rules: "Come si gioca?"
  }
});

let locale = "it";

export function getLocale() {
  return locale;
}

export function translate(key) {
  return messages[locale][key] ?? messages.en[key] ?? key;
}

export function formatMessage(key, values = {}) {
  return translate(key).replace(/\{([a-z][a-zA-Z]*)\}/g, (match, name) =>
    Object.hasOwn(values, name) ? String(values[name]) : match
  );
}

export function explainAnalysis(analysis) {
  const move = analysis.move;

  const description = move.type === "place"
    ? formatMessage("explainPlace", {
        cell: move.cell + 1
      })
    : formatMessage("explainSlide", {
        origin: move.origin + 1,
        destination: move.destination + 1
      });

  const signed = value => value >= 0 ? `+${value}` : String(value);

  const summary = formatMessage("explainScore", {
    north: analysis.scoreAfter.north,
    south: analysis.scoreAfter.south,
    northDelta: signed(analysis.scoreDelta.north),
    southDelta: signed(analysis.scoreDelta.south)
  });

  const count = analysis.changedCells.length;
  const detail = formatMessage(
    count === 0 ? "explainZero"
      : count === 1 ? "explainOne" : "explainMany",
    { count }
  );

  return [
    description,
    summary,
    detail,
    translate("explainDisclaimer")
  ].join(" ");
}

export function setLocale(value) {
  locale = supportedLocales.includes(value) ? value : "en";
}

const bindings = Object.freeze([
  ['label[for="board-size"]', "boardSize"],
  ['#board-size option[value="4"]', "classicBoard"],
  ['#board-size option[value="5"]', "experimentalFive"],
  ['#board-size option[value="6"]', "experimentalSix"],
  ['label[for="language"]', "language"],
  ['label[for="mode"]', "mode"],
  ['#mode option[value="ai"]', "aiMode"],
  ['#mode option[value="local"]', "localMode"],
  ['#mode option[value="challenge"]', "challengeMode"],
  ["#challenge-heading", "challengeHeading"],
  ['label[for="challenge-id"]', "challengeLabel"],
  ['#challenge-id option[value="forced-win"]', "challengeWin"],
  ['#challenge-id option[value="draw-saving"]', "challengeDraw"],
  ['#challenge-id option[value="placement-choice"]', "challengePlacement"],
  ["#challenge-retry", "challengeRetry"],
  ["#challenge-next", "challengeNext"],
  ['#mode option[value="ai_vs_ai"]', "aiVsAiMode"],
  ['label[for="north-algorithm"]', "northAlgorithm"],
  ["#north-strategy-help", "northStrategyHelp"],
  ["#new", "newGame"],
  ["#territory-label", "territory"],
  ["#strategy-help", "strategyHelp"],
  ['label[for="difficulty-profile"]', "difficultyLabel"],
  ['#difficulty-profile option[value="custom"]', "difficultyCustom"],
  ['#difficulty-profile option[value="casual"]', "difficultyCasual"],
  ['#difficulty-profile option[value="tactical"]', "difficultyTactical"],
  ['#difficulty-profile option[value="strategic"]', "difficultyStrategic"],
  ['#difficulty-profile option[value="perfect"]', "difficultyPerfect"],
  ["#difficulty-help", "difficultyHelp"],
  ['#algorithm option[value="exact_classic"]', "exactClassic"],
  ['#north-algorithm option[value="exact_classic"]', "exactClassic"],
  ['#algorithm option[value="random"]', "randomOption"],
  ["#strategy-panel > summary", "strategySummary"],
  ['label[for="algorithm"]', "algorithm"],
  ['label[for="depth"]', "depth"],
  ['label[for="simulations"]', "simulations"],
  ['label[for="exploration"]', "exploration"],
  ['label[for="seed"]', "seed"],
  ["#guided-suggest", "suggest"],
  ["#guided-explain", "explain"],
  ["#guided-accept", "accept"],
  ["#science-summary", "scienceSummary"],
  ["#science-motto", "scienceMotto"],
  ["#science-result", "scienceResult"],
  ["#science-strategy", "scienceStrategy"],
  ["#science-limits", "scienceLimits"],
  ["#science-credit", "scienceCredit"],
  ["#science-link", "scienceLink"],
  ["#rules-setup", "rulesSetup"],
  ["#rules-moves", "rulesMoves"],
  ["#rules-heading", "rulesHeading"],
  ["#rules-points", "rulesPoints"],
  ["#rules-influence", "rulesInfluence"],
  ["#rules-example", "rulesExample"],
  ["#rules-legend", "rulesLegend"],
  ["#rules-control", "rulesControl"],
  ["#rules-last", "rulesLast"],
  ["#rules-current", "rulesCurrent"],
  ["#rules-finish", "rulesFinish"],
  ["#rules-winner", "rulesWinner"],
  ["#rules-guide", "rulesGuide"],
  ["main.shell > footer", "footer"],
  [".scores .north", null],
  [".scores .south", null],
  ["main.shell > details:last-of-type > summary", "rules"]
]);

export function applyLocale() {
  document.documentElement.lang = locale;
  document.title = translate("title");

  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", translate("description"));

  for (const [selector, key] of bindings) {
    if (key === null) continue;
    const element = document.querySelector(selector);
    if (!element) throw new Error(`Missing i18n target: ${selector}`);
    element.textContent = translate(key);
  }

  for (const [selector, key] of [
    [".panel", "settings"],
    [".guided-panel", "guided"],
    [".game", "game"]
  ]) {
    const element = document.querySelector(selector);
    if (!element) throw new Error(`Missing i18n target: ${selector}`);
    element.setAttribute("aria-label", translate(key));
  }

  const legendNorth = document.querySelector(".scores .north");
  const legendSouth = document.querySelector(".scores .south");

  if (legendNorth?.nextSibling?.nodeType === 3) {
    legendNorth.nextSibling.textContent = ` ${translate("ivory")} `;
  }
  if (legendSouth?.nextSibling?.nodeType === 3) {
    legendSouth.nextSibling.textContent = ` ${translate("terracotta")} `;
  }
}

export function initializeLocale(onChange) {
  const selector = document.getElementById("language");
  if (!selector) throw new Error("Missing language selector");

  selector.value = locale;
  applyLocale();

  selector.addEventListener("change", () => {
    setLocale(selector.value);
    applyLocale();
    onChange();
  });
}
