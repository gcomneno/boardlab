# ChronoOops! v1.4.0 — Campagna 3D / 3D campaign

## Italiano

La campagna ChronoOops! arriva in 3D su **Linux x86-64**: tutte le
missioni 001–005 sono giocabili nel frontend raylib, con diorami,
animazioni, conseguenze visive, HUD IT/EN scalabile, REPLAY e progressi
locali. Le regole deterministiche C11 restano quelle della campagna.
Le missioni 004 e 005 completano il percorso integrato dalla PR #150;
l'issue #136 è chiusa.

Pacchetto candidato: `chrono-oops-3d-1.4.0-Linux-x86_64.zip`, con font,
asset e licenze. Estrarre tutto e avviare `./chrono-oops-3d` nella cartella
estratta. Non separare `assets/` dall'eseguibile. Non servono sudo o
installazione; occorrono un desktop Linux, OpenGL 3.3 e librerie X11/GL.
Il candidato precedente, compilato su Ubuntu 26.04, richiede GLIBC 2.43.
La build Ubuntu 24.04 è predisposta in GitHub Actions: compatibilità e
nuovo SHA-256 restano da verificare alla sua esecuzione.
Verificare il download con `sha256sum -c chrono-oops-3d-1.4.0-Linux-x86_64.zip.sha256`.
Conservare i salvataggi in `$XDG_DATA_HOME/chrono-oops` oppure
`~/.local/share/chrono-oops` durante l'aggiornamento.

I pacchetti CLI/SDL2 e i relativi flussi di packaging sono conservati.
Questa release candidata non offre pacchetti 3D collaudati per Windows
o macOS. Il playtest desktop delle missioni 004–005 è quello accettato
nella PR #150; il nuovo ZIP è verificato separatamente come descritto
nel rapporto di verifica. Tag e pubblicazione restano da eseguire.

## English

The ChronoOops! campaign comes to 3D on **Linux x86-64**: all missions
001–005 are playable in the raylib frontend, with dioramas, animations,
visual consequences, scalable IT/EN HUD, REPLAY and local progress.
The deterministic C11 campaign rules are preserved. Missions 004 and
005 complete the campaign integrated in PR #150; issue #136 is closed.

Candidate: `chrono-oops-3d-1.4.0-Linux-x86_64.zip`, including fonts,
assets and licenses. Extract everything and run `./chrono-oops-3d` from
the extracted folder. Keep `assets/` beside the executable. No sudo or
installation required; a Linux desktop, OpenGL 3.3 and X11/GL runtime
libraries are required. The previous Ubuntu 26.04 build requires GLIBC 2.43. The Ubuntu 24.04
GitHub Actions build is prepared; compatibility and the new SHA-256
remain pending execution.
Verify with `sha256sum -c chrono-oops-3d-1.4.0-Linux-x86_64.zip.sha256`.
Preserve `$XDG_DATA_HOME/chrono-oops` or `~/.local/share/chrono-oops`
when upgrading.

Existing CLI/SDL2 packages and packaging workflows are preserved.
This candidate provides no qualified 3D packages for Windows or macOS.
The accepted desktop playtest for Missions 004–005 is reused from
PR #150; the new ZIP is checked separately in the verification report.
Tagging and publication are pending.

References: [PR #150](https://github.com/gcomneno/boardlab/pull/150),
[issue #136](https://github.com/gcomneno/boardlab/issues/136).
