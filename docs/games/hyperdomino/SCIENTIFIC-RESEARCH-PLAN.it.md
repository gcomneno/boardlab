# HYPERDOMINO — Piano di ricerca scientifica

[English](SCIENTIFIC-RESEARCH-PLAN.md) | [Italiano](SCIENTIFIC-RESEARCH-PLAN.it.md)

Stato: PROPOSED.
Esperimenti eseguiti: 0/12.

## Politica di ricerca

Separare correttezza matematica, efficienza
computazionale e qualità del gioco umano.

Congelare i protocolli sperimentali prima dell'esecuzione.
Preservare i risultati positivi, negativi e inconcludenti.
Non promuovere tecniche candidate senza evidenze.
Le estensioni scientifiche non devono bloccare
inutilmente il prodotto minimo utilizzabile.

## Registro degli esperimenti

### EXP001 — Qualificazione matematica esaustiva

Missione: M002.

Enumerare geometrie ridotte trattabili.
Verificare la semantica degli operatori, le trasformazioni inverse,
gli invarianti, le componenti raggiungibili e le cardinalità orbitali.

Confrontare le componenti osservate con le previsioni
analitiche applicabili.

Le geometrie ridotte richiedono parametrizzazione esplicita.
Il teorema di parità esteso non deve essere generalizzato
automaticamente a profondità arbitrarie delle celle.

Accettazione: nessuna discrepanza matematica inspiegata.

### EXP002 — Benchmark comparativo dei risolutori

Missione: M004.

Confrontare BFS, BFS bidirezionale, A* e IDA*
su istanze identiche e riproducibili.

Misurare lunghezza della soluzione, stati espansi,
successori generati, tempo di esecuzione e picco di memoria.

Accettazione: concordanza sulle distanze ottimali certificate
per le istanze completate dai comparatori esatti.

### EXP003 — Qualificazione delle euristiche

Missione: M004.

Valutare H01-H07 rispetto alle distanze esatte su istanze
trattabili e alle dimostrazioni matematiche applicabili.

Misurare ammissibilità, precisione rispetto alla distanza esatta,
costo di valutazione e riduzione dello sforzo di ricerca.

Accettazione: nessuna violazione di ammissibilità per le
euristiche promosse all'utilizzo nella ricerca esatta.

### EXP004 — Qualificazione dei database di pattern

Missione: M004.

Confrontare le astrazioni di popolazione, orbitali e posizionali
con le euristiche ammissibili elementari.

Includere i costi di costruzione, memorizzazione
e consultazione dei database.

Accettazione: correttezza dimostrata e compromessi
tra costi e benefici quantificati.

I database avanzati rimangono estensioni non bloccanti.

### EXP005 — Generazione dei livelli e difficoltà

Missione: M004.

Valutare rimescolamento reversibile, verifica delle testimonianze,
distribuzioni delle distanze ottimali e profili di difficoltà.

Misurare duplicati, istanze banali, costo di generazione
e diversità delle famiglie di operatori.

Accettazione: ogni sfida pubblicata possiede una testimonianza
verificata compatibile con le sue regole e il suo budget.

### EXP006 — Qualificazione della difficoltà umana

Missione: M008.

Confrontare gli indicatori di difficoltà computazionale
con le osservazioni del gioco umano.

Misurare tasso e tempo di completamento, numero di mosse,
utilizzo dei suggerimenti e difficoltà soggettiva.

Accettazione: etichette di difficoltà supportate da evidenze,
con limitazioni esplicitamente documentate.

### EXP007 — Canonicalizzazione strutturale

Missione: M006.

Qualificare il gruppo di equivalenza candidato D4 x C2.

Verificare appartenenza alle orbite, invarianza del
rappresentante canonico, idempotenza e discriminazione
delle classi di equivalenza.

Verificare separatamente se le trasformazioni preservano
il grafo delle mosse, le distanze e gli obiettivi di scoperta.

Accettazione: classificazione strutturale corretta.
L'utilizzo del grafo quoziente nel risolutore richiede
qualificazione aggiuntiva.

### EXP008 — Qualificazione dei descrittori strutturali

Missione: M006.

Valutare D01-D08 per correttezza, capacità discriminante,
ridondanza e costo computazionale.

Distinguere i descrittori dipendenti dall'orientamento
dagli invarianti del gruppo di equivalenza scelto.

Accettazione: descrittori deterministici e documentati
con semantica matematica verificata.

### EXP009 — Raggiungibilità delle scoperte

Missione: M006.

Verificare i predicati del catalogo, la compatibilità
con la parità e la raggiungibilità entro i budget
specifici delle missioni.

Accettazione: ogni missione di scoperta obbligatoria
possiede una testimonianza completa verificata.

### EXP010 — Benchmark delle strategie di Esplorazione

Missione: M006.

Confrontare Random Walk, Greedy Novelty, Beam Search
e strategie candidate di Monte Carlo Tree Search.

Utilizzare stati iniziali e budget di mosse identici
e politiche documentate delle risorse computazionali.

Misurare copertura delle proprietà, diversità strutturale,
ricompensa, tempo di esecuzione e memoria.

Accettazione: confronto quantificato con l'esplorazione
casuale, comprese le strategie prive di successo.

### EXP011 — Qualificazione del modello di punteggio

Missione: M006.

Valutare gli incentivi alla novità, i pesi delle ricompense,
le combinazioni catalogate e la prevenzione delle ricompense ripetute.

Verificare se il movimento casuale può sfruttare il punteggio.
Confrontare strategie guidate dalle proprietà e strategie casuali.

Accettazione: il punteggio premia scoperte significative
anziché il solo volume dei movimenti.

### EXP012 — Qualificazione Quality-Diversity

Missione: M006.

Valutare archivi candidati ispirati a MAP-Elites
rispetto a baseline di esplorazione più semplici.

Misurare copertura dello spazio dei descrittori, diversità
dell'archivio, qualità, riproducibilità e costo computazionale.

Accettazione: beneficio documentato oppure risultato negativo.
L'integrazione completa di Quality-Diversity non è bloccante.

## Contratto sperimentale comune

Ogni esperimento deve registrare:

- Ipotesi e perimetro.
- Protocollo congelato e comparatori.
- Fixture di ingresso e seed casuali.
- Limiti delle risorse e condizioni di arresto.
- Revisione del software e ambiente di esecuzione.
- Misurazioni grezze e risultati derivati.
- Istruzioni di riproducibilità.
- Limitazioni e disposizione scientifica finale.

I risultati limitati dalle risorse o inconcludenti
non devono essere presentati come prove di impossibilità.

## Disposizioni scientifiche

CANDIDATE_UNQUALIFIED:
Tecnica proposta senza evidenze sufficienti.

QUALIFIED:
Le evidenze supportano l'affermazione esplicitamente formulata.

REJECTED:
Le evidenze contraddicono l'ipotesi dichiarata.

INCONCLUSIVE:
Le evidenze disponibili non consentono di stabilire una disposizione.

DEFERRED:
Indagine rinviata senza rigetto scientifico.

## Perimetro del prodotto

EXP001 e le qualificazioni di correttezza applicabili
sono obbligatori per i rispettivi traguardi implementativi.

Le tecniche avanzate di euristica, punteggio e archiviazione
possono essere respinte o differite senza bloccare
un'implementazione più semplice e correttamente qualificata.
