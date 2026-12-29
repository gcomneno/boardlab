# HYPERDOMINO — Ricostruzione

[English](RECONSTRUCTION.md) | [Italiano](RECONSTRUCTION.it.md)

Stato: DESIGN_APPROVED.

## Obiettivo

Raggiungere una configurazione obiettivo esatta entro un budget di mosse.

## Sessione

- Configurazione iniziale.
- Configurazione obiettivo.
- Sottoinsieme consentito degli operatori R, F, S, T.
- Budget di mosse.
- Configurazione corrente e mosse consumate.
- Stato della sessione.

## Condizioni terminali

WIN: la configurazione corrente coincide con l'obiettivo.
LOSS: budget esaurito senza raggiungere l'obiettivo.

Valutare la vittoria prima dell'esaurimento del budget.
Rifiutare ulteriori mosse nelle sessioni terminali.

## Generazione dei livelli

Partire da una configurazione obiettivo e applicare
una sequenza di mosse effettive e reversibili.

La sequenza inversa fornisce una testimonianza di risolvibilità
e un limite superiore alla lunghezza della soluzione ottimale.

Rifiutare le sfide banali.
Registrare il seed del generatore e il sottoinsieme degli operatori.
Verificare la testimonianza rispetto alle effettive regole del gioco.
La lunghezza della sequenza di rimescolamento non certifica l'ottimalità.

## Progressione della difficoltà

Progressione candidata:

- Tutorial: R.
- Principiante: R, F.
- Intermedio: R, F, S.
- Avanzato: R, F, S, T.
- Esperto: sfide di ottimizzazione.
- Maestro: sfide con ottimalità certificata.

Le etichette di difficoltà richiedono qualificazione.

## Risolutore

Ricerca del cammino minimo sul grafo delle configurazioni.
Utilizzare BFS e BFS bidirezionale come riferimenti iniziali.
A*, IDA* ed euristiche più potenti seguiranno in M004.
