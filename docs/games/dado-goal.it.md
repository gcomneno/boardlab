# Dado Goal — Regole Extended e storiche

[English](dado-goal.md) | [Italiano](dado-goal.it.md)

## Giocare oggi a Dado Goal

**Extended è il regolamento attualmente giocabile.** Originale è il gioco
storico con i dadi fatti a mano descritto qui sotto, non una modalità
selezionabile. Amichevole, campionato e carriera Manager usano lo stesso
motore di partita Extended.

- **Imposta la durata della partita.** In Configurazione, imposta il numero
  di mani per squadra. **Casuali** sceglie un numero da 1 a quel valore;
  non attiva né disattiva gli eventi straordinari.
- **Gioca un turno.** Lancia il dado squadra. Un passaggio consente alla
  stessa squadra di rilanciare; un passaggio intercettato termina l’azione.
  Un tiro o un calcio d’angolo / cross porta al dado rosa. Una punizione dal
  limite, una rovesciata o un colpo di testa porta al dado rosso dell’esito;
  gli altri esiti del dado rosa terminano l’azione.
- **Segna.** Un goal incrementa il punteggio e termina l’azione, così come
  un tiro fuori, una parata, una respinta o un palo/traversa. Se sul dado
  rosso esce RIGORE, lancia una volta il dado verde e segna solo con un esito
  GOAL. Il turno passa quindi all’altra squadra. Il tabellone mostra i due
  tempi; terminati i turni previsti, vince chi ha più goal. In amichevole o
  in campionato è possibile pareggiare.
- **Segui il campo.** Il registro e le statistiche raccontano gli eventi,
  compresi cartellini e rigori. Gli eventi straordinari possono
  incidere sulla partita, per esempio con un infortunio. Quando viene
  proposta una sostituzione, il sostituto idoneo deve avere lo stesso ruolo.
- **Gioca un’amichevole o un campionato.** Scegli due squadre per
  l’amichevole. Per il campionato scegli le partecipanti: il gioco crea il
  calendario di andata e ritorno. Gioca il prossimo incontro, sfoglia le
  giornate e consulta risultati e classifica. Se partecipa la tua squadra
  Manager, gioca prima il suo incontro: gli altri della stessa giornata
  vengono simulati dopo che termina. I loro risultati confluiscono nello
  stesso storico del campionato. In Torneo, scegli **Coppa** per il tabellone
  a eliminazione e imposta la gara unica oppure l’andata e ritorno.
- **Guida una squadra.** Puoi associare la carriera Manager a una sola
  squadra. Hai a disposizione i controlli di rosa e formazione, lo storico e
  le statistiche cumulative dei calciatori. Le amichevoli con quella
  squadra e i suoi incontri di campionato possono contribuire allo storico.
  Non è un nuovo regolamento, un mercato o una simulazione finanziaria.
- **Salva e riprendi.** Da Gestione, **Salva tutto** esporta la
  configurazione, lo storico, il campionato, la carriera Manager e l’eventuale
  partita single-player in corso. Il pulsante torna disabilitato dopo un
  salvataggio riuscito se non ci sono modifiche successive. **Carica
  salvataggio** ripristina i progressi portabili; AUTO non riparte da solo
  e le credenziali della stanza multiplayer non fanno parte del file. In
  questo repository, la build `web/dado-goal` esporta anche la Coppa in corso
  e il suo archivio; la variante single-player Cloudflare non li esporta.
  Il recupero sullo stesso browser non sostituisce un backup portabile.
- **Usa AUTO o gioca online.** In single-player scegli le squadre
  automatiche e il ritmo; con **■ STOP** torni ai lanci manuali. In multiplayer
  ciascun posto usa i controlli della stanza e lo stato della partita è
  deciso dal server. AUTO online non usa la configurazione single-player.

Il [contratto Extended v1](dado-goal/extended-rules-v1.md) è un riferimento
tecnico in inglese. Apri **Regole** in gioco per arrivare a **Come si gioca?**
senza accedere a GitHub.

## Gioco storico: Originale

## Origine e paternità

Dado Goal è un gioco originale ideato da Giancarlo Cicellyn Comneno
durante la sua infanzia. L'autore ha conservato i dadi artigianali originali,
documentati fotograficamente.

Questa ricostruzione riporta regole confermate direttamente dall'autore.
La fotografia dei dadi originali non è ancora stata acquisita come materiale
del progetto; questa modifica non include fotografie.

## Identità e ambito

- Dado Goal Originale: ricostruzione fedele del gioco d'infanzia.
- Dado Goal Digitale: adattamento informatico delle regole originali.
- Dado Goal Evolution: nuove meccaniche e varianti dichiarate esplicitamente.

Le innovazioni successive non devono essere presentate come regole storiche
senza conferma dell'autore. Questo documento descrive le regole, non
un'implementazione giocabile.

## Componenti

Due giocatori utilizzano quattro dadi a sei facce. Ogni giocatore possiede
un dado squadra con i colori sociali scelti. Questi due dadi hanno identica
distribuzione delle facce. I giocatori condividono il dado rosa dello sviluppo
e il dado rosso/blu dell'esito.

## Dadi squadra

Ogni dado squadra presenta queste sei facce:

| Faccia | Quantità | Effetto |
|---|---:|---|
| Tiro in porta! | 2 | Lancio del dado rosa |
| Passaggio intercettato! | 2 | Fine mano |
| Cross! | 1 | Lancio del dado rosa |
| Passaggio | 1 | Lo stesso giocatore rilancia il proprio dado squadra |

