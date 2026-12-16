# BOARDLAB-131-E — finite closure assessment

This section is the current assessment for
[issue #131](https://github.com/gcomneno/boardlab/issues/131), mapped to the
[original SP-02 contract](global-save-cup-contract.md), especially §§7–12.
It supersedes the pending-host and closure-blocker statements in the historical
C/D1 reports below. Baseline remains
`db87fdb7b071db6b6e955fbacbeabe94ad810130`.

Accepted evidence is carried forward: main CI **7/7 PASS**, integrated PRs
[#159](https://github.com/gcomneno/boardlab/pull/159),
[#161](https://github.com/gcomneno/boardlab/pull/161),
[#162](https://github.com/gcomneno/boardlab/pull/162),
[#163](https://github.com/gcomneno/boardlab/pull/163),
[#164](https://github.com/gcomneno/boardlab/pull/164), and
[#165](https://github.com/gcomneno/boardlab/pull/165), latest targeted Node
**50/50 PASS**, and authentic bfcache host **12/12 PASS**. None was rerun for E.
The baseline CI result is not a new CI result for the uncommitted workspace.

E evidence audit: **2026-12-16**. The original issue body and its
[follow-up comment](https://github.com/gcomneno/boardlab/issues/131#issuecomment-7695605118)
were read again. The comment's pending bfcache statement is superseded by the
supplied 12/12 acceptance; its warning that selected browser cases do not qualify
every storage fault or cross-tab interleaving still applies. The E assessment
already present in this workspace was checked against the existing test sources;
this increment adds traceable source locations and the cleanup boundary below.

## Accepted host result

Host evidence location:
`tests/dado-goal-browser/test-results/bfcache-host-d1/`.
Four scenarios passed three repetitions each:

| Scenario in `sp02-bfcache.qualification.mjs` | Accepted result |
| --- | --- |
| Back/forward traversal preserves Cup ownership and exact shootout | 3/3 PASS |
| Restored ordinary runtime and stale Reset cannot overwrite replacement import | 3/3 PASS |
| Failed shootout candidate survives foreign ownership and retries without another draw | 3/3 PASS |
| Stale pending candidate cannot write into a replacement Cup | 3/3 PASS |

Acceptance includes actual trusted persisted `pageshow`, preserved document
identity, ownership/handover, generation fencing and RNG integrity. This is the
supplied accepted host result, not a new local browser execution. The local
artifact copy contains `results/.last-run.json` with `status: "passed"`, no failed
tests, and twelve scenario/repetition directories. Its detailed `report.json`
and traversal attachments are absent; their contents were not independently
reverified here. This does not reopen the accepted host gate.

## Report

| Report key | Result |
| --- | --- |
| `SP02_CONTRACT_GATE` | **PASS within the documented protocol and evidence boundaries.** The finite matrix below maps the original requirements to existing evidence; no uncovered transaction boundary or concrete defect was identified in this review. |
| `CRASH_RECOVERY_GATE` | **PASS — deterministic storage faults and Node worker interruption.** Prepared selects exact before-images; committed selects exact after-images. Failed recovery blocks admission. Actual browser/OS termination durability is not claimed. |
| `ARCHIVE_ATOMICITY_GATE` | **PASS — logical atomicity.** Existing archive tests cover append, current/recovery removal, both decisions, every storage boundary and retry without a duplicate entry; accepted native-browser cleanup/reload evidence supplements them. |
| `IMPORT_ATOMICITY_GATE` | **PASS — logical atomicity.** Existing import transaction and real coordinator/executor tests cover precommit rollback, committed cleanup failure and recovery before hydration. Physical mixed keys are never a usable transaction result. |
| `QUOTA_FAILURE_GATE` | **PASS — injected failures.** Journal refusal precedes domain writes; later failures follow the stored decision; failed recovery retains evidence and blocks. Mapping below distinguishes quota injection from actual browser quota exhaustion. |
| `IDEMPOTENCE_GATE` | **PASS.** Same-instance and fresh-engine recovery select identical raw images; subsequent clean recovery performs no writes. Archive retry is a no-op; portable replacement preserves domain state. The separate duplicate-import UI issue #160 is excluded. |
| `NEW_TEST_RESULTS` | **0 new tests; 0 tests rerun.** Existing equivalent coverage suffices. E validation is a source/evidence mapping, report-link check and whitespace check, not additional runtime acceptance. |
| `HOST_TESTS_STILL_REQUIRED` | **None for this finite closure matrix.** Accepted bfcache 12/12 and integrated browser evidence are retained. Exhaustive native-browser kill/quota campaigns are not asserted as completed or added as new gates. |
| `MODIFIED_FILES` | E changes only `docs/games/dado-goal/sp02-bfcache-qualification.md`. All pre-existing workspace changes are preserved. No production or test code changed in E. |
| `RESIDUAL_LIMITATIONS` | Intact journal/images, available recovery space and cooperating gated writers are required. No native multi-key durability, browser-termination matrix, physical-disk download confirmation, browser-deleted storage recovery or recovery of an unpersisted draw is claimed. |
| `PR_READINESS` | **READY for review of the existing closure changes plus this report.** No outstanding technical criterion was found within the stated scope. Staging, commit, push and issue closure remain subsequent workflow actions; none was performed. No deployment. |

## Finite original-requirement matrix

Paths below are existing evidence, inspected without rerunning accepted suites.
**T** = [transaction tests](../../../web/dado-goal/global-save-transaction.test.mjs),
**A** = [archive transition tests](../../../web/dado-goal/cup-archive-transition.test.mjs),
**C** = [coordinator tests](../../../web/dado-goal/global-save-coordinator.test.mjs),
**P** = [portable save tests](../../../web/dado-goal/global-save.test.mjs).
The prior seven-file qualification and accepted baseline are inherited test
evidence; test source inspection adds the requirement mapping, not a new PASS count.

| Original requirement | Existing coverage and observation | Closure / boundary |
| --- | --- | --- |
| SP-02C; contract §§2–6: additive V1, legacy defaults, references, complete pure preparation | P: legacy V1 defaults; active/completed/archived 4/8/16/32-team one/two-leg snapshots; runtime ownership; invalid references/identities/sessions; local archive retention; immutable deterministic preparation | Covered. Preparation rejects invalid input before transaction creation. |
| SP-02F; §5: exact sessions and zero replay draws | P: 0/5/10-attempt and sudden-death session cases, completed earlier-round/archive and manual legacy cases; accepted #165 native portable restore and 12/12 host pending-candidate/RNG evidence | Covered. No gameplay changes or new draws introduced. |
| SP-02D; §§7–8: journal and prepared recovery | T: [prepared/committed interruption cases](../../../web/dado-goal/global-save-transaction.test.mjs#L228), counts 0 through all eight keys; corrupt/missing live images; before/after recovery failures and worker stops | Covered. Even fully applied after-images roll back if decision is prepared. |
| SP-02D; §§7–8: committed recovery | T: corresponding committed cases select exact after-images; [marker persisted-then-throwing](../../../web/dado-goal/global-save-transaction.test.mjs#L325) and unreadable-decision cases; cleanup failure gives `usable:false` without images | Covered. No speculative rollback after committed decision. |
| SP-02D/F; §12: interrupted import at every boundary | T: import fixture, [exception and worker-stop loops](../../../web/dado-goal/global-save-transaction.test.mjs#L249) over every traced get/set/remove, both sides; C: [real import precommit rollback](../../../web/dado-goal/global-save-coordinator.test.mjs#L926) / [committed cleanup failure](../../../web/dado-goal/global-save-coordinator.test.mjs#L956) | Covered. Includes prepared readback, destination verification, phase replacement/readback and cleanup/readback. |
| SP-02D/F; §9: interrupted Cup archival | A: [interruption, storage-fault and worker-stop loops](../../../web/dado-goal/cup-archive-transition.test.mjs#L518), including both recovery phases, exact canonical/session preservation and archival retry; accepted [native archive cleanup/reload](../../../tests/dado-goal-browser/sp02-archive-commit-recovery.spec.mjs) | Covered. Prepared restores current + old archive; committed leaves one new archive entry and removes current/recovery. |
| SP-02D/F; §§8,11: initial journal quota refusal | T: [initial journal refusal](../../../web/dado-goal/global-save-transaction.test.mjs#L316) leaves all domain keys unchanged, with no domain write; accepted [browser prepared-quota import](../../../tests/dado-goal-browser/sp02-import-prepared-quota.spec.mjs) throws `QuotaExceededError` before journal storage, compares every image and retries successfully | Covered by injection. No claim that browser storage was filled to its real quota. |
| SP-02D/F; §§8,11: later quota/write failure, recovery and cleanup | T: exhaustive exception boundaries include every destination and phase marker; `failed commit marker rolls back; marker persisted then throwing rolls forward`; both phases' silent recovery-write failures retain evidence and block a new transaction; cleanup verification failures block admission. C: persistent recovery get/set/remove failures block exports and commands and permit retry. A: persistent failure retains prepared evidence | Covered by equivalent storage failures: the engine does not branch on exception name. Browser archive cleanup's synthetic `QuotaExceededError` is a removal fault, not evidence that native remove consumes quota. |
| SP-02D/F; §§8–9: repeated recovery/idempotence | T `assertSelectedThenIdempotent` and A `assertRecovered`: exact raw images, journal removal, repeated recovery on same/fresh engine with no additional writes; A public archive retry and C real archive retry; P repeated complete preparation | Covered. No duplicate archival append, association or progression. Domain idempotence does not require the separate #160 UI issue to be changed. |
| Final issue criterion; §§7–8: no mixed admitted snapshot | T/A helpers compare all eight raw images, including generation/absence/whitespace; unusable cleanup receipts omit images. C: [read/write/recover prioritize both journal phases](../../../web/dado-goal/global-save-coordinator.test.mjs#L255) over mixed physical keys; [persistent faults block export/commands](../../../web/dado-goal/global-save-coordinator.test.mjs#L304) | Covered for cooperating gated APIs. Intermediate physical mixtures are possible and remain inadmissible until verified recovery. |
| SP-02D/E/F; §§8,10–11: invalid journal, priority admission, locks, fencing and ownership | T malformed/unsupported/ambiguous journal families preserve bytes; C ownership, exclusive recovery, unsupported Web Locks and stale queued operations; accepted #159/#161/#162, 50/50 Node and 12/12 host | Covered. Actual host lifecycle acceptance supersedes the historical pending-host statements. |
| SP-02E/F; §§6,10–11: coherent export, dirty state, reset, hydration/render failure, other single-player writers | C shared snapshot/gate and writer fencing; P executor/hydration receipts; accepted baseline browser cases for competing imports, Manager/history, ordinary match, championship, dirty export, reset and [postcommit render failure](../../../tests/dado-goal-browser/sp02-import-render-failure.spec.mjs); #163/#164 exact-ID export on copies | Covered by retained evidence. No new inspection or execution of excluded modes. |
| SP-02F: regression qualification and delivery workflow | Accepted main CI 7/7, targeted Node 50/50 and host 12/12; E report/scope validation | Technical evidence complete for review. Selective staging/commit/push are deferred by mission constraints; deployment is separate. |
| SP-02F: document limits | Contract §14 and the evidence boundary below | Covered. No universal crash-safety claim. |

## Evidence boundary and remaining limitations

The existing T/A fault harnesses inject exceptions before and after each traced
storage call. Their worker cases serialize the in-memory storage image and exit
a **Node worker** inside the selected boundary, bypassing engine catches/finally;
a fresh engine recovers that image. Despite T's test titles saying “real process
termination”, this is worker interruption with a deterministic Storage adapter.
It does not kill a browser, exercise its localStorage disk flush, or prove
OS/power-loss durability. Accepted native-browser tests cover selected injected
fault/reload flows; accepted bfcache tests prove document restoration, not process
termination. These evidence classes are not interchangeable.

Journal retention has one precise cleanup boundary: if `removeItem(journal)`
succeeds and then throws, or its following readback fails, the journal may already
be absent. All selected images were verified before that removal. The failing
call still blocks admission; a later clean recovery validates the complete live
snapshot before admitting it. Existing [recovery failure/retry cases](../../../web/dado-goal/global-save-transaction.test.mjs#L274)
cover both sides of this boundary. Retention claims above concern failures while
the journal is still present, not a promise to recreate a successfully removed
journal.

No additional equivalent tests are justified by the mapping. Native-browser
termination at every boundary, real quota exhaustion across browsers and every
possible cross-tab interleaving remain unqualified; none is silently claimed.
The contract requires deterministic faults and simulated termination at storage
boundaries plus real single-player browser evidence, which the retained evidence
supplies. Recovery still needs intact storage, sufficient writable space and
cooperating same-origin writers using the gate. If recovery cannot finish, the
supported result is a blocked app with retained evidence, not immediate success.
Downloads do not confirm physical disk writes; eviction/deletion or hardware
loss cannot be recovered from a missing journal. Unpersisted in-memory shootout
candidates cannot survive process loss.

E performed no dependency installation, bfcache campaign, gameplay change,
Multiplayer inspection/modification, Realistic V3 access, #160 change, staging,
commit, push, deployment or remote issue mutation.

---

# Historical BOARDLAB-131-D1 — host failure corrections

The existing host report at
`tests/dado-goal-browser/test-results/bfcache-host/report.json` records **6/12 PASS,
6/12 FAIL**: each of the four scenarios ran three times. Those artifacts were
read and preserved. No new browser acceptance is claimed by this correction.

| Report key | Result |
| --- | --- |
| `RNG_ROOT_CAUSE` | Failure A compares a fresh document's lifetime RNG total with zero after an explicit reload. In all three host runs, `stale-runtime-after-import` records 196 calls on the preserved document; the restore/stale-command equalities pass before line 250. `final-document-0` has a different identity, only its initial trusted nonpersisted `pageshow`, and 196 calls. Source and the new Node regression attribute these to module-level `start(false)` → `createMatchRoster` → `createRoster` → `pickIndex`: two 99-number Fisher-Yates roster shuffles, 98 calls each. They initialize the ordinary preview; they do not kick, roll, or write a match. |
| `RNG_FIX_GATE` | Qualification now records every RNG stack and cumulative lifecycle/explicit checkpoints. Same-document deltas must be exactly zero across deliberate catalogue start, navigation/restoration admission, stale commands, and import/hydration. On a fresh initial/reloaded document, every allowed call must have the complete roster call chain and the exact module-level preview caller; all other calls fail. A microtask captures completion of that synchronous preview independently of lifecycle timing during top-level module await. The delta from preview completion through the reload checkpoint must also be zero. No counter is reset and no literal 196 is accepted as browser evidence. |
| `OWNERSHIP_ROOT_CAUSE` | Failure B starts with an importer that owns the original Cup. Import commits and resolves its held-lock promise, but `cupLockRequest` remains set until the asynchronous Web Lock callback/token lifetime and its `finally` finish. The immediate `requestCupOwnership()` therefore returns without requesting the replacement Cup. The old `finally` only renders; it does not reacquire. The ordinary-runtime import starts without a Cup lock, explaining why that import passed. |
| `OWNERSHIP_FIX_GATE` | Import releases ownership, renders controls disabled, and awaits `cupLockSettled` before hydrating and requesting the imported Cup. Only the normal acquired-lock callback and recovery path may enable kicking. A regression delays the former token lifetime and verifies this ordering, successful replacement acquisition, read-only behavior with a foreign replacement owner, and explicit later handover. Existing pending candidates and generation checks remain intact. |
| `TARGETED_NODE_RESULTS` | **50/50 PASS**, zero skipped: 42 Cup store/actual-app adapter cases and 8 real runtime/coordinator cases. The new ownership regression failed before the production correction and passed afterward. The RNG regression executes the actual app preview with the actual roster modules and checks call-site stacks, no gameplay events/writes, and zero additional draws from a blocked start. Syntax checks and `git diff --check` also pass. |
| `MODIFIED_FILES` | D1 changes only `web/dado-goal/app.mjs`, `web/dado-goal/cup-store.test.mjs`, `tests/dado-goal-browser/sp02-bfcache.qualification.mjs`, and this report. Earlier uncommitted work is preserved. |
| `RESIDUAL_BLOCKERS` | The updated four-scenario, three-repeat authentic host qualification remains pending. Per mission scope only directly affected Node tests were run. The two previously passing scenarios retain their assertions; trusted persisted lifecycle events, document identity and actual navigation remain mandatory. No timeout increases, synthetic bfcache acceptance, dependency installation, commit, push or deployment. |

Directly affected Node command:

```bash
node --test --test-reporter=spec \
  web/dado-goal/cup-store.test.mjs \
  web/dado-goal/global-save-runtime.test.mjs
```

`HOST_RETEST_COMMAND` (use a new artifact directory to preserve the original report):

```bash
cd /home/baltimora/Progetti/labs/boardlab-sp02-closure
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/snap/bin/chromium \
SP02_BFCACHE_ARTIFACTS_DIR=/home/baltimora/Progetti/labs/boardlab-sp02-closure/tests/dado-goal-browser/test-results/bfcache-host-d1 \
bash tests/dado-goal-browser/run-bfcache.sh --repeat-each=3
```

The earlier implementation report below is historical; D1 uses the supplied host
evidence and the current targeted Node result above.

# Historical BOARDLAB-131-C — remaining SP-02 qualification

Workspace baseline: `db87fdb7b071db6b6e955fbacbeabe94ad810130`, branch
`fix/sp02-final-qualification`. No commit, push or deployment performed.

Issue [#131](https://github.com/gcomneno/boardlab/issues/131) and its
[latest comment](https://github.com/gcomneno/boardlab/issues/131#issuecomment-7695605118)
were read. Integrated evidence from PRs
[#159](https://github.com/gcomneno/boardlab/pull/159),
[#161](https://github.com/gcomneno/boardlab/pull/161),
[#162](https://github.com/gcomneno/boardlab/pull/162),
[#163](https://github.com/gcomneno/boardlab/pull/163),
[#164](https://github.com/gcomneno/boardlab/pull/164), and
[#165](https://github.com/gcomneno/boardlab/pull/165) remains accepted;
those browser scenarios were not repeated. The 7/7 main CI result is inherited
evidence at that baseline, not a result for the current uncommitted changes.
Issue #160 remains separate.

| Report key | Result |
| --- | --- |
| `BFCache_TEST_IMPLEMENTATION_GATE` | Implemented four dedicated browser cases. Authentic execution remains **UNVERIFIED** in this environment. Every traversal requires the same document identity and a trusted `pageshow` with `persisted === true`; a reload, synthetic event, missing capability or skipped test cannot pass. |
| `GENERATION_FENCING_GATE` | Runtime admission now retains its hydrated generation. Fresh reads cannot silently adopt a replacement epoch; actual write slots retain coordinator fencing. Page exit cancels queued operations. Stale runtime/Reset is blocked with an explicit IT/EN reload action. Focus and restored-page admission recheck recovery/generation. Focused Node evidence passes; authentic browser acceptance is pending. |
| `CUP_OWNERSHIP_GATE` | Page exit invalidates pending ownership acquisition and releases ownership. Restored-page admission waits for the old ownership lifetime before recovery/reacquisition. Tests cover a foreign owner, read-only restoration, explicit handover and repeated back/forward traversal. Authentic browser acceptance is pending. |
| `SHOOTOUT_INTEGRITY_GATE` | Tests compare exact canonical attempt prefixes, unique IDs, 11-attempt 6–5 half-pair/away kick due, a single deliberate twelfth attempt, exact storage images and RNG counts. Failed-save candidates retain their coordinator/snapshot across suspension, retry without reroll, and cannot overwrite a replacement epoch. Node evidence passes; browser acceptance is pending. |
| `TARGETED_NODE_RESULTS` | All seven targeted save, transaction, coordinator, runtime, archive, Cup store and shootout files pass. Direct execution reports 8/8 runtime cases and 40/40 Cup store cases. See command below. |
| `REMAINING_SP02_GAPS` | Authentic bfcache execution, including the pending-candidate case with the original `beforeunload` safeguard, still needs a capable host browser. The contract's exhaustive native-browser fault/termination matrix is not established by the selected integrated browser evidence. Node boundary fault/worker-termination coverage already exists; it is not misclassified as missing implementation. |
| `CLOSURE_READINESS` | **NOT READY** to close #131. Implemented fixes/tests are reviewable, but no authentic bfcache PASS is claimed. |

## Corrections and evidence boundaries

The previous `pageshow` handler refreshed management/Cup data while leaving the
old ordinary-match runtime live. That combination could satisfy a fresh-history
comparison and append an obsolete result. Reset also read the current epoch at
click time without checking the runtime's epoch. A document-scoped coordinator
adapter now rejects both cases before accepting a new snapshot. The persistent
V1 contracts, journal engine, canonical histories and gameplay probabilities are
unchanged.

During page exit, commands are suspended synchronously, automatic play stops,
pending acquisitions are invalidated, and Cup ownership is released. Restored
documents must pass priority recovery and the retained generation check before
refreshing their Cup or enabling controls. Obsolete documents keep their old
runtime inaccessible and display a reload action. A pending failed shot keeps
its original prepared candidate; restoration itself never creates a new draw.
If another tab owns the Cup on restoration, the pending editor can explicitly
reacquire ownership after that tab releases it without replacing the candidate.

The existing Cup adapter Node harness had stale SP-01 extraction boundaries
that cut asynchronous SP-02 functions into invalid standalone code. Its
boundaries/async assertions were updated to execute the current adapter. That
harness isolates the persistence seam; the coordinator/runtime suites use real
coordinators. Neither harness is browser acceptance evidence.

The browser suite uses a separate real HTML destination, an actual clicked link,
and browser back/forward traversal. Its per-document probe records trusted
`pagehide/pageshow` events, random-call counts and attempted persistent writes.
Each traversal attaches JSON evidence including document identity, user agent,
and `PerformanceNavigationTiming.notRestoredReasons` when available. It does
not use request interception, synthetic lifecycle events or mocked Web Locks.
The synthetic domain fixture is validated by the actual V1 portable reader.

Playwright's ordinary Chromium arguments disable bfcache. A separate config
removes only `--disable-back-forward-cache` and turns tracing/video/screenshots
off for this qualification. The application ownership, recovery and pending-shot
`beforeunload` safeguards remain active. If those safeguards or the browser's
policy prevent restoration, the test fails and reports that limitation; it
does not convert the case to a skip or dispatch an acceptance event. A null
`notRestoredReasons` alone is not evidence of restoration: Chrome documents
[`pageshow.persisted` as the required observation](https://developer.chrome.com/docs/web-platform/bfcache-notrestoredreasons).
Launch/download options follow the [Playwright BrowserType API](https://playwright.dev/docs/api/class-browsertype).

## Local execution limitation

No browser test was accepted locally:

- Cached full Chrome for Testing `149.0.7827.55` exits with code 133 before
  opening a page: `crashpad ... socket.cc:45 ... setsockopt: Operation not permitted (1)`.
- `/snap/bin/chromium --version` fails because it cannot create
  `/run/user/1000/snap.chromium` in this restricted environment.
- This checkout has no `tests/dado-goal-browser/node_modules/@playwright/test`.
  The host runner detects this and stops; no dependency was installed.

These are environment limitations, not evidence that the application restored
from bfcache or that any browser case passed.

## Targeted Node command

```bash
cd /home/baltimora/Progetti/labs/boardlab-sp02-closure
node --test --test-reporter=spec \
  web/dado-goal/global-save.test.mjs \
  web/dado-goal/global-save-transaction.test.mjs \
  web/dado-goal/global-save-coordinator.test.mjs \
  web/dado-goal/global-save-runtime.test.mjs \
  web/dado-goal/cup-archive-transition.test.mjs \
  web/dado-goal/cup-store.test.mjs \
  web/dado-goal/cup-shootout.test.mjs
```

The local `--test` reporter aggregates these as file-level results. Direct
execution of the new runtime test and repaired Cup store test also reports
their individual cases. Syntax checks, fixture validation and `git diff --check`
are separate checks; they do not replace browser execution.

## HOST_BROWSER_COMMAND

Run outside the restricted execution sandbox, using the existing locked
`@playwright/test` dependency (`1.56.1`) in this checkout. The command performs
no installation. Port 4173 must be free; the config starts its own local server.

```bash
cd /home/baltimora/Progetti/labs/boardlab-sp02-closure
PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/snap/bin/chromium \
SP02_BFCACHE_ARTIFACTS_DIR=/home/baltimora/Progetti/labs/boardlab-sp02-closure/tests/dado-goal-browser/test-results/bfcache-host \
bash tests/dado-goal-browser/run-bfcache.sh --repeat-each=3
```

The runner sets `TMPDIR` to the absolute shared
`.../test-results/bfcache-host/tmp` directory. Downloads use the absolute shared
`.../test-results/bfcache-host/downloads` directory, avoiding Snap's private
`/tmp`. Reports and attached traversal evidence are under
`.../test-results/bfcache-host/report.json` and `.../test-results/bfcache-host/results`.
To observe the browser window on a graphical host, append `--headed`.
An existing full non-Snap Chrome/Chromium executable can be supplied through
the same executable-path variable.

## MODIFIED_FILES

- `web/dado-goal/app.mjs`: runtime admission, lifecycle and reload recovery UI.
- `web/dado-goal/global-save-runtime.mjs`: document generation/lifetime guard.
- `web/dado-goal/global-save-runtime.test.mjs`: focused admission/candidate cases.
- `web/dado-goal/cup-store.test.mjs`: current asynchronous Cup adapter harness.
- `tests/dado-goal-browser/sp02-bfcache.qualification.mjs`: four authentic traversal cases.
- `tests/dado-goal-browser/support/sp02-bfcache-fixture.mjs`: validated detached V1 data.
- `tests/dado-goal-browser/fixtures/sp02-bfcache-away.html`: actual navigation destination.
- `tests/dado-goal-browser/playwright.bfcache.config.mjs`: isolated full-browser qualification.
- `tests/dado-goal-browser/run-bfcache.sh`: host/Snap runner with shared absolute paths.
- `docs/games/dado-goal/sp02-bfcache-qualification.md`: this report.

No staging, dependency installation, commit, push, deployment, Realistic V3
import or changes to gameplay probability/storage schemas were performed.
An initial overly broad `support/*.mjs` read unintentionally included existing
Multiplayer road-test helpers. They were not used, executed or modified; subsequent
inspection and tests were restricted to the SP-02 files listed here.
The known contract limitations remain: localStorage has no native multi-key
transaction; a download does not confirm a disk write; browser-deleted storage
cannot be recovered from a missing local journal.
