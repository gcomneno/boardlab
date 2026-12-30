# ChronoOops! 3D Web Edition

[English](web-edition.md) | [Italiano](web-edition.it.md)

Issue [#176](https://github.com/gcomneno/boardlands/issues/176). No public release
is implied by a web build or this document. The gameplay reference is the
native `chrono-oops-v1.4.0` tag
`af0f9c281a16b385da1e4e0c2a0ebd01e60e2b53`. The P0 baseline main
`7cd6bcf461e89b9fa97dcf6bb9778997161efb34` differs only in CMake,
documentation and 2D test changes in ChronoOops sources, not 3D game rules.


## P1 playtest refinement (#195)

All five missions now display a persistent goal in IT/EN. Mission 001 is the HUD reference: the other missions open with the taller diorama, lower state/status lines and a central action overlay on demand (Tab). Executed Mission 001 decoys use the same one-AP engine path in Easy and Hard; blocked actions still spend nothing. Historical Hall entries are preserved; Easy-mode scores from the prior free-decoy rule may not be directly comparable. Physical iPhone usability is a separate follow-up; this change does not qualify mobile devices.

## Architecture / limitations

The identical deterministic C11 engines and five existing raylib/diorama
frontends are compiled to WASM. The only renderer portability branch is the
custom lighting shader's GLSL ES 100 syntax. The existing logical canvas
and pointer mapping remain unchanged. Raylib 5.5's Web implementation
of `WindowShouldClose()` yields asynchronously through `emscripten_sleep`;
the web build links Asyncify to preserve the existing frame loop, including
animations. This implementation is intentionally qualified on actual browsers,
not advertised as performance parity with native GPU rendering.
Esc stays in the game and returns to a selector rather than closing a tab.
Mission 001 English labels use the action ID, not shuffled menu index.

The browser shell hosts the canvas, focusable controls description,
loading/failure feedback, and save status. The game is a canvas application
with desktop keyboard/mouse and a touch control panel, not a fully
screen-reader-operable HTML game. Touch uses
large Setup/Play buttons for language, mission, difficulty, action menu,
arrows, confirm, end turn, restart, return, Hall and initials; the actual
canvas also accepts taps. The panel appears for coarse primary pointers,
keeps the original 1280x720 backing and scales it uniformly to portrait or
landscape; landscape is recommended for readability. A bounded browser
queue sends one touch event per frame through the existing raylib input
path; drags/multi-touch are not gameplay actions. Native input is unchanged.
Qualification uses real Chromium mobile emulation, not physical iOS/Android
devices; hardware/browser combinations outside the tested environments
are not claimed. No remote backend, network
multiplayer, account, analytics, audio source, or native save access.

Web persistence uses a separate versioned IDBFS mount
`/chrono-web-saves-v1`, an exclusive per-origin Web Lock (one tab owns
writes), an asynchronous initial load before session open, the existing
validated C11 files/atomic virtual rename, and an awaited IndexedDB flush
before reporting success. On the Web we do not call POSIX fsync on the
temporary file: Emscripten Asyncify would flush the entire IDBFS mount
before the virtual rename. The sole durable flush follows the rename;
native fsync is unchanged. On mount/lock failure the gameplay continues
without durable saves. On write failure the adapter stops subsequent
flushes and reports failure, leaving the previous committed transaction
authoritative; reload to retry. Wait for save confirmation before leaving.
Only completed wins/scores are saved, not an unfinished run. Same-origin
data can be deleted by the browser or user, and private mode/origin changes
are not durable backup. Native paths and storage contracts are unchanged.

## Pinned toolchain and reproducible local package

Use Emscripten SDK tag 3.1.64 (commit
`0b3bcbc3b005cbb811d48e497eabcc6846d43001`,
compiler `a1fe3902bf73a3802eae0357d273d0e37ea79898`) and raylib tag 5.5
(`c1ab645ca298a2801097931d1079b10ff7eb9df8`). Obtain SDK from the
[official repository](https://github.com/emscripten-core/emsdk) and activate
`./emsdk install 3.1.64; ./emsdk activate 3.1.64`. Obtain
[raylib 5.5](https://github.com/raysan5/raylib/tree/5.5) from the official
repository. Use Debian fonts-dejavu-core 2.37-8, package SHA-256
`86635b3d25b3655fc11cb3ecc3af59f0bf19643b02b94f2de48bd10253cdba12`.
The build script verifies individual TTF identities.

```sh
scripts/build-chrono-3d-web.sh /path/to/emsdk /path/to/raylib \
    /path/to/extracted/usr/share/fonts/truetype/dejavu \
    /path/to/extracted/usr/share/doc/fonts-dejavu-core/copyright \
    /path/to/new-output
```

The script verifies source revisions and compiler; builds in a new directory;
does not install system packages, alter the source checkout or deploy.
Package contains index.html, index.js, index.wasm, index.data, bilingual
README and licenses. Existing user-owned models and Kenney Nature Kit CC0
scenery are preloaded with pinned DejaVu fonts. License notices include
BoardLands MIT, raylib and external dependencies, Emscripten, DejaVu, Kenney.
No external runtime requests. Start the extracted package via
`python3 -m http.server 8000 --bind 127.0.0.1`, open localhost port 8000.
Do not use file://. The ZIP is structured for later itch.io qualification;
actual itch hosting/iframe storage requires separate approval and verification.

## Qualification

The browser harness runs through the real keyboard/mouse entry point, not
a parallel implementation. Compile the native reference and run the
pinned Playwright 1.61.1 harness as in
`.github/workflows/chrono-oops-web.yml`; Chromium launch can use its pinned
headless binary, Firefox may need a headed Xvfb/Mesa environment. The
Chromium touch lane completes all five missions using only touchscreen taps and visible
controls at 844x390, 390x844 and 667x375, including orientation changes,
arrow/confirm, rejected drag, Hall initials and durable replay/reload.
Evidence compares accepted/rejected actions, turn/AP, propagated state,
victory and restart trace rows against the actual native C11/session
functions. The harness covers Hall entry, REPLAY wins, same-origin reload,
second-tab storage fencing, failed IndexedDB write and unavailable
storage, responsive canvas and browser errors. New browser work does not
replace native regression CI or the separate Windows/SDL investigation.

The second playtest refinement shares Mission 001's full 1280x720 orthographic
camera, background, temporal captions and central action-menu styling in
Missions 002–005. Each mission keeps its own props and status indicators.
The objective appears once at the top; the lower line reports actual
feedback. Extended mission action lists use stable mixed presentation orders,
independent of the action identifiers, core rules and save format.

The mission selector and both setup screens accept mouse/touch and their
keyboard shortcuts. All five missions offer Easy (action availability
indicators) and Hard (no action availability indicators). Mission rules,
history and persistence remain unchanged; extended-mission replay records
are not separated by difficulty. Their mission-status details are inside
the action menu, leaving the main HUD concise.

The TAB/Actions footer button opens and closes the same action menu as the
keyboard shortcut without consuming an action. SPACE/End turn and ESC/Exit
are clickable footer controls with the same keyboard behavior. Arrow/Enter
hints are shown only inside the action menu. Labels are shown on hover
or a brief touch tap over relevant scene objects and characters; labels
use rendered positions, are hidden by menus and do not trigger actions.

Review the exact run evidence before declaring a release or closing any
production hosting work. Primary toolchain guidance:
[raylib web](https://github.com/raysan5/raylib/wiki/Working-for-Web-(HTML5)),
[Emscripten runtime](https://emscripten.org/docs/porting/emscripten-runtime-environment.html).
