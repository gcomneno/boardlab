# HYPERDOMINO — Piano di qualificazione

[English](QUALIFICATION-PLAN.md) | [Italiano](QUALIFICATION-PLAN.it.md)

Stato: DESIGN_APPROVED.
Qualificazione implementativa: NOT_STARTED.

## Q01 — Nucleo matematico

Verificare:

- Esattamente otto byte per configurazione.
- Intervalli validi di byte, celle e profondità.
- Round trip della serializzazione canonica.
- Orientamento corretto dei bit.
- Ogni operatore rispetto a risultati attesi indipendenti.
- Trasformazioni inverse.
- Immutabilità dello stato di ingresso.
- Generazione deterministica dei successori.
- Rifiuto delle azioni prive di effetto e non valide.
- Conservazione del peso di Hamming nell'universo conservativo.
- Conservazione della parità nell'universo esteso.
- Adiacenza lineare delle celle e profondità ciclica.

Verificare i conteggi di 87 e 95 azioni parametrizzate.

Eseguire EXP001 su modelli ridotti definiti esplicitamente.

Le evidenze su istanze ridotte non sostituiscono
il ragionamento analitico sul modello completo
né i test delle condizioni limite.

## Q02 — Sessione di gioco

Verificare:

- Compatibilità con Game e Match di BoardLands.
- Esiti corretti per il giocatore singolo.
- Restrizioni legali degli operatori.
- Contabilizzazione unitaria delle mosse.
- Vittoria con l'ultima mossa disponibile.
- Soddisfacimento iniziale dell'obiettivo.
- Esaurimento del budget.
- Rifiuto delle mosse nelle sessioni terminali.
- Annullamento in allenamento e ripristino dello storico.

L'annullamento deve ripristinare l'intero stato rilevante
della sessione, non soltanto la configurazione visibile.

## Q03 — Generazione dei livelli

Verificare:

- Generazione deterministica basata su seed.
- Sfide pubblicate non banali.
- Sequenze legali di rimescolamento.
- Testimonianze inverse verificate.
- Compatibilità delle testimonianze con il budget effettivo.
- Compatibilità con gli alfabeti ristretti.

Non equiparare mai la lunghezza del rimescolamento
alla distanza ottimale.

## Q04 — Correttezza del risolutore

Verificare:

- Concordanza delle distanze esatte su fixture trattabili.
- Corretta terminazione della ricerca bidirezionale.
- Ammissibilità delle euristiche per la ricerca esatta.
- Corretta gestione degli stati duplicati.
- Limiti inferiori e superiori validi.
- Riproduzione di ogni testimonianza di soluzione riportata.
- Terminazione esplicita per limiti di risorse.
- Certificati di ottimalità corretti.

Il timeout non è una prova di impossibilità.

## Q05 — Simmetria

Verificare:

- Trasformazioni geometriche delle coordinate.
- Decomposizione in orbite di posizioni.
- Conteggi combinatori esatti.
- Predicati obiettivo.
- Compatibilità del peso.
- Testimonianze delle sfide generate.
- Condizioni terminali relative all'insieme obiettivo.

La simmetria geometrica non implica automaticamente
un automorfismo del grafo delle mosse.

## Q06 — Esplorazione

Verificare:

- Conservazione della parità nell'universo esteso.
- Invarianza della canonicalizzazione strutturale.
- Idempotenza della canonicalizzazione.
- Corretta rilevazione delle proprietà dello stato esatto.
- Distinzione tra classi e proprietà.
- Contabilizzazione completa dello storico delle scoperte.
- Prevenzione delle ricompense ripetute.
- Calcolo deterministico del punteggio.
- Testimonianze di risolvibilità delle missioni obbligatorie.
- Funzionamento della Sandbox senza punteggio o budget.

Non sopprimere la rilevazione delle proprietà soltanto perché
una classe di equivalenza strutturale è stata visitata in precedenza.

Qualificare il punteggio competitivo prima del rilascio.

## Q07 — Parità Python / JavaScript

Utilizzare fixture condivise e indipendenti dal linguaggio.

Confrontare:

- Serializzazione canonica dello stato.
- Mosse legali parametrizzate.
- Configurazioni successorie.
- Operazioni inverse.
- Invarianti.
- Predicati obiettivo.
- Esiti delle sessioni.
- Semantica applicabile delle scoperte e delle ricompense.

Evitare JavaScript Number per valori di stato compattati a 64 bit.
Utilizzare rappresentazioni esatte basate su byte oppure BigInt.

Ogni traguardo Web giocabile richiede la parità
delle funzionalità incluse in quel traguardo.

## Q08 — Regressione e accessibilità

Eseguire le suite di regressione applicabili di BoardLands.

Verificare:

- Comportamento invariato dei giochi esistenti.
- Interazioni utilizzabili tramite tastiera.
- Configurazioni binarie leggibili.
- Distinzioni di stato non basate esclusivamente sul colore.
- Feedback chiaro sulle mosse legali e illegali.
- Feedback comprensibile sugli obiettivi e sugli esiti terminali.
- Coerenza della localizzazione.
- Presentazione responsiva.

## Q09 — Riproducibilità scientifica

Preservare:

- Protocolli congelati.
- Fixture di ingresso e seed.
- Revisioni del software.
- Ambienti di esecuzione.
- Risultati grezzi.
- Istruzioni di riproduzione.
- Esiti negativi e inconcludenti.

Seguire SCIENTIFIC-RESEARCH-PLAN.it.md e
SCIENTIFIC-HERITAGE.it.md.

## Q10 — Qualificazione umana

Raccogliere evidenze di gioco in condizioni documentate.

Valutare:

- Tasso di completamento.
- Tempo di completamento.
- Efficienza delle mosse.
- Utilizzo dei suggerimenti.
- Difficoltà percepita.
- Problemi di interazione e accessibilità.

Non pubblicare dichiarazioni sulla difficoltà o sulla qualità
del gioco prive di supporto empirico.

## Matrice dei gate

| Missione | Qualificazione richiesta |
|---|---|
| M001 | Specifica canonica completa e coerente |
| M002 | Q01 ed EXP001 |
| M003 | Q02, Q03, baseline Q04 e Q07 applicabile |
| M004 | Q04, EXP002-EXP005 ove applicabili |
| M005 | Q05 e Q02-Q04 applicabili |
| M006 | Q06 ed EXP007-EXP012 applicabili |
| M007 | Q07 e Q08 applicabile |
| M008 | Q01-Q10 applicabili ed EXP006 |

## Semantica dei gate

PASS:
Tutti i criteri obbligatori sono supportati da evidenze registrate.

FAIL:
Almeno un criterio obbligatorio è contraddetto.

BLOCKED:
Mancano evidenze richieste o prerequisiti.

NOT_APPLICABLE:
Criterio escluso con giustificazione documentata.

La ricerca facoltativa può essere differita con giustificazione.
I requisiti obbligatori di correttezza non possono essere
derogati soltanto perché la qualificazione è costosa.

## Stato corrente

Qualificazione della specifica: PASS.
Qualificazione applicativa: non avviata.
Qualificazione sperimentale: non avviata.
Qualificazione del rilascio del prodotto: non avviata.
