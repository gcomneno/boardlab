# Tre Sigilli Classico — Verifica differenziale indipendente

[English](tre-sigilli-classic-differential.md) | [Italiano](tre-sigilli-classic-differential.it.md)

## Stato

- Missione: TS-M003-E.
- Issue di riferimento: #167.
- Protocollo: v1.0.
- Confronto esterno: NOT_EXECUTED.
- Partecipazione esterna: VOLUNTARY.
- Impegno finanziario: NONE.

Ahmad ha riportato i risultati strategici iniziali.
BoardLab ha ricostruito e qualificato indipendentemente il proprio
solutore. La concordanza con i risultati aggregati riportati
non costituisce un confronto completato, posizione per posizione,
fra i due solutori.

## Riferimento canonico

- Classico 4x4, tre sigilli per giocatore.
- Sei turni di piazzamento e dodici possibili turni di manovra.
- NORTH muove per primo.
- Baseline Python canonica:
  `55c5a32293b991bfe9e314fa525833f6c99c5b40`.
- [Regole canoniche](../games/tre-sigilli.md).
- [Qualificazione scientifica](../../research/tre-sigilli/classic-oracle/qualification.md).

Le divergenze vengono risolte mediante le regole canoniche,
non mediante uno dei due solutori.

## Scambio delle posizioni

Scambiare record JSON contenenti:

- `northMask`: intero senza segno a 16 bit.
- `southMask`: intero senza segno a 16 bit.
- `turn`: turni completati, da 0 a 18.
- `activePlayer`: NORTH o SOUTH per le posizioni non terminali,
  null per le posizioni terminali.
- `utilityPerspective`: NORTH.

Gli indici delle caselle partono da zero, procedono per righe
e vanno da 0 a 15.
Il bit i rappresenta la casella i.
Le maschere di occupazione non devono sovrapporsi.
NORTH è nominalmente il giocatore di turno quando il numero
di turni completati è pari; SOUTH quando è dispari.

Validità strutturale e raggiungibilità sono proprietà distinte.
Le posizioni non raggiungibili devono essere identificate
separatamente ed escluse dalle affermazioni sul gioco effettivo.

Esempio di richiesta:

```json
{
  "northMask": 0,
  "southMask": 0,
  "turn": 0,
  "activePlayer": "NORTH",
  "utilityPerspective": "NORTH"
}
```

## Contratto della risposta

Per ogni posizione, riportare indipendentemente:

- Validità strutturale e raggiungibilità, quando accertate.
- Stato terminale.
- Punteggi territoriali di NORTH e SOUTH.
- Insieme completo delle mosse legali.
- Utilità terminale, oppure null per le posizioni non terminali.
- Utilità minimax esatta.
- Utilità minimax esatta di ogni successore legale.
- Insieme completo delle mosse ottimali, quando disponibile.

Le mosse di piazzamento utilizzano `{"type":"place","cell":i}`.
Le mosse di manovra utilizzano
`{"type":"slide","origin":i,"destination":j}`.

Le utilità valgono -1 per una vittoria SOUTH, 0 per un pareggio
e +1 per una vittoria NORTH.
Le differenze di punteggio territoriale non sono utilità minimax.

Gli insiemi delle mosse vengono confrontati indipendentemente
dall'ordine di enumerazione.
Mosse selezionate differenti sono equivalenti quando entrambe
preservano lo stesso esito minimax ottimale.

## Campagna di confronto

1. Verificare regolamento, corrispondenza delle coordinate e prospettiva dell'utilità.
2. Confrontare la posizione iniziale e tutti i sedici primi piazzamenti.
3. Confrontare posizioni rappresentative di piazzamento e manovra.
4. Includere pareggi terminali, vittorie territoriali e immobilizzazione anticipata.
5. Includere posizioni con più alternative ottimali.
6. Estendere la copertura alle configurazioni di fine piazzamento
   e ad altre posizioni raggiungibili, compatibilmente con le risorse.
7. Registrare copertura esatta, esclusioni e versioni dei solutori.

L'immobilizzazione anticipata termina la partita ma non implica
automaticamente la sconfitta.
Il risultato terminale è determinato dal punteggio territoriale.

Ogni partecipante calcola i risultati indipendentemente.
Nessun codice sorgente delle implementazioni viene scambiato,
scaricato o eseguito.

## Gestione delle discrepanze

Per ogni divergenza, conservare:

- Posizione canonica e identificativo del regolamento.
- Entrambe le risposte prodotte indipendentemente.
- Versioni dei solutori e istruzioni di riproduzione.
- Classificazione: codifica, legalità, punteggio, condizione terminale,
  valore minimax, raggiungibilità o equivalenza delle mosse ottimali.
- Controesempio minimo riproducibile, quando accertato.
- Risoluzione rispetto alle regole canoniche.
- Correzione verificata indipendentemente e risultato della nuova prova.

Un controesempio più piccolo deve preservare il comportamento contestato.
Nessuno dei due solutori è considerato autorevole a priori.

Le discrepanze irrisolte impediscono la qualificazione delle
affermazioni interessate.
Le evidenze precedentemente congelate devono rimanere integre;
le correzioni richiedono una revisione della qualificazione
documentata separatamente.

## Riproduzione locale

Dalla radice del repository, utilizzando l'ambiente Node.js qualificato:

```sh
LAB=research/tre-sigilli/classic-oracle
node "$LAB/differential.mjs" "$LAB/oracle-v1" 0 0 0
node "$LAB/differential.mjs" "$LAB/oracle-v1" 7 57344 18
```

Gli argomenti sono la directory dell'oracolo, la maschera NORTH,
la maschera SOUTH e il numero di turni completati.
Gli argomenti numerici utilizzano la notazione decimale.

L'adattatore produce la risposta JSON normalizzata descritta sopra.
Gli input strutturalmente non validi vengono rifiutati anziché valutati.
L'adattatore non modifica il solutore congelato né l'oracolo.

Per un checkout contenente soltanto i sorgenti, rigenerare l'oracolo
secondo le [istruzioni di riproduzione](../../research/tre-sigilli/classic-oracle/README.md)
e passare invece la directory generata.

## Registro delle discrepanze

Nessun confronto esterno a livello di singola posizione è stato eseguito.
Nessuna discrepanza esterna è stata valutata o risolta.

## Indipendenza e pubblicazione

La partecipazione è volontaria e non costituisce una dipendenza
obbligatoria della ricerca qualificata indipendentemente da BoardLab.

Il protocollo non autorizza commissioni, spese o divulgazione
di corrispondenza privata.

I risultati del confronto esterno richiedono evidenze documentate
e una revisione separata prima della comunicazione pubblica.
