# Sfide strategiche — Classico 4×4

[English](challenges.md) | [Italiano](challenges.it.md)

Issue #168. La nuova modalità **Sfide strategiche** è un esercizio limitato
alla scelta di una mossa, non un avversario interamente esatto. È separata
dalle partite locali, contro il computer, guidate e computer contro computer;
non sono state modificate le regole del gioco.

## Gioca

Seleziona Sfide strategiche nel selettore della modalità e scegli un esercizio.
La scacchiera parte dal turno completato documentato, con il giocatore
corretto di turno. Scegli una mossa che preservi l'esito ottenibile dimostrato.
Sono accettate tutte le alternative ottimali, non solo una soluzione scelta.

| Esercizio | Turni completati | Turni rimanenti | Giocatore | Obiettivo | Scelte legali / ottimali |
|---|---:|---:|---|---|---:|
| Vittoria forzata | 16 | 2 | Avorio | Vittoria | 9 / 2 |
| Salva il pareggio | 13 | 5 | Terracotta | Pareggio | 6 / 2 |
| Scelta di piazzamento | 5 | 13 | Terracotta | Pareggio | 11 / 4 |

L'ordine è una progressione a **orizzonte breve / intermedio / lungo**
secondo i turni rimanenti (2, 5, 13). Ogni fixture ha almeno due scelte
ottimali e al massimo metà delle sue scelte legali è ottimale.
Sono criteri strutturali verificabili, non una misura della difficoltà umana.
Un orizzonte più lungo non dimostra una maggiore difficoltà per le persone.

Dopo una mossa legale, il riscontro indica l'esito finale esatto con gioco
ottimale, separatamente dalla spiegazione guidata degli effetti territoriali
immediati. Una scelta non ottimale è una mossa valida con esito peggiore.
Usa Riprova per ricominciare o Prossima mossa della dimostrazione per seguire
una continuazione ottimale per **entrambi** i giocatori, incluso il controgioco,
fino al punteggio terminale effettivo. È un esempio, non ogni possibile
continuazione né un avversario esatto completamente interattivo.
Le mosse illegali non fanno avanzare la sfida.

## Qualificazione

Il generatore riutilizza [l'oracolo Classico qualificato](../../../research/tre-sigilli/classic-oracle/README.it.md)
e il motore delle regole web esistente. Esamina al massimo 4000 storie legali
deterministiche a partire dal tabellone vuoto, conserva la prima fixture
qualificante per ogni esercizio e convalida l'intero insieme di mosse
legali, i punteggi territoriali, ogni alternativa ottimale e ciascuna linea
esemplificativa completa. Le storie e le posizioni con indici per riga
a partire da zero sono esplicite nel modulo generato. L'utilità normalizzata
è ternaria (vittoria/pareggio/sconfitta); il margine territoriale grezzo
non viene sostituito all'obiettivo strategico.

L'oracolo persistente non viene caricato dal browser. Il modulo statico
generato occupa circa 26 KB ed è disponibile offline dopo il caricamento;
la valutazione nel worker è isolata dallo stato dell'avversario euristico.
Il reset o il cambio di modalità invalidano risposte obsolete del worker.
Il pulsante di suggerimento iniziale della guida viene anche aggiornato
quando il worker è pronto, correggendo il preesistente blocco all'apertura.

Riproduci la fixture esatta e testa le modalità:

```sh
node scripts/generate-tre-sigilli-challenges.mjs --check
node --test web/tre-sigilli/*.test.mjs web/tre-sigilli/test.mjs
python3 scripts/check-bilingual-docs.py
```

La qualificazione browser usa Playwright, disponibile tramite le dipendenze
esistenti dei test browser del repository. Con Chromium compatibile installato:

```sh
node web/tre-sigilli/challenge-browser-qualification.mjs
```

Variabili d'ambiente facoltative: `PLAYWRIGHT_MODULE` per un modulo Playwright
installato esplicitamente e `CHROMIUM_EXECUTABLE` per il relativo eseguibile
browser compatibile. Qualificazione effettiva con Chromium 149.0.7827.55,
Playwright 1.61.1, Node v24.24.0, Linux x86_64. Tutte le 26 scelte legali,
8 alternative accettate, 18 scelte inferiori e 165 passi legali di
dimostrazione sono stati verificati con i test Node automatici. Le verifiche
browser coprono tutte le 26 scelte, 17 passi di dimostrazione, due risposte
tardive del worker dopo il reset e l'uscita dalla modalità, cambi di lingua,
viewport mobile e desktop e le quattro modalità esistenti. Smartphone
fisici, Safari, altri motori browser e deploy pubblico non sono qualificati
da questo esercizio.
