# Tre Sigilli — profili misurabili dell'avversario

[English](difficulty.md) | [Italiano](difficulty.it.md)

Issue #169. Gli algoritmi già disponibili nello Strategy Lab e lo stato
indipendente dei worker restano utilizzabili. Questi profili si applicano
al computer/Terracotta; la strategia NORTH è selezionabile separatamente
nella modalità computer contro computer. Le modifiche si applicano con
Nuova partita. Modificare manualmente l'algoritmo o i parametri riporta
alla configurazione personalizzata.

## Profili

| Livello | Contratto comportamentale e computazionale |
|---|---|
| Esploratore | Mossa legale casuale uniforme, seed predefinito fisso 42. La sequenza seminata è locale all'avversario. |
| Tattico | Alpha-beta, profondità 1, valutazione territoriale immediata con priorità agli esiti terminali. |
| Strategico | Alpha-beta, profondità 4, stessa valutazione e ricerca limitata più ampia. |
| Perfetto Classico | Consultazione dell'esito ternario esatto, prima mossa legale in ordine per riga che preserva l'esito ottimale; nessuna profondità o seed. Solo Classico 4×4. |

Sono profili di configurazione misurati, non livelli garantiti di difficoltà
umana. Una profondità o un budget maggiore non migliorano necessariamente
ogni posizione. Le opzioni personalizzate Minimax, Alpha-beta, MCTS e
Casuale restano inalterate. L'opzione esatta è disponibile direttamente
anche nel selettore dell'algoritmo. Perfetto non è disponibile come
avversario sulle scacchiere sperimentali: scegliere un'altra strategia
o il Classico. Dati mancanti o corrotti producono un errore esplicito,
senza sostituzione con una strategia più debole.

## Evidenza della forza relativa

Lo screening riproducibile e limitato valuta 273 posizioni distinte da 16
storie legali deterministiche complete o terminate anticipatamente,
129 NORTH e 144 SOUTH di turno. Gli algoritmi esistenti sono stati valutati
prima di selezionare i profili. La misura riguarda l'esito minimax ternario,
non il territorio immediato, il margine territoriale grezzo o la previsione
dell'abilità umana.

| Profilo/configurazione | NORTH ottimali / 129 | SOUTH ottimali / 144 | Sconfitte evitabili / 273 | Latenza mossa p95 (ms) |
|---|---:|---:|---:|---:|
| Esploratore (seed 42) | 72 | 88 | 72 | 0,004 |
| Tattico (profondità 1) | 104 | 118 | 22 | 0,220 |
| Alpha-beta profondità 2 | 105 | 119 | 24 | 0,459 |
| Alpha-beta profondità 3 | 104 | 125 | 23 | 2,851 |
| Strategico (profondità 4) | 112 | 127 | 18 | 13,704 |
| Minimax profondità 2 | 105 | 118 | 25 | 0,862 |
| MCTS 40 simulazioni | 95 | 120 | 30 | 1,807 |
| Perfetto Classico | 129 | 144 | 0 | 0,027 |

Ottimale significa che il successore scelto preserva l'esito ottenibile
nell'oracolo normalizzato esatto. Sconfitta evitabile significa che era
ottenibile il pareggio o la vittoria, ma il successore scelto presenta
una sconfitta forzata. Nelle 193 posizioni con almeno un'alternativa
inferiore le scelte ottimali sono state 80, 142, 159 e 193 rispettivamente
per Esploratore, Tattico, Strategico e Perfetto. Gli altri stati includono
posizioni in cui ogni scelta legale è equivalente nell'esito. I tempi
sono osservazioni locali a regime con Node v24.24.0, non garanzie di
latenza portabile. Il campione sostiene l'ordinamento relativo dei quattro
profili selezionati su queste posizioni, non la generalizzazione
statistica al gioco umano. Minimax e MCTS restano selezionabili; le
profondità 2 e 3 non sono presentate come livelli di difficoltà ordinati.

