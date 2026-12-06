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

[skill-eval-harness](https://github.com/adewale/skill-eval-harness) 0.6.0, `claude-sonnet-5-5`. The 7 `tune` cases ran twice per arm, with paired `with_skill` and `without_skill` runs (2026-12-06). Graders are deterministic and read the answer text (see [`evals/shared-harness.md`](evals/shared-harness.md)).

| | With skill | Without skill |
|---|---|---|
| Objective pass rate | **99%** | 81% |
| Median time per run | 31 s | 26 s |
| Cost (14 runs) | $2.75 | $1.67 |

The lift is **+18 points**, sign-flip p = 0.031, and the skill does worse on none of the 7 cases.

| Case | With | Without | What the no-skill runs missed |
|---|---|---|---|
| `lifeless-shooter-polish` | 100% | 50% | Retuned the fire cooldown (0.35 s to 0.2 s and 0.25 s) without saying so, no reduce-motion, no hitstop in one run, design changes not separated |
| `tui-kill-feedback` | 94% | 69% | No reduce-motion toggle, shake wider than one cell, the seeded sim RNG not acknowledged in one run |
| `audio-only-no-juice` (adversarial) | 100% | 83% | No pitch variation for repetition fatigue. Both arms correctly added no juice |
| `boring-runner-review` | 100% | 83% | Risk vs reward or measuring drop-off missing in one run each |
| `multiplayer-jitter-advice` | 100% | 88% | The empty-tick ack rule and fixed-step prediction missing in one run each |
| `floaty-platformer-fix` | 100% | 94% | Frame-rate-dependent camera smoothing left in one run |
| `flat-painterly-scene` | 100% | 100% | Nothing; this case is saturated |

What this suggests:
- **Most of the gain is scope and safety, not knowledge.** Sonnet already knows the techniques. With the skill it stops quietly changing the game's rules, adds accessibility paths, and keeps effects off authoritative state.
- **Rendering knowledge isn't what this eval measures.** `flat-painterly-scene` doesn't separate the arms, so it needs harder checks.
- **Treat this as a first signal, not proof.** There are only 2 runs per arm, and the harness reported no confidence interval for this run. All cases are visible tune cases, and there are no holdouts yet.
- **Corrections made before the final scoring:** three graders were false negatives. The `W` frame width written in backticks, "risk-vs-reward" with hyphens, and a sim-RNG statement worded differently didn't match. They were widened and both arms regraded.

## License

MIT
