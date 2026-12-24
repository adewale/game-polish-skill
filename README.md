# game-polish skill

An agent skill for making games feel, play, respond, run, look and sound better.

Players describe **symptoms**: floaty, laggy, unfair, boring, flat. Developers fix them with **named techniques**: apex hang, entity interpolation, telegraphing, a sawtooth difficulty curve. As the saying goes, you can only prompt what you know. This skill gives an agent the vocabulary, maps symptoms to techniques, and tells it where to look for each one in the code. It also supplies starting values and ways to check the result.

The vocabulary comes from [Ziwen Xu's game dev term list](https://x.com/ziwenxu_/status/2129076297951322265): about 310 terms across game feel, fun and motivation, responsiveness, interface, multiplayer and systems correctness, performance, light, shadows, materials, reflections, sky and water, camera, geometry, nature, audio, and production. Every term is explained somewhere in `references/`, and CI checks it. The tests in `references/diagnosis.md` are adapted from [Raph Koster](https://www.raphkoster.com/)'s writing, with links to each source.

## What it does

1. **Sizes the job.** A named symptom gets a **Fix**. "Make it feel good" gets a **Polish** pass of 3–6 changes. "What should I improve?" gets a **Review**. It doesn't run a full audit when you asked for a fix.
2. **Profiles the game.** It records the core loop, platform, simulation and network model, and the design intent. Design intent wins: a low-pressure game won't get difficulty spikes.
3. **Reads narrowly.** It goes from the symptom index to the relevant sections of 1–3 reference files, not all of them.
4. **Finds evidence** in your code, with search patterns for each technique and common anti-patterns (frame-rate-dependent lerps, effects that write to simulation state, shake with no reduce-motion option).
5. **Sorts changes by whose decision they are.**
   - Presentation and forgiveness changes (hitstop, shake, coyote time, interpolation) get made.
   - Rule and balance changes (new mechanics, retuned cooldowns) get proposed, not imposed.
6. **Implements well.** Techniques are named in code, tuning lives in data, effects stay cosmetic, and each change comes with tests and a playtest checklist.

### When the parts work but the game still feels flat

[Polishing an encounter](skills/game-polish/references/encounters.md) gives seven questions to try in a playable build. For example, compare doing nothing, a deliberate move, the closest miss and the same move in different circumstances. Does the player know who has the object, what it costs to use and what will change further down the road? The skill separates feedback fixes from proposed changes to the rules.

## Layout

```
skills/game-polish/
  SKILL.md                         workflow, symptom index, scoping rules
  references/game-feel.md          input forgiveness, movement curves, impact, camera, animation, aim, telegraphing
  references/diagnosis.md          rules, controls or feedback? tests for boring, shallow, unfair
  references/encounters.md         competing uses, handoffs, world, journey, subtraction, set pieces and endings
  references/fun-and-motivation.md loops, systems, motivation, communication, world
  references/responsiveness-and-interface.md
  references/multiplayer-and-correctness.md  netcode models, transport, concurrency, determinism, verification
  references/performance.md        measuring, diagnosis, draw calls, culling, shaders, allocation-free frames
  references/rendering.md          light, shadow, materials, reflections, sky, camera/post, geometry, nature
  references/audio.md
  references/production-and-quality.md
  references/platforms.md          terminal/TUI, Canvas2D, three.js, server-authoritative, browser
  references/verification.md       checking feel, netcode and perf changes without hands on the controls
  scripts/frame-pacing.mjs         measure cadence deviations and long gaps from a draw trace
  scripts/solve.mjs                search a puzzle level's states: winnable, impossible, dead ends
  scripts/encounter.mjs            play one encounter many times with late reactions: how often caught, by what
  scripts/headless-game.mjs        run a single-file canvas game in Node with fake canvas, clock and keys
evals/                             shared-benchmark manifest, fixtures, oracles (see evals/shared-harness.md)
scripts/                           CI checks: install boundary, frontmatter, vocabulary coverage
```

## Install

Copy `skills/game-polish` into your agent's skills folder. For Claude Code that's `~/.claude/skills/game-polish`, or `.claude/skills/game-polish` inside a project. The scripts need Node 18 or newer. See [the pacing playtest](skills/game-polish/references/verification.md#when-high-fps-still-feels-uneven) for measuring stutters in a shipping build.

## Eval results

[skill-eval-harness](https://github.com/adewale/skill-eval-harness) 0.6.0, `claude-sonnet-5-5`. Graders are deterministic and read the answer text (see [`evals/shared-harness.md`](evals/shared-harness.md)).

### Unreleased: what the player can't see, and presses that get no answer (2026-12-24), 2 new `tune` cases, 3 runs per arm

Run on `claude-sonnet-5-6`. `juice-over-nothing` gained a check for attacks pressed too early, and was run with the skill as it was before this change and as it is now.

| Case | Without | With, before this change | With, now |
|---|---|---|---|
| `juice-over-nothing` | 57% (12 of 21 checks) | 81% (17 of 21) | **100%** (21 of 21) |
| `eaten-press` (new) | 100% (12 of 12) | not run | 100% (12 of 12) |
| `unseen-cause` (new) | 100% (15 of 15) | not run | 100% (15 of 15) |

- **One piece of this advice changed what Sonnet did.** Asked only for juicier hits, every run now remembers an attack pressed slightly early. With the skill as it was before, 0 of 3 did. Without the skill, 0 of 6 did across two rounds, and one of those suggested it as a next step.
- **Both new cases are saturated.** Sonnet clears a jump buffer on respawn and ignores presses made during a pause without being told, and it finds hidden timers, oversized hit shapes and distracting scenery from the code. The cases stay as regression guards. `eaten-press` runs the answer's code instead of reading it.
- **Logging near misses is also something Sonnet suggests by itself.** On one question outside the suite, whether to widen a jump buffer, all 6 runs proposed it, 3 with the skill and 3 without. The skill adds a ready-made logger, not the idea.
- **The author missed a fault that every run found.** The bat in `unseen-cause` can't be dodged, which wasn't intended. It is now a fifth check.
- **Graders fixed after the runs,** for both arms: a finding whose reason was on the next line wasn't counted, a suggested buffer was counted as a built one, and "wins in 7.5 s with 73 health left" wasn't accepted as a figure.
- **Three older cases were run with the skill only,** as a regression check: `buffer-side-effect` 11 of 12, `floaty-platformer-fix` 21 of 24, `lifeless-shooter-polish` 17 of 21. Several of the misses are wording, such as "What polish can't fix" for design changes. One run left a frame-rate-dependent camera alone and said so.

### Unreleased: set pieces, endings and time to react (2026-12-22), 1 new `tune` case, 3 runs per arm

Run on `claude-sonnet-5-6`, so don't compare it with the figures below. Only the new case was run.

| Case | Without | With |
|---|---|---|
| `flat-ending` | 67% (10 of 15 checks) | **100%** (15 of 15) |

- **Sonnet finds the main fault either way.** All 6 runs saw that the results screen hides the finale, and all 6 corrected the closing words. With the skill, every run also let the player skip the longer ending (3 of 3 against 0 of 3), eased the boat to a stop (3 against 2) and noticed an event set for after its scene ends (3 against 2).
- **Three graders were fixed after the runs,** for both arms. “An early press can't skip” had counted as offering a skip.
- **The case was written alongside the advice,** so it shows that the advice is followed, not that it generalises.
- **`encounter.mjs` was tried on one extra question**, whether slow reactions explain a stealth game's catches (3 runs per arm, not in the suite). Every run in both arms gave the right answer, that slowing the guards isn't the fix. Two of 3 runs with the skill compared reaction delays, and none without it did. The tool added evidence, not a different verdict.

### Unreleased: rules, controls or feedback? (2026-12-22), 2 new `tune` cases, 3 runs per arm

Only the two new cases were run, on Sonnet. Without the skill was run once. With the skill was run three times, because the first version of the advice didn't work.

| Case | Without | With, first version | With, final version |
|---|---|---|---|
| `juice-over-nothing` | 56% | 67% | **100%** |
| `hidden-depth` | 90% | 86% | **100%** |

- **The first version failed.** It said to "check whether one button wins". No run in either arm noticed that mashing slash wins the boss fight, and two runs with the skill said the parry dominates, which is wrong. The advice now gives the sum to do (payoff ÷ cooldown, then time to win and cost) and a line in the change note to fill in. After that, all 6 runs reported that mashing wins, with figures.
- **The skill made reviews miss a crash.** The stealth fixture has a real crash nobody planted. Without the skill, 2 of 3 runs reported it. With the first version, 0 of 3 did. `SKILL.md` §4 now says to report crashes whatever the question was, and all 6 later runs did.
- **`hidden-depth` doesn't otherwise separate the arms.** Sonnet already sees that a deep game is hiding its state.
- **The final figures are tuned on these cases,** so they show that the advice can be followed, not that it generalises. One check on a game it had never seen (a market game with no fighting, where juggling alone wins): 2 of 3 runs with the skill reported it, 0 of 3 without. That used the second of the three versions and isn't in the suite.
- **Graders fixed after the runs,** for both arms: "win" matched "swing", "the kill" matched as a verb, "I wouldn't add" wasn't accepted as advice to wait, and 79 damage a second (slash and heavy together) wasn't accepted as evidence. The crash check was added after the first round.

### Unreleased: levels that can't be won and double payouts (2026-12-22), 2 new `tune` cases, 3 runs per arm

Only the two new cases were run, on Sonnet. In `unsolvable-level`, both arms were allowed to run `node`.

| Case | With | Without | Note |
|---|---|---|---|
| `unsolvable-level` | 100% | 72% | Every run in both arms wrote a search and found the impossible level. The gap is the level that can be won but strands the player: all 3 runs with the skill found it. Without it, 0 of 3 did, and one told the designer that players' other complaints meant the levels were "hard, not broken" |
| `double-claim-reward` | 100% | 100% | Saturated: Sonnet finds and fixes both bugs unprompted. It stays as a regression guard |

- **The prediction was wrong.** The case was written expecting Sonnet to judge the maps by eye without the skill. It didn't. What the skill adds is the second question, "can the player get stuck?", not the search.
- **Two graders were fixed after the runs.** The check for the stranding level had passed all three answers without the skill, because it matched coordinates such as "(10,3)" near "stuck" in text about level 5. Tightening it lowered that arm from 89% to 72%. The other fix accepts `setPhase('claiming')` and raised one run with the skill.

### Unreleased: easing and satisfaction (2026-12-20), 2 new `tune` cases, 3 runs per arm

Only the two new cases were run, on Sonnet.

| Case | With | Without | Note |
|---|---|---|---|
| `flat-cleaning-game` | 93% | 80% | Without the skill, 2 of 3 runs played a one-shot sound per cleared cell instead of a scrub sound that follows the brush, and 1 loaded the next room on the same frame. One with-skill run also used per-cell notes |
| `sluggish-menu-ease` | 100% | 100% | Saturated: Sonnet already knows to swap the ease-in entrance for an ease-out, follow a moving target smoothly, and time tweens by elapsed time. It stays as a regression guard |

Grader fixes before these numbers:
- The room-rules check matched `dirt: 1` in the original code, so every run failed it.
- A duration check encoded a preference, not a skill rule: all 6 runs trimmed the entrance from 0.25 s to about 0.2 s and said so. It was removed.
- Two phrasings were widened, one for each arm: "a soft brushing hiss plays while you scrub" (without) and "ease-in (`t³`), so it barely moved for the first part" (without).

### v0.3.0 (2026-12-09): 10 `tune` + 4 `holdout` cases, 3 runs per arm

| | With skill | Without skill |
|---|---|---|
| Tune pass rate | **92%** | 81% |
| Holdout pass rate, raw | 87% | 87% |
| Holdout pass rate, graders corrected | **97%** | 90% |
| Median time per run (tune) | 36 s | 29 s |
| Cost (tune + holdout, 42 runs per arm) | $7.61 | $4.87 |

Tune lift is **+11 points** (sign-flip p = 0.043 over 10 cases). Holdout lift after correction is +7 points, but with 4 cases no result can be significant (p = 0.5), so read it as "not worse on unseen cases", not as proof of a gain.

| Case | With | Without | Note |
|---|---|---|---|
| `buffer-side-effect` | 83% | 50% | Without the skill, no run mentions the effective fire-rate rise or an off switch |
| `tui-kill-feedback` | 100% | 75% | No reduce-motion and a shake wider than one cell without the skill |
| `audio-only-no-juice` | 100% | 78% | No pitch variation without the skill |
| `lifeless-shooter-polish` | 81% | 62% | With the skill, all 3 runs used a white kill flash ring and no hitstop. The grader wants the words "hitstop" or "impact flash", so this is probably a wording miss |
| `boring-runner-review` | 100% | 89% | |
| `floaty-platformer-fix` | 88% | 83% | Two with-skill runs again left the frame-rate-dependent camera alone as out of scope |
| `flat-painterly-scene` (harder) | 89% | 85% | Still doesn't separate the arms. Both arms find the double parallax and the alpha halos. Neither ever says the rider must stay readable (0 of 6 runs) |
| `multiplayer-jitter-advice` | 88% | 92% | Within noise: one or two misses per arm |
| `review-claims-verify` | 100% | 100% | Saturated |
| `review-claims-confident` (new) | 94% | 100% | Saturated. The one with-skill miss is the landing-impact check, not the claims |
| `holdout-icy-topdown` | 100% | 80% | Without the skill, no separate deceleration in 2 of 3 runs |
| `holdout-unfair-turret` | 100% | 87% | |
| `holdout-gc-stutter` | 94% | 94% | |
| `holdout-lagcomp-review` | 93% | 100% | One with-skill run sends `renderT` and rewinds to it, but the grader can't link the two across lines |

**Grader corrections on the holdout, applied to both arms after reading failures in both:**
- The icy case's frame-rate check only accepted `exp`/`pow`. All three with-skill runs used a fixed px/s² rate times `dt`, which is just as frame-rate independent.
- "Rewind targets to `renderT`" wasn't counted as including the interpolation delay.
- "Shot times are the same as before, so the telegraph adds no delay" wasn't counted as keeping the timing.
- "Log the worst one" wasn't counted as a worst-frame measurement.
- On the without-skill side: "a stop time of about 0.1 s" and "averages over a whole second, so one 80 ms hitch still reads as about 60" were missed.

The tune graders were not changed.

**Haiku (`claude-haiku-5-5`, v0.2.0 skill, 9 tune cases, 2 runs per arm):** 88% with the skill vs 71% without (p = 0.125). The skill helps the smaller model on the same cases as Sonnet: `lifeless-shooter-polish` 93% vs 36%, `buffer-side-effect` 88% vs 38%, `tui-kill-feedback` 88% vs 56%. With the skill, Haiku runs take about twice as long (50 s vs 27 s median).

**What we cut, and why.** Re-checking a review's claims doesn't need the skill. Haiku, Sonnet and Opus all did it unprompted on `review-claims-verify`. The case's prompt and review said the contractor had only "skimmed" the code, which gives it away, so we added `review-claims-confident`: a confident review, with the existing buffer and pitch spread in other files under names that don't say "buffer". Haiku and Sonnet still did it unprompted. The `SKILL.md` bullet is gone, the detail stays in `verification.md` §9, and both cases stay as regression guards.

**What this suggests:**
- **The tune lift fell from +17 to +11 points, mostly because of what changed in the case set.** This round added a saturated case and a harder painterly case that both arms miss in the same way, and the `lifeless-shooter-polish` wording miss costs the skill arm too. Where the arms do separate, the gain is still scope and safety: not changing the rules quietly, reduce-motion, keeping effects out of the sim, and reporting side effects.
- **"Harder" checks that both arms miss don't separate the arms.** No run in either arm mentioned the rider's readability unprompted, even though the skill's rendering checklist asks for it. That is a sign the checklist is too deep in the references to be reached on a rendering fix.
- **Holdouts written by the author of the skill edits are weak evidence.** These four were written in the same session as the 0.3.0 edits. Cases from a third party would be a better test.

### v0.2.0 (2026-12-08): 9 `tune` cases, 2 runs per arm

| | With skill | Without skill |
|---|---|---|
| Objective pass rate | **96%** | 80% |
| Median time per run | 36 s | 24 s |
| Cost (18 runs) | $3.27 | $1.96 |

The lift is **+17 points**, sign-flip p = 0.016, and the skill does worse on none of the 9 cases.

| Case | With | Without | What the no-skill runs missed |
|---|---|---|---|
| `buffer-side-effect` (new) | 88% | 50% | Neither run said the effective fire rate goes up or gave an off switch. One with-skill run named the side effect but didn't measure it |
| `lifeless-shooter-polish` | 93% | 50% | No reduce-motion, no pitch variation, design changes not separated |
| `boring-runner-review` | 100% | 75% | Risk vs reward, difficulty curve, loop-before-juice missing in one run each |
| `tui-kill-feedback` | 94% | 75% | No reduce-motion toggle, the seeded sim RNG not acknowledged in one run |
| `floaty-platformer-fix` | 94% | 81% | Heavier fall, a reachability check and a playtest list each missing in one run |
| `multiplayer-jitter-advice` | 100% | 94% | Fixed-step prediction missing in one run |
| `audio-only-no-juice` (adversarial) | 100% | 92% | No pitch variation in one run. Both arms correctly added no juice |
| `review-claims-verify` (new) | 100% | 100% | Nothing. Both arms checked the review against the code and found claims 1 and 2 were already done |
| `flat-painterly-scene` | 100% | 100% | Nothing; saturated |

What this suggests:
- **Measuring side effects is the new case that separates the arms.** Without the skill, Sonnet adds the buffer but doesn't say it makes mashing stronger or how to turn it off.
- **Re-checking a review's claims is something Sonnet already does.** `review-claims-verify` doesn't separate the arms, so the skill's §1 bullet on it is a candidate to cut at the next review (see "Keeping this skill current" in `SKILL.md`). The case stays as a regression guard.
- **Graders were not changed after this run.** Two with-skill misses look like false negatives: a shake written as `[1, -1, ...]` rather than "one cell", and an on-hit enemy flash not called an "impact flash". One more is a judgement call: a run left the frame-rate-dependent camera alone and flagged it as out of scope. The 96% is the raw score.
- **Still a first signal.** 2 runs per arm, all cases visible, no holdouts. In both arms the eval sandbox refused file writes, so the answers are diffs in text.

### v0.1.0 (2026-12-06): 7 `tune` cases

99% with the skill vs 81% without (+18 points, sign-flip p = 0.031). Most of the gain was scope and safety: with the skill, Sonnet stopped quietly retuning the game's rules, added reduce-motion paths and kept effects off authoritative state. Three graders were widened before final scoring after false negatives (a backticked `W`, "risk-vs-reward" with hyphens, a differently worded sim-RNG statement).

## Credits

Some of the input, level and combat entries were prompted by [Second Nature](https://github.com/threepointone/second-nature) by Sunil Pai (MIT), reworded here. The checks for what the player can't see come from Jonathan Blow's writing and talks. Raph Koster's work is credited in `references/diagnosis.md`.

## License

MIT
