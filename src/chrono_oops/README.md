# ChronoOops! — A Deterministic C11 Time-Travel Laboratory

[English](README.md) | [Italiano](README.it.md)

ChronoOops! is an experimental cooperative, turn-based game in
GiadaWare BoardLands.

Two characters inhabit different years of the same mutable timeline:

- **A (1985)** investigates and changes historical decisions.
- **B (2025)** observes their consequences and interacts with the
  resulting world.

The game's fictional events can be absurd. Its computational rules
must remain explicit, deterministic, and testable.

This directory contains a playable five-mission CLI campaign
implemented with deterministic C11 engines. The following learning
sections focus primarily on the Mission 001 engine.
A native SDL2 graphical interface is also available for all five missions
on systems where SDL2 and SDL2_ttf are installed.

## Native graphical campaign and distribution

ChronoOops! provides two executable applications:

- `chrono-oops`: the five-mission terminal campaign.
- `chrono-oops-2d`: the five-mission graphical campaign.

The graphical interface supports mouse interaction, arrow-key navigation,
Enter to activate the focused control, Space to end a turn, R to restart
and Escape to return to the mission menu. Action availability is shown
directly in the interface.

### Build locally

From `src/chrono_oops`:

```sh
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --config Release
ctest --test-dir build -C Release --output-on-failure
```

The graphical target is built only when SDL2 and SDL2_ttf development
dependencies are found. The terminal campaign remains available without
these optional graphical dependencies.

### Native archives

New native archives target Linux x86-64 and Windows x86-64 only.
macOS is no longer a supported or qualified native release target;
existing native source code and historical releases are unchanged.
Archive generation and runtime qualification are separate release gates;
a platform is not considered released merely because CI is configured.
The 3D Web Edition has a separate browser support boundary: desktop
keyboard/mouse and a touch interface tested with Chromium mobile emulation.
Physical iOS/Android devices have not been qualified.
See the [Web Edition qualification](../../docs/games/chrono-oops/web-edition.md).

Extract an archive before launching its executables. CI ZIP archives
place executables in the extracted directory: on Linux run
`./chrono-oops` or `./chrono-oops-2d`; on Windows run
`chrono-oops.exe` or `chrono-oops-2d.exe`. CPack TGZ/ZIP archives
instead place executables under `bin/`: run `./bin/chrono-oops`
or `./bin/chrono-oops-2d` on Linux.

Linux graphical builds require compatible SDL2 and SDL2_ttf
runtime libraries installed on the system. Windows packaging is intended
to include the required MinGW/SDL2 DLLs. A readable system font must
be available; `CHRONO_FONT_PATH` can specify a custom font file.

The MIT license is included in the distribution.

### Version 1.3.0 — Replay and action feedback

The graphical campaign adds keyboard/mouse feedback, a completed-run
overlay, and in-memory replay tracking with persistent local progress.
Mission 001 distinguishes available, completed, blocked, and
other-player actions using colors and right-aligned icons.

Completed attempts and victories are stored under
`$XDG_DATA_HOME/chrono-oops/progress.v1` when XDG_DATA_HOME is set;
otherwise the default is
`$HOME/.local/share/chrono-oops/progress.v1`.
Preserve this file when upgrading.



## CLI campaign — Missions 001–005

All five missions are available in the terminal campaign.
Their design specifications are linked below:

