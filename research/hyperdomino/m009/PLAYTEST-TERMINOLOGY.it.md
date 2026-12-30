# M009 — Terminologia dopo il collaudo

[English](PLAYTEST-TERMINOLOGY.md) | [Italiano](PLAYTEST-TERMINOLOGY.it.md)

2026-12-30. Il collaudo umano della candidata 2ce82dd23d2f79561d858e920765120ede434f72 è stato dichiarato PASS/GO, con la richiesta finale di sostituire la parola “bit” nel testo rivolto al giocatore in italiano e inglese.

Il modello binario, la geometria del tabellone, le regole del gioco, i dati delle fixture e il punteggio sono invariati.
Ci sono 32 tessere grafiche del domino, ciascuna con due metà selezionabili indipendentemente.
L'etichetta del contatore richiesta è “Tessere differenti” / “Different tiles”; il suo significato numerico preesistente (metà di tessera differenti) è spiegato esplicitamente nelle regole. Le etichette di accessibilità descrivono i punti e le metà vuote anziché i valori numerici dei bit.

Validazione locale: 114 test JavaScript superati (compresa la nuova regressione terminologica bilingue) e sintassi JavaScript verificata. Sono incluse nuove asserzioni del browser; il rapporto del browser e il JSON di qualificazione esistenti descrivono la candidata originaria, non una nuova esecuzione per questa integrazione. Il manifest originario è disponibile nel commit della candidata indicato sopra. Il manifest attuale attesta il sorgente aggiornato e le evidenze storiche preservate.
