# HYPERDOMINO

[English](README.md) | [Italiano](README.it.md)

Gioco di riconfigurazione binaria globale.

- Ecosistema: BoardLands.
- Missione: HYPERDOMINO-M001.
- Versione della specifica: 0.1.
- Piattaforma primaria: Web.
- Implementazione di riferimento: Python.
- Implementazione Web: JavaScript.
- Stato dell'implementazione: IMPLEMENTED.
- Qualificazione del prodotto: PASS_WITH_LIMITATIONS.
- Stato della pubblicazione: PENDING.
- Congelamento della specifica: FROZEN.

## Modalità di gioco

1. Ricostruzione.
2. Simmetria.
3. Esplorazione.

## Documentazione canonica

- GAME-DESIGN.it.md
- MATHEMATICAL-MODEL.it.md
- OPERATOR-CONTRACT.it.md
- RECONSTRUCTION.it.md
- SYMMETRY.it.md
- EXPLORATION.it.md
- SOLVER-MODEL.it.md
- DIFFICULTY-MODEL.it.md
- SCIENTIFIC-RESEARCH-PLAN.it.md
- SCIENTIFIC-HERITAGE.it.md
- IMPLEMENTATION-ROADMAP.it.md
- QUALIFICATION-PLAN.it.md

## Principio fondante

Non puoi semplicemente cambiare ciò che vedi.
Devi riconfigurare ciò che possiedi.

Il patrimonio scientifico deve essere preservato,
compresi i risultati sperimentali negativi e inconcludenti.

## Stato attuale del prodotto

La candidata al rilascio Web comprende tutte e tre le
modalità di gioco, 25 livelli verificati e un laboratorio libero.

La visualizzazione Domino permanente raggruppa 64 bit
indipendenti in 32 tessere grafiche. La visualizzazione numerica
non è più disponibile. La rappresentazione matematica sottostante
rimane invariata.

Seleziona una metà della tessera, quindi applica un operatore
disponibile. R ruota una colonna, F ne inverte la profondità,
S scambia colonne adiacenti, T scambia bit adiacenti alla
profondità selezionata e C complementa una colonna nelle modalità estese.

Premi DOMINO! per confermare esplicitamente l'obiettivo.
Una conferma errata non consuma mosse.
Se il budget è esaurito, conferma il tabellone oppure annulla.
Una vittoria confermata conclude il tentativo.

Il punteggio di efficienza viene assegnato soltanto dopo
una vittoria confermata. È la parte intera inferiore di 1000
moltiplicato per il budget residuo più uno, diviso per il budget
originario più uno più il numero di mosse annullate.

L'annullamento ripristina il budget delle mosse ma riduce
il punteggio finale. Il riavvio azzera il tentativo e i contatori.
L'Esplorazione conserva la contabilità scientifica separata
delle scoperte. Il laboratorio libero non assegna punteggi
di efficienza.

La qualificazione automatizzata del browser è stata superata
per tutti i 25 livelli, comprese conferma esplicita, punteggio,
annullamento e riavvio. Navigazione da tastiera, touch simulato
e controlli responsive sono stati superati.
L'accettazione umana è stata dichiarata PASS.

La calibrazione della difficoltà umana rimane incompleta.
Il punteggio competitivo non è qualificato.
I risultati scientifici negativi precedenti rimangono validi.

## Registro di congelamento della specifica

- Versione congelata: 0.1.
- Timestamp del congelamento: 2026-12-29T05:33:43+00:00.
- Documenti canonici: 13/13.
- Registro delle missioni: 8/8.
- Registro degli esperimenti: 12/12.
- HYPERDOMINO-M001: COMPLETED.
- Qualificazione della specifica: PASS.
- Implementazione matematica: NOT_STARTED.
- Qualificazione sperimentale: NOT_STARTED.
- Ricerca storica: NOT_REQUALIFIED.
- Prossima missione: HYPERDOMINO-M002.

Questo congelamento stabilisce la baseline progettuale approvata.
Non certifica funzionalità non implementate,
tecniche di ricerca candidate o punteggi competitivi.
