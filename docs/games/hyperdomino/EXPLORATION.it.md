# HYPERDOMINO — Esplorazione

[English](EXPLORATION.md) | [Italiano](EXPLORATION.it.md)

Stato: DESIGN_APPROVED.
Le tecniche scientifiche e il sistema di punteggio rimangono candidati.

## Obiettivo

Scoprire proprietà matematiche e classi strutturali
entro un budget finito di mosse.

Operatori disponibili: R, F, S, T, C.
La parità del peso di Hamming globale è invariante.

## Stato della sessione

- Configurazione corrente.
- Budget di mosse residuo.
- Classi strutturali visitate.
- Proprietà scoperte.
- Combinazioni premiate e scoperte speciali.
- Punteggio cumulativo.

La sessione dipende dallo storico.

## Equivalenza strutturale

Gruppo candidato K = D4 x C2, di ordine 16.

D4 agisce geometricamente sulla matrice quadrata.
C2 agisce mediante complementazione binaria globale.

Il rappresentante canonico è la configurazione serializzata
minima sull'intera orbita.

Non si assume che questa equivalenza preservi le adiacenze
o le distanze del grafo delle mosse. L'utilizzo del grafo
quoziente nel risolutore richiede qualificazione matematica separata.

## Descrittori strutturali candidati

D01: Popolazione.
D02: Distribuzione della popolazione delle celle.
D03: Diversità orbitale locale.
D04: Predicati di simmetria globale.
D05: Componenti connesse.
D06: Periodicità verticale.
D07: Frontiera tra posizioni attive e inattive.
D08: Cardinalità dello stabilizzatore.

La connettività utilizza l'adiacenza lineare delle celle
e la profondità ciclica.

I descrittori non devono necessariamente essere invarianti rispetto a K.
I descrittori dipendenti dall'orientamento non devono essere
memorizzati in cache esclusivamente per classe canonica senza qualificazione.

## Catalogo iniziale delle scoperte candidate

- Uniformità: popolazione uguale in ogni cella.
- Periodicità: una cella non costante di periodo 2 o 4.
- Riflessione: simmetria globale verticale oppure orizzontale.
- Concentrazione: almeno una cella completamente attiva.
- Scacchiera: byte adiacenti 0xAA e 0x55.
- Frammentazione: almeno una cella di peso uno.

Questi sono predicati semplificati del prototipo.
La frammentazione non è ancora una metrica di connettività globale.

## Punteggio candidato

Nuovo stato esatto: 0.
Nuova classe strutturale: 1.
Nuova proprietà: 10.
Nuova combinazione catalogata: 25.
Nuova scoperta speciale certificata: 50.

Ogni ricompensa può essere acquisita una sola volta per missione.

I pesi e gli incentivi alla novità richiedono qualificazione
rispetto alle baseline di cammino aleatorio e strategia guidata.

La politica di ricompensa dello stato iniziale e le soglie
di completamento competitivo devono essere congelate prima del rilascio.

## Risolutore

Massimizzare il valore cumulativo delle scoperte entro il budget.

Algoritmi candidati:

- Random Walk.
- Greedy Novelty.
- Beam Search.
- Monte Carlo Tree Search.
- Quality-Diversity / MAP-Elites.
- Ricerca esaustiva su geometrie ridotte.

Lo stato completo della ricerca comprende lo storico delle scoperte.

## Qualificazione delle missioni

Qualsiasi obiettivo obbligatorio di completamento del catalogo
richiede una testimonianza verificata che copra tutte le scoperte
richieste entro il budget assegnato.

Una missione di massimizzazione del punteggio non deve dichiarare
l'ottimalità senza un certificato appropriato.

## Scientific Sandbox

Variante non competitiva dell'Esplorazione.
Nessun budget di mosse e nessun punteggio.
Sperimentazione libera con tutte e cinque le famiglie di operatori.

## Ricerca differita

L'atlante completo delle scoperte strutturali e i metodi
avanzati di Quality-Diversity sono estensioni non bloccanti.
