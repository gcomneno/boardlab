# Tre Sigilli — Pacchetto di pubblicazione itch.io

[English](tre-sigilli-classic-publication.md) | [Italiano](tre-sigilli-classic-publication.it.md)

- Missione: TS-M003-F.
- Issue di riferimento: #167.
- Stato editoriale: PREPARED.
- Stato della pubblicazione: PUBLISHED.
- Data di pubblicazione: 2026-12-26.

## Evidenze verificate della release

- Gioco pubblico: https://gcomneno.itch.io/tre-sigilli
- ID progetto itch.io: 5228248.
- Sorgente runtime: `334224a3799af3bd8139a5c7ec8e95e72c40d7fb`.
- Baseline editoriale: `71b5c17d011c0a07794a1c5ae945c7580b51a085`.
- Archivio: `tre-sigilli-classic-334224a.zip`.
- SHA256: `fad62a435e07f19b1b824d5e3fd2064281bc83541afb08c2f09589cd8627b99e`.
- Parita archivio/runtime: 12/12 file.
- Evidenze scientifiche congelate: 75/75.
- Accettazione browser: 7/7.
- Pubblicazione: autorizzata esplicitamente dal proprietario.
- Giocabilita pubblica e accesso anonimo: PASS confermato dall'operatore.
- Descrizione bilingue e devlog della release: pubblicati.
- Verifica screenshot promozionali: pendente.
- Archivio della distribuzione precedente: recuperato e verificato.
- Confronto differenziale esterno: non completato.
- Peer review umana indipendente: non effettuata.
- La issue #167 rimane aperta.

Il pacchetto editoriale seguente viene conservato come
riferimento approvato prima della pubblicazione.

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

## Riferimenti scientifici

- [BoardLab](https://github.com/gcomneno/boardlab)
- [Nota scientifica — English](tre-sigilli-classic.md)
- [Nota scientifica — Italiano](tre-sigilli-classic.it.md)
- [Protocollo di verifica differenziale](tre-sigilli-classic-differential.md)
- [Qualificazione congelata](../../research/tre-sigilli/classic-oracle/qualification.md)

## Controlli di pubblicazione

Le descrizioni precedenti sono proposte editoriali.

Prima di pubblicare su itch.io:

- Completare la revisione editoriale umana.
- Verificare che i documenti scientifici siano accessibili pubblicamente.
- Aggiornare le indicazioni sulla disponibilità e inserire collegamenti pubblici verificati.
- Verificare la build effettiva del gioco e le funzionalità pubblicizzate.
- Ottenere un'autorizzazione separata alla pubblicazione.
- Verificare la pagina pubblicata e la build giocabile.

Non viene dichiarata alcuna peer review.
Non viene dichiarato alcun confronto differenziale esterno completato.
Nessuna scacchiera sperimentale viene presentata come strategicamente qualificata.
Non viene pubblicizzato alcun avversario digitale perfetto.
