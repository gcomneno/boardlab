# ChronoOops! 3D Web Edition

[English](web-edition.md) | [Italiano](web-edition.it.md)

Issue [#176](https://github.com/gcomneno/boardlands/issues/176). Una build web
o questo documento non implicano una pubblicazione. Il riferimento gameplay
è il tag nativo `chrono-oops-v1.4.0`
`af0f9c281a16b385da1e4e0c2a0ebd01e60e2b53`. La baseline P0 di main
`7cd6bcf461e89b9fa97dcf6bb9778997161efb34` differisce, tra i sorgenti
ChronoOops, solo in CMake, documentazione e test 2D, non nelle regole 3D.


## Revisione P1 del playtest (#195)

Le cinque missioni espongono sempre lo scopo in IT/EN. La missione 001 è il riferimento del layout: le altre aprono con un diorama più alto, stato e turno in basso e menu centrale su richiesta (Tab). I diversivi eseguiti nella missione 001 seguono lo stesso percorso del motore da un PA in Facile e Difficile; le azioni bloccate non consumano PA. Le classifiche storiche sono conservate; i precedenti punteggi Facile con diversivi gratuiti non sono necessariamente confrontabili. L'usabilità su iPhone fisico è una verifica separata: questo intervento non qualifica i dispositivi mobili.

## Architettura e limiti

Gli stessi motori deterministici C11 e i cinque frontend 3D esistenti di
raylib/diorama sono compilati in WASM. L'unico ramo di portabilità del
renderer è la sintassi GLSL ES 100 dello shader di illuminazione.
La tela logica e la corrispondenza delle coordinate del puntatore
rimangono invariate. L'implementazione Web di `WindowShouldClose()`
di raylib 5.5 cede il controllo in modo asincrono tramite
`emscripten_sleep`; la build web usa Asyncify per preservare il ciclo
dei frame esistente, incluse le animazioni. Questa implementazione è
qualificata su browser reali, non dichiarata equivalente nelle prestazioni
alla GPU nativa. ESC rimane nel gioco e ritorna al selettore invece di
chiudere una scheda. Le etichette inglesi della Missione 001 usano l'ID
dell'azione, non l'indice del menu rimescolato.

La shell del browser ospita il canvas, la descrizione dei controlli
con focus, i messaggi di caricamento/errore e lo stato del salvataggio.
Il gioco è un'applicazione canvas con tastiera/mouse desktop e pannello
touch, non un gioco HTML interamente utilizzabile con uno screen reader.
I grandi pulsanti Setup/Play consentono lingua, missione, difficoltà,
menu azioni, frecce, conferma, fine turno, restart, ritorno, Hall e
iniziali; il canvas accetta anche tocchi diretti. Il pannello appare
con puntatore primario coarse e mantiene il backing originale 1280x720,
ridimensionato uniformemente in verticale o orizzontale; quest'ultimo è
consigliato per la leggibilità. Una coda browser limitata invia un evento
touch per frame attraverso il percorso input raylib esistente, senza
azioni di gioco per trascinamenti/multitouch. L'input nativo è invariato.
La qualificazione usa Chromium reale in emulazione mobile, non dispositivi
fisici iOS/Android; combinazioni hardware/browser esterne agli ambienti
verificati non sono dichiarate. Nessun backend remoto, multiplayer di rete,
account, telemetria, sorgente audio o accesso ai salvataggi nativi.

La persistenza web usa un mount IDBFS versionato separato
`/chrono-web-saves-v1`, un Web Lock esclusivo per origine (una scheda
possiede i salvataggi), un caricamento asincrono iniziale prima di aprire
la sessione, i file C11 esistenti e la rinomina virtuale atomica, e attende
il flush IndexedDB prima di dichiarare il successo. Nel browser non si
esegue fsync sul file temporaneo: Emscripten con Asyncify lo renderebbe
persistente prima della rinomina virtuale. L'unico flush durevole avviene
dopo la rinomina; fsync nativo resta invariato. In caso di errore del
mount/lock il gameplay prosegue senza salvataggi persistenti. In caso di
errore di scrittura l'adattatore blocca i flush successivi e segnala
l'errore, lasciando autorevole la precedente transazione confermata:
ricaricare per riprovare. Attendere la conferma prima di uscire.
Si salvano solo vittorie e punteggi conclusi, non una partita in corso.
I dati della stessa origine possono essere eliminati dal browser o
dall'utente; modalità privata e cambio di origine non costituiscono
un backup durevole. Percorsi e contratti di salvataggio nativi invariati.

## Toolchain vincolata e pacchetto locale riproducibile

Usare Emscripten SDK tag 3.1.64 (commit
`0b3bcbc3b005cbb811d48e497eabcc6846d43001`,
compilatore `a1fe3902bf73a3802eae0357d273d0e37ea79898`) e raylib tag 5.5
(`c1ab645ca298a2801097931d1079b10ff7eb9df8`). Recuperare l'SDK dal
[repository ufficiale](https://github.com/emscripten-core/emsdk) e attivare
`./emsdk install 3.1.64; ./emsdk activate 3.1.64`. Recuperare
[raylib 5.5](https://github.com/raysan5/raylib/tree/5.5) dal repository
ufficiale. Usare Debian fonts-dejavu-core 2.37-8, SHA-256 del pacchetto
`86635b3d25b3655fc11cb3ecc3af59f0bf19643b02b94f2de48bd10253cdba12`.
Lo script verifica le identità dei singoli file TTF.

```sh
scripts/build-chrono-3d-web.sh /path/to/emsdk /path/to/raylib \
    /path/to/extracted/usr/share/fonts/truetype/dejavu \
    /path/to/extracted/usr/share/doc/fonts-dejavu-core/copyright \
    /path/to/new-output
```

Lo script verifica revisioni dei sorgenti e compilatore, costruisce in
una nuova directory e non installa pacchetti di sistema, modifica il
checkout o pubblica. Il pacchetto contiene index.html, index.js,
index.wasm, index.data, README bilingue e licenze. I modelli esistenti
dell'autore e gli elementi Kenney Nature Kit CC0 sono precaricati insieme
ai font DejaVu vincolati. Le licenze includono BoardLands MIT, raylib e
dipendenze esterne, Emscripten, DejaVu, Kenney. Nessuna richiesta remota
a runtime. Avviare il pacchetto estratto con
`python3 -m http.server 8000 --bind 127.0.0.1`, aprire localhost porta 8000.
Non usare file://. Lo ZIP è predisposto per la futura qualificazione
itch.io; hosting e persistenza effettiva nella sua iframe richiedono
approvazione e verifica separate.

## Qualificazione

L'harness verifica l'interfaccia reale tastiera/mouse, non una
implementazione parallela. Compilare il riferimento nativo e avviare
l'harness Playwright 1.61.1 vincolato come in
`.github/workflows/chrono-oops-web.yml`; Chromium può usare il binario
headless vincolato, Firefox può richiedere un ambiente Xvfb/Mesa con
display. La campagna touch Chromium completa tutte le cinque missioni
soltanto mediante tap e controlli visibili a 844x390, 390x844 e 667x375,
inclusi cambi orientamento, frecce/conferma, trascinamento rifiutato,
iniziali Hall e replay/ricaricamento durevole. L'evidenza confronta azioni accettate/rifiutate, turno/PA,
stato propagato, vittoria e restart rispetto alle funzioni C11 native
e di sessione effettive. L'harness copre inserimento Hall, vittorie REPLAY,
ricaricamento della stessa origine, esclusione della seconda scheda,
scrittura IndexedDB fallita e storage indisponibile, canvas ridimensionato
ed errori del browser. Il lavoro web non sostituisce la CI delle
regressioni native o l'indagine Windows/SDL separata.

La seconda revisione dopo il collaudo condivide con la Missione 001 la
camera ortografica a pieno schermo 1280x720, lo sfondo, le intestazioni
temporali e lo stile del menu azioni centrale nelle Missioni 002–005.
Ogni missione mantiene i propri oggetti e indicatori di stato.
Lo scopo appare una sola volta in alto; la riga inferiore riporta il
feedback effettivo. Gli elenchi azioni delle missioni estese adottano
ordini di presentazione mescolati e stabili, indipendenti dagli
identificativi delle azioni, dalle regole del motore e dai salvataggi.

Il selettore missioni ed entrambe le schermate di configurazione accettano
mouse/touch e le rispettive scorciatoie da tastiera. Tutte le cinque missioni
offrono Facile (indicatori di disponibilità delle azioni) e Difficile
(senza indicatori di disponibilità). Regole, cronologia e persistenza
rimangono invariate; i record REPLAY delle missioni estese non sono separati
per difficoltà. I dettagli dello stato delle missioni sono nel menu azioni,
lasciando essenziale la schermata principale.

Il pulsante TAB/Azioni in basso apre e chiude lo stesso menu della
scorciatoia da tastiera senza consumare un'azione. SPAZIO/Fine turno ed
ESC/Esci sono pulsanti cliccabili con lo stesso comportamento della tastiera.
Le indicazioni Frecce/Invio compaiono solo nel menu azioni. Le etichette compaiono
al passaggio del mouse o tramite un breve tocco sugli oggetti e personaggi
rilevanti; seguono le posizioni renderizzate, sono nascoste dai menu e non
attivano azioni.

Esaminare le evidenze del run esatto prima di dichiarare una release
o chiudere qualunque attività di hosting. Fonti primarie per la toolchain:
[raylib web](https://github.com/raysan5/raylib/wiki/Working-for-Web-(HTML5)),
[Emscripten runtime](https://emscripten.org/docs/porting/emscripten-runtime-environment.html).
