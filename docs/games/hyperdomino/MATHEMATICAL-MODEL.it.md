# HYPERDOMINO — Modello matematico

[English](MATHEMATICAL-MODEL.md) | [Italiano](MATHEMATICAL-MODEL.it.md)

## Spazio degli stati

X appartiene a {0,1}^(8 x 8).

Rappresentazione canonica: otto byte ordinati.
Lo spazio degli stati senza vincoli contiene 2^64 stati.

Le celle formano un cammino lineare con sette archi di adiacenza.
I livelli di profondità formano un ciclo di otto posizioni.

## Universo conservativo

Operatori: R, F, S, T.

Invariante: peso di Hamming globale w(X).

### T01 — Raggiungibilità conservativa

Due configurazioni sono reciprocamente raggiungibili se e solo
se i loro pesi di Hamming globali coincidono.

Dimostrazione:
Le rotazioni locali consentono di portare alla stessa profondità
posizioni arbitrarie in celle adiacenti.
Applicare T e ripristinare le rotazioni.
Questo realizza trasposizioni tra posizioni arbitrarie
in celle adiacenti.

Il grafo risultante delle trasposizioni di posizioni è connesso.
Le trasposizioni associate agli archi di un grafo connesso
generano il gruppo simmetrico completo sui suoi vertici.

Pertanto ogni permutazione delle 64 posizioni è realizzabile.
Viceversa, tutti gli operatori conservativi
preservano il peso di Hamming.

Cardinalità dell'orbita al peso w: binomial(64,w).

Al peso 32:
1832624140942590534 configurazioni.

## Universo esteso

Operatori: R, F, S, T, C.

Invariante: parità del peso di Hamming globale.

### T02 — Raggiungibilità estesa

Due configurazioni sono reciprocamente raggiungibili se e solo
se i loro pesi di Hamming hanno la stessa parità.

Dimostrazione:
T01 fornisce permutazioni arbitrarie delle posizioni.
Coniugare C mediante queste permutazioni consente di complementare
qualsiasi sottoinsieme di otto posizioni.

Due di questi sottoinsiemi che condividono sette posizioni
producono una trasformazione composta che inverte esattamente due posizioni.

Le inversioni a coppie generano ogni differenza di peso pari.
Viceversa, tutti gli operatori preservano la parità globale.

Ogni orbita di parità contiene 2^63 configurazioni:
9223372036854775808.

## Stato della qualificazione

T01 e T02: ANALYTICALLY_DERIVED.

I risultati assumono l'alfabeto completo degli operatori
dell'universo corrispondente, senza budget di mosse.

La qualificazione implementativa rimane in sospeso.
Sottoinsiemi ridotti di operatori richiedono
un'analisi separata della raggiungibilità.

I riferimenti alla ricerca storica non vengono
riqualificati indipendentemente da queste derivazioni.
