# HYPERDOMINO — Roadmap implementativa

[English](IMPLEMENTATION-ROADMAP.md) | [Italiano](IMPLEMENTATION-ROADMAP.it.md)

Stato: DESIGN_APPROVED.

## Architettura

HYPERDOMINO è un gioco nativo di BoardLands.

Python fornisce l'implementazione di riferimento.
JavaScript fornisce l'implementazione Web primaria.

Riutilizzare i contratti esistenti di BoardLands:

- Game.
- Match.
- Outcome.
- Strategy, ove applicabile.

Mantenere invariato il motore generico, salvo che un requisito
dimostrato giustifichi un'estensione approvata separatamente.

Utilizzare Tre Sigilli come riferimento per l'interazione Web,
la localizzazione e l'analisi guidata.

Valutare i componenti puzzle e CSP esistenti soltanto
quando i loro contratti corrispondono ai requisiti effettivi.

Utilizzare Arca di Darwin come riferimento futuro
per il packaging desktop.

L'integrazione Android e Kotlin è differita.

## Confini dei componenti

1. Nucleo matematico.
2. Motore delle regole.
3. Generatore dei livelli.
4. Risolutore.
5. Valutatore della difficoltà.
6. Sessione di gioco.
7. Livello di presentazione e interazione.

Le regole e la semantica matematica devono rimanere
indipendenti dal rendering e dalle strategie di risoluzione.

## Registro delle missioni

### M001 — Fondamenti e specifica

Stato: COMPLETED.

Deliverable:

- Modello matematico.
- Contratto degli operatori.
- Specifiche delle tre modalità di gioco.
- Modelli del risolutore e della difficoltà.
- Patrimonio scientifico e piano di ricerca.
- Piani di implementazione e qualificazione.

Gate: SPECIFICATION_FREEZE_GATE.

### M002 — Implementazione del nucleo matematico

Implementare:

- Rappresentazione immutabile delle configurazioni.
- Serializzazione canonica.
- Sei tipi di operatori parametrizzati.
- Validazione degli operatori e filtraggio delle mosse effettive.
- Invarianti del peso di Hamming e della parità.
- Generazione deterministica dei successori.

Qualificare mediante test unitari ed EXP001.

Gate: CORE_QUALIFICATION_GATE.

### M003 — Motore di Ricostruzione

Implementare:

- Integrazione con Game di BoardLands.
- Sessioni di Ricostruzione e condizioni terminali.
- Alfabeti ristretti degli operatori.
- Generazione reversibile dei livelli.
- Testimonianze verificate di risolvibilità.
- Riferimenti BFS e BFS bidirezionale.
- Semantica dell'allenamento e dell'annullamento delle mosse.

Produrre una prima vertical slice Web giocabile
di Ricostruzione con le verifiche di parità applicabili.

Gate: RECONSTRUCTION_QUALIFICATION_GATE.

### M004 — Risolutore e difficoltà

Implementare e qualificare:

- A* e IDA*.
- Euristiche ammissibili applicabili.
- Limiti della ricerca e certificati dei risultati.
- Profili di difficoltà.
- Benchmark riproducibili.

Esperimenti: EXP002-EXP005.

I database avanzati di pattern sono subordinati
alla dimostrazione di un beneficio.

Gate: SOLVER_DIFFICULTY_QUALIFICATION_GATE.

### M005 — Motore di Simmetria

Implementare:

- Trasformazioni geometriche.
- Sette obiettivi iniziali di simmetria.
- Verifiche di compatibilità del peso.
- Generazione di sfide risolvibili.
- Ricerca verso un insieme obiettivo.
- Feedback specifico per la Simmetria.

Gate: SYMMETRY_QUALIFICATION_GATE.

### M006 — Motore di Esplorazione

Implementare:

- Alfabeto esteso degli operatori.
- Sessioni dipendenti dallo storico.
- Canonicalizzazione strutturale.
- Catalogo delle scoperte.
- Descrittori strutturali qualificati.
- Contabilizzazione delle ricompense.
- Scientific Sandbox.

Esperimenti: EXP007-EXP012.

Congelare il punteggio competitivo e la semantica delle
ricompense dello stato iniziale prima del rilascio competitivo.

L'integrazione avanzata di Quality-Diversity è facoltativa.

Gate: EXPLORATION_QUALIFICATION_GATE.

### M007 — Integrazione Web

Consolidare:

- Parità matematica e delle regole in JavaScript.
- Interazione comune con la plancia.
- Tutte e tre le modalità di gioco.
- Localizzazione.
- Controlli e feedback accessibili.
- Analisi guidata.
- Integrazione dei worker del risolutore ove giustificata.

Non rinviare la giocabilità Web iniziale fino a M007.
Le vertical slice precedenti richiedono proprie verifiche di parità.

Gate: WEB_INTEGRATION_GATE.

### M008 — Qualificazione del prodotto

Completare:

- Test di regressione.
- Qualificazione della parità tra linguaggi.
- Playtesting umano.
- Verifica dell'accessibilità.
- Documentazione utente.
- Consolidamento delle evidenze scientifiche.
- Preparazione del rilascio.

Esperimento: EXP006.

Gate: PRODUCT_RELEASE_GATE.

## Traguardi di rilascio

MVP 0.1:
Ricostruzione giocabile con livelli verificati.

MVP 0.2:
Ricostruzione e Simmetria giocabili.

Release 1.0:
Tutte e tre le modalità, catalogo delle scoperte qualificato
e Scientific Sandbox.

Ogni rilascio richiede i gate di qualificazione applicabili,
indipendentemente dalla numerazione delle missioni.

## Estensioni differite

- Packaging desktop.
- Integrazione Android e Kotlin.
- Antisimmetria.
- Database avanzati di pattern.
- Atlante completo delle scoperte strutturali.
- Integrazione avanzata di Quality-Diversity.

Le estensioni differite non devono bloccare
un prodotto minimo utilizzabile correttamente qualificato.

## Controllo delle modifiche

Le modifiche alla specifica successive a M001 richiedono
documentazione esplicita e valutazione dell'impatto.

Non alterare silenziosamente la semantica matematica approvata.

Le operazioni di commit, push e rilascio rimangono
soggette al workflow applicabile del repository.
