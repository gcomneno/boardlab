# Tre Sigilli — qualificazione dimensioni e durata della manovra

[English](README.md) | [Italiano](README.it.md)

Issue #170, sola ricerca. Base: `8327d5dc2121aa83bc2800f35d6abaac332d01aa`.
Il [protocollo congelato](PROTOCOL.json), [SHA](PROTOCOL.sha256) ed
[errata corrige precedente all'esecuzione](PROTOCOL-ERRATUM.txt) fissano
ipotesi, soglie, seed e limiti di risorse prima del calcolo. Nessuna modifica
a preset di produzione, motore delle regole, UI, release o deploy.

## Verdetto

| Scacchiera | Raccomandazione | Turni manovra | Motivazione |
|---|---|---:|---|
| Mini 3×3 | KEEP come candidato introduttivo di ricerca | 8 | Tutte le soglie introduttive congelate PASS; anche 12 passa; 4 dà vittoria al primo |
| Classico 4×4 | KEEP canonico | 12 | Riferimento esatto riprodotto; durate alternative modificano le configurazioni decisive |
| Sperimentale 5×5 | INCONCLUSIVE | 16 | I campioni limitati indicano sensibilità all'abilità, evidenza insufficiente sull'equilibrio strategico |
| Sperimentale 6×6 | INCONCLUSIVE | 20 | I campioni limitati indicano sensibilità all'abilità, esattezza infeasible nel budget |

KEEP del Mini è raccomandazione di mantenere il candidato di ricerca,
**non** approvazione di un preset di produzione. Preferire la durata Mini
positiva più breve fra quelle testate (8 anziché 12 manovre) per un candidato
introduttivo; l'usabilità umana resta da verificare. Non rimuovere nessuna
delle due scacchiere sperimentali maggiori in base a questa evidenza.

## Regole e metodo preregistrato

Mini: nove caselle, due sigilli per lato, quattro turni di piazzamento e
otto turni di manovra di riferimento (12 totali). NORTH inizia, i turni si
alternano, spostamento ortogonale di una casella libera, influenza
territoriale sulla casella occupata e sulle adiacenti ortogonali; controlla
una casella chi ha influenza strettamente maggiore. Blocco o limite di turni
terminano la partita e il territorio determina il vincitore. Le altre
dimensioni mantengono il numero di sigilli e la fase di piazzamento.
Budget di manovra testati: Mini 4/8/12, Classico 8/12/16, 5×5 8/16/24,
6×6 12/20/28. Tutti pari: opportunità uguali in assenza di blocco anticipato.
Varia soltanto l'arresto dei turni di ricerca. Riutilizzate regole canoniche
e motore web; Mini usa un kernel bitmask isolato di ricerca confrontato con
operazioni dirette su griglia a ogni livello strutturale. Per le manovre
esatte 4×4 il kernel bitmask canonico è chiamato con parità del turno che
preserva il ruolo; per le dimensioni web esistenti il turno validato è
mappato sul budget residuo effettivo fino alla profondità di ricerca limitata.
Gli stati campionati di riferimento concordano esplicitamente con produzione
per terminalità/esito/punteggio e azioni legali. Nessun motore di produzione
aggiuntivo.

Le soglie introduttive congelate sono criteri operativi di screening:
pareggio iniziale esatto; almeno metà delle aperture lo preserva; 10–80%
esiti decisivi al termine del piazzamento con almeno 2% di vittorie per
ciascun lato; bias netto in gioco casuale uniforme assoluto al massimo 0,10;
esito netto esatto contro casuale positivo in entrambi i ruoli; nessuna
mossa illegale e p95 locale alpha-beta profondità 2 al massimo 100 ms.
Non sono garanzie universali di equità o difficoltà umana.

## Risultati esatti

Gate di riferimento Classico passato: valore iniziale zero, 16/16 aperture
patte, 26.236 vittorie SOUTH / 105.532 patte / 28.392 vittorie NORTH nelle
160.160 configurazioni al termine del piazzamento; probabilità casuali
coincidenti con l'oracolo TS-M002 qualificato entro la tolleranza congelata.
Non ripetuta la separata campagna storica di parità Python canonica
di 14 minuti.

| Scacchiera | Manovre (turni totali) | Valore iniziale NORTH | Aperture ottimali | Post-piazzamento SOUTH / patta / NORTH | Decisive | Netto casuale uniforme NORTH−SOUTH |
|---|---:|---:|---:|---|---:|---:|
| Mini | 4 (8) | +1 | 1/9 | 124 / 312 / 320 | 58,73% | +0,416 pp |
| Mini | 8 (12) | 0 | 9/9 | 172 / 328 / 256 | 56,61% | +0,109 pp |
| Mini | 12 (16) | 0 | 9/9 | 244 / 352 / 160 | 53,44% | +0,083 pp |
| Classico | 8 (14) | 0 | 16/16 | 36.792 / 81.836 / 41.532 | 48,90% | +0,105 pp |
| Classico | 12 (18) | 0 | 16/16 | 26.236 / 105.532 / 28.392 | 34,11% | +0,105 pp |
| Classico | 16 (22) | 0 | 16/16 | 16.652 / 126.284 / 17.224 | 21,15% | +0,096 pp |

Tutte le 756 configurazioni Mini ordinate a fine piazzamento sono
raggiungibili mediante piazzamento alternato. Con sole quattro manovre,
unicamente il piazzamento iniziale centrale (casella 4 contando da zero)
dà a NORTH una vittoria forzata; le altre otto aperture pareggiano.
Il bias quasi nullo nel gioco casuale **non** rivela questo esatto
vantaggio del primo giocatore. Con otto o dodici manovre tutte le aperture
pareggiano; entrambe soddisfano le soglie introduttive. Il riferimento
Mini richiede 7.138 stati di livello strutturali e valuta 22.257 transizioni
legali; ogni posizione strutturale è inoltre confrontata con insiemi delle
mosse, successori e punteggi territoriali di griglia diretta.

Per la sensibilità alla durata, la soglia congelata è una variazione del
minimax iniziale o almeno 10 punti percentuali di configurazioni decisive
o bias netto casuale. Il Mini passa per il cambiamento del valore iniziale;
il Classico per le variazioni di quota decisiva +14,80 pp e −12,96 pp
rispetto alla durata canonica. Il pareggio iniziale Classico e tutti i
valori delle aperture restano invariati. Il minimax esatto è intero;
le probabilità casuali sono ricorrenze deterministiche Float64, non
probabilità campionate né razionali esatti. Un conteggio di configurazioni
è distinto dalla probabilità sulle storie delle partite effettive
(specialmente con politiche di piazzamento non uniformi).

## Fattibilità e screening limitati delle scacchiere maggiori

| Scacchiera di riferimento | Configurazioni a fine piazzamento | Stati di livello strutturali | Tabella diretta di valori a due bit |
|---|---:|---:|---:|
| Mini | 756 | 7.138 | 1.785 B |
| Classico | 160.160 | 2.138.617 | 534.655 B |
| 5×5 | 75.710.250 | 1.308.055.476 | 327.013.869 B |
| 6×6 | 64.055.087.712 | 1.359.472.389.739 | 339.868.097.435 B |

I conteggi usano la formula delle combinazioni disgiunte etichettate
per giocatore, sommate sui livelli di turno. L'indicizzazione/ricorrenza
esaustiva 5×5 più valori non è pratica nella campagna 120 secondi / 512 MiB,
anche se una tabella diretta compatta dei soli valori occuperebbe 327 MB.
La tabella densa 6×6 dei soli valori occuperebbe circa 340 GB. Scalando
la velocità osservata del riferimento Classico si avrebbero circa 57 minuti
e 41 giorni rispettivamente, ordini di grandezza fuori budget. È una
decisione conservativa di fattibilità, non una dimostrazione di
impossibilità con ogni algoritmo. Nessun solutore esatto per le scacchiere
maggiori è stato eseguito.

Per ciascuna scacchiera maggiore/budget: ogni prima casella con quattro
continuazioni casuali seminate (100 partite per 5×5, 144 per 6×6);
12 configurazioni legali distinte fisse al termine del piazzamento con
otto continuazioni casuali seminate ciascuna (96 partite). Misurano la
sensibilità ad aperture e piazzamento **nelle politiche campionate**,
non gli esiti forzati. La media dell'esito netto usa +1 vittoria NORTH,
−1 vittoria SOUTH, 0 pareggio. Gli intervalli sono diagnostici puntuali
di Hoeffding al 95% limitati, condizionati a estrazioni indipendenti
nell'esperimento seminato; le sequenze con seed fisso sono deterministiche,
non un campione umano rappresentativo, senza correzione per confronti
multipli.

| Scacchiera | Manovre | Media netta screening aperture e intervallo | Intervallo delle medie osservate per casella | Intervallo delle medie post-piazzamento |
|---|---:|---|---|---|
| 5×5 | 8 | −0,01 [−0,282, +0,262] | −0,75 a +0,75 | −0,625 a +0,625 |
| 5×5 | 16 | −0,07 [−0,342, +0,202] | −0,75 a +0,75 | −0,50 a +0,625 |
| 5×5 | 24 | −0,15 [−0,422, +0,122] | −1 a +0,50 | −0,375 a +0,625 |
| 6×6 | 12 | +0,0278 [−0,199, +0,254] | −1 a +1 | −0,625 a +0,875 |
| 6×6 | 20 | −0,0208 [−0,247, +0,206] | −0,75 a +1 | −0,375 a +0,875 |
| 6×6 | 28 | +0,0694 [−0,157, +0,296] | −1 a +1 | −0,25 a +0,625 |

Quattro continuazioni per casella e otto per piazzamento producono
intervalli particolarmente ampi per posizione. Gli intervalli aggregati
includono zero. Contrasti accoppiati di durata rispetto al riferimento:
5×5 +0,06 [−0,483, +0,603] e −0,08 [−0,623, +0,463]; 6×6
+0,0486 [−0,404, +0,501] e +0,0903 [−0,362, +0,543].
Nessun contrasto soddisfa il gate congelato di effetto materiale per
le scacchiere maggiori. Equilibrio strategico, valori esatti iniziali/delle
aperture, rilevanza esatta del piazzamento e ipotesi sulla durata restano
INCONCLUSIVE. Le piccole medie osservate negative o positive non dimostrano
squilibrio, né gli intervalli contenenti zero dimostrano equilibrio.

## Sensibilità all'abilità, costo e configurabilità

Ogni scacchiera e budget ha 12 seed accoppiati per alpha-beta profondità 1
e profondità 2 contro Casuale seminato, alternando la strategia con budget
maggiore fra NORTH e SOUTH. Mini e Classico esatti valutano anche la
politica fissa di prima mossa legale ottimale contro casuale uniforme
analiticamente mediante ricorrenza Float64.

| Riferimento | Netto profondità 1 NORTH / SOUTH | Netto profondità 2 NORTH / SOUTH | Netto accoppiato profondità 2 (intervallo 95%) | p95 locale profondità 2 |
|---|---|---|---|---:|
| Mini | +0,667 / +0,667 | +0,833 / +0,500 | +0,667 [−0,117, 1] | 0,120 ms |
| Classico | +0,917 / +0,917 | +1 / +1 | +1 [+0,216, 1] | 0,511 ms |
| 5×5 | +0,917 / +1 | +1 / +1 | +1 [+0,216, 1] | 1,449 ms |
| 6×6 | +1 / +1 | +1 / +1 | +1 [+0,216, 1] | 3,893 ms |

Ogni scacchiera di riferimento testata mostra un netto campionato positivo
per entrambi i ruoli e ambedue i livelli euristici. Gli intervalli Mini
restano ampi; nessuna profondità è garantita più forte in ogni posizione.
Il netto esatto contro casuale nel Mini riferimento è NORTH +0,731,
SOUTH +0,848; nel Classico riferimento +0,956 e +0,945. Questi risultati
analitici danno una prova più forte della sensibilità all'abilità per
Mini/Classico rispetto al campione euristico finito. Nessuna mossa illegale
osservata; ogni p95 locale profondità 2 sotto 5 ms e soglia 100 ms.
Abilità umana, dispositivi fisici, reattività browser e giocabilità
pratica umana non sono stabilite da queste misure CPU. Analogie di
esplorazione/sfruttamento o intuizioni MCTS non sono evidenza indipendente.

La durata di manovra configurabile pari è fattibile in questo adattatore
isolato di ricerca. Default/intervallo Mini testati: 8 preferito,
12 soddisfa anch'esso i criteri, 4 fallisce il gate del pareggio esatto.
Default Classico resta 12; 8 e 16 sono solo alternative testate.
5×5 e 6×6 conservano i default sperimentali correnti; nessuna alternativa
è qualificata dal campione. Non estrapolare fra budget testati. Lo stato
di produzione deriva attualmente la durata dalla dimensione della scacchiera;
renderla configurabile richiederebbe l'identificatore di budget nei contratti
partita/worker/replay, riproducibilità versionata, aggiornamenti di terminalità
e orizzonte guida/IA, tabella esatta separata per ogni budget Classico
qualificato e test di compatibilità/UX. Nessuna implementazione autorizzata.

## Riproducibilità

Preservati [evidenza grezza](EVIDENCE.jsonl) e
[registro risorse](RESOURCE.json) della prima esecuzione: completata
in 22,244 secondi, RSS di picco 211.894.272 byte, codice di uscita zero;
limiti 120 secondi e 512 MiB. Node v24.24.0, Linux x86_64, base sorgenti
sopra. Usare un checkout nuovo o copia isolata senza i due file di output
preservati; il wrapper rifiuta di sovrascrivere l'evidenza.

```sh
sha256sum -c research/tre-sigilli/board-duration/PROTOCOL.sha256
python3 research/tre-sigilli/board-duration/run-bounded.py
```

Il monitor impone i limiti tempo e RSS e conserva l'output parziale in
caso di arresto. Le misure di costo possono variare; esiti interi e campioni
seminati sono deterministici. Nessun ulteriore esperimento eseguito dopo
questa campagna conclusa. Nessun preset di produzione, rimozione di
scacchiere, promozione automatica o transizione di progressi di apprendimento
è autorizzato.
