# Classico 4×4 — verifica minimax del margine territoriale

[English](README.md) | [Italiano](README.it.md)

Issue #167, verifica interna supplementare, 29 dicembre 2026.
Baseline: `64fd8a39983514cc115d7985884fe42c8859c2ab`.
Restano inalterati la [qualificazione TS-M002](../classic-oracle/qualification-italiano.md) ([English](../classic-oracle/qualification.md))
e il [protocollo differenziale](../../../docs/research/tre-sigilli-classic-differential.it.md).

## Metodo e risultati

Dalla radice del repository:

```sh
node research/tre-sigilli/classic-margin/verify.mjs
```

Lo script riutilizza i moduli congelati delle regole, degli stati e del
solutore (hash conformi a SHA256SUMS), rigenera i valori ternari canonici e
calcola separatamente una ricorrenza retrograda intera del margine dal turno
6 al turno 18. Negli stati terminali l'utilità grezza è il territorio NORTH
meno il territorio SOUTH, anche in caso di immobilizzazione anticipata.
NORTH massimizza e SOUTH minimizza tale differenza negli stati non terminali.
La funzione segno, monotona, commuta con massimo e minimo finiti: il segno
del minimax grezzo deve pertanto coincidere con il minimax ternario.

| Misura | Risultato osservato |
|---|---:|
| Stati strutturali per livello (turni 6–18) | 2.082.080 |
| Transizioni valutate | 11.531.520 |
| Discrepanze del segno rispetto al valore ternario | 0 |
| Popolazione a fine piazzamento | 160.160 |
| Intervallo grezzo con segno | -3 a +2 |
| Massimo margine assoluto | 3 |
| Media esatta | +2512/160160 |
| Media (arrotondata a cinque decimali) | +0,01568 |
| Violazioni antisimmetria scambiando i colori, NORTH sempre di turno | 38.192 |
| Confronti D4 (7 trasformazioni non identità per configurazione) | 1.121.120 |
| Violazioni D4 del valore grezzo | 0 |
| Violazioni del punteggio territoriale a colori scambiati (entrambi i punteggi) | 0 |

Istogramma grezzo: -3: 16; -2: 284; -1: 25.936; 0: 105.532;
+1: 27.720; +2: 672.

La popolazione comprende le coppie ordinate di sottoinsiemi disgiunti di
tre caselle dopo il piazzamento, non una distribuzione di storie di partita.
NORTH è sempre il giocatore di turno al turno 6. Lo scambio di colori
mantenendo NORTH di turno non preserva il gioco: il conteggio 38.192 non
è un difetto delle regole. La verifica del punteggio territoriale riguarda
la funzione di scoring in tutte le configurazioni, non afferma che ciascuna
sia terminale. Le verifiche D4 riguardano il minimax grezzo al turno 6.

Il massimo margine assoluto osservato è tre, ma il massimo vantaggio
**con segno** di NORTH è due. Distribuzione e media riproducono le ulteriori
affermazioni riportate con queste definizioni esplicite.

## Le mosse ottimali dipendono dall'obiettivo

Un esempio individuato dalla verifica è la configurazione con maschera
NORTH 7, SOUTH 560, turno completato 6, NORTH di turno e prospettiva NORTH.
Valore ternario -1, valore grezzo -1. Lo spostamento 2→3 (indici per riga
da zero) ha continuazione grezza -2, mentre 2→6 ha continuazione grezza -1.
Entrambi preservano l'esito ternario ottimale, ma solo 2→6 massimizza il
margine grezzo. Non si può cambiare implicitamente l'obiettivo dell'oracolo
canonico usando il margine territoriale.

## Confini della verifica

Valori interi esatti, nessun campionamento o codice sorgente esterno.
Esecuzione Node v24.24.0, Linux x86_64; prima esecuzione positiva in 7,281 s
di tempo reale (incluso il solutore ternario), senza garanzia prestazionale
portabile. Estensione del kernel condiviso già qualificato, non una nuova
campagna esaustiva di parità con Python né un confronto diretto con un
solutore esterno. Le 44 posizioni campionate riportate esternamente non
sono identificate e non è possibile replicare quello specifico campione.
Il protocollo volontario di confronto per posizione resta NOT_EXECUTED;
nessun contatto, commissione, spesa o divulgazione di corrispondenza privata.
Non si qualificano nuove dimensioni, IA di produzione, gameplay, progressi
dei discenti o probabilità di vittoria umane. L'oracolo normalizzato del
Classico è già utilizzabile come dipendenza di ricerca per #168 e #169.
L'issue #167 resta aperta per i criteri di accettazione irrisolti, inclusi
la revisione umana dell'attribuzione e il confronto differenziale pendente.
