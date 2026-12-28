# Policy di identità BoardLands

[English](identity-policy.md) | [Italiano](identity-policy.it.md)

Stato: APPROVATA — formalizzata in BL-M001-B4 sulla base dell'esplicito
`$ok` del proprietario per BL-M001-B3.

## 1. Autorità e ambito

Questo documento registra la policy di identità approvata. I suoi requisiti
sono normativi per le successive attività di migrazione. B4 formalizza
soltanto la policy; non esegue la migrazione editoriale né autorizza le
fasi successive.

## 2. Identità pubblica

L'identità pubblica canonica è:

> BoardLands — Where humans and AI explore the science of play.

BoardLands è il marchio ombrello. La documentazione editoriale corrente e
i crediti del marchio ombrello devono migrare a questa identità in B5,
nel rispetto dei requisiti di conservazione seguenti. Le identità dei
singoli giochi devono restare invariate. La rinomina del repository e
del workspace locale appartiene a B7.

## 3. Identità tecnica stabile

La migrazione di identità deve preservare:

- Il nome della distribuzione Python e il namespace di importazione `boardlab`.
- I simboli C11, gli header e i target CMake.
- I namespace Kotlin e Android.
- L'`applicationId` Android.
- Gli identificatori degli installer desktop.
- Le chiavi di persistenza, i formati serializzati e i database.
- Le risorse e gli identificatori di deployment specifici dei giochi.

Qualsiasi migrazione dei namespace tecnici richiede una missione separata.

## 4. Integrità scientifica e storica

Gli artefatti di ricerca congelati devono restare invariati byte per byte.
Attribuzioni storiche, hash, manifest, identificatori degli esperimenti e
nomi degli archivi pubblicati devono essere preservati.

Le evidenze storiche, il progresso didattico, gli asset e la provenienza
devono essere preservati. La ricerca passata non deve essere riscritta
silenziosamente come ricerca BoardLands. La migrazione editoriale deve
rispettare questi requisiti anche quando il materiale storico conserva
il precedente nome del marchio ombrello.

## 5. Confini della migrazione

| Fase | Ambito |
| --- | --- |
| B4 | Formalizzazione della policy. |
| B5 | Migrazione editoriale controllata. |
| B6 | Qualificazione di integrità e regressione. |
| B7 | Migrazione del repository e del workspace. |
| B8 | Chiusura del rebranding. |
| C | Formalizzazione di RESEARCH come quarta dimensione. |

## 6. Qualificazione e dimensioni del progetto

I consumatori esterni e le risorse distribuite restano non verificati.
Da B2 non si può dedurre alcuna garanzia di compatibilità. Questa policy
non stabilisce una qualificazione di compatibilità; la qualificazione
di integrità e regressione appartiene a B6.

LEARN, BUILD e SHIP devono essere preservati, inclusi i rispettivi gate
di completamento separati e le evidenze esistenti. RESEARCH è una
direzione approvata per una quarta dimensione; la sua formalizzazione
è rinviata alla fase C. B4 non ridefinisce le dimensioni, i gate o i
registri di progresso esistenti.

## 7. Limiti di autorizzazione

B4 autorizza soltanto la documentazione di questa policy e la registrazione
bilingue richiesta dal contratto del repository. Non autorizza:

- Modifiche a risorse esterne.
- Pubblicazione o deployment.
- Modifiche ai namespace tecnici.
- Modifiche alle baseline di ricerca.
- Modifiche agli asset.

B4 non deve eseguire la migrazione editoriale, rinominare file, directory
o repository, né modificare codice sorgente, test, ricerca o asset.
