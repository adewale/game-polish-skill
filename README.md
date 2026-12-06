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

## Eval results

See [Eval results](#eval-results-sonnet) below. Results come from [skill-eval-harness](https://github.com/adewale/skill-eval-harness) with paired with-skill and without-skill runs. See [`evals/shared-harness.md`](evals/shared-harness.md) to reproduce them.

## License

MIT
