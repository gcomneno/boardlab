# HYPERDOMINO — Progettazione del gioco

[English](GAME-DESIGN.md) | [Italiano](GAME-DESIGN.it.md)

## Stato

DESIGN_APPROVED — implementazione non avviata.

## Identità del prodotto

Gioco di riconfigurazione binaria globale per giocatore singolo,
deterministico e a informazione completa.

Otto celle fisiche contengono ciascuna otto livelli binari
di profondità, formando un unico sistema interagente di 64 bit.

## Ricostruzione

Raggiungere una configurazione obiettivo esatta entro un budget di mosse.
Famiglie di operatori disponibili: R, F, S, T.

## Simmetria

Raggiungere una qualsiasi configurazione che soddisfi un predicato
matematico di simmetria assegnato entro un budget di mosse.
Famiglie di operatori disponibili: R, F, S, T.

## Esplorazione

Scoprire classi strutturali, proprietà matematiche
e combinazioni catalogate entro un budget di mosse.
Famiglie di operatori disponibili: R, F, S, T, C.

Lo stato di gioco comprende lo storico delle scoperte.

Scientific Sandbox è una variante non competitiva
dell'Esplorazione, senza budget né punteggio.

## Regole comuni

- Ogni trasformazione effettiva costa una mossa.
- Le trasformazioni prive di effetto sono illegali.
- Le sessioni terminali rifiutano ulteriori mosse.
- Nessuna casualità durante il gioco.
- L'annullamento delle mosse è disponibile nelle sessioni di allenamento.
- Le sfide generate richiedono risolvibilità verificata.
- Le dichiarazioni di ottimalità richiedono certificazione esplicita.

## Esperienza utente

Utilizzare una plancia e un'interfaccia degli operatori comuni.
Fornire obiettivi e feedback specifici per modalità.
Mantenere leggibili tutte le 64 posizioni.
Non affidarsi esclusivamente al colore.
Supportare l'anteprima delle mosse ove praticabile.
Supportare l'internazionalizzazione e l'analisi guidata.

## Perimetro del prodotto

MVP 0.1: Ricostruzione.
MVP 0.2: Ricostruzione e Simmetria.
Release 1.0: tutte e tre le modalità e Scientific Sandbox.

Desktop, Android, antisimmetria, database avanzati di pattern
e atlante Quality-Diversity completo sono estensioni differite
o non bloccanti.
