/**
 * Dado Goal browser localization.
 *
 * Presentation only: game events and protocol values remain unchanged.
 * No storage, network access or external dependencies.
 */

export const supportedLocales = Object.freeze(["en", "it"]);

export const messages = Object.freeze({
  en: Object.freeze({
    playerPositionGoalkeeper: "Goalkeeper",
    playerPositionDefender: "Defender",
    playerPositionMidfielder: "Midfielder",
    playerPositionAttacker: "Attacker",
    eventBoardHeading: "📋 Match events",
    eventBoardEmpty: "No events recorded.",
    eventGoal: "⚽ GOAL! · #{number}",
    eventPenalty: "🥅 PENALTY · {number} · {outcome}",
    goalScorerCall: "Goal scored by number {number}!",
    eventYellow: "🟨 Yellow card · #{number}{reason}",
    eventRed: "🟥 Red card · #{number}{reason}",
    eventSubstitution: "🔄 Off #{out}, on #{in}{reason}",
    mpTitle: "Dado Goal! — Online match",
    mpSubtitle: "Online multiplayer: two players, one shared match in real time.",
    mpAuthHeading: "Sign in",
    mpLogin: "Start playing",
    mpLogout: "Sign out",
    mpAuthPrompt: "Select “Start playing”, then create a match or enter an invitation.",
    mpAuthSuccess: "Signed in.",
    mpAuthEnded: "Session ended.",
    mpCreateHeading: "Create a match",
    competition: "Competition",
    mpTeam1: "Team 1",
    mpTeam2: "Team 2",
    mpCreate: "Create match",
    mpRemember: "Remember this device",
    mpRememberNote: "Use this option only on a personal device. Saved credentials may be accessible to other people using the same browser.",
    mpInviteHeading: "Invite a friend",
    mpInviteNote: "Share the match invitation code with your opponent.",
    mpInviteCode: "Invitation code",
    mpCopyInvite: "Copy invitation code",
    mpCopied: "✓ Copied!",
    mpJoin: "Join match",
    mpMatchHeading: "Match",
    mpNoMatch: "No active match.",
    mpScore: "Score: {home} – {away}",
    mpHands: "Hands: {home} – {away} / {total}",
    mpTurn: "Player {player} — {detail}",
    mpYourTurn: "your turn",
    mpWaitTurn: "waiting for opponent",
    mpFinalWhistle: "Final whistle!",
    mpDie: "Die: {die}",
    mpLastRoll: "Last roll: {face}",
    mpPlayerFace: "Player {player}: {face}",
    mpPlayerOne: "Player 1",
    mpPlayerTwo: "Player 2",
    mpEventsHeading: "Match events",
    mpStatsHeading: "Match statistics",
    mpClockUnavailable: "MATCH CLOCK · —",
    mpClockHalf: "{half} HALF · {time}",
    mpClockFinal: "FINAL WHISTLE · {time}",
    mpStatGoals: "Goals",
    mpStatShots: "Shots on target",
    mpStatCorners: "Corners",
    mpStatFreeKicks: "Free kicks from the edge",
    mpStatWide: "Shots wide",
    mpStatBlocked: "Blocked shots",
    mpStatPossession: "Possession",
    mpStatPasses: "Passes",
    mpStatSaves: "Saves",
    mpStatWoodwork: "Woodwork",
    mpStatPenalties: "Penalties",
    mpTeamDie: "Team die",
    mpPinkDie: "Pink die",
    mpFinalDie: "Final die",
    mpRoll: "Roll the die",
    mpRefresh: "Refresh status",
    mpLeave: "Leave",
    mpProject: "A GiadaWare · BoardLands project",
    mpCompleted: "Match completed.",
    mpWaiting: "Match created: waiting for your friend.",
    mpActive: "Match active — roll {number}.",
    mpServerError: "Server error: {code} ({status})",
    mpUnknownError: "Unknown error",
    mpInvalidInvite: "Invalid invitation code.",
    mpLoginUnavailable: "Sign-in unavailable. Please try again later.",
    mpLogoutFailed: "Unable to end the session.",
    mpInvalidHands: "Invalid number of rolls",
    mpStateUnavailable: "Match state unavailable.",
    mpCopyFailed: "Unable to copy: select the code and copy it manually.",
    mpLeft: "Device forgotten and local match session left.",
    title: "Dado Goal — Play free",
    description: "Dado Goal: the original football dice game by Giancarlo Cicellyn Comneno.",
    multiplayerLink: "Open Dado Goal Multiplayer in a new tab",
    pinkGuide: "🩷 Pink",
    finalGuide: "🎯 Final",
    diceReady: "The match can begin!",
    faceShotOnTarget: "Shot on goal!",
    faceInterceptedPass: "Pass intercepted!",
    faceCross: "CORNER / CROSS",
    facePass: "Pass",
    faceWide: "Ball goes wide",
    faceScissorKick: "Free kick from the edge",
    faceOverTheBar: "Over the crossbar",
    faceBallIntercepted: "Ball intercepted",
    faceBicycleKick: "Bicycle kick",
    faceHeader: "Header",
    faceBlocked: "Blocked!",
    faceGoal: "GOAL!",
    faceOut: "WIDE!",
    faceWoodwork: "POST/CROSSBAR",
    facePenalty: "PENALTY",
    faceSaved: "Saved!",
    facePenaltySaved: "SAVED/BLOCKED",
    facePenaltyWide: "WIDE",
    disclosureSaves: "Management",
    disclosureConfiguration: "Configuration",
    disclosureFriendly: "Match",
    disclosureTournament: "Tournament",
    disclosureManager: "Career",
    disclosureEvents: "Match commentary log",
    disclosureMatchStats: "Match statistics",
    disclosureField: "Field",
    disclosureRules: "Rules",
    rulesPanelGuideHeading: "Game panels",
    rulesPanelConfigurationTitle: "Configuration",
    rulesPanelConfigurationDescription: "Set the interface language and Rolls per team. With Random enabled, the game chooses the number of rolls per team from 1 to the value entered.",
    rulesPanelMatchTitle: "Match",
    rulesPanelMatchDescription: "Choose both teams, prepare a friendly match and start a new game using the selected settings.",
    rulesPanelTournamentTitle: "Tournament",
    rulesPanelTournamentDescription: "Choose the clubs for a home-and-away championship. Play the next fixture, browse previous and next matchdays, and check results and standings. If your Manager club participates, play its fixture first; the other fixtures on that matchday are simulated after it finishes.",
    rulesPanelCareerTitle: "Career",
    rulesPanelCareerDescription: "Optionally manage one club, select its lineup and use the squad controls. Friendlies with that club and its championship matches can contribute to its history and player statistics. Manager uses the regular match rules; it is not a transfer market or a financial simulation.",
    rulesPanelFieldTitle: "Field",
    rulesPanelFieldDescription: "Follow match events and statistics on the field. Cards, injuries and other optional extraordinary events appear as they happen. When a substitution is offered, choose an eligible player in the same role.",
    rulesPanelManagementTitle: "Management",
    rulesPanelManagementDescription: "Save all exports the current configuration, history, tournament, Manager career and any in-progress single-player match. The button enables after a meaningful change and returns to disabled after a successful save. Load a global save to restore that progress; AUTO stays off and online room credentials are not transferred.",
    rulesHeading: "How to play?",
    rules1: "A shot or corner / cross on the team die continues to the pink die. A pass stays with the same team; an interception ends the attack.",
    rules2: "A free kick from the edge, a bicycle kick or a header on the pink die continues to the red result die. A ball out, over the bar or intercepted ends the attack.",
    rules3: "The final die can score a GOAL or end the attack without a goal. If PENALTY appears, roll the dedicated green penalty die to determine the outcome of the spot kick.",
    rules4: "A goal or a missed, saved, blocked or woodwork result ends the attack. The other team takes the next turn, even after a goal.",
    rules5: "Score more goals than the other team in the allotted turns. The scoreboard tracks both halves. A friendly or championship match may end in a draw.",
    rulesPanelAutoTitle: "AUTO and online play",
    rulesPanelAutoDescription: "In single-player, configure which teams roll automatically and at what pace; use Stop to return to manual rolls. In multiplayer, use the online controls for the room and your seat. The server decides the match state, and online AUTO is not the configurable single-player AUTO.",
    footer: "© 2026 GiadaWare · BoardLands — Dado Goal! When football is a matter of dice. ⚽🎲",
    language: "Language",
    competition: "Competition",
    subtitle: "Four dice. Two teams. One goal: GOAL!",
    settings: "Match settings",
    team: "Team {number}",
    color: "Color",
    secondColor: "Second color",
    handsPerTeam: "Rolls",
    randomHands: "Random",
    newGame: "New match",
    cancelMatch: "Cancel match",
    scoreboard: "Scoreboard",
    pitch: "Playing field",
    currentDie: "Current die",
    diceSequence: "Dice sequence",
    teamDie: "Team die",
    pinkDie: "Pink die",
    finalDie: "Final die",
    penaltyDie: "Bottle-green penalty die",
    roll: "Roll the die!",
    rolling: "Rolling...",
    rollPhase: "Roll: {phase}",
    matchFinished: "Match finished",
    matchTurn: "{name}'s turn",
    finalWhistle: "Final whistle!",
    handsProgress: "{done} / {total} rolls",
    firstHalf: "1st HALF · {time}",
    secondHalf: "2nd HALF · {time}",
    finalClock: "FULL TIME · {time}",
    commentary: "Commentary",
    commentaryReady: "Commentary ready for kick-off.",
    commentaryDisabled: "Commentary disabled.",
    statistics: "Match statistics",
    playerStatistics: "LIVE statistics",
    playerStatisticsShow: "Show",
    playerStatisticsHide: "Hide",
    managerPlayerStatistics: "Player statistics",
    managerStatPlayer: "Player",
    managerStatAppearances: "P",
    managerStatMinutes: "Min",
    managerStatStarts: "S",
    managerStatBenchUnused: "BEN",
    managerStatNotSelected: "NS",
    managerStatGoals: "G",
    managerStatAssists: "Assist",
    managerStatPenalties: "Pen",
    managerStatYellow: "YC",
    managerStatRed: "RC",
    managerStatSubbedOn: "On",
    managerStatSubbedOnTooltip: "Substituted on",
    managerStatSubbedOff: "Off",
    managerStatSubbedOffTooltip: "Substituted off",
    managerStatInjuryOff: "Inj",
    managerStatInjuryOffTooltip: "Substituted off due to injury",
    playerStatisticsEmpty: "No individual events yet.",
    player: "Player",
    yellowCards: "Yellow",
    redCards: "Red",
    subbedOn: "On",
    subbedOff: "Off",
    metric: "Metric",
    goals: "Goals",
    shots: "Shots on target",
    corners: "Corners",
    freeKicks: "Free kicks from the edge",
    wide: "Shots wide",
    blocked: "Blocked shots",
    possession: "Possession",
    passes: "Passes",
    saves: "Saves",
    woodwork: "Posts/crossbars",
    penalties: "Penalties",
    invalidHands: "Choose 1 to 1000 rolls per team.",
    sameTeamConflict: "The referee cannot start a match between the same team.",
    mixedTeamConflict: "The referee cannot start the match: choose two catalogue teams or two local teams.",
    kitColorConflict: "The referee cannot start the match: the teams share a kit colour.",
    kickoff: "Kick-off!",
    kickoffTurn: "Kick-off! {name} starts.",
    setupPrompt: "Configure the teams and start a new match.",
    goalBy: "⚽ GOAL by {name}!",
    handEnded: "{name}'s hand is over.",
    rollAgain: "Roll the same die again!",
    actionContinues: "The action continues!",
    draw: "Draw! {a}–{b}.",
    winner: "{name} wins! {a}–{b}.",
    cancelConfirm: "Cancel the match in progress?",
    matchCancelled: "Match cancelled."
  }),
  it: Object.freeze({
    playerPositionGoalkeeper: "Portiere",
    playerPositionDefender: "Difensore",
    playerPositionMidfielder: "Centrocampista",
    playerPositionAttacker: "Attaccante",
    eventBoardHeading: "📋 Cronaca della partita",
    eventBoardEmpty: "Nessun evento registrato.",
    eventGoal: "⚽ GOAL! · n° {number}",
    eventPenalty: "🥅 RIGORE · {number} · {outcome}",
    goalScorerCall: "Ha segnato il numero {number}!",
    eventYellow: "🟨 Ammonito il n° {number}{reason}",
    eventRed: "🟥 Espulso il n° {number}{reason}",
    eventSubstitution: "🔄 Esce {out}, entra {in}{reason}",
    mpTitle: "Dado Goal! — Partita online",
    mpSubtitle: "Multiplayer online: due giocatori, una partita condivisa in tempo reale.",
    mpAuthHeading: "Accesso",
    mpLogin: "Inizia a giocare",
    mpLogout: "Esci",
    mpAuthPrompt: "Premi «Inizia a giocare», poi crea una partita o inserisci un invito.",
    mpAuthSuccess: "Accesso effettuato.",
    mpAuthEnded: "Sessione terminata.",
    mpCreateHeading: "Crea una partita",
    competition: "Competizione",
    mpTeam1: "Squadra 1",
    mpTeam2: "Squadra 2",
    mpCreate: "Crea partita",
    mpRemember: "Ricorda questa postazione",
    mpRememberNote: "Usa questa opzione soltanto su un dispositivo personale. Le credenziali salvate possono essere accessibili a chi usa lo stesso browser.",
    mpInviteHeading: "Invita un amico",
    mpInviteNote: "Condividi con l’avversario il codice invito della partita.",
    mpInviteCode: "Codice invito",
    mpCopyInvite: "Copia codice invito",
    mpCopied: "✓ Copiato!",
    mpJoin: "Entra nella partita",
    mpMatchHeading: "Partita",
    mpNoMatch: "Nessuna partita attiva.",
    mpScore: "Risultato: {home} – {away}",
    mpHands: "Lanci: {home} – {away} / {total}",
    mpTurn: "Giocatore {player} — {detail}",
    mpYourTurn: "tocca a te",
    mpWaitTurn: "attendi l'avversario",
    mpFinalWhistle: "Fischio finale!",
    mpDie: "Dado: {die}",
    mpLastRoll: "Ultimo lancio: {face}",
    mpPlayerFace: "Giocatore {player}: {face}",
    mpPlayerOne: "Giocatore 1",
    mpPlayerTwo: "Giocatore 2",
    mpEventsHeading: "Eventi della partita",
    mpStatsHeading: "Statistiche della partita",
    mpClockUnavailable: "CRONOMETRO · —",
    mpClockHalf: "{half}° TEMPO · {time}",
    mpClockFinal: "FISCHIO FINALE · {time}",
    mpStatGoals: "Gol",
    mpStatShots: "Tiri in porta",
    mpStatCorners: "Calci d’angolo",
    mpStatFreeKicks: "Punizioni dal limite",
    mpStatWide: "Tiri fuori",
    mpStatBlocked: "Tiri respinti",
    mpStatPossession: "Possesso palla",
    mpStatPasses: "Passaggi",
    mpStatSaves: "Parate",
    mpStatWoodwork: "Pali/traverse",
    mpStatPenalties: "Rigori",
    mpTeamDie: "Dado squadra",
    mpPinkDie: "Dado rosa",
    mpFinalDie: "Dado finale",
    mpRoll: "Lancia il dado",
    mpRefresh: "Aggiorna stato",
    mpLeave: "Esci",
    mpProject: "Un progetto GiadaWare · BoardLands",
    mpCompleted: "Partita conclusa.",
    mpWaiting: "Partita creata: in attesa dell'amico.",
    mpActive: "Partita attiva — lancio {number}.",
    mpServerError: "Errore server: {code} ({status})",
    mpUnknownError: "Errore sconosciuto",
    mpInvalidInvite: "Codice invito non valido.",
    mpLoginUnavailable: "Accesso non disponibile. Riprova più tardi.",
    mpLogoutFailed: "Impossibile terminare la sessione.",
    mpInvalidHands: "Numero di lanci non valido",
    mpStateUnavailable: "Stato della partita non disponibile.",
    mpCopyFailed: "Impossibile copiare: seleziona il codice e copialo manualmente.",
    mpLeft: "Postazione dimenticata e sessione locale abbandonata.",
    title: "Dado Goal — Gioca gratis",
    description: "Dado Goal: il gioco calcistico originale di Giancarlo Cicellyn Comneno.",
    multiplayerLink: "Apri Dado Goal Multiplayer in una nuova scheda",
    pinkGuide: "🩷 Rosa",
    finalGuide: "🎯 Finale",
    diceReady: "La partita può iniziare!",
    faceShotOnTarget: "Tiro in porta!",
    faceInterceptedPass: "Passaggio intercettato!",
    faceCross: "CALCIO D’ANGOLO / CROSS",
    facePass: "Passaggio",
    faceWide: "Palla sul fondo",
    faceScissorKick: "PUNIZIONE DAL LIMITE",
    faceOverTheBar: "Palla alta sulla traversa",
    faceBallIntercepted: "Palla intercettata",
    faceBicycleKick: "Rovesciata",
    faceHeader: "Colpo di testa",
    faceBlocked: "Respinto!",
    faceGoal: "GOAL!",
    faceOut: "FUORI!",
    faceWoodwork: "PALO/TRAVERSA",
    facePenalty: "RIGORE",
    faceSaved: "Parato!",
    facePenaltySaved: "PARATO/RESPINTO",
    facePenaltyWide: "FUORI",
    disclosureSaves: "Gestione",
    disclosureConfiguration: "Configurazione",
    disclosureFriendly: "Partita",
    disclosureTournament: "Torneo",
    disclosureManager: "Carriera",
    disclosureEvents: "Cronaca della partita",
    disclosureMatchStats: "Statistiche partita",
    disclosureField: "Campo",
    disclosureRules: "Regole",
    rulesPanelGuideHeading: "I pannelli di gioco",
    rulesPanelConfigurationTitle: "Configurazione",
    rulesPanelConfigurationDescription: "Imposta la lingua dell'interfaccia e il numero di Lanci per squadra. Con Casuali attivo, il gioco sceglie il numero di lanci per squadra da 1 al valore inserito.",
    rulesPanelMatchTitle: "Partita",
    rulesPanelMatchDescription: "Scegli le due squadre, prepara una partita amichevole e avvia una nuova sfida con le impostazioni selezionate.",
    rulesPanelTournamentTitle: "Torneo",
    rulesPanelTournamentDescription: "Scegli le squadre del campionato con andata e ritorno. Gioca la prossima partita, sfoglia le giornate precedenti e successive e consulta risultati e classifica. Se partecipa la tua squadra Manager, gioca prima il suo incontro: gli altri della stessa giornata vengono simulati dopo che termina.",
    rulesPanelCareerTitle: "Carriera",
    rulesPanelCareerDescription: "Puoi guidare una sola squadra, scegliere la formazione e usare i controlli della rosa. Le amichevoli con quella squadra e le sue partite di campionato possono contribuire allo storico e alle statistiche dei calciatori. La carriera Manager usa le normali regole della partita: non è una simulazione di mercato o finanziaria.",
    rulesPanelFieldTitle: "Campo",
    rulesPanelFieldDescription: "Segui gli eventi e le statistiche in Campo. Cartellini, infortuni e altri eventi straordinari opzionali compaiono quando accadono. Quando è proposta una sostituzione, scegli un giocatore idoneo dello stesso ruolo.",
    rulesPanelManagementTitle: "Gestione",
    rulesPanelManagementDescription: "Salva tutto esporta configurazione, storico, torneo, carriera Manager e l’eventuale partita single-player in corso. Il pulsante si abilita dopo una modifica effettiva e torna disabilitato dopo un salvataggio riuscito. Carica un salvataggio globale per ripristinare i progressi: AUTO resta spento e le credenziali della stanza online non vengono trasferite.",
    rulesHeading: "Come si gioca?",
    rules1: "Un tiro in porta o un calcio d’angolo / cross sul dado squadra porta al dado rosa. Con Passaggio la stessa squadra rilancia; un intercetto termina l’azione.",
    rules2: "Una punizione dal limite, una rovesciata o un colpo di testa sul dado rosa porta al dado rosso dell’esito. Palla sul fondo, alta sulla traversa o intercettata termina l’azione.",
    rules3: "Il dado finale può segnare GOAL oppure concludere l'azione senza goal. Se esce RIGORE, si lancia il dado verde dedicato, che determina l'esito del tiro dal dischetto.",
    rules4: "Un goal, un tiro fuori, una parata, una respinta o un palo/traversa termina l’azione. Il turno passa all’altra squadra, anche dopo un goal.",
    rules5: "Segna più goal dell’altra squadra nei turni previsti. Il tabellone mostra entrambi i tempi. In amichevole o in campionato è possibile pareggiare.",
    rulesPanelAutoTitle: "AUTO e gioco online",
    rulesPanelAutoDescription: "In single-player configura quali squadre lanciano in automatico e a quale ritmo; con Stop torni ai lanci manuali. In multiplayer usa i controlli online della stanza e del tuo posto. Lo stato della partita è deciso dal server e AUTO online non è l’AUTO configurabile del single-player.",
    footer: "© 2026 GiadaWare · BoardLands — Dado Goal! Quando il calcio è una questione di dadi. ⚽🎲",
    language: "Lingua",
    competition: "Campionato",
    subtitle: "Quattro dadi. Due squadre. Un solo obiettivo: GOAL!",
    settings: "Impostazioni partita",
    team: "Squadra {number}",
    color: "Colore",
    secondColor: "Secondo colore",
    handsPerTeam: "Lanci",
    randomHands: "Casuali",
    newGame: "Nuova partita",
    cancelMatch: "Annulla l'incontro",
    scoreboard: "Tabellone",
    pitch: "Campo di gioco",
    currentDie: "Dado corrente",
    diceSequence: "Sequenza dei dadi",
    teamDie: "Dado squadra",
    pinkDie: "Dado rosa",
    finalDie: "Dado finale",
    penaltyDie: "Dado rigore verde bottiglia",
    roll: "Lancia il dado!",
    rolling: "Lancio in corso...",
    rollPhase: "Lancia: {phase}",
    matchFinished: "Partita conclusa",
    matchTurn: "Tocca a {name}",
    finalWhistle: "Fischio finale!",
    handsProgress: "{done} / {total} lanci",
    firstHalf: "1° TEMPO · {time}",
    secondHalf: "2° TEMPO · {time}",
    finalClock: "FISCHIO FINALE · {time}",
    commentary: "Telecronaca",
    commentaryReady: "Telecronaca pronta per il calcio d’inizio.",
    commentaryDisabled: "Telecronaca disattivata.",
    statistics: "Statistiche della partita",
    playerStatistics: "Statistiche LIVE",
    playerStatisticsShow: "Mostra",
    playerStatisticsHide: "Nascondi",
    managerPlayerStatistics: "Statistiche giocatori",
    managerStatPlayer: "Giocatore",
    managerStatAppearances: "P",
    managerStatMinutes: "Min",
    managerStatStarts: "T",
    managerStatBenchUnused: "PAN",
    managerStatNotSelected: "NC",
    managerStatGoals: "G",
    managerStatAssists: "Assist",
    managerStatPenalties: "Rig",
    managerStatYellow: "Gia",
    managerStatRed: "Ros",
    managerStatSubbedOn: "Ent",
    managerStatSubbedOnTooltip: "Entrato in campo",
    managerStatSubbedOff: "Usc",
    managerStatSubbedOffTooltip: "Uscito dal campo",
    managerStatInjuryOff: "Inf",
    managerStatInjuryOffTooltip: "Uscito per infortunio",
    playerStatisticsEmpty: "Nessun evento individuale.",
    player: "Giocatore",
    yellowCards: "Gialli",
    redCards: "Rossi",
    subbedOn: "Entrato",
    subbedOff: "Uscito",
    metric: "Voce",
    goals: "Gol",
    shots: "Tiri in porta",
    corners: "Calci d’angolo",
    freeKicks: "Punizioni dal limite",
    wide: "Tiri fuori",
    blocked: "Tiri respinti",
    possession: "Possesso palla",
    passes: "Passaggi",
    saves: "Parate",
    woodwork: "Pali/traverse",
    penalties: "Rigori",
    invalidHands: "Scegli da 1 a 1000 lanci per squadra.",
    sameTeamConflict: "L'arbitro non può dare il calcio d'inizio: non è possibile giocare contro la stessa squadra.",
    mixedTeamConflict: "L'arbitro non può dare il calcio d'inizio: scegli due squadre del catalogo oppure due squadre locali.",
    kitColorConflict: "L'arbitro non può dare il calcio d'inizio: le squadre condividono un colore della divisa.",
    kickoff: "Calcio d'inizio!",
    kickoffTurn: "Calcio d'inizio! Tocca a {name}.",
    setupPrompt: "Configura le squadre e avvia una nuova partita.",
    goalBy: "⚽ GOAL di {name}!",
    handEnded: "Fine mano di {name}.",
    rollAgain: "Si rilancia lo stesso dado!",
    actionContinues: "L'azione continua!",
    draw: "Pareggio! {a} a {b}.",
    winner: "Vince {name}! {a} a {b}.",
    cancelConfirm: "L'arbitro decide di annullare l'incontro in corso?",
    matchCancelled: "Incontro annullato."
  })
});

