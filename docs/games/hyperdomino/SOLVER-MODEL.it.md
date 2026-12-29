# HYPERDOMINO — Modello del risolutore

[English](SOLVER-MODEL.md) | [Italiano](SOLVER-MODEL.it.md)

Stato: DESIGN_APPROVED.
Implementazione e qualificazione sperimentale in sospeso.

## Modello del grafo

Grafo implicito non orientato delle configurazioni.
Ogni trasformazione legale effettiva ha costo unitario.
Ogni trasformazione possiede un'inversa.

Ramificazione parametrizzata massima:

- Alfabeto conservativo: 87.
- Alfabeto esteso: 95.

Il numero effettivo di successori distinti dipende dallo stato
e dal sottoinsieme degli operatori disponibili.

Non materializzare mai l'intero spazio degli stati a 64 bit.

## Obiettivi di ottimizzazione

Ricostruzione:
Minimizzare la distanza da un obiettivo esatto.

Simmetria:
Minimizzare la distanza da qualsiasi stato che soddisfi l'obiettivo.

Esplorazione:
Massimizzare la ricompensa cumulativa delle scoperte entro il budget.
Lo stato della ricerca comprende lo storico delle scoperte.

## Portafoglio dei risolutori

| Algoritmo | Ruolo |
|---|---|
| BFS | Riferimento esatto su istanze trattabili |
| BFS bidirezionale | Ricerca esatta con obiettivo singolo |
| A* | Ricerca euristica del cammino minimo |
| IDA* | Ricerca del cammino minimo attenta al consumo di memoria |
| Beam Search | Ricerca approssimata e suggerimenti |
| Inversione del rimescolamento | Limite superiore verificato della soluzione |

Gli algoritmi esatti richiedono terminazione corretta,
gestione dei duplicati e contratti euristici applicabili.

La ricerca bidirezionale richiede una condizione di
terminazione corretta delle frontiere. L'inizializzazione
dell'insieme obiettivo di Simmetria può essere proibitivamente costosa.

## Euristiche per la Ricostruzione

### H01 — Limite inferiore di Hamming

H01(X,Y) = ceil(Hamming(X,Y) / 16).

Una mossa conservativa modifica al massimo 16 posizioni.
Il limite è ammissibile con costi unitari delle mosse.

### H02 — Limite basato sulla popolazione delle colonne

Proiettare ogni stato sulle popolazioni delle otto celle.

R e F preservano il vettore delle popolazioni.
S scambia popolazioni adiacenti.
T trasferisce un'unità tra popolazioni adiacenti.

Astrazione candidata:
Calcolare le distanze minime nel grafo proiettato.

Limite elementare:
ceil(L1(population(X), population(Y)) / 16).

### H03 — Limite basato sulla struttura orbitale

Classificare i singoli byte rispetto al gruppo diedrale
locale D8, di ordine 16.

R e F preservano le classi orbitali locali.
S preserva il loro multinsieme.
T può modificare due classi orbitali locali.

Limite elementare:
ceil(L1(orbit_histogram(X), orbit_histogram(Y)) / 4).

Non includere automaticamente la complementazione
nella relazione di equivalenza locale conservativa.

### H04 — Database di pattern

Astrazioni candidate:

- Popolazioni delle celle.
- Classi orbitali locali.
- Posizioni binarie selezionate.
- Distribuzioni strutturali aggregate.

Ogni transizione concreta deve proiettarsi su una transizione
o un cammino il cui costo astratto non superi il suo costo.

I costi di memoria e costruzione richiedono benchmark.

### H05 — Euristica composita

Combinare i limiti ammissibili qualificati mediante il massimo.

Le combinazioni additive richiedono una dimostrazione separata,
come un valido argomento di partizionamento dei costi.

## Euristiche per la Simmetria

### H06 — Limite basato sulle violazioni di simmetria

Per una simmetria assegnata sigma:

V(X) = Hamming(X, sigma(X)).
H06(X) = ceil(V(X) / 32).

Una mossa conservativa modifica al massimo 16 posizioni.
La misura delle violazioni varia al massimo di 32.

### H07 — Limite basato sul difetto orbitale

Per ogni orbita di posizioni O, sia w_O la sua popolazione.

D(X) = sum(min(w_O, |O| - w_O)).
H07(X) = ceil(D(X) / 16).

Rafforzamento candidato:
Richiedere la conservazione del peso di Hamming globale
nel calcolo della configurazione invariante più vicina.

## Risolutore per l'Esplorazione

Ottimizzazione della ricompensa dipendente dallo storico,
con budget finito.

Strategie candidate:

- Random Walk.
- Greedy Novelty.
- Beam Search.
- Monte Carlo Tree Search.
- Quality-Diversity.
- Ricerca esaustiva su istanze ridotte.

L'equivalenza strutturale non deve essere utilizzata per
unificare stati di ricerca senza dimostrare la conservazione
delle transizioni, degli obiettivi e dello storico delle ricompense.

## Contratto dei risultati del risolutore

Riportare:

- Esito della ricerca e motivo della terminazione.
- Testimonianza verificata della soluzione, quando disponibile.
- Limiti inferiori e superiori, quando disponibili.
- Stato della certificazione di ottimalità.
- Sforzo di ricerca e consumo di risorse.

Distinguere l'assenza dimostrata di soluzioni
dall'esaurimento del budget, dal timeout o dai limiti di risorse.

Una ricerca limitata dalle risorse che non restituisce
soluzioni non dimostra l'impossibilità matematica.

I suggerimenti devono indicare se sono certificati,
euristici o derivati da una testimonianza nota.

## Architettura

Mantenere i risolutori indipendenti dalla UI e dal Rules Engine.
Utilizzare le transizioni legali attraverso il contratto delle regole.
Riutilizzare Strategy di BoardLands ove applicabile.

## Qualificazione

H01-H07 richiedono validazione a livello implementativo.
Le euristiche astratte richiedono verifica di ammissibilità.
EXP001-EXP005 costituiscono il percorso principale di qualificazione.
Le strategie di Esplorazione sono qualificate in EXP007-EXP012.
