# BoardLands identity policy

[English](identity-policy.md) | [Italiano](identity-policy.it.md)

Status: APPROVED — formalized in BL-M001-B4 from the owner's explicit
`$ok` for BL-M001-B3.

## 1. Authority and scope

This document records the approved identity policy. Its requirements are
normative for subsequent migration work. B4 formalizes the policy only;
it does not execute the editorial migration or authorize later phases.

## 2. Public identity

The canonical public identity is:

> BoardLands — Where humans and AI explore the science of play.

BoardLands is the umbrella brand. Current editorial documentation and
umbrella credits must migrate to this identity in B5, subject to the
preservation requirements below. Individual game identities must remain
unchanged. Repository and local workspace renaming belong to B7.

## 3. Stable technical identity

The identity migration must preserve:

- The Python distribution name and import namespace `boardlab`.
- C11 symbols, headers and CMake targets.
- Kotlin and Android namespaces.
- The Android `applicationId`.
- Desktop installer identifiers.
- Persistence keys, serialized formats and databases.
- Game-specific deployment resources and identifiers.

Any technical namespace migration requires a separate mission.

## 4. Scientific and historical integrity

Frozen research artifacts must remain byte-for-byte unchanged.
Historical attribution, hashes, manifests, experiment identifiers and
published archive names must be preserved.

Historical evidence, educational progress, assets and provenance must be
preserved. Past research must not be silently rewritten as BoardLands
research. The editorial migration must respect these requirements even
where historical material retains the previous umbrella name.

## 5. Migration boundaries

| Phase | Scope |
| --- | --- |
| B4 | Policy formalization. |
| B5 | Controlled editorial migration. |
| B6 | Integrity and regression qualification. |
| B7 | Repository and workspace migration. |
| B8 | Rebranding closure. |
| C | Formalization of RESEARCH as the fourth dimension. |

## 6. Qualification and project dimensions

External consumers and deployed resources remain unverified. No
compatibility guarantee may be inferred from B2. This policy does not
establish compatibility qualification; integrity and regression
qualification belong to B6.

LEARN, BUILD and SHIP must be preserved, including their separate
completion gates and existing evidence. RESEARCH is an approved direction
for a fourth dimension; its formalization is deferred to phase C. B4
does not redefine the existing dimensions, gates or progress records.

## 7. Authorization limits

B4 authorizes only this policy's documentation and the bilingual
registration required by the repository contract. It does not authorize:

- External resource changes.
- Publication or deployment.
- Technical namespace changes.
- Research baseline changes.
- Asset changes.

B4 must not perform editorial migration, rename files, directories or
repositories, or modify source code, tests, research or assets.
