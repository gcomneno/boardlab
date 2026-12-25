# Tre Sigilli — Qualificazione dell'oracolo strategico Classico

> Traduzione italiana del [rapporto originale congelato](qualification.md).
> Documento derivato, non appartenente al freeze scientifico.
> Per la riqualificazione successiva consultare la
> [revisione della qualificazione](qualification-revision.it.md).

Missione: TS-M002-H
Data: 2026-12-25
Issue correlata: gcomneno/boardlab#167
Baseline: 55c5a32293b991bfe9e314fa525833f6c99c5b40
Formato dell'oracolo: V1
Ambito della qualificazione: esclusivamente Classico 4x4.

## Attribuzione e indipendenza

Ahmad ha riportato i risultati strategici originali.
BoardLab li ha ricostruiti e verificati indipendentemente
mediante un'implementazione JavaScript nativa delle regole
Python canoniche.

Nessun codice sorgente di solutori esterni è stato scaricato
o eseguito. I risultati di riferimento sono stati utilizzati
soltanto per il confronto successivo al calcolo.

## Configurazione canonica

- Scacchiera: 4x4.
- Tre sigilli per parte.
- NORTH muove per primo.
- Sei turni di piazzamento e fino a dodici turni di manovra.
- Movimento ortogonale e punteggio territoriale canonico.
- Terminazione anticipata quando il giocatore attivo non può muovere.
- Utilità terminale: -1, 0, +1 dalla prospettiva di NORTH.

## Metodologia

Due maschere di occupazione disgiunte a 16 bit e un turno
esplicito identificano ciascuno stato strutturale.

Tutte le configurazioni strutturali vengono enumerate per turno.
Il nucleo JavaScript delle regole viene confrontato esaustivamente
con l'implementazione Python canonica fissata.

L'induzione all'indietro valuta ogni successore legale senza
valutazione euristica, potatura o riduzione per simmetria.

Minimax utilizza l'utilità massima per NORTH e minima per SOUTH.
L'utilità terminale è determinata dal punteggio territoriale.

Le probabilità del gioco casuale uniforme vengono calcolate
mediando i vettori delle probabilità dei successori su tutte
le mosse legali.

La propagazione in avanti dalla scacchiera vuota stabilisce
la raggiungibilità senza proseguire dagli stati terminali.

Un verificatore separato delle ricorrenze controlla ogni stato
strutturale. Condivide il nucleo delle regole precedentemente
qualificato.

## Evidenze esaustive

| Metrica | Risultato |
|---|---:|
| Stati strutturali | 2138617 |
| Stati raggiungibili | 2138569 |
| Stati strutturali non raggiungibili | 48 |
| Transizioni verificate | 12168496 |
| Stati terminali strutturali | 160208 |
| Livelli di turno verificati | 19/19 |
| Discrepanze canoniche | 0 |
| Massimo errore della ricorrenza probabilistica | 4.440892098500626e-16 |

Tutte le 160160 configurazioni successive al piazzamento
sono raggiungibili.

## Risultati strategici

Utilità minimax iniziale: 0.

Tutte le sedici mosse di apertura hanno utilità minimax 0.

Con continuazione ottimale dalle configurazioni successive
al piazzamento:

| Esito | Configurazioni |
|---|---:|
| Vittoria NORTH | 28392 |
| Pareggio | 105532 |
| Vittoria SOUTH | 26236 |
| Totale | 160160 |

Con selezione indipendente e uniforme delle mosse legali:

| Esito | Probabilità (%) |
|---|---:|
| Vittoria NORTH | 37.4987575467 |
| Pareggio | 25.1072185207 |
| Vittoria SOUTH | 37.3940239326 |

Tutti i risultati di riferimento originariamente riportati
sono riprodotti alla precisione dichiarata.

## Oracolo persistente

Il formato V1 memorizza sette indici condivisi delle
configurazioni e diciannove livelli specifici per turno,
contenenti valori minimax, vettori di probabilità Float64
e flag di raggiungibilità.

La codifica è esplicitamente little-endian.