Partite complete hanno verificato il giocatore esatto su entrambi i lati
contro ogni profilo deterministico fisso, oltre al Casuale con seed 1–4.
Nessuno degli esiti del giocatore esatto è una sconfitta. Esatto contro
esatto è un pareggio; queste partite illustrano l'invariante strategico
esaustivo, non una misura indipendente della probabilità di vittoria umana.
Dati deterministici completi e costi misurati in
[evidence.json](../../../research/tre-sigilli/classic-difficulty/evidence.json).

## Rappresentazione esatta del Classico e prova

È stato riutilizzato [l'oracolo Classico qualificato](../../../research/tre-sigilli/classic-oracle/README.it.md),
senza modificarne l'obiettivo né ripetere la storica campagna canonica
di parità Python.

La tabella compatta contiene tutti i 2.138.617 valori strutturali
(inclusi i 48 stati noti non raggiungibili), due bit per elemento,
0/1/2 per sconfitta NORTH, pareggio, vittoria; il codice 3 è invalido.
I 19 livelli di turno e gli indici combinatori lessicografici sono
calcolati aritmeticamente. Non si persistono indici, vettori di probabilità,
cache di ricerca né un secondo motore delle regole. La dimensione binaria
è 534.655 byte (286.359 byte misurati con gzip, non promessa di
compressione effettiva dell'hosting). Il browser la preleva soltanto
configurando esplicitamente un avversario esatto e ne verifica SHA-256
prima dell'uso. Il carico stabile della tabella dei valori è 534.655 byte;
esistono costi transitori di prelievo/digest e del runtime del worker,
e la memoria di picco complessiva del browser non è stata misurata.

Il generatore confronta ogni indice e valore con l'oracolo rigenerato.
Una verifica esaustiva separata del motore web confronta tutti gli insiemi
di mosse legali in tutti gli stati strutturali (12.168.496 transizioni
legali), verifica occupazione e turno del successore scelto, il suo
valore nell'oracolo e tutti i 160.208 esiti terminali. In tutte le
1.978.409 posizioni non terminali esiste una prima mossa legale in ordine
per riga che preserva l'esito esatto ottenibile. Il valore iniziale è un
pareggio: scegliere tale mossa a ogni turno garantisce almeno il pareggio
dalla posizione iniziale per entrambe le parti, contro ogni avversario
legale. Preserva anche l'esito ottimale ottenibile in ogni posizione
successiva. Non è una garanzia di vittoria.

Il collaudo browser effettivo Chromium 149.0.7827.55, Playwright 1.61.1,
Linux x86_64, ha misurato 44,1 ms per la configurazione iniziale a freddo
del worker via HTTP locale, 18 mosse in un pareggio esatto contro esatto,
p95 messaggi worker a regime 1,4 ms (massimo 1,8 ms), esclusa l'attesa
intenzionale della UI. Nessuna richiesta della tabella nelle modalità
ordinarie. Interrompere un prelievo reale e cambiare modalità preserva
la scacchiera sostitutiva; dati corrotti della stessa lunghezza falliscono
la verifica di integrità senza alcuna strategia sostitutiva. Sono stati
provati il rifiuto delle scacchiere sperimentali, la configurazione
personalizzata, la guida, le sfide e il percorso d'errore EN/IT.
Osservazioni browser desktop locali con smoke del layout mobile, non
prestazioni di rete/CDN né qualificazione su smartphone fisici/Safari.
Il deploy pubblico è separato.

## Riproduzione

```sh
node scripts/benchmark-tre-sigilli-profiles.mjs
node scripts/generate-tre-sigilli-exact.mjs --check --full-choices
node --test web/tre-sigilli/*.test.mjs web/tre-sigilli/test.mjs
python3 scripts/check-bilingual-docs.py
```

Con Playwright installato tramite le dipendenze esistenti dei test browser
e Chromium compatibile:

```sh
node web/tre-sigilli/exact-browser-qualification.mjs
```

Le variabili opzionali `PLAYWRIGHT_MODULE` e `CHROMIUM_EXECUTABLE`
selezionano esplicitamente un modulo e un browser di test compatibili
installati. Log di qualificazione: [scelte esaustive](../../../research/tre-sigilli/classic-difficulty/ALL-STATE.log)
e [browser](../../../research/tre-sigilli/classic-difficulty/BROWSER.log).
