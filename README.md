# game-polish skill

An agent skill for making games feel, play, respond, run, look and sound better.

Players describe **symptoms**: floaty, laggy, unfair, boring, flat. Developers fix them with **named techniques**: apex hang, entity interpolation, telegraphing, a sawtooth difficulty curve. As the saying goes, you can only prompt what you know. This skill gives an agent the vocabulary, maps symptoms to techniques, and tells it where to look for each one in the code. It also supplies starting values and ways to check the result.

The vocabulary comes from [Ziwen Xu's game dev term list](https://x.com/ziwenxu_/status/2129076297951322265): about 310 terms across game feel, fun and motivation, responsiveness, interface, multiplayer and systems correctness, performance, light, shadows, materials, reflections, sky and water, camera, geometry, nature, audio, and production. Every term is explained somewhere in `references/`, and CI checks it.

## What it does

1. **Sizes the job.** A named symptom gets a **Fix**. "Make it feel good" gets a **Polish** pass of 3–6 changes. "What should I improve?" gets a **Review**. It doesn't run a full audit when you asked for a fix.
2. **Profiles the game.** It records the core loop, platform, simulation and network model, and the design intent. Design intent wins: a low-pressure game won't get difficulty spikes.
3. **Reads narrowly.** It goes from the symptom index to the relevant sections of 1–3 reference files, not all of them.
4. **Finds evidence** in your code, with search patterns for each technique and common anti-patterns (frame-rate-dependent lerps, effects that write to simulation state, shake with no reduce-motion option).
5. **Sorts changes by whose decision they are.**
   - Presentation and forgiveness changes (hitstop, shake, coyote time, interpolation) get made.
   - Rule and balance changes (new mechanics, retuned cooldowns) get proposed, not imposed.
6. **Implements well.** Techniques are named in code, tuning lives in data, effects stay cosmetic, and each change comes with tests and a playtest checklist.

## Layout

```
skills/game-polish/
  SKILL.md                         workflow, symptom index, scoping rules
  references/game-feel.md          input forgiveness, movement curves, impact, camera, animation, aim, telegraphing
  references/fun-and-motivation.md loops, systems, motivation, communication, world
  references/responsiveness-and-interface.md
  references/multiplayer-and-correctness.md  netcode models, transport, concurrency, determinism, verification
  references/performance.md        measuring, diagnosis, draw calls, culling, shaders, allocation-free frames
  references/rendering.md          light, shadow, materials, reflections, sky, camera/post, geometry, nature
  references/audio.md
  references/production-and-quality.md
  references/platforms.md          terminal/TUI, Canvas2D, three.js, server-authoritative, browser
  references/verification.md       checking feel, netcode and perf changes without hands on the controls
  scripts/headless-game.mjs        run a single-file canvas game in Node with fake canvas, clock and keys
evals/                             shared-benchmark manifest, fixtures, oracles (see evals/shared-harness.md)
scripts/                           CI checks: install boundary, frontmatter, vocabulary coverage
```

## Install

Copy `skills/game-polish` into your agent's skills folder. For Claude Code that's `~/.claude/skills/game-polish`, or `.claude/skills/game-polish` inside a project. The headless script needs Node 18 or newer.

## Eval results (Sonnet)

[skill-eval-harness](https://github.com/adewale/skill-eval-harness) 0.6.0, `claude-sonnet-5-5`. Graders are deterministic and read the answer text (see [`evals/shared-harness.md`](evals/shared-harness.md)).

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

## License

MIT
