# Dado Goal — Changelog

Original football-themed dice game invented by
Giancarlo Cicellyn Comneno during childhood.

Format: https://keepachangelog.com/en/1.1.0/

## [Unreleased]

### Qualification — M034 V2 LOCAL — 2026-11-20 — NOT DEPLOYED

- LOCAL QUALIFICATION PASS: regression (38/38 Node, 9/9 SQLite), local
  HTTP/SQLite authority, Playwright road test (2 passed) and user-confirmed
  manual Monza–Roma completion. Public V1 remains active; no deployment,
  remote D1 migrations or production V2 activation authorization.
  See [the qualification report](m034-v2-local-road-test.md) for evidence,
  fixes and remaining limitations.

### Added — November 2026 digital evolution

- Championship tournaments with fixtures, standings and persistent progress.
- Manager career flows and cumulative player statistics.
- Global save and recovery for Manager and tournament state.
- French, German and Spanish league catalogues alongside existing Italian and English competitions.
- Extended match rules, set pieces, player events and individual statistics.
- Configurable random per-match roll counts in single-player.
- Additional substitution pressure late in matches.
- Refined tournament dashboard, navigation, player shirts and Manager statistics.
- Official GiadaWare footer and English/Italian localization refinements.

### Fixed

- Tournament standings synchronized with the selected matchday.
- Crash-safe tournament simulation persistence.
- Single-player random-roll localization kept separate from multiplayer AUTO.
- Tournament and career navigation panel alignment.


## [Multiplayer 1.0.0] — 2026-11-09

### Added — Online multiplayer release

- Released the authoritative two-player online multiplayer track.
- Added durable Cloudflare D1 match lifecycle, recovery and authoritative
  roll persistence.
- Added real-team and player catalogue support for Serie A, Serie B,
  Premier League and Championship 2024.
- Added synchronized match commentary, statistics, disciplinary events,
  substitutions and extraordinary narrative events.
- Completed issue #69 multiplayer extraordinary-event parity, including
  narrative VAR after eligible goals and resolved penalties.
- Added penalty taker identity and authoritative goal-scorer identity to
  the visible match chronicle.
- Preserved scored penalties as a single visible penalty event while
  retaining the authoritative goal object for score and statistics.
- Qualified multiplayer control synchronization after live catalogue reloads.
- Multiplayer AUTO behaviour remains intentionally distinct from single-player.

### Qualification

- Mandatory merged-code road test: PASS.
- Match creation: HTTP 201.
- Authoritative rolls: HTTP 200.
- Goal chronicle rendering: PASS.
- Penalty taker rendering: PASS.
- Scored-penalty duplicate suppression: PASS.
- CI for road-test fixes and goal-chronicle fix: PASS.

### Added — Optional team management and real football catalogue (#29)

- Added a replaceable real-football catalogue provider architecture.
- Added real team and player identities while preserving the original
  quick-match `createRoster()` fallback.
- Added optional team selection and match-local roster mapping without
  changing dice mechanics, scoring or match probabilities.
- Added descriptive manual player ratings, simulated match history,
  statistics and versioned local JSON import/export.
- Added explicit API-Football ingestion tooling with provider-side pacing.
- Persisted normalized catalogue snapshots in Cloudflare D1 so normal
  gameplay does not call the external football provider.
- Qualified the Serie A 2024 snapshot with 20 teams and 652 players.
- Qualified the public catalogue endpoint with HTTP 200 and restricted
  CORS access from the canonical GitHub Pages origin.
- Preserved official provider team/player names and identifiers unchanged.
- Kept standings, seasons, cups and reports outside the initial MVP.


### Added — Handmade dice visual identity (#28)

- Integrated a generated illustration inspired by the four
  original handmade Dado Goal dice.
- Added a responsive visual theme to the multiplayer page.
- Preserved the original reference photograph separately.
- Kept game rules, mathematical engine and multiplayer
  JavaScript unchanged.
