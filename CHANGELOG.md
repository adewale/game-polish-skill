# Changelog

All notable changes to the game-polish skill are documented in this file.

## [0.1.0] - 2026-12-06

### Added

- `skills/game-polish/SKILL.md`: a workflow that sizes the job (Fix, Polish or Review), profiles the game, reads only the relevant reference sections, finds evidence in code, sorts changes by whose decision they are (presentation, forgiveness, or rules and balance), implements them with named tuning constants, and verifies them.
- Ten reference files covering every term in Ziwen Xu's game dev vocabulary list: game feel, fun and motivation, responsiveness and interface, multiplayer and systems correctness, performance, rendering, audio, production and quality, platform translations (terminal, Canvas2D, three.js, server-authoritative, browser) and verification.
- `skills/game-polish/scripts/headless-game.mjs`: runs a single-file canvas game in Node with a fake canvas, clock, keyboard and seeded RNG, to measure feel changes without a browser.
- A shared-benchmark manifest with seven cases, including an adversarial audio-only case, and two script oracles with self-tests.
- CI: installable-boundary check, frontmatter lint, vocabulary coverage, fixture parse and the model-free harness gate.

### Changed before release

- An independent review tightened the workflow: mode sizing with reading budgets, section-level reading, guidance for large repositories, and corrected values (step-up height, apex-hang threshold, alpha-test sorting, MSAA under post-processing). It also added verification and platform references.
- After an early eval in which both arms turned a polish request into a redesign, the skill gained a rule to propose, not impose, changes to rules and balance.
