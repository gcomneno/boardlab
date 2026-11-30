# ChronoOops! 3D P4 — finestra e frame time

La finestra parte a 1280×720 ed è ridimensionabile. Scena, HUD, menu ed
etichette conservano la composizione P3 su un canvas logico 1280×720,
scalato uniformemente e centrato con bande quando necessario. Il rendering
resta diretto sul framebuffer MSAA; non vengono modificati asset o regole.
Il menu azioni accetta anche clic sinistro sulla voce: usa l'inversa della
stessa trasformazione e ignora le bande. I comandi della scena restano quelli
esistenti (TAB, frecce, INVIO, SPAZIO); non viene introdotto picking 3D.

Dalla radice del repository, build ordinaria (raylib 5.5 installata oppure
scaricata da CMake):

```sh
cmake -S src/chrono_oops -B build/chrono-3d-p4 -DCHRONO_ENABLE_3D=ON -DCMAKE_BUILD_TYPE=Release
cmake --build build/chrono-3d-p4 --target chrono-oops-3d chrono-test-3d-viewport -j2
ctest --test-dir build/chrono-3d-p4 -R '^chrono-3d-' --output-on-failure
```

Per avviare la misura opt-in sulla Intel di Giancarlo:

```sh
./build/chrono-3d-p4/chrono-oops-3d --frame-times
```

Senza argomento non si raccolgono campioni. Ogni batch di 600 frame,
a ogni variazione di dimensione e all'uscita viene stampato su stdout:
numero di campioni, mediana e p95 in millisecondi, risoluzione della finestra
e del framebuffer, limite di 60 FPS e attesa inclusa. Il p95 usa il rango
intero superiore (nearest rank); la mediana media i due valori centrali per
batch pari. I batch vengono separati al resize, anche per variazioni DPI.
La misura usa l'orologio monotono di raylib dall'inizio del ciclo fino al
ritorno di EndDrawing: comprende aggiornamento, invio del disegno, swap,
eventi e attesa del frame limiter. Esclude caricamento iniziale e stampa
delle statistiche. Non è un tempo GPU né identifica automaticamente la GPU:
annotare il renderer OpenGL indicato nel log, la macchina e lo scenario.
Non si applica warm-up automatico; per confronti scartare il primo batch e
ripetere la stessa sequenza di gioco senza ridimensionare durante il batch.

Verifica interattiva riservata a Giancarlo:

1. A 1280×720 verificare lingua, difficoltà, HUD e TAB; selezionare azioni
   nelle due colonne con frecce/INVIO e con clic. Confrontare la resa P3.
2. Ridurre a 800×600 (4:3): verificare bande sopra/sotto, testi interamente
   visibili, etichette sugli edifici e clic sulle medesime voci. Provare
   anche una finestra larga (1200×500) per le bande laterali: cliccarle
   non deve eseguire azioni. Ridimensionare più volte con menu aperto.
3. Eseguire “Vai all'archivio” e “Leggi i progetti”; verificare animazioni,
   punti azione, fine turno e passaggio al 2025. Proseguire un percorso
   ponte/papera e controllare HUD, effetti causali e schermata finale.
4. Ripetere a entrambe le dimensioni con `--frame-times`, attendendo almeno
   due batch per scenario; conservare log e renderer. Chiudere normalmente
   per stampare anche il batch parziale.

I test automatici verificano rapporto, trasformazione inversa, esclusione
bande e hitbox di tutte le voci a 1280×720, 800×600, 1200×500, 480×800 e
misure degeneri. Non certificano la leggibilità reale né prestazioni Intel.

## Risultati nel worktree

Configurazione effettivamente usata per riutilizzare raylib 5.5 locale:

```sh
cmake -S src/chrono_oops -B build/chrono-3d-p4 -DCHRONO_ENABLE_3D=ON -DCMAKE_BUILD_TYPE=Release -DFETCHCONTENT_SOURCE_DIR_CHRONO_RAYLIB=/home/baltimora/Progetti/labs/boardlab-worktrees/chrono-3d-p2/build-chrono-3d-p2-raylib/_deps/chrono_raylib-src
cmake --build build/chrono-3d-p4 -j2
cmake --build build/chrono-3d-p4 --target chrono-oops-3d -j2
ctest --test-dir build/chrono-3d-p4 -R '^chrono-3d-|chrono-(mission-001|replay-)' --output-on-failure
git diff --check
```

Build completata, 13/13 test passati e controllo diff pulito. La prima build
ha rilevato un ordine errato degli include raylib/rlgl/raymath, corretto prima
della build finale. Warning nelle dipendenze raylib audio e helper SDL2
preesistenti; nessun warning nel frontend 3D modificato.

Tentativo di smoke test grafico:

```sh
xvfb-run -a ./build/chrono-3d-p4/chrono-oops-3d --screenshot /tmp/chrono-p4-1280.png
```

Fallito: GLFW non apre il display X11 `:109`; raylib termina con segfault
prima del rendering. Nessuna immagine validata e nessun dato prestazionale
raccolto. Verifica visiva, interazione reale e misura Intel restano a Giancarlo.

## Misure su Intel HD Graphics 4600 (30 novembre 2026)

raylib 5.5, GLFW/X11, Mesa 25.2.8, OpenGL 4.6. Tempi trascorsi per
fotogramma, inclusa l'attesa del limitatore a 60 FPS.

| Finestra e framebuffer | Batch completi | Mediana per batch (ms) | Intervallo dei p95 per batch (ms) |
| --- | ---: | ---: | ---: |
| 1280×720 | 5 × 600 | 16,666 | 16,704–16,868 |
| 800×600 | 2 × 600 | 16,667 | 16,703–16,748 |

Durante il trascinamento è stato osservato un singolo fotogramma da
47,696 ms. La prova X11 conferma il ridimensionamento della finestra
e del framebuffer. Collaudo interattivo a 800×600: PASS. HUD leggibile, clic allineati
alle voci del menu azioni e clic nelle bande nere ignorati.
