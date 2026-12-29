# Guida allo sviluppo

[English](development.md) | [Italiano](development.it.md)

Questa guida permette di preparare e verificare BoardLands partendo da un clone
pulito del repository.

## Requisiti

- Git;
- Python 3.12 o successivo;
- `uv`.

Non sono richieste installazioni globali di Ruff, mypy o pytest.

## Preparazione iniziale

Dalla directory in cui si vogliono conservare i progetti:

```bash
git clone https://github.com/gcomneno/boardlab.git
cd boardlab
uv sync --group dev
```

`uv sync`:

1. crea `.venv` quando necessario;
2. installa BoardLab come package modificabile;
3. installa gli strumenti di sviluppo;
4. utilizza le versioni registrate in `uv.lock`.

## Verifica completa

Eseguire dalla radice del repository:

```bash
scripts/check-repository.sh
```

Questo è l'entrypoint canonico della validazione locale ed esegue sia i
controlli della toolchain Python sia i controlli repository-wide relativi alla
documentazione e alla pubblicabilità.

La validazione comprende almeno:

- Ruff format;
- Ruff lint;
- mypy strict;
- pytest;
- validazione della documentazione bilingue;
- controllo dei contenuti pubblicabili;
- controllo della sintassi degli script shell;
- controllo del whitespace Git.

Tutti i controlli devono terminare con successo prima di creare un commit.

## Selezione della CI generale

`.github/workflows/ci.yml` esegue sempre **Select CI jobs** e **Validate
repository**. La validazione comprende i controlli completi sopra descritti
e tutti i sette moduli di test JavaScript esistenti di Tre Sigilli (`node --test
web/tre-sigilli/*.test.mjs web/tre-sigilli/test.mjs`). Sono test di modulo,
non smoke test di Tre Sigilli in un browser reale; non esiste un job browser
dedicato a Tre Sigilli. La copertura browser esistente di Dado Goal è specifica
per quel gioco.

| Job/gruppo | Input verificati |
| --- | --- |
| Select CI jobs | Base/head immutabili della PR, intera storia Git, diff completo rispetto al merge-base; selettore e workflow restano input condivisi. |
| Validate repository | Intero checkout, sorgenti/test/toolchain Python, documentazione e manifest bilingue, moduli di test web Tre Sigilli e fixture. |
| Android UI Test M1; Build Android debug APK; Build Android unsigned release APK | `android/`, configurazione/wrapper Gradle, dominio condiviso `kotlin/` (source set in `android/app/build.gradle.kts`); fixture Tre Sigilli mantenute prudenzialmente. |
| kotlin-parity | `kotlin/`, `tests/fixtures/tre_sigilli/`, `scripts/check-kotlin-parity.py`, compilatore verificato. |
| Dado Goal browser smoke | Harness/lockfile `tests/dado-goal-browser/`, `web/dado-goal/`, Worker `cloudflare/dado-goal/`, migrazioni D1/cataloghi/asset; classificazioni degli script/test Dado già esistenti conservate. |

Lo smoke Dado serve il repository per la sola app Dado; gli import relativi e
il binding asset del Worker fanno riferimento agli alberi web/Worker Dado.
La configurazione di build Android e la parity Kotlin non consumano Markdown
né asset indipendenti di ricerca/web. Il validatore manuale separato della
distribuzione Dado analizza README/docs; **non** è uno step di questo workflow
CI e resta necessario per le modifiche alla distribuzione. Gli input di
documentazione non Markdown (incluso il contratto JSON di distribuzione Dado),
la configurazione root/toolchain, i nuovi alberi di ricerca/giochi non mappati
e i sorgenti Python condivisi continuano ad attivare tutti i job opzionali.

I percorsi indipendenti classificati per la sola validazione sono
`src/chrono_oops/` (policy esistente con workflow separati), `web/tre-sigilli/`,
`research/tre-sigilli/classic-oracle/`, `research/hyperdomino/exp001/`,
`README.md` e `README.it.md` nella root, `docs/**/*.md` e il manifest esatto
`.github/bilingual-docs.json`. Le campagne sperimentali scientifiche restano
separate: la CI ordinaria non qualifica i risultati della ricerca esaustiva.
Le modifiche miste sommano i gruppi interessati; qualsiasi input non
classificato attiva tutti i job. In particolare la PR #180 Hyperdomino modifica
anche `src/boardlab/` e `tests/`, quindi seleziona ancora tutti i job.

Il selettore stampa i conteggi per classe di percorso o il primo percorso non
classificato e attiva sempre tutto per eventi non PR o rilevamento del diff
incompleto/fallito. Considera entrambi i lati delle rinomine e tutti i percorsi
eliminati. ID dei job, nomi dei check e branch protection non sono modificati;
i tre nomi Android, Kotlin parity e Dado Goal browser smoke descrivono
correttamente il rispettivo ambito.

### Confronto della selezione storica (#172)

La PR #171 contiene 32 file modificati (web Tre Sigilli, ricerca, README/docs e
manifest bilingue). Rieseguendo quella lista esatta con il selettore originale
si selezionano tutti e tre i gruppi opzionali, coerentemente con il
[run 51845015155](https://github.com/gcomneno/boardlands/actions/runs/51845015155).
Il nuovo selettore non seleziona nessuno dei gruppi opzionali estranei: 7 job
eseguiti diventano 2, mantenendo la validazione e aggiungendo i test di modulo
Tre Sigilli. Le durate approssimative nei log storici dei cinque job evitati
sono 199 s (APK unsigned), 424 s (smoke Dado; la issue originale riporta 7m8s),
339 s (UI Android), 151 s (APK debug) e 21 s (parity Kotlin). La loro somma,
circa 18m54s di attività registrata dei runner, è una **stima ipotetica**, non
un risparmio misurato a tempo di orologio né una nuova misurazione. La nuova
validazione comprende ulteriori operazioni Node; parallelismo, preparazione e
code dei runner influenzano il tempo trascorso effettivo.

## Formattazione automatica

Quando Ruff segnala file non formattati:

```bash
uv run ruff format .
```

Dopo la formattazione, ripetere la verifica completa.

## Aggiornamento delle dipendenze

Per aggiornare intenzionalmente il lock file:

```bash
uv lock --upgrade
uv sync --group dev
```

Il diff di `uv.lock` deve essere revisionato e committato insieme alla modifica
che richiede l'aggiornamento.

## Aggiunta di una dipendenza di runtime

```bash
uv add nome-pacchetto
```

Le dipendenze di runtime devono essere necessarie al funzionamento di BoardLands,
non soltanto allo sviluppo.

## Aggiunta di una dipendenza di sviluppo

```bash
uv add --dev nome-pacchetto
```

Gli strumenti di test, linting, typing e manutenzione appartengono al gruppo di
sviluppo.

## Controllo prima del commit

Eseguire prima la validazione completa:

```bash
scripts/check-repository.sh
```

Poi controllare esplicitamente lo stato Git:

```bash
git diff --check
git status -sb
```

`git diff` non mostra i file non tracciati. Usare sempre anche `git status`
prima di considerare completo il contenuto di un commit.

Prima del commit finale della preparazione didattica è inoltre necessario
eseguire uno staging audit separato sui soli file intenzionali.