- [Mission 001 — The bridge that wasn't there, then was, then was a duck.](../../docs/games/chrono-oops/mission-001.md)
- [Mission 002 — Tomorrow's loan](../../docs/games/chrono-oops/mission-002.md)
- [Mission 003 — The message that should not have arrived](../../docs/games/chrono-oops/mission-003.md)
- [Mission 004 — Two events, one cause](../../docs/games/chrono-oops/mission-004.md)
- [Mission 005 — The minute that never existed](../../docs/games/chrono-oops/mission-005.md)

The numbered sections below retain their original educational
focus on Mission 001.

## 1. Learning objectives

By studying this example, you can learn to:

1. Represent a game world using C structures and enumerations.
2. Model actions as validated state transitions.
3. Enforce turn order, action points, and prerequisites.
4. Separate immediate local effects from deferred historical effects.
5. Reconstruct future state from approved historical decisions.
6. Observe causal transitions through before/after snapshots.
7. Test deterministic behavior and rejected operations.
8. Distinguish a successful test from a universal correctness proof.

No external libraries or Python runtime are required.

## 2. Project files

| File | Responsibility |
| --- | --- |
| `chrono.h` | Public types, state structures, and API declarations |
| `chrono.c` | Action validation, state transitions, and causal propagation |
| `test_chrono.c` | Executable scenarios, regression tests, and invariants |

The authoritative design specification is:

`../../docs/games/chrono-oops/mission-001.md`

This path is relative to the directory containing this README.

The specification describes the intended game rules. Tests describe
the behavior currently verified by the implementation.

## 3. Compile and run

From the BoardLands repository root:

```sh
cd src/chrono_oops

gcc -std=c11 -O0 -g \
    -Wall -Wextra -Wpedantic -Werror \
    chrono.c test_chrono.c -o test_chrono

./test_chrono
```

The executable is a local build artifact. It is not required to
understand or modify the source files.

To avoid placing binaries in the source directory, you may instead
compile into a temporary directory of your choice.

Compilation options:

- `-std=c11`: use the ISO C11 language standard.
- `-O0`: disable optimization during introductory debugging.
- `-g`: include debugging information.
- `-Wall -Wextra -Wpedantic`: request additional diagnostics.
- `-Werror`: reject the build if warnings occur.

The tests use `assert()`. Do not compile them with `-DNDEBUG`,
which disables their assertions.

## 4. The state-transition model

The engine exposes four primary functions:

```c
void chrono_init(ChronoState *state);

ChronoResult chrono_apply(
    ChronoState *state,
    ChronoAction action
);

ChronoResult chrono_end_turn(
    ChronoState *state,
    ChronoTrace *trace
);

bool chrono_is_victory(const ChronoState *state);
```

A typical simulation follows this sequence:

```text
INITIAL STATE
     |
     v
VALIDATE ACTION
     |
     +---- invalid ----> REJECT WITHOUT STATE CHANGE
     |
     v
APPLY LOCAL OR HISTORICAL DECISION
     |
     v
END TURN
     |
     v
PROPAGATE HISTORICAL CONSEQUENCES
     |
     v
CHECK VICTORY / DEADLINE
     |
     v
NEXT PLAYER (A <-> B)
```

A turn offers two action points. The players alternate A, B, A, B.
Mission 001 has eight turns in total, not eight turns per player.

Each listed action costs one action point. Communication through
the Cronofono and consultation of the Time Lens are design-level
free operations; a general implementation of those interfaces is
not part of this C11 prototype.

## 5. Why rejected actions are atomic

`chrono_apply()` validates an action while working with a local
copy of the game state.

Only a successful action replaces the original state.

Consequently, an invalid action must not consume action points,
move a character, change objects, or alter mission progress.

This resembles a small transaction:

```text
COPY -> VALIDATE -> MODIFY COPY -> COMMIT
                       |
                       +-- failure -> DISCARD COPY
```

Read `test_invalid_action_atomicity()` for executable examples.

## 6. Two kinds of consequences

### Local actions in 2025

B may inspect or prepare the Duck machine, cross the river, enter
the tower, or recover the capsule.

These actions update the corresponding gameplay state directly.

### Historical decisions in 1985

A may approve a revised bridge design or authorize construction
of the Duck machine.

Approving a plan does not immediately rebuild the future world.
The change becomes visible when `chrono_end_turn()` propagates
the historical decision.

Duck calibration follows the same principle:

1. A reads the historical manual.
2. A records a calibration decision.
3. `calibration_pending` becomes true.
4. The current turn ends.
5. The future machine becomes calibrated.
6. The pending flag is cleared.

The calibration must preserve preparation previously completed
by B in 2025, as required by Mission 001.

## 7. Observing causality

`ChronoTrace` records:

- The world state before propagation.
- The world state after propagation.
- A principal causal action.
- The turn in which propagation occurred.
- Whether the recorded world fields changed.

For example:

```text
TURN 3
Cause: APPROVE_BRIDGE
Before: bridge_exists = false
After:  bridge_exists = true
Changed: true
```

This is an illustrative representation of the values available
through the trace structure, not a built-in logging format.

The current trace is deliberately limited. It does not represent
a complete dependency graph or separately record every local
action performed during the turn.

World changes are compared field by field rather than using
`memcmp()` on C structures. Structure padding is not gameplay
data and should not influence semantic equality.

## 8. The two Mission 001 strategies

### Strategy A — Repaired Bridge

A obtains historical plans, B identifies the bridge defect, and
A approves the correction.

The repaired bridge becomes available after turn 3.

B reaches the tower and retrieves the capsule on turn 6.

Expected result:

- Mission victory on turn 6.
- Two turns remaining.
- No Tide Register.

### Strategy B — Pendulum Duck

A approves an improbable river-crossing machine.

B prepares it, A corrects its historical calibration, and B
subsequently crosses the river.

The onboard recorder automatically acquires the Tide Register.

Expected result:

- Mission victory on turn 8.
- Tide Register acquired.
- No turns remaining.

Neither strategy is universally better: one prioritizes speed,
while the other completes the optional objective.

## 9. Reading the tests

Recommended study order:

1. `run_route()` — first three turns of both strategies.
2. `test_complete_bridge_mission()` — complete bridge scenario.
3. `test_complete_duck_mission()` — complete Duck scenario.
4. `test_historical_trace()` — causal before/after evidence.
5. `test_invalid_action_atomicity()` — rejected transitions.
6. `test_deterministic_replay()` — equal inputs, equal outputs.
7. `test_mission_deadline()` — eight-turn deadline.

The test suite has demonstrated these representative behaviors.
It has not exhaustively explored every possible action sequence
or formally proved all possible game states correct.

## 10. Student experiments

Try these exercises in a separate working copy or branch:

**Exercise A — Action-point accounting**

Attempt a third action in a turn. Predict the returned result
and verify that the state remains unchanged.

**Exercise B — Missing historical information**

Attempt to select the repaired bridge before B identifies the
defect. Explain which prerequisite prevents the action.

**Exercise C — Delayed propagation**

Observe `bridge_exists` immediately before and immediately
after turn 3 ends. Explain why the values differ.

**Exercise D — Deterministic replay**

Run identical sequences from two independently initialized
states. Compare their meaningful fields and causal traces.

**Exercise E — Time Lens extension**

Design an additional trace representation that records local
actions without inventing causes or altering the outcome.

Preserve the existing tests when experimenting.

## 11. Current boundaries

Implemented and exercised:

- Deterministic C11 state transitions.
- Alternating turns and action-point limits.
- Action validation and rejection.
- Historical bridge and Duck creation.
- Deferred historical Duck calibration.
- Capsule recovery and Tide Register acquisition.
- Mission victory and deadline.
- Representative causal trace and replay tests.

Not implemented in this prototype:

- Complete RPG systems.
- Network multiplayer.
- AI-controlled cooperative companion.
- General inventory or geographical grid.
- Future-action debt mechanics.
- Automatic planning or search.
- Full causal dependency graph.
- Exhaustive state-space verification.

## 12. Engineering principle

The implementation should be understandable without requiring
the original author's explanations.

Prefer explicit rules, precise names, small functions,
focused tests, and comments that explain design decisions.

A game may be absurd. Its implementation must be explainable.

## Optional 3D frontend: Missions 001 and 002

Build with raylib 5.5 (downloaded by CMake if unavailable):

```sh
cmake -S src/chrono_oops -B build/chrono-3d -DCHRONO_ENABLE_3D=ON
cmake --build build/chrono-3d -j
./build/chrono-3d/chrono-oops-3d
```

Choose I/E for language, then 1/2 for mission. Mission 001 retains its difficulty
selection, Hall of Fame and existing saves. Mission 002 uses the C11 rules and
shares SDL2's REPLAY progress file, without modifying Mission 001's records.

Mission 002 controls: TAB toggles actions; arrows select; ENTER or left click
executes; SPACE ends the turn; R starts a fresh attempt; ESC returns to missions.
The HUD shows action points, borrowed/installed module, pending production,
historical origin and debt. Orange links show an outstanding origin; green links
show historical propagation settling the debt. Gray actions are unavailable;
a red action would cause a paradox and is rejected without spending points.

For a complete manual check, follow the six-turn sequence in
[Mission 002](../../docs/games/chrono-oops/mission-002.md). After borrowing,
try destroying the design on turn 3: state and points must remain unchanged.
Approval must leave the debt open until SPACE propagates it. Complete turn 6,
check the result, press R and win again: victories increase once per attempt,
the best turn remains 6, and the next launch reloads the record. Check both
languages and resize the window before clicking actions.

```sh
ctest --test-dir build/chrono-3d --output-on-failure -R 'chrono-(3d|replay|mission-00[12])'
```

The frontend test drives the actual Mission 002 input and HUD code with inert
rendering calls. It checks the complete route, causal feedback, scaled mouse
coordinates and replay, but does not replace a graphical check on an X11/display
session. Engine qualification also covers the Mission 001 bridge and duck routes.

### Shared animations: 001 → 002

The procedural clips in `graphics3d.c` share M001's 2.4-second duration,
poses and interpolation:

| M001 clip | M002 actions |
| --- | --- |
| Archive walk | Consult archive |
| Folder and turning pages | Identify design |
| Approval stamp | Record origin, Approve production |
| Checklist and magnifier | Verify documentation |
| Inspection approach, bend and return | Inspect Cronophone, Borrow module, Install module, Reactivate Cronophone, Confirm stability, Complete mission |
| Waiting bubble | Wait, for either character |

Inspection targets the borrowed module or the Cronophone's front panel.
Only `CHRONO_M002_OK` starts presentation; rejection leaves its cursor
unchanged. Execution and end-turn input wait until the clip finishes;
restart clears presentation. Destroy design uses its state-driven visual
outcome without inventing a new clip. Bridge and duck effects remain M001
only. Animation data never enters C11 mission state or REPLAY.
