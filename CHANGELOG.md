# Changelog

All notable changes to the game-polish skill are documented in this file.

## Unreleased

From Jonathan Blow's writing and talks, and from [Second Nature](https://github.com/threepointone/second-nature), Sunil Pai's MIT-licensed collection of game-feel patterns.

- Added `verification.md` §20, three checks for what the player still can't see. The clip: could a viewer say when, where and why the player lost? The frame: do the three most eye-catching things matter? The overlay: does the hit shape match the art?
- Added `verification.md` §21, a small logger that records how many milliseconds each refused press missed by, and how to read the result against a buffer or coyote window.
- `SKILL.md` §6: answer every press of the main verbs, and check it in every Polish pass. Forget remembered presses on death, respawn, pause and scene change.
- `game-feel.md`: play a kinder version against the original, mercy invincibility, level sizes as a share of the longest jump, speed from moving platforms, enemies taking turns to attack, warnings for attacks from off screen, and mouse aim that must not be multiplied by the frame time.
- `performance.md`: start the clock at three days to find motion that steps.
- Added the `eaten-press` and `unseen-cause` tune cases, an oracle that plays the answer's code instead of reading it, and a check for early presses in `juice-over-nothing`.

From how two finished games, a downhill ride and a side-scrolling shooter, handle their big moments and their endings.

- Added `encounters.md` §7: what to write down before adding effects to a set piece or an ending, what a set piece needs before and after it, and how to check that an ending can be reached, watched and left.
- Added `scripts/encounter.mjs` and `verification.md` §19. It plays one encounter many times with players who see the screen 0, 200, 300 or 450 ms late, and reports how often each is caught, by what and when. It keeps a late view separate from infrequent decisions, reports crashes apart from catches, and gives a 95% interval.
- Added symptom rows for endings and big moments, and pointed "unfair" at the new check.
- Added the `flat-ending` tune case and `tests/encounter.test.mjs`, which checks the runner against a danger whose answer can be worked out by hand.

From Raph Koster's essays, talks and comments, with published criticism of his theory as a counterweight.

- Added `references/diagnosis.md`: whether a complaint comes from the rules, the controls or the feedback. Six quick tests (hidden depth, mash, same tactic, strip, macro, reward path), three kinds of "boring", three kinds of "too hard", a second kind of "unfair", four questions for every action, how juice goes wrong and what polish can break.
- `SKILL.md`: before adding effects to a game that can be won or lost, work out whether mashing wins, and put the answer in the change note. Report any crash you come across, whatever the question was.
- Corrected three entries. Flow isn't the same as fun. In a difficulty curve the quiet stretches rise too, and derived numbers such as hits to kill matter more than raw stats. A thin verb is worth more juice only if there is something to decide or do well in it.
- Added smaller items: a movement course for control changes, repeating playtest questions once an effect is familiar, checking that an optimisation didn't change the rules, one new skill at a time, scrolling background detail for a sense of speed.
- Added the `hidden-depth` and `juice-over-nothing` tune cases and `tests/fun-fixtures.test.mjs`. The first version of the advice failed on Sonnet and was rewritten. Results are in the README.
- Left out his social-game checklist and brain-chemistry claims. He says large parts of that science hit a replication crisis.


From two posts on AI-made games: five layers of acceptance checks, and what makes a game memorable.

- Added `scripts/solve.mjs`, which searches every state a puzzle level can reach and reports whether it can be won, the shortest solution and the dead ends. A search that hits its limit reports "unknown", never "impossible". `verification.md` §18 covers when to use it and who decides the fix.
- Extended the adversarial order (`verification.md` §15): press everything that pays out twice, leave and come back mid-transition, drag badly.
- `headless-game.mjs`: added `g.hide(seconds)` to hide and show the tab, and made `clearTimeout` work.
- Added loading time, 10-minute runs and slow devices to `performance.md` §1, and failed resource loads to the Playwright checks.
- Added "signature moment" (`fun-and-motivation.md` §3), the playtest question "What do you remember?", and a Polish-mode rule to spend the most effort on the game's signature action.
- Added symptom rows for "impossible" levels, double rewards and forgettable games.
- Added the `unsolvable-level` and `double-claim-reward` tune cases. On Sonnet, `unsolvable-level` separates the arms (100% vs 72%) and `double-claim-reward` doesn't (100% vs 100%).

