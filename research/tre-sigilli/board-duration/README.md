# Tre Sigilli — board-size and maneuver-duration qualification

[English](README.md) | [Italiano](README.it.md)

Issue #170, research only. Base: `8327d5dc2121aa83bc2800f35d6abaac332d01aa`.
The [frozen protocol](PROTOCOL.json), [SHA](PROTOCOL.sha256) and
[pre-run wording erratum](PROTOCOL-ERRATUM.txt) fix hypotheses, thresholds,
seeds and resource limits before computation. No production preset,
rules engine, UI, release or deployment is changed.

## Verdict

| Board | Recommendation | Maneuver budget | Basis |
|---|---|---:|---|
| Mini 3×3 | KEEP as research candidate for introduction | 8 | All frozen introductory thresholds PASS; 12 also passes; 4 is first-player win |
| Classic 4×4 | KEEP canonical | 12 | Exact reference reproduced; alternative durations affect decisive configurations |
| Experimental 5×5 | INCONCLUSIVE | 16 | Bounded samples show skill sensitivity, insufficient strategic-balance evidence |
| Experimental 6×6 | INCONCLUSIVE | 20 | Bounded samples show skill sensitivity, exact infeasible under budget |

Mini KEEP is a recommendation to retain the research candidate, **not**
approval of a production preset. Prefer the shorter tested successful
Mini duration (8 rather than 12 maneuvers) for an introductory candidate;
human usability still untested. Do not remove either larger experimental
board based on this evidence.

## Rules and pre-registered method

Mini: nine cells, two seals per side, four placement turns and eight
reference maneuver turns (12 total). NORTH starts, turns alternate,
orthogonal one-cell slides into empty cells, territory is occupied cell
and orthogonal neighbor influence; strictly greater influence controls
a cell. Blocking or turn limit ends play and territory determines the
winner. Other sizes retain existing seal counts and placement phase.
Tested maneuver budgets: Mini 4/8/12, Classic 8/12/16, 5×5 8/16/24,
6×6 12/20/28. All even: equal opportunities absent early blocking.
Only the research turn stop varies. The canonical rules and web engine
are reused; Mini uses an isolated bitmask research kernel cross-checked
against direct grid operations at every structural layer. For 4×4 exact
maneuvers the canonical bitmask kernel is called with role-preserving
turn parity, and for existing browser sizes the web engine's validated
turn is mapped to actual remaining budget up to the bounded search
depth. Sampled reference states explicitly agree with production
terminal/outcome/score and legal actions. No extra production engine.

The frozen introductory thresholds are operational screening criteria:
exact initial draw; at least half the openings preserve it; 10–80%
decisive completed-placement outcomes with at least 2% wins for each
side; absolute uniform-random net bias at most 0.10; positive exact
versus random net outcome in both roles; no illegal moves and local
alpha-beta depth-2 p95 at most 100 ms. These are not universal fairness
or human-difficulty guarantees.

## Exact results

The Classic reference gate passed: initial value zero, 16/16 openings
draw, 26,236 SOUTH wins / 105,532 draws / 28,392 NORTH wins at the
160,160 completed placements, random probabilities match the qualified
TS-M002 oracle within the frozen tolerance. The separate historical
14-minute canonical Python parity campaign was not repeated.

| Board | Maneuvers (total turns) | Initial value NORTH | Optimal openings | Post-placement SOUTH / draw / NORTH | Decisive | Uniform-random net NORTH−SOUTH |
|---|---:|---:|---:|---|---:|---:|
| Mini | 4 (8) | +1 | 1/9 | 124 / 312 / 320 | 58.73% | +0.416 pp |
| Mini | 8 (12) | 0 | 9/9 | 172 / 328 / 256 | 56.61% | +0.109 pp |
| Mini | 12 (16) | 0 | 9/9 | 244 / 352 / 160 | 53.44% | +0.083 pp |
| Classic | 8 (14) | 0 | 16/16 | 36,792 / 81,836 / 41,532 | 48.90% | +0.105 pp |
| Classic | 12 (18) | 0 | 16/16 | 26,236 / 105,532 / 28,392 | 34.11% | +0.105 pp |
| Classic | 16 (22) | 0 | 16/16 | 16,652 / 126,284 / 17,224 | 21.15% | +0.096 pp |