- File di payload: 64.
- Byte dei payload: 56470830.
- SHA256 del manifest:
  26113a00014674509a8db4e2874625f0397d5ddd9a6a915fdc1ab91e39a69d03
- Valori minimax confrontati dopo il caricamento: 2138617.
- Valori di probabilità confrontati dopo il caricamento: 6415851.
- Flag di raggiungibilità confrontati dopo il caricamento: 2138617.
- Interrogazioni di posizioni verificate: 8383.
- File rigenerati indipendentemente: 65/65 identici byte per byte,
  incluso il manifest.

Il loader non richiede l'esecuzione del solutore.

## Costo computazionale osservato

| Operazione | Secondi | Picco RSS KiB |
|---|---:|---:|
| Parità canonica esaustiva | 817.20 | Non misurato |
| Solutore retrogrado | 3.90 | 146212 |
| Verifica delle ricorrenze e della raggiungibilità | 10.35 | 157624 |
| Generazione dell'oracolo | 7.74 | 178512 |
| Caricamento e verifica roundtrip | 8.00 | 238520 |
| Rigenerazione dell'oracolo | 8.36 | 179696 |

Caricamento autonomo dell'oracolo durante la verifica:
0.533 secondi.

Le misurazioni sono osservazioni locali, non garanzie
prestazionali.

## Riproduzione

Eseguire dalla radice del repository BoardLab utilizzando
il sorgente Python canonico fissato e i moduli di ricerca.

```sh
LAB=research/tre-sigilli/classic-oracle
sha256sum -c "$LAB/SHA256SUMS"

node "$LAB/parity-export.mjs" full |
    PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$PWD/src" \
    python3 -u "$LAB/parity-check.py"

node "$LAB/verify.mjs"
```

Per la pipeline di parità, verificare gli stati di uscita
di entrambi i processi, i conteggi di tutti i diciannove
livelli, la copertura totale e l'assenza di discrepanze.

Generare in una directory nuova e inesistente:

```sh
TEMP_ROOT=$(mktemp -d)
node "$LAB/persist.mjs" "$TEMP_ROOT/oracle-v1"
diff -qr "$LAB/oracle-v1" "$TEMP_ROOT/oracle-v1"
```

Interrogare mediante le funzioni esportate loadOracle
e inspectPosition in oracle.mjs.

Una posizione è identificata dalla maschera NORTH,
dalla maschera SOUTH e dal numero di turni completati.
Controllare il flag reachable prima di utilizzare una
posizione come sfida giocabile.

## Limiti scientifici

- Il minimax esatto è stabilito per questo regolamento finito.
- Le probabilità utilizzano aritmetica Float64 deterministica,
  non aritmetica razionale esatta o simulazione Monte Carlo.
- Le frequenze delle configurazioni non sono probabilità di
  raggiungere tali configurazioni durante il gioco effettivo.
- Il pareggio iniziale ottimale non dimostra uguali probabilità
  di vittoria umana o uguale difficoltà pratica.
- Uguali valori minimax delle aperture non implicano
  complessità strategica equivalente.
- Nessuna conclusione è stabilita per 3x3, 5x5 o 6x6.
- Nessuna conclusione è stabilita per limiti di turno alternativi.
- La riproducibilità binaria è stata dimostrata nello stesso
  ambiente locale, non su tutte le piattaforme supportate.
- Il loader dell'oracolo è qualificato per artefatti di ricerca
  locali fidati, non per input ostili o non attendibili.

## Verdetto della qualificazione

CANONICAL_PARITY=PASS
MINIMAX_RECURRENCE_GATE=PASS
PROBABILITY_RECURRENCE_GATE=PASS
REACHABILITY_GATE=PASS
REFERENCE_REPRODUCTION_GATE=PASS
ORACLE_REUSABILITY_GATE=PASS
BYTE_REPRODUCIBILITY_GATE=PASS

Qualificazione scientifica: PASS.

Integrazione in produzione: non effettuata.
Comunicazione pubblica: in attesa di revisione separata.
Revisione dell'attribuzione: in attesa di approvazione umana.

## Ambiente di esecuzione

```text
v20.20.2
Python 3.14.4
Linux x86_64
```
