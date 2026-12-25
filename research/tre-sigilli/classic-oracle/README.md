# Classic Tre Sigilli — Oracle V1

[English](README.md) | [Italiano](README.it.md)

## Scientific documentation

- [Frozen technical qualification](qualification.md)
- [Italian translation of the frozen report](qualification-italiano.md)
- [Qualification revision](qualification-revision.md)
- [Scientific note — English](../../../docs/research/tre-sigilli-classic.md)
- [Scientific note — Italiano](../../../docs/research/tre-sigilli-classic.it.md)

## Distribution contract

The repository distributes the research implementation, frozen
qualification report, SHA256SUMS and original JSON manifest.

The 64 generated binary payloads are deliberately excluded from Git.
Existing local payloads must not be deleted or overwritten.

## Reproduction from a clean checkout

Run from the repository root using the qualified environment
documented in qualification.md.

The frozen manifest includes the canonical Python model checksum.
Use the pinned baseline if that model changes in later revisions.

```sh
LAB=research/tre-sigilli/classic-oracle

node "$LAB/verify.mjs"

TEMP_ROOT=$(mktemp -d)
node "$LAB/persist.mjs" "$TEMP_ROOT/oracle-v1"

diff "$LAB/oracle-v1/manifest.json" \
    "$TEMP_ROOT/oracle-v1/manifest.json"
```

Proceed only if every command succeeds.

The generated directory contains the complete reusable oracle.
Use that directory with loadOracle and inspectPosition.

The generated manifest must match the frozen reference for
byte-identical reproduction.

After the manifest comparison succeeds, validate the generated
payloads using the qualified oracle loader:

```sh
node --input-type=module -e '
import { loadOracle } from
  "./research/tre-sigilli/classic-oracle/oracle.mjs";
loadOracle(process.argv[1]);
console.log("ORACLE_INTEGRITY_GATE=PASS");
' "$TEMP_ROOT/oracle-v1"
```

The loader checks payload lengths, SHA-256 hashes, canonical indexes,
utility values, reachability flags and probability consistency.
Together with the frozen manifest comparison, this verifies the
identity of all 64 generated binary payloads.

The original SHA256SUMS describes the complete scientific freeze,
including the generated payloads. A source-only checkout is not
expected to pass that complete check before regeneration.

See qualification.md for exhaustive canonical parity verification,
methodology, resource measurements and scientific limitations.

Cross-platform byte identity has not been established.
