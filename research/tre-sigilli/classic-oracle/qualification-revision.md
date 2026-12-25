# Classic oracle — Qualification revision

[English](qualification-revision.md) | [Italiano](qualification-revision.it.md)

## Revision scope

- Mission: TS-M003-G9-D.
- Date: 2026-12-25.
- Original freeze commit: bdc207a4c7b30810f8724bfbaa6fe92ba6091d61.
- Reason: repository Ruff compliance.
- Revised artifact: parity-check.py.
- Ruff version: 0.15.22.

Only formatting and import ordering were changed.
Normalized AST equivalence passed.

## Integrity

Previous checker SHA256:

0b2a950463ce296587383b1573145b7d99288558c1800d745cad136444fbc205

Revised checker SHA256:

95847f6539170aaac58de522517b9f14b9a4b19222678dba8a133943d4633077

The original qualification report and all other frozen artifacts
remain unchanged. Only the checker entry in SHA256SUMS is revised.

## Exhaustive requalification

| Metric | Result |
|---|---:|
| Structural states | 2138617 |
| Transitions | 12168496 |
| Structural terminal states | 160208 |
| Layers | 19/19 |
| Discrepancies | 0 |
| Elapsed seconds | 815.25 |

Exporter, checker, monitor and coverage statuses: 0.

## Verdict

Exhaustive parity: PASS.

Scientific conclusions unchanged.
No game rules, solver algorithms or oracle payloads modified.