- Added six questions for polishing encounters, drawn from playtest feedback across a shooter, an exploration game and a walking tour. Trace the nearest miss, an object's competing uses and the evidence left by a choice.
- Replaced the fixed feedback channel count with guidance on cue timing, subtraction and accessibility. Compare named variants by default.
- Added the Night Crossing review case and model-free checks for the encounter and its graders.

- Added guidance on sustainable frame pacing, separate input and audio clocks, quality recovery and preserving visual detail. Included a release playtest and a draw-interval analyser.
- Added a tune case for a game whose draws stutter despite a high callback rate. The faster and steadier modes have identical P99 and different long-stall counts.

- Expanded easing into "easing curves and springs" (`game-feel.md` §5), drawing on easings.net: which curve suits which job, measured overshoot and time to 90% for the common curves, tweens driven by elapsed time, no tweens on player-controlled movement, springs or exponential approach for anything retargeted, CSS and terminal limits.
- Added "the real action as the spec" (`game-feel.md` §3) and "satisfaction" (`fun-and-motivation.md` §3), from a post on everyday activities as a source of casual games: visible progress in the world, feedback that follows the input continuously, snap and click, before and after, a moment of completion. "Familiar setting plus an unexpected mechanic" is listed as a design recommendation, not a polish change.
- Added symptom-index rows for sluggish or robotic UI and for "not satisfying" or "feels wrong for what it is".
- Added the `sluggish-menu-ease` and `flat-cleaning-game` tune cases. On Sonnet, `flat-cleaning-game` separates the arms (93% vs 80%) and `sluggish-menu-ease` doesn't (100% vs 100%).
- Added two grader-testing rules to `evals/shared-harness.md`: test with the harness's regex semantics (no DOTALL), and run every `not_regex` grader against its own fixture.

## [0.3.0] - 2026-12-09

Lessons from three sources: Wharton Generative AI Labs' `gamedev-skillset` repository (its retros on 13 AI-built games), the `awesome-gamedev-agent-skills` pack on skills.sh, and Simon Willison's game-design posts (Battle Drones, the Raccoon Heist games, Tuning Canabalt).

### Added

- **Time scale and juice mechanics** (`game-feel.md` §3): one writer for `timeScale` (min of factors, newest hitstop restores), scaled or real time per effect, audio isn't slowed by time scale, world freezes under about 150 ms; fire tiered feedback bundles from one call, stagger chain events 0.1–0.4 s, snap effects back to cached rest values.
- **Forgiveness example** (`game-feel.md` §1): Canabalt's 12×14 hitbox in a 24×24 sprite and roofs 8 px wider than drawn.
- **Comprehension is a gate** (`game-feel.md` §7): nothing dangerous may read as a reward.
- **Protect the pillar and back balance recommendations with a run** (`SKILL.md` §5).
- **Your own checks are provisional on the human path** (`SKILL.md` §7, `verification.md` §15): state checks vs observation over several frames, world-state assertions on restart and transition paths, an adversarial order for when no fresh tester exists, and the items only a person can check.
- **Engines other than the browser** (`verification.md` §16): Godot and Unity headless commands, and breaking one assertion on purpose to prove a runner can fail.
- **Playtest answers on a scale, one effect at a time, and "is it more fun than before?"** (`verification.md` §14); the scope of every "pass" (`verification.md` §17); phone-sized DPR-2 screenshots (`verification.md` §5).
- **Cross-browser maths breaks determinism** (`multiplayer-and-correctness.md`), **second-minute hook** (`fun-and-motivation.md`), **the builder is a poor verifier** (`production-and-quality.md`).
- `headless-game.mjs`: `g.burst(frames, { sample })` records draws and sampled values per frame.
- Evals: `flat-painterly-scene` gets three harder checks (double-counted parallax, alpha-edge halos, rider readability). `review-claims-confident` (the claim test without the hints). Four `holdout` cases: `holdout-unfair-turret`, `holdout-icy-topdown`, `holdout-lagcomp-review`, `holdout-gc-stutter`.
- Eval results (Sonnet, 3 runs per arm): tune 92% with the skill vs 81% without (p = 0.043); holdout 87% vs 87% raw and 97% vs 90% after correcting six grader false negatives in both arms. Haiku on the v0.2.0 skill: 88% vs 71%. Details in the README.

### Removed

- The `SKILL.md` §1 bullet on treating a review's items as hypotheses. Haiku, Sonnet and Opus all re-check claims without the skill, even on the harder, hint-free case. The guidance stays in `verification.md` §9.

## [0.2.0] - 2026-12-08

