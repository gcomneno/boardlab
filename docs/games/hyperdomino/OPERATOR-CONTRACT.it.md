# HYPERDOMINO — Contratto degli operatori

[English](OPERATOR-CONTRACT.md) | [Italiano](OPERATOR-CONTRACT.it.md)

## Rappresentazione

Stato: otto byte ordinati, ciascuno nell'intervallo 0..255.

Indici delle celle: 0..7.
Indici di profondità: 0..7.

La profondità 0 corrisponde al bit più significativo.
La profondità 7 corrisponde al bit meno significativo.

Serializzazione canonica: otto byte nell'ordine delle celle.
Rappresentazione testuale: sedici cifre esadecimali.

## Operatori

| Operatore | Parametri | Azione | Inverso | Costo |
|---|---|---|---|---|
| R_UP | cell | Rotazione ciclica del byte a sinistra | R_DOWN | 1 |
| R_DOWN | cell | Rotazione ciclica del byte a destra | R_UP | 1 |
| F | cell | Inversione dell'ordine degli otto bit | F | 1 |
| S | left_cell | Scambio di byte adiacenti | S | 1 |
| T | left_cell, depth | Scambio di bit alla stessa profondità | T | 1 |
| C | cell | XOR del byte con 255 | C | 1 |

Per S e T, left_cell deve appartenere a 0..6.
Non esiste adiacenza tra le celle 7 e 0.

## Conteggi delle azioni parametrizzate

R_UP: 8.
R_DOWN: 8.
F: 8.
S: 7.
T: 56.
C: 8.

Universo conservativo: 87 azioni.
Universo esteso: 95 azioni.

Questi sono limiti superiori prima di escludere le azioni
prive di effetto e deduplicare gli stati successori.

I precedenti conteggi progettuali di 95 e 103 rispettivamente
sono superati da questa correzione.

## Contratto delle mosse legali

Rifiutare operatori non validi, parametri non validi,
operatori non disponibili nella modalità corrente,
trasformazioni prive di effetto e mosse in sessioni terminali.

Restituire un successore indipendente e immutabile.
Non modificare mai lo stato di ingresso.

Azioni legali distinte possono produrre successori identici.
Gli algoritmi di ricerca possono deduplicare questi successori
senza modificare le regole del gioco.

## Invarianti

R, F, S, T preservano il peso di Hamming globale.
R, F, S, T, C preservano la parità del peso di Hamming globale.
Tutti gli operatori sono reversibili.
