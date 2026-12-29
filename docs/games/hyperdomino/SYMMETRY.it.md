# HYPERDOMINO — Simmetria

[English](SYMMETRY.md) | [Italiano](SYMMETRY.it.md)

Stato: DESIGN_APPROVED.

## Obiettivo

Raggiungere una qualsiasi configurazione che soddisfi
un predicato di simmetria assegnato entro un budget di mosse.

Operatori disponibili: R, F, S, T.

## Coordinate

x: indice della cella, 0..7.
z: indice di profondità, 0..7.

## Trasformazioni geometriche

Riflessione verticale: (x,z) -> (x,7-z).
Riflessione orizzontale: (x,z) -> (7-x,z).
Simmetria centrale: (x,z) -> (7-x,7-z).
Simmetria diagonale: (x,z) -> (z,x).
Rotazione di un quarto di giro: (x,z) -> (7-z,x).

La doppia riflessione richiede entrambi i predicati di riflessione.
D4 completo richiede l'invarianza rispetto al gruppo
completo delle simmetrie geometriche del quadrato.

Queste trasformazioni definiscono predicati obiettivo,
non ulteriori operatori giocabili.

## Insieme obiettivo

Fix(H) contiene le configurazioni invarianti rispetto
a ogni trasformazione del gruppo H assegnato.

WIN: la configurazione corrente appartiene a Fix(H).
LOSS: budget esaurito senza soddisfare l'obiettivo.

Valutare la vittoria prima dell'esaurimento del budget.

## Raggiungibilità

Ogni orbita di posizioni deve avere un valore binario costante.
Di conseguenza, i pesi ottenibili sono le somme di sottoinsiemi
delle cardinalità delle orbite di posizioni.

Con l'alfabeto conservativo completo, la compatibilità
del peso garantisce la raggiungibilità senza limiti di mosse.
Non garantisce la raggiungibilità entro un budget assegnato.

## Conteggi combinatori esatti

Il numero di configurazioni fisse al peso w è
il coefficiente di t^w in:

    product over position orbits O of (1 + t^|O|)

I conteggi seguenti sostituiscono le precedenti stime progettuali.

| Simmetria | Vincolo sul peso | Configurazioni al peso 32 |
|---|---|---:|
| Riflessione verticale | Pari | 601080390 |
| Riflessione orizzontale | Pari | 601080390 |
| Simmetria centrale | Pari | 601080390 |
| Doppia riflessione | Multiplo di 4 | 12870 |
| Simmetria diagonale | Qualsiasi | 4965766470 |
| Rotazione di un quarto di giro | Multiplo di 4 | 12870 |
| D4 completo | Multiplo di 4 | 150 |

## Generazione

Costruire un obiettivo simmetrico compatibile.
Applicare mosse di rimescolamento effettive e reversibili.
Rifiutare gli obiettivi già soddisfatti inizialmente.
Conservare e verificare la testimonianza inversa.

## Risolutore

Minimizzare la distanza dall'insieme obiettivo, non da una
singola configurazione simmetrica arbitraria.

Utilizzare le violazioni di simmetria e i difetti orbitali
come informazioni euristiche candidate.

## Difficoltà

Qualificare sperimentalmente la progressione proposta.
La complessità geometrica non determina la difficoltà di gioco.

## Estensione differita

Antisimmetria: sigma(X) equals complement(X).
Richiede cicli di posizioni di lunghezza pari e peso 32.
Non fa parte dell'implementazione iniziale.
