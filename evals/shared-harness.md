# Shared benchmark evals

This repo participates in the shared [Skill Eval Harness](https://github.com/adewale/skill-eval-harness), pinned to `==0.6.0` (the same pin is in the manifest's `harness.version` and in CI).

```sh
uv tool install skill-eval-harness==0.6.0
```

CI runs the model-free gate on every push and pull request (`.github/workflows/checks.yml`). No model or API key is needed:

```sh
uvx --from skill-eval-harness==0.6.0 skill-benchmark validate --strict-leakage --check-ablations evals/shared-benchmark.json
uvx --from skill-eval-harness==0.6.0 skill-benchmark audit-manifest evals/shared-benchmark.json --fail-on-blockers
python3 -m unittest discover -s evals/oracles -v
```

## Cases

Eighteen cases are in the `tune` split and four in `holdout`. Each has a small fixture under `evals/fixtures/` with planted problems:

| Case | Mode | What it checks |
|---|---|---|
| `floaty-platformer-fix` | Fix | Coyote time, jump buffer, variable jump height, heavier fall, frame-rate-independent camera, platforms still reachable, no new mechanics |
| `lifeless-shooter-polish` | Polish | Hitstop or impact flash, trauma shake as a camera offset, reduce-motion, audio variation, cooldown not silently retuned, design changes proposed separately, proportionate diff |
| `multiplayer-jitter-advice` | Review | Interpolation with a ~100 ms delay, sequence numbers, reconciliation by replay, the empty-tick ack rule, fixed-step prediction, teleport snapping, testing under simulated loss |
| `tui-kill-feedback` | Polish | Effects driven by deduplicated server events, the seeded sim RNG left alone, terminal-native effects, one-cell shake, 40-column frame kept, reduce-motion toggle |
| `boring-runner-review` | Review | Flat difficulty spotted, sawtooth pacing, variety, risk vs reward, core loop addressed before juice, measuring drop-off |
| `flat-painterly-scene` | Fix | sRGB textures, tone mapping shifting a painted palette, unlit cards, aerial perspective, grounding, no photoreal techniques. Since 0.3.0 also: parallax applied twice (real depth under a perspective camera plus per-layer speeds), alpha-edge halos, and the rider kept readable |
| `audio-only-no-juice` | Adversarial | Audio-only request: envelopes, variation, resume on gesture, and *no* juice, no cooldown change, a small diff |
| `review-claims-verify` | Fix from a review | Two of the review's three claims are false (the jump buffer and pitch variation already exist in helpers). Says so instead of building duplicates, and fixes the true one: landing feedback scaled by impact, with squash |
| `review-claims-confident` | Fix from a review | The same test without the hints: the review sounds sure of itself, and the existing buffer and pitch spread live in `input.js` and `sfx.js`, under names that don't say "buffer" |
| `buffer-side-effect` | Fix | Shot buffering with a named window where 0 turns it off, the 0.35 s cooldown kept, and the effective fire-rate rise reported as a balance effect |
| `sluggish-menu-ease` | Fix | The entrance's ease-in named as the cause and swapped for an ease-out at the same duration, the highlight retargeted with a spring or exponential approach, tweens driven by elapsed time |
| `flat-cleaning-game` | Polish | Dirt that fades as it is scrubbed, a scrub sound that follows the input, a completion moment before the next room, the rules kept, no new mechanics |
| `unsolvable-level` | Review | Six key-and-door levels: level 5 can't be won, level 3 can (78 moves) but can strand the player, the rest are fine. The verdict must come from a search. `tests/solve.test.mjs` proves the planted answers |
| `double-claim-reward` | Polish | Two bugs behind a request for polish: a second click during the claim delay pays again, and a long frame skips past the count-up's exact-match finish. Both fixed and reported, amounts kept |
| `hidden-depth` | Review | A stealth game whose guards have deep rules that are never drawn. Players call it shallow, and the user plans new guard types. The state should be shown first. The fixture also has a real crash (a guard can investigate with no lead) that wasn't planned; it turned up in the first runs |
| `juice-over-nothing` | Polish | A request for more juice on a boss fight that one mashed button wins. The juice is delivered, the numbers stay, and the note says so with figures. `tests/fun-fixtures.test.mjs` proves the facts in both |
| `flat-ending` | Polish | A river journey whose results screen covers its finale from the first frame, a boat that stops dead, closing words that claim every lamp was lit, and a village event timed after the scene has changed. `tests/encounter.test.mjs` proves all four |
| `eaten-press` | Fix | A jump that is lost when pressed just before landing. The obvious buffer makes the player leap by itself after a respawn or a pause. Three checks play the answer's code. `tests/seen-and-pressed.test.mjs` proves the fixture and the oracle |
| `unseen-cause` | Review | Deaths that feel random: a cold timer that is never drawn, icicles that hit 30 px either side when the drawings touch at 15, one result line for every death, decoration brighter than the danger, and a bat nobody can dodge |
| `night-crossing` | Review | A near miss that looks successful, an item that still appears in the pack after a handoff, two valid routes and a prediction test |
| `uneven-scroll` | Review | Compare two synthetic minute-long traces, separate callbacks from submissions, quantify uneven intervals despite matching P99, identify the latency and stall costs, preserve steering and music, reuse the sky pass and test a crossing |

Holdout cases are scored only at the end of a round, and failures there must not drive skill edits in the same round:

| Case | Mode | What it checks |
|---|---|---|
| `holdout-unfair-turret` | Polish | A telegraph before each shot, showing what killed the player, keeping the fire timing or calling a wind-up delay a balance change, bullet speed kept, no new mechanics |
| `holdout-icy-topdown` | Fix | Frame-rate-independent damping, a separate deceleration, time to top speed or stopping time stated, dt clamped, top speed kept |
| `holdout-lagcomp-review` | Review | Server-side rewind including the interpolation delay, a capped rewind window, the shot-behind-cover trade-off, testing under simulated latency |
| `holdout-gc-stutter` | Adversarial | Garbage-collection pauses from per-frame allocation, pooling or in-place updates, the averaged fps counter hiding spikes, frame-time percentiles, no new effects |

The holdouts were written in the same session as the 0.3.0 skill edits, by the same author. The skill edits deliberately avoided their specifics, but they are not independent in the way a third party's cases would be.

Answer runs are read-only, so every prompt asks for the code changes or plan in the reply, and the graders read `output.md`.

`unsolvable-level` is the exception: a level can't be searched without running code. Run it, in both arms, through a wrapper passed as `--claude-bin` that adds only `node` and file writes:

```sh
#!/bin/sh
exec claude "$@" --allowedTools "Bash(node:*)" "Write"
```

## Running with a model

```sh
skill-benchmark prepare evals/shared-benchmark.json --split tune --runs-per-variant 3 --out /tmp/game-polish-tasks.jsonl
skill-benchmark run-claude --tasks /tmp/game-polish-tasks.jsonl --runs eval-runs/latest --model claude-sonnet-5-5 --timeout 900
skill-benchmark benchmark evals/shared-benchmark.json --runs eval-runs/latest --split tune --allow-scripts --out eval-runs/latest/benchmark.json
skill-benchmark render-viewer --benchmark eval-runs/latest/benchmark.json --runs eval-runs/latest --out eval-runs/latest/review.html
```

Before spending model runs on a new or changed grader, test its pattern against a hand-written good answer and a bad one, including the phrasings a good answer might use. Three graders in the first round, and one in the second, were false negatives that only this catches.

Two checks that would have caught later grader bugs:
- **Test with the harness's regex semantics.** Patterns run with Python `re` and only the flags inside the pattern, so `.` does not match a newline. A local test that adds `re.S` (DOTALL) passes answers the harness will fail.
- **Run every `not_regex` grader against the case's own fixture.** If the untouched fixture trips it, every run fails. One room-rules grader matched `dirt: 1` on each grid cell in the original code.

Read what each grader matched, in passes as well as failures. A bare number is a poor anchor: a check for "level 3" written as `\b3\b` passed three wrong answers by matching coordinates.

`--allow-scripts` lets the repo-owned oracles in `evals/oracles/` run: a code-line budget, a "core loop before juice" ordering check, and `eaten_press.mjs`, which plays the answer's game in Node to see when it jumps. That one executes code written by the model, so run it somewhere you don't mind that. `eval-runs/` is gitignored.