- Qualified image delivery and the same-origin CSP policy.
- Completed Chromium visual acceptance on 2026-10-25.
- Further framing and contrast refinements remain optional.


### Added — Online multiplayer laboratory (#27)

- Python authoritative match manager with distinct player seats,
  private invitations, validated turns and secure server-side dice.
- Versioned JSON wire schema with strict state validation.
- HTTP API for match creation, joining, snapshots and rolls.
- Revision-based synchronization and idempotent roll requests.
- HTTP framing and input-validation regression tests.
- Same-origin multiplayer browser interface using HTTP polling.
- Successful manual acceptance: two Chromium windows completed
  a match with synchronized authoritative state.
- Python/JavaScript parity verified across 800 transitions.

### Historical multiplayer limitations

The following limitations applied to the initial multiplayer laboratory
described above and were subsequently resolved before Multiplayer 1.0.0:

- Multiplayer was verified only on localhost.
- Matches were stored in process memory and did not survive restart.
- Browser refresh lost the current seat credential.
- Session expiry, rate limiting and durable recovery were pending.
- Multiplayer was not publicly deployed.
- GitHub issue #27 remained open pending remote-player acceptance
  and operational requirements; it was subsequently completed and closed.


### Added — Historical reconstruction

- Document the original game and its four handmade dice.
- Distinguish original, digital and evolution variants.
- Reconstruct the deterministic state and action model.
- Implement exact probability calculations.
- Introduce model and probability tests.
- Add English and Italian game documentation.

Reference: `f96fbe2` (2026-10-24).

### Browser release

Dado Goal 1.0 — Playable MVP was published on GitHub Pages
on 2026-10-24 and subsequently verified publicly.

- Two local players on the same device.
- Original confirmed dice rules and match scoring.
- Animated dice and configurable match length.
- Free browser access without registration.
- Public URL: https://gcomneno.github.io/boardlands/dado-goal/
- Deployment commit: `44854a7` on `gh-pages`.
- Deployment workflow completed successfully.
- HTTP 200 verified for the published game.
- Browser source integrated locally into `main`
  at commit `9358399` (not pushed as part of M0).

This release does not include online multiplayer.

## [1.1.0] — 2026-11-08

### Added — Single-player evolution

- Added optional real-team and player catalogue support while preserving the
  original quick-match fallback.
- Added team selection, roster identity, match-local player mapping,
  statistics and commentary.
- Added configurable AUTO play with:
  - all remaining hands;
  - team-specific automation;
  - bounded hand count;
  - configurable die-roll delay;
  - independent delay between completed hands;
  - immediate interruption with resumable manual play.
- Added match events for yellow cards, red cards, injuries and substitutions,
  preserving the five-substitution limit and active-player invariants.
- Added rare extraordinary narrative events for weather, external
  interference and technical incidents.
- Added narrative VAR review at 0.10% probability after an eligible goal or
  resolved penalty; the original dice result and score remain authoritative.
- Added equivalent Italian and English extraordinary-event commentary.
- Added deterministic and statistical regression coverage for extraordinary
  events and probability boundaries.

### Fixed

- Corrected the AUTO inter-hand default from 0.35 to 0.4 seconds so it is
  valid for the configured HTML `step="0.1"`.

### Qualification

- Targeted single-player event tests: 40 passed.
- Full repository validation: 689 pytest tests passed.
- Ruff, mypy, bilingual documentation, public-content and whitespace gates:
  PASS.
- GitHub CI for the final road-test fix: 5/5 checks passed.
- Manual single-player road test: PASS.
- Multiplayer behaviour was not modified by this release.

## Historical evidence

### 2026-10-24

- `f96fbe2`: original rules and mathematical model.
- `44854a7`: playable browser MVP published to GitHub Pages;
  deployment and public HTTP availability verified.
- `9358399`: published browser source integrated into local `main`.

## Maintenance policy

Game-specific rules, mathematical models, probability
analysis, Web interfaces, tournaments and versions
belong here.

Shared BoardLands infrastructure belongs in the root
`CHANGELOG.md`.