Lessons from using the skill on two real games (a server-authoritative terminal and web shooter, and a large canvas/three.js ride game with seven review recommendations built by four parallel agents), and from Wharton Generative AI Labs' "Pre-Obsoleted Report 1" on building games with AI.

### Added

- **Re-check claims before building** (`SKILL.md` §1, `verification.md` §9): treat a review's items as hypotheses, write the failing test first, and keep it as a guard when it passes. "Missing" needs an empty search that reached the primitives. Findings are marked [M] measured or [R] read, and review recommendations carry a "Disconfirm" line. In real use, two of seven recommendations were false on inspection.
- **Event census** (`verification.md` §10): count each feedback channel per minute and by magnitude before tuning a mature game. In real use, 92% of landings were minor skims getting the full response.
- **Forgiveness side effects** (`game-feel.md`, `SKILL.md` §5): an input buffer can raise the effective fire rate about 55% for fast pressers while leaving the maximum alone. Measure it with jittered input, report it, and make `0` turn it off.
- **Honest optimistic feedback** (`platforms.md` §4): mirror the server's acceptance rule for local cues instead of playing them for refused actions.
- **Measuring on a busy machine, tools that can't see the change, broken test doubles, human input limits** (`verification.md` §11–§13).
- **The playtest is the gate** (`verification.md` §14): get something playable early, ask questions players can answer; AI review of recorded play supplements, not replaces.
- **Splitting work across agents** (`SKILL.md` §8, `production-and-quality.md`): split by area not role, one orchestrator owns the seams, no perf measurement while agents share the machine.
- **Keeping the skill current** (`SKILL.md`): re-run evals when the model changes and cut what the baseline already does.
- `headless-game.mjs`:
  - `census` command (calls per minute and magnitude spread for watched functions, sounds per minute, repeated-sound share);
  - `compare` command (before/after over seeds, median [min..max], overlap and busy-machine warnings);
  - `--mash Code@Hz` jittered human-like input and `--input` key scripts;
  - `soundLog`, `calls`, `cpuMs`, `watch`, `machineLoad()`.
- `tests/headless-game.test.mjs` (8 tests) and a CI step for it.
- Two eval cases: `review-claims-verify` (two of three review claims are false) and `buffer-side-effect` (report the effective-rate rise and an off switch).
- Second paired Sonnet run, 9 cases: 96% with the skill and 80% without (+17 points, p = 0.016). `buffer-side-effect` separates the arms (88% vs 50%); `review-claims-verify` does not (100% vs 100%), so the claim-checking guidance is a candidate to cut. Results are in the README.

### Fixed

- `headless-game.mjs` crashed on games that schedule audio parameters (`osc.frequency.setValueAtTime(...)` and ramps), because AudioParams were plain objects. They now accept the scheduling calls, and more node types are modelled (`createStereoPanner`, `createBiquadFilter`, `createBuffer`, `decodeAudioData`).

## [0.1.0] - 2026-12-06

### Added

- `skills/game-polish/SKILL.md`: a workflow that sizes the job (Fix, Polish or Review), profiles the game, reads only the relevant reference sections, finds evidence in code, sorts changes by whose decision they are (presentation, forgiveness, or rules and balance), implements them with named tuning constants, and verifies them.
- Ten reference files covering every term in Ziwen Xu's game dev vocabulary list: game feel, fun and motivation, responsiveness and interface, multiplayer and systems correctness, performance, rendering, audio, production and quality, platform translations (terminal, Canvas2D, three.js, server-authoritative, browser) and verification.
- `skills/game-polish/scripts/headless-game.mjs`: runs a single-file canvas game in Node with a fake canvas, clock, keyboard and seeded RNG, to measure feel changes without a browser.
- A shared-benchmark manifest with seven cases, including an adversarial audio-only case, and two script oracles with self-tests.
- First paired Sonnet run through skill-eval-harness: 99% with the skill and 81% without (+18 points, p = 0.031). Results are in the README.
- CI: installable-boundary check, frontmatter lint, vocabulary coverage, fixture parse and the model-free harness gate.

### Changed before release

- Widened three eval graders that produced false negatives: frame width written as `` `W` ``, "risk-vs-reward" with hyphens, and sim-RNG statements worded differently.

- An independent review tightened the workflow: mode sizing with reading budgets, section-level reading, guidance for large repositories, and corrected values (step-up height, apex-hang threshold, alpha-test sorting, MSAA under post-processing). It also added verification and platform references.
- After an early eval in which both arms turned a polish request into a redesign, the skill gained a rule to propose, not impose, changes to rules and balance.