Le scritte delle facce restano in italiano in entrambe le versioni.
Tiro in porta! e Cross! richiedono entrambi il dado rosa, senza saltarlo.

## Dado rosa dello sviluppo

Ogni risultato elencato occupa una faccia.

| Faccia | Effetto |
|---|---|
| Palla sul fondo | Fine mano |
| Mezza rovesciata | Lancio del dado finale |
| Palla alta sulla traversa | Fine mano |
| Palla intercettata | Fine mano |
| Rovesciata | Lancio del dado finale |
| Colpo di testa | Lancio del dado finale |

## Dado rosso/blu dell'esito

Ogni risultato elencato occupa una faccia.

| Faccia | Effetto |
|---|---|
| Respinto! | Fine mano senza goal |
| GOAL! | Un goal al giocatore di mano e fine mano |
| FUORI! | Fine mano senza goal |
| PALO/TRAVERSA | Fine mano senza goal |
| RIGORE | Lo stesso giocatore rilancia questo dado finale |
| Parato! | Fine mano senza goal |

RIGORE ripetuti comportano ulteriori lanci del dado finale.
Solo GOAL! incrementa il punteggio. Queste regole confermate non prevedono
ulteriori procedure per ribattute o rigori.

## Primo giocatore e alternanza

Storicamente il primo giocatore veniva scelto con il "tocco" napoletano:
i giocatori mostravano un numero di dita, le sommavano e contavano
per stabilire chi iniziasse. La convenzione esatta della conta non è
specificata qui.

Ogni fine mano passa il gioco all'avversario, anche dopo un goal.
Ogni nuova mano inizia dal dado squadra del giocatore interessato.
I rilanci per Passaggio e RIGORE restano nella stessa mano.

## Durata e risultato della partita

I giocatori concordano un numero intero positivo N di mani complete a testa.
Una mano conta anche quando termina prima del dado finale.
I singoli lanci e rilanci non costituiscono mani aggiuntive.

Quando entrambi hanno completato N mani, vince chi ha segnato più goal.
A parità di goal la partita termina in pareggio, senza spareggio.

## Punteggio attuale dei campionati

Il sistema attualmente approvato assegna tre punti per la vittoria,
uno per il pareggio e zero per la sconfitta. Questi punti di classifica
sono distinti dai goal segnati durante una partita.

Si tratta di una scelta attuale di configurazione; il suo utilizzo storico
nel gioco d'infanzia non è stato confermato. Calendari e criteri di spareggio
della classifica non sono definiti da questo documento.

## Confini dello sviluppo digitale

La posizione prevista per la versione browser è accanto a Tre Sigilli,
in `web/dado-goal`. Questo documento non crea tale implementazione.

Le regole originali non prevedono decisioni strategiche durante una mano.
Una simulazione casuale non deve essere presentata come IA strategica.
Le strategie BoardLands non devono essere incorporate automaticamente.
Tre Sigilli e gli altri giochi restano fuori da questa modifica.

Lo sviluppo futuro deve prevedere test riproducibili, preservare quantità
delle facce e transizioni confermate e distinguere le ipotesi del modello
matematico dai fatti storici. In particolare, lanci equi e indipendenti
sarebbero un'ipotesi del modello digitale, non una proprietà misurata
dei dadi artigianali.

## Dettagli di ricostruzione ancora aperti

- Acquisire la fotografia dei dadi originali come riferimento visivo.
- Confermare la conta esatta del tocco, se riprodotta digitalmente.
- Non dedurre l'utilizzo storico dell'attuale punteggio dei campionati.
- Conservare eventuali nuove regole ricordate come integrazioni confermate dall'autore.

### Smoke test browser di rilascio

Dado Goal dispone di una piccola suite smoke a livello browser per le
superfici critiche di rilascio single-player e multiplayer autoritativo.

Dalla radice del repository:

```bash
tests/dado-goal-browser/run-smoke.sh
```

La suite esercita la pagina single-player e un ambiente multiplayer locale
Worker + D1. Verifica il wiring browser critico, tra cui avvio partita,
campo/stemmi, host/join autoritativo, autorità del lancio, sincronizzazione
dello stato, statistiche e collegamento stabile al multiplayer. I test
deterministici di livello inferiore mantengono la copertura dettagliata
dell'identità negli eventi autoritativi e della non duplicazione del rigore
segnato.

Lo smoke browser è soltanto un guard automatico di rilascio. **Non sostituisce
il road test manuale/operativo obbligatorio di Dado Goal**, che resta un gate
necessario prima di ogni pubblicazione o release.

### Validazione della distribuzione pubblica

Dopo la pubblicazione o la modifica di una release di Dado Goal, della build
itch.io, dell'endpoint multiplayer o dei riferimenti nel profilo/showcase,
eseguire:

```bash
scripts/check-dado-goal-distribution.py
```

Il validator read-only usa
`docs/games/dado-goal/distribution-contract.json` come contratto canonico della
distribuzione e verifica riferimenti nel repository, stato e target delle
release GitHub, build browser itch.io, showcase pubblico inglese e italiano,
oltre all'entry point del Worker multiplayer stabile e agli asset client
necessari.

Per i soli controlli locali, senza richieste esterne:

```bash
scripts/check-dado-goal-distribution.py --offline
```

Un PASS completo conferma che gli entry point pubblici mantenuti di Dado Goal
sono coerenti con il contratto di distribuzione corrente. Questa validazione
post-pubblicazione integra, ma non sostituisce, il road test manuale/operativo
obbligatorio prima di ogni pubblicazione o release.
