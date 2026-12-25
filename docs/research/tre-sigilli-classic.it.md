# Tre Sigilli — Qualificazione scientifica del Classico 4×4

[English](tre-sigilli-classic.md) | [Italiano](tre-sigilli-classic.it.md)

> La vittoria si costruisce, non si sorteggia.

- **Data della ricerca:** 25 dicembre 2026
- **Campagna di ricerca:** TS-M002
- **Regolamento:** Classico v0.2
- **Stato:** Verificato computazionalmente; non sottoposto a peer review.

## Abstract

Tre Sigilli è un gioco strategico deterministico, a due
partecipanti e a informazione perfetta. L'analisi computazionale
esaustiva stabilisce che la posizione iniziale del Classico
4×4 ha come esito teorico il pareggio.

Tutti i sedici piazzamenti iniziali preservano tale esito
in condizioni di gioco ottimale.

## Attribuzione

Ad Ahmad viene riconosciuta la scoperta iniziale dei risultati
strategici riportati. BoardLab ha ricostruito e verificato
indipendentemente tali risultati mediante un solutore JavaScript
sviluppato separatamente, senza scaricare o eseguire il codice
sorgente di Ahmad.

La concordanza dei risultati aggregati riportati non costituisce
un confronto diretto, posizione per posizione, con il suo solutore.

## Ambito e metodo

L'analisi riguarda esclusivamente le regole canoniche del Classico:
scacchiera quattro per quattro, tre sigilli per partecipante,
sei turni di piazzamento e fino a dodici turni di manovra.

Il modello Python di riferimento è fissato al commit
`55c5a32293b991bfe9e314fa525833f6c99c5b40`.

Il solutore indipendente utilizza l'induzione all'indietro
esaustiva. L'utilità terminale vale +1 per una vittoria NORTH,
0 per un pareggio e -1 per una vittoria SOUTH.
L'utilità è distinta dal punteggio territoriale.
L'immobilizzazione non comporta automaticamente la sconfitta.

Il gioco casuale uniforme viene valutato mediante propagazione
delle probabilità, non mediante campionamento Monte Carlo.

## Risultati

| Misura | Risultato |
|---|---:|
| Valore minimax iniziale | 0 |
| Piazzamenti iniziali con valore 0 | 16/16 |
| Stati strutturalmente validi | 2.138.617 |
| Stati raggiungibili | 2.138.569 |
| Stati strutturali non raggiungibili | 48 |
| Transizioni legali verificate | 12.168.496 |
| Discrepanze con il modello canonico | 0 |

### Configurazioni al termine del piazzamento

Tutte le 160.160 configurazioni distinte al termine del
piazzamento sono raggiungibili. I loro esiti sotto
continuazione ottimale sono:

| Esito | Configurazioni |
|---|---:|
| Vittoria NORTH | 28.392 |
| Pareggio | 105.532 |
| Vittoria SOUTH | 26.236 |
| Totale | 160.160 |

### Gioco casuale uniforme

A partire dalla scacchiera vuota, ogni partecipante sceglie
indipendentemente e uniformemente fra le mosse legali
disponibili a ciascun turno.

| Esito | Probabilità |
|---|---:|
| Vittoria NORTH | 37,49876% |
| Pareggio | 25,10722% |
| Vittoria SOUTH | 37,39402% |

Le probabilità sono calcolate in aritmetica Float64 e
arrotondate qui a cinque cifre decimali in unità percentuali.

Il massimo errore osservato nella ricorrenza probabilistica
è stato 4,440892098500626e-16, inferiore alla tolleranza
di verifica di 1e-12.

## Interpretazione

Nessuno dei due partecipanti può imporre una vittoria dalla
posizione iniziale contro un avversario ottimale.
Entrambi possono garantirsi almeno il pareggio giocando
in maniera ottimale.

Tutti i piazzamenti iniziali preservano il pareggio teorico,
ma le decisioni successive possono modificare l'esito ottenibile.

Il gioco è quindi risolto rispetto agli esiti di vittoria,
pareggio e sconfitta nell'ambito del regolamento finito specificato.

## Limiti

- Le frequenze delle configurazioni non sono probabilità delle partite effettive.
- Uguali valori delle aperture non implicano uguale difficoltà strategica.
- Il pareggio teorico non dimostra uguali probabilità di vittoria fra esseri umani.
- Il gioco casuale non misura l'abilità umana o delle IA euristiche.
- Nessuna conclusione è stabilita per altre dimensioni o durate.
- La riproducibilità binaria è stata verificata nello stesso ambiente locale.
- Il confronto differenziale diretto con Ahmad rimane volontario e in sospeso.

## Riproducibilità

Il rapporto tecnico autorevole, l'implementazione, i metodi
di verifica e il manifest di integrità sono mantenuti nel
[laboratorio dell'oracolo Classico](../../research/tre-sigilli/classic-oracle/qualification.md).

L'oracolo riutilizzabile permette di interrogare gli esiti
esatti e identificare tutte le mosse che preservano il
migliore esito ottenibile.

L'oracolo è un artefatto di ricerca, non un'integrazione
dell'intelligenza artificiale in produzione.

## Conclusione

Tre Sigilli Classico presenta un pareggio teorico verificato
dalla posizione iniziale. Le sue decisioni strategiche possono
essere studiate mediante un oracolo esaustivo e riproducibile.

Questo costituisce una base scientifica per future modalità
sfida, avversari digitali graduabili ed esperimenti controllati
sulle dimensioni della scacchiera.