All 756 ordered completed-placement Mini configurations are reachable
by alternating placement. With only four maneuvers, the central first
placement (zero-based cell 4) alone gives NORTH a forced win; the other
eight openings draw. Nearly zero random-play bias **does not** reveal
this exact first-player advantage. With eight or twelve maneuvers all
openings draw; both satisfy the introductory thresholds. Mini reference
requires 7,138 structural layer states and evaluates 22,257 legal
transitions; every such structural position is also cross-checked
against direct grid move sets, successors and territorial scores.

For duration sensitivity the frozen threshold is a change of initial
minimax or at least 10 percentage points in decisive placement share
or uniform-random net bias. Mini passes via the changed initial value;
Classic passes via decisive share changes +14.80 pp and −12.96 pp
relative to its canonical duration. The Classic initial draw and all
opening values remain unchanged. Exact minimax is integer; random
probabilities are deterministic Float64 recurrence values, not sampled
probabilities or exact rationals. A configuration count is distinct
from probability over actual game histories (especially nonuniform
placement policies).

## Feasibility and bounded larger-board screens

| Reference board | Completed-placement configurations | Structural layer states | Direct two-bit value table |
|---|---:|---:|---:|
| Mini | 756 | 7,138 | 1,785 B |
| Classic | 160,160 | 2,138,617 | 534,655 B |
| 5×5 | 75,710,250 | 1,308,055,476 | 327,013,869 B |
| 6×6 | 64,055,087,712 | 1,359,472,389,739 | 339,868,097,435 B |

Counts use the disjoint player-labeled combination formula, summed
over turn layers. An exhaustive 5×5 layer indexing/recurrence plus
values is not practical under the 120-second / 512-MiB campaign,
even though a direct packed value-only table is 327 MB. The 6×6
dense value-only table would be about 340 GB. Scaling the observed
Classic reference throughput would take roughly 57 minutes and 41
days respectively, orders of magnitude outside the budget. This is
a conservative feasibility decision, not a proof of impossibility
under every possible algorithm. No large-board exact solver was run.

For each larger board/budget: every first cell with four seeded random
continuations (100 games for 5×5, 144 games for 6×6); 12 fixed distinct
legal completed-placement configurations with eight seeded random
continuations each (96 games). These report opening and placement
sensitivity **under the sampled policies**, not forced outcomes.
Mean net outcome uses +1 NORTH win, −1 SOUTH win, 0 draw. Intervals
are pointwise 95% bounded Hoeffding diagnostics conditional on
independent draws from the seeded experiment; fixed seed streams are
deterministic, not a representative human population, and there is
no multiple-comparison correction.

| Board | Maneuvers | Opening screen mean net and interval | Range of observed cell means | Range of post-placement means |
|---|---:|---|---|---|
| 5×5 | 8 | −0.01 [−0.282, +0.262] | −0.75 to +0.75 | −0.625 to +0.625 |
| 5×5 | 16 | −0.07 [−0.342, +0.202] | −0.75 to +0.75 | −0.50 to +0.625 |
| 5×5 | 24 | −0.15 [−0.422, +0.122] | −1 to +0.50 | −0.375 to +0.625 |
| 6×6 | 12 | +0.0278 [−0.199, +0.254] | −1 to +1 | −0.625 to +0.875 |
| 6×6 | 20 | −0.0208 [−0.247, +0.206] | −0.75 to +1 | −0.375 to +0.875 |
| 6×6 | 28 | +0.0694 [−0.157, +0.296] | −1 to +1 | −0.25 to +0.625 |