let locale = "it";

export function getLocale() {
  return locale;
}

export function setLocale(value) {
  locale = supportedLocales.includes(value) ? value : "en";
}

export function translate(key) {
  return messages[locale][key] ?? messages.en[key] ?? key;
}

export function formatMessage(key, values = {}) {
  return translate(key).replace(/\{([a-z][a-zA-Z]*)\}/g,
    (match, name) => Object.hasOwn(values, name)
      ? String(values[name])
      : match
  );
}


/** Update static labels without touching the match state. */
const bindings = Object.freeze([
  ['label[for="language"] > span', "language"],
  ["header > p:last-child", "subtitle"],
  [".stat-header > strong:nth-child(2)", "metric"],
  ['[data-i18n="color"]', "color"],
  ['[data-i18n="handsPerTeam"]', "handsPerTeam"],
  ["#guide-pink", "pinkGuide"],
  ["#guide-result", "finalGuide"],
  ["#rules-heading", "rulesHeading"],
  ["#rules-panel-guide-heading", "rulesPanelGuideHeading"],
  ["#rules-panel-configuration-title", "rulesPanelConfigurationTitle"],
  ["#rules-panel-configuration-description", "rulesPanelConfigurationDescription"],
  ["#rules-panel-match-title", "rulesPanelMatchTitle"],
  ["#rules-panel-match-description", "rulesPanelMatchDescription"],
  ["#rules-panel-tournament-title", "rulesPanelTournamentTitle"],
  ["#rules-panel-tournament-description", "rulesPanelTournamentDescription"],
  ["#rules-panel-career-title", "rulesPanelCareerTitle"],
  ["#rules-panel-career-description", "rulesPanelCareerDescription"],
  ["#rules-panel-field-title", "rulesPanelFieldTitle"],
  ["#rules-panel-field-description", "rulesPanelFieldDescription"],
  ["#rules-panel-management-title", "rulesPanelManagementTitle"],
  ["#rules-panel-management-description", "rulesPanelManagementDescription"],
  ["#rules-panel-auto-title", "rulesPanelAutoTitle"],
  ["#rules-panel-auto-description", "rulesPanelAutoDescription"],
  ...[1, 2, 3, 4, 5].map(index => [
    `#rules-step-${index}`, `rules${index}`
  ]),
  ["main.shell > footer", "footer"]
]);

