# Tre Sigilli Classico — Oracolo V1

[English](README.md) | [Italiano](README.it.md)

## Documentazione scientifica

- [Qualificazione tecnica congelata](qualification.md)
- [Traduzione italiana del rapporto congelato](qualification-italiano.md)
- [Revisione della qualificazione](qualification-revision.md)
- [Nota scientifica — English](../../../docs/research/tre-sigilli-classic.md)
- [Nota scientifica — Italiano](../../../docs/research/tre-sigilli-classic.it.md)

## Contratto di distribuzione

Il repository distribuisce l'implementazione di ricerca, il rapporto
di qualificazione congelato, SHA256SUMS e il manifest JSON originale.

I 64 payload binari generati sono deliberatamente esclusi da Git.
I payload locali esistenti non devono essere eliminati o sovrascritti.

## Riproduzione da un checkout pulito

Eseguire dalla radice del repository utilizzando l'ambiente
qualificato documentato in qualification.md.

Il manifest congelato include il checksum del modello Python canonico.
Utilizzare la baseline fissata qualora il modello cambi nelle revisioni successive.

```sh
LAB=research/tre-sigilli/classic-oracle

node "$LAB/verify.mjs"

TEMP_ROOT=$(mktemp -d)
node "$LAB/persist.mjs" "$TEMP_ROOT/oracle-v1"

diff "$LAB/oracle-v1/manifest.json" \
    "$TEMP_ROOT/oracle-v1/manifest.json"
```

Procedere soltanto se ogni comando termina correttamente.

La directory generata contiene l'oracolo riutilizzabile completo.
Utilizzare tale directory con loadOracle e inspectPosition.

Il manifest generato deve coincidere con il riferimento congelato
per ottenere una riproduzione identica byte per byte.

Dopo il superamento del confronto dei manifest, validare i payload
generati mediante il loader qualificato dell'oracolo:

```sh
node --input-type=module -e '
import { loadOracle } from
  "./research/tre-sigilli/classic-oracle/oracle.mjs";
loadOracle(process.argv[1]);
console.log("ORACLE_INTEGRITY_GATE=PASS");
' "$TEMP_ROOT/oracle-v1"
```

Il loader verifica le lunghezze dei payload, gli hash SHA-256,
gli indici canonici, i valori di utilità, i flag di raggiungibilità
e la coerenza delle probabilità.

Insieme al confronto con il manifest congelato, ciò verifica
l'identità di tutti i 64 payload binari generati.

Il file SHA256SUMS originale descrive il freeze scientifico completo,
inclusi i payload generati. Un checkout contenente soltanto i sorgenti
non può superare tale verifica completa prima della rigenerazione.

Consultare qualification.md per la verifica esaustiva della parità
canonica, la metodologia, le misurazioni delle risorse e i limiti scientifici.

L'identità binaria multipiattaforma non è stata dimostrata.
