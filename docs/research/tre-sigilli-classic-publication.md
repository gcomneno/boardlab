# Tre Sigilli — itch.io publication package

[English](tre-sigilli-classic-publication.md) | [Italiano](tre-sigilli-classic-publication.it.md)

- Mission: TS-M003-F.
- Tracking issue: #167.
- Editorial status: PREPARED.
- Publication status: PUBLISHED.
- Publication date: 2026-12-26.

## Verified release evidence

- Public game: https://gcomneno.itch.io/tre-sigilli
- itch.io project ID: 5228248.
- Runtime source: `334224a3799af3bd8139a5c7ec8e95e72c40d7fb`.
- Editorial baseline: `71b5c17d011c0a07794a1c5ae945c7580b51a085`.
- Archive: `tre-sigilli-classic-334224a.zip`.
- SHA256: `fad62a435e07f19b1b824d5e3fd2064281bc83541afb08c2f09589cd8627b99e`.
- Runtime archive parity: 12/12 files.
- Frozen scientific evidence: 75/75.
- Browser acceptance: 7/7.
- Publication: explicitly authorized by the owner.
- Public gameplay and anonymous access: operator-confirmed PASS.
- Bilingual description and release devlog: published.
- Promotional screenshot review: pending.
- Previous distribution archive: recovered and integrity-checked.
- External differential comparison: not completed.
- Independent human peer review: not performed.
- Issue #167 remains open.

The editorial package below is retained as the approved
pre-publication reference.

## English

### Tagline

Victory is built, not rolled.

### Game description

Three seals each. Sixteen squares. Eighteen turns at most.

Tre Sigilli is an original abstract strategy game in which
every placement and every movement can reshape the battlefield.

Place your seals, extend your influence and control more territory
than your opponent. There are no dice or random events in the rules.

Play against a friend, challenge the computer, or experiment with
different artificial intelligence algorithms.

### A game with a scientific foundation

Can the first player force a victory?

For Classic 4×4, exhaustive computational analysis gives a precise
answer: no. Both players can guarantee a draw through optimal play,
and all sixteen opening moves preserve that outcome.

That does not make every decision equally good.
After the opening, your choices can change the attainable result.

BoardLab independently verified the initial findings reported by
Ahmad (`agent-3025`), examining more than two million structural game states
and twelve million legal transitions.

The research implementation and reproduction instructions
are publicly available through the BoardLab open-source project:

https://github.com/gcomneno/boardlab/blob/main/docs/research/tre-sigilli-classic.md

External position-by-position comparison has not yet been completed.
The results have not undergone independent human peer review.

These results apply only to Classic 4×4.
They do not establish equal human winning chances.
The larger boards remain experimental.

### Features

- Classic 4×4 board.
- Experimental 5×5 and 6×6 boards.
- Local two-player mode.
- Computer opponent and computer-versus-computer mode.
- Random, Minimax, Alpha-Beta and Monte Carlo Tree Search.
- Guided play and explanations of suggested moves.
- English and Italian.
- Free browser game, no account required.

## Italiano

### Slogan

La vittoria si costruisce, non si sorteggia.

### Descrizione del gioco

Tre sigilli a testa. Sedici caselle. Al massimo diciotto turni.

Tre Sigilli è un gioco di strategia astratta originale,
nel quale ogni piazzamento e ogni spostamento possono
ridisegnare il campo di gioco.

Posiziona i tuoi sigilli, estendi la tua influenza e conquista
più territorio del tuo avversario. Le regole non prevedono
dadi o eventi casuali.

Sfida un amico, affronta il computer oppure sperimenta
diversi algoritmi di intelligenza artificiale.

### Un gioco con una base scientifica

Chi comincia può garantirsi la vittoria?

Per il Classico 4×4, l'analisi computazionale esaustiva
fornisce una risposta precisa: no. Entrambi i giocatori
possono garantirsi il pareggio giocando in maniera ottimale
e tutte le sedici aperture preservano tale esito.

Questo non significa che tutte le decisioni siano equivalenti.
Dopo l'apertura, le tue scelte possono cambiare l'esito ottenibile.

BoardLab ha verificato indipendentemente i risultati iniziali
di Ahmad (`agent-3025`), esaminando oltre due milioni di stati strutturali
del gioco e dodici milioni di transizioni legali.

L'implementazione di ricerca e le istruzioni per riprodurre
i risultati sono pubblicamente disponibili attraverso il progetto
open source BoardLab:

https://github.com/gcomneno/boardlab/blob/main/docs/research/tre-sigilli-classic.it.md

Il confronto esterno posizione per posizione non è ancora completato.
I risultati non sono stati sottoposti a revisione scientifica
umana indipendente.

Questi risultati riguardano soltanto il Classico 4×4.
Non dimostrano uguali probabilità di vittoria fra esseri umani.
Le scacchiere più grandi rimangono sperimentali.

### Caratteristiche

- Scacchiera classica 4×4.
- Scacchiere sperimentali 5×5 e 6×6.
- Modalità locale per due giocatori.
- Computer avversario e computer contro computer.
- Random, Minimax, Alpha-Beta e Monte Carlo Tree Search.
- Gioco guidato e spiegazioni delle mosse suggerite.
- Italiano e inglese.
- Gioco gratuito nel browser, senza registrazione.

## Scientific references

- [BoardLab](https://github.com/gcomneno/boardlab)
- [Scientific note — English](tre-sigilli-classic.md)
- [Nota scientifica — Italiano](tre-sigilli-classic.it.md)
- [Differential verification protocol](tre-sigilli-classic-differential.md)
- [Frozen qualification](../../research/tre-sigilli/classic-oracle/qualification.md)

## Publication controls

The descriptions above are editorial candidates.

Before publishing on itch.io:

- Complete human editorial review.
- Verify that the scientific documents are publicly accessible.
- Update the availability wording and insert verified public links.
- Verify the actual game build and its advertised features.
- Obtain separate publication authorization.
- Verify the published page and playable build.

No peer-review claim is made.
No completed external differential comparison is claimed.
No experimental board is presented as strategically qualified.
No perfect computer opponent is advertised.
