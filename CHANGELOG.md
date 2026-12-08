# Changelog

All notable changes to the game-polish skill are documented in this file.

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
