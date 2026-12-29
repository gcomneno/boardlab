# HYPERDOMINO — Modello della difficoltà

[English](DIFFICULTY-MODEL.md) | [Italiano](DIFFICULTY-MODEL.it.md)

Stato: DESIGN_APPROVED.
Calibrazione numerica in sospeso.

## Principio

La lunghezza della soluzione ottimale e la difficoltà
percepita dalle persone sono quantità distinte.

La lunghezza del rimescolamento non certifica l'ottimalità.
Lo sforzo computazionale della ricerca non è una misura
diretta dello sforzo cognitivo umano.

## Profilo della difficoltà

| Metrica | Significato |
|---|---|
| OPT | Lunghezza minima certificata della soluzione |
| SEARCH | Sforzo computazionale della ricerca |
| BRANCH | Ramificazione dei successori distinti |
| DECEPTION | Mosse apparentemente promettenti ma fuorvianti |
| DIVERSITY | Diversità delle famiglie di operatori nelle soluzioni |

SEARCH dipende dal risolutore, dall'euristica, dalla
configurazione e dalla politica delle risorse.
Registrare questi elementi insieme alle misurazioni.

DECEPTION e DIVERSITY richiedono definizioni operative
delle metriche prima del confronto quantitativo.

Nessun punteggio aggregato di difficoltà è attualmente approvato.
I pesi richiedono calibrazione empirica.

## Qualificazione dei livelli

Registrare indipendentemente le seguenti evidenze:

GENERATED:
Provenienza e parametri del generatore registrati.

SOLVABLE:
Una testimonianza della soluzione è stata verificata.

BOUNDED:
Esistono limiti inferiori e superiori validi
per la lunghezza della soluzione.

OPTIMAL_CERTIFIED:
La lunghezza minima della soluzione è stata stabilita.

PLAYTESTED:
Sono state raccolte evidenze di gioco umano.

PLAYTESTED è indipendente dalla qualificazione matematica.

Per l'Esplorazione, utilizzare limiti e certificati delle
ricompense specifici per l'obiettivo anziché dichiarazioni
relative al cammino minimo.

## Progressione candidata

Tutorial:
Operatori limitati e obiettivi guidati.

Principiante:
Piccole sfide verificate.

Intermedio:
Molteplici trasformazioni interagenti.

Avanzato:
Alfabeto completo degli operatori specifici della modalità.

Esperto:
Ottimizzazione con budget vincolati.

Maestro:
Sfide con ottimalità certificata.

La progressione specifica per modalità è definita
nella relativa specifica della modalità di gioco.

Le etichette di difficoltà rimangono provvisorie
fino alla qualificazione.

## Metriche dei benchmark

- Distanza ottimale o limiti certificati.
- Stati espansi.
- Successori generati.
- Stati duplicati.
- Ramificazione effettiva.
- Tempo di esecuzione.
- Picco di memoria.
- Precisione delle euristiche rispetto alla distanza esatta.
- Composizione degli operatori della soluzione.

Registrare seed, fixture, configurazione del risolutore,
ambiente di esecuzione e limiti delle risorse dei benchmark.

## Playtesting umano

Osservazioni candidate:

- Tasso di completamento.
- Tempo di completamento.
- Mosse consumate.
- Mosse eccedenti l'ottimo certificato.
- Utilizzo dei suggerimenti.
- Frequenza dei riavvii.
- Difficoltà soggettiva.

Non dedurre la difficoltà umana esclusivamente
dallo sforzo del risolutore.

## Qualificazione

EXP005: generazione e difficoltà computazionale.
EXP006: difficoltà computazionale rispetto a quella umana.
EXP010-EXP011: strategie di Esplorazione e punteggio.

Le soglie di difficoltà e la calibrazione del punteggio
rimangono non qualificate fino al supporto
di evidenze sperimentali.
