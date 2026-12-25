# Oracolo Classico — Revisione della qualificazione

[English](qualification-revision.md) | [Italiano](qualification-revision.it.md)

## Ambito della revisione

- Missione: TS-M003-G9-D.
- Data: 2026-12-25.
- Commit del freeze originale: bdc207a4c7b30810f8724bfbaa6fe92ba6091d61.
- Motivazione: conformità del repository a Ruff.
- Artefatto revisionato: parity-check.py.
- Versione Ruff: 0.15.22.

Sono stati modificati esclusivamente la formattazione e l'ordine degli import.
La verifica di equivalenza dell'AST normalizzato è stata superata.

## Integrità

SHA256 precedente del checker:

0b2a950463ce296587383b1573145b7d99288558c1800d745cad136444fbc205

SHA256 revisionato del checker:

95847f6539170aaac58de522517b9f14b9a4b19222678dba8a133943d4633077

Il rapporto di qualificazione originale e tutti gli altri artefatti
congelati rimangono invariati. In SHA256SUMS viene revisionata
esclusivamente la voce relativa al checker.

## Riqualificazione esaustiva

| Metrica | Risultato |
|---|---:|
| Stati strutturali | 2138617 |
| Transizioni | 12168496 |
| Stati terminali strutturali | 160208 |
| Livelli | 19/19 |
| Discrepanze | 0 |
| Secondi trascorsi | 815.25 |

Stati di uscita di esportatore, checker, monitor e verifica della copertura: 0.

## Verdetto

Parità esaustiva: PASS.

Conclusioni scientifiche invariate.
Nessuna modifica alle regole del gioco, agli algoritmi del solutore
o ai payload dell'oracolo.