export function applyLocale() {
  document.documentElement.lang = locale;
  document.title = translate("title");

  for (const element of document.querySelectorAll("[data-i18n-panel]")) {
    const key = element.getAttribute("data-i18n-panel");
    const translationKey =
      `disclosure${key[0].toUpperCase()}${key.slice(1)}`;
    element.textContent = translate(translationKey);
  }

  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", translate("description"));

  for (const element of document.querySelectorAll("[data-i18n-team]")) {
    element.textContent = formatMessage("team", {
      number: Number(element.dataset.i18nTeam)
    });
  }

  const multiplayer = document.querySelector(".multiplayer-button");
  if (multiplayer) {
    multiplayer.setAttribute("aria-label", translate("multiplayerLink"));
  }

  for (const [selector, key] of bindings) {
    const elements = document.querySelectorAll(selector);
    if (!elements.length) throw new Error(`Missing i18n target: ${selector}`);
    for (const element of elements) element.textContent = translate(key);
  }

  for (const element of document.querySelectorAll('[data-i18n="randomHands"]')) {
    element.textContent = translate("randomHands");
  }

  for (const [selector, key] of [
    [".settings", "settings"],
    ['section.panel:has(> .scoreboard)', "scoreboard"],
    [".play", "pitch"],
    ["#die", "currentDie"],
    [".dice-guide", "diceSequence"],
    [".match-commentary", "commentary"]
  ]) {
    const element = document.querySelector(selector);
    if (!element) throw new Error(`Missing i18n target: ${selector}`);
    element.setAttribute("aria-label", translate(key));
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


export function applyMultiplayerLocale() {
  document.documentElement.lang = locale;
  document.title = translate("mpTitle");

  const elements = document.querySelectorAll("[data-i18n]");
  if (!elements.length) throw new Error("Missing multiplayer i18n targets");

  for (const element of elements) {
    element.textContent = translate(element.dataset.i18n);
  }
}

export function initializeMultiplayerLocale(onChange) {
  const selector = document.getElementById("language");
  if (!selector) throw new Error("Missing multiplayer language selector");

  selector.value = locale;
  applyMultiplayerLocale();

  selector.addEventListener("change", () => {
    setLocale(selector.value);
    applyMultiplayerLocale();
    onChange();
  });
}
