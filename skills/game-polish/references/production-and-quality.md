# Production and quality

These practices make polish safe to ship and possible to judge. For the mechanics of checking a change headlessly, see `verification.md`.

Use what the project already has. In a small game or a single-file prototype, a constant at the top of the file is a feature flag and a before and after measurement is an A/B capture. Recommend heavier process (telemetry, visual regression in CI, crash reporting) in a review. Don't build it as part of a feel fix.

### Kill switches / feature flags
- Gate new or risky features (a new netcode path, a new effect, a new difficulty curve) behind a flag that can be flipped without a redeploy, or at least with a one-line change. Default risky features to off in production until they are validated.
- **Build:** A single `flags` module, configurable through a query string (`?flag=x`) or environment variable for testing. Log the active flags with each session.
- **Proportion:** Flag what is risky, subjective or changes rules. A flag per particle effect is clutter, and every flag doubles the states to test. Remove a flag once the decision is made.

### A/B captures
- Capture the same moment twice, before and after a change: identical seed, inputs and camera. Show them side by side as screenshots, clips or frame-time graphs. This is essential for judging subtle feel and visual changes.
- **Build:** Deterministic replay (seeded sim plus recorded inputs) makes A/B captures trivial. Use Playwright to drive the browser and capture both.

### Blind review
- Show reviewers A and B without saying which one is new. It removes "new must be better" bias, which is especially useful for audio mixes, colour grades and feel tuning.

### Reference matching (photo targets)
- Pick reference images or games for the target look or feel, and compare your capture against them side by side. Make the goal concrete: "match this snowfall density" or "match Celeste's jump arc".

### Look development
- Iterate on the visual style in isolation, using a test scene with all materials, weather and lighting conditions, before applying it game-wide. A "gallery" or "station" scene in the repo is valuable.

### Telemetry / heatmaps
- Record anonymous gameplay events (deaths with position, quit points, time per level, input usage) and aggregate them as heatmaps and funnels. Use them to find difficulty spikes and confusing spots. Respect privacy, and keep the data minimal and opt-in where required.
- **Pattern:** A wide-event log per session or room, with context such as version and commit.

### Playtesting
- Watch real players without helping them. Note where they hesitate, fail, smile or quit. A small number of players (5 or more) finds most of the big problems.
- **For AI-assisted development:** End each polish change with a concrete playtest checklist ("jump off the ledge one frame late — it should still work").

### Crash reporting
- Capture unhandled errors with context (version, state summary, last N inputs) on both client and server. Use an error boundary in UI frameworks. The game should degrade gracefully, not white-screen.

### Bisecting regressions
- When "it used to feel better", run `git bisect` with a scripted check: a perf script, a snapshot test or a deterministic replay assertion. This is cheap when the sim is deterministic and tests are fast.

### Visual regression testing
- Take screenshots of fixed scenes (seeded, with time frozen or stepped) in CI and diff them against approved baselines with a tolerance. For canvas games, prefer diffing draw command lists, which are stable and readable, plus a few real pixel screenshots. Mask nondeterministic regions.