Four continuation samples per cell and eight per placement yield
particularly wide per-position intervals. Pooled intervals include
zero. Paired duration contrasts vs reference: 5×5 +0.06
[−0.483, +0.603] and −0.08 [−0.623, +0.463]; 6×6 +0.0486
[−0.404, +0.501] and +0.0903 [−0.362, +0.543]. No contrast
meets the frozen larger-board material-effect gate. Strategic
balance, exact initial/opening values, exact placement relevance
and the duration hypothesis remain INCONCLUSIVE for these boards.
The small observed negative or positive means do not demonstrate
imbalance, nor do intervals containing zero demonstrate balance.

## Skill sensitivity, cost and configurability

Each board and budget has 12 paired seeds for alpha-beta depth 1
and depth 2 versus seeded Random, switching the stronger-budget
strategy between NORTH and SOUTH. Exact Mini and Classic also
evaluate fixed first-legal optimal policy versus uniform random
analytically with Float64 recurrence.

| Reference board | Depth 1 net NORTH / SOUTH | Depth 2 net NORTH / SOUTH | Depth-2 paired net (95% interval) | Depth-2 local p95 |
|---|---|---|---|---:|
| Mini | +0.667 / +0.667 | +0.833 / +0.500 | +0.667 [−0.117, 1] | 0.120 ms |
| Classic | +0.917 / +0.917 | +1 / +1 | +1 [+0.216, 1] | 0.511 ms |
| 5×5 | +0.917 / +1 | +1 / +1 | +1 [+0.216, 1] | 1.449 ms |
| 6×6 | +1 / +1 | +1 / +1 | +1 [+0.216, 1] | 3.893 ms |

Every tested reference board had positive sampled net for both roles
for both heuristic levels. Mini intervals remain wide; neither depth
is guaranteed stronger in every position. Exact versus random net
at Mini reference is NORTH +0.731, SOUTH +0.848; Classic reference
+0.956 and +0.945. These analytic results provide stronger skill
sensitivity evidence for Mini/Classic than the finite heuristic sample.
No illegal moves were observed; every local depth-2 p95 was below 5 ms
and the 100-ms screening criterion. Human skill, physical devices,
browser responsiveness and practical human playability are not
established by these CPU measurements. Exploration/exploitation
analogies or MCTS intuitions are not independent evidence here.

Configurable even maneuver duration is feasible in this isolated
research adapter. Candidate tested Mini defaults/range: 8 preferred,
12 also meets criteria, 4 fails the exact-draw gate. Classic default
remains 12; 8 and 16 are tested alternatives only. 5×5 and 6×6 keep
current experimental defaults; no alternate is qualified by this
sample. Do not extrapolate between tested budgets. Production state
currently derives duration from board size; configurable duration
would require a budget identifier in game/worker/replay contracts,
versioned reproducibility, updates to termination and guided/AI
horizon behavior, a separate exact table per qualified Classic
budget and compatibility/UX tests. No implementation authorized.

## Reproducibility

Preserved first execution [raw evidence](EVIDENCE.jsonl) and
[resource record](RESOURCE.json): completed in 22.244 seconds, peak
RSS 211,894,272 bytes, exit code zero; caps 120 seconds and 512 MiB.
Node v24.24.0, Linux x86_64, source base above. Use a fresh checkout
or disposable copy without the two preserved output files; the
wrapper refuses overwriting evidence.

```sh
sha256sum -c research/tre-sigilli/board-duration/PROTOCOL.sha256
python3 research/tre-sigilli/board-duration/run-bounded.py
```

The watchdog enforces wall and RSS limits and retains partial output
on stop. Cost measurements can vary; integer outcomes and seeded
samples are deterministic. No further experiment was run after this
completed campaign. No production preset, board removal, automatic
promotion or learner-progress transition is authorized.
