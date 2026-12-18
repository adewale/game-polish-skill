# Production and quality

These practices make polish safe to ship and possible to judge. For the mechanics of checking a change headlessly, see `verification.md`.

Use what the project already has. In a small game or a single-file prototype, a constant at the top of the file is a feature flag and a before and after measurement is an A/B capture. Recommend heavier process (telemetry, visual regression in CI, crash reporting) in a review. Don't build it as part of a feel fix.

### Kill switches / feature flags
- Gate new or risky features (a new netcode path, a new effect, a new difficulty curve) behind a flag that can be flipped without a redeploy, or at least with a one-line change. Default risky features to off in production until they are validated.
- **Build:** A single `flags` module, configurable through a query string (`?flag=x`) or environment variable for testing. Log the active flags with each session.
- **Proportion:** Flag what is risky, subjective or changes rules. A flag per particle effect is clutter, and every flag doubles the states to test. Remove a flag once the decision is made.

### Splitting the work across agents
- **Split by area, not by role.** Give each agent a set of files or one subsystem (landing feedback, shader warm-up, tick cost), each in its own branch or worktree. A simulated studio of designer, programmer and artist agents tends to fall apart where their work meets.
- **One orchestrator owns the seams.** After merging, look for places where one change should use another's output (a haptics leaf computing a tier that the landing event now carries). Agents working in parallel can't see each other's changes.
- **Verify each agent's claims** the way you'd verify a review (`verification.md` §9): read the diff, re-run its measurement if it matters.
- **Don't measure performance while other agents run.** Run perf work alone (`verification.md` §11).
- **Run the full suite once on the merged result**, not just each branch's own run.
- **The builder is a poor verifier.** It knows the happy path and steers toward it. Use a fresh agent for the check. If there isn't one, run the adversarial order in `verification.md` §15.

### A/B captures
- Capture the same moment twice, before and after a change: identical seed, inputs and camera. Show them side by side as screenshots, clips or frame-time graphs. This is essential for judging subtle feel and visual changes.
- **Build:** Deterministic replay (seeded sim plus recorded inputs) makes A/B captures trivial. Use Playwright to drive the browser and capture both.

### Choosing between versions
- First make sure the reviewer can perform and explain the basic interaction. If every version fails in the same place, fix the shared problem before comparing treatments.
- Name the mechanic, the current version, what varies and the decision to make. For a lighting study, keep the controls fixed. For a timing study, keep the art fixed. Reuse one recording to isolate the difference, then let a player adapt their timing in each version.
- Use blind review when the reviewer wants an unlabelled preference test. State what to judge and keep the same task. If the difference is imperceptible, accept “no difference” and check the comparison before asking for a preference.

### Reference matching (photo targets)
- Pick reference images or games for the target look or feel, and compare your capture against them side by side. Make the goal concrete: "match this snowfall density" or "match Celeste's jump arc".

### Look development
- Iterate on the visual style in isolation, using a test scene with all materials, weather and lighting conditions, before applying it game-wide. A "gallery" or "station" scene in the repo is valuable.

### Telemetry / heatmaps
- Record anonymous gameplay events (deaths with position, quit points, time per level, input usage) and aggregate them as heatmaps and funnels. Use them to find difficulty spikes and confusing spots. Respect privacy, and keep the data minimal and opt-in where required.
- **Pattern:** A wide-event log per session or room, with context such as version and commit.

### Playtesting
- Watch real players without helping them. Note where they hesitate, fail, smile or quit. A small number of players (5 or more) finds most of the big problems.
- **For AI-assisted development:** End each polish change with a concrete playtest checklist ("jump off the ledge one frame late — it should still work"). Passing every automated check doesn't mean the game is fun; the playtest is the gate (`verification.md` §14).
- **Get it playable early.** A rough playable step, tried by a person, catches problems that a long unattended run builds on top of.

### Crash reporting
- Capture unhandled errors with context (version, state summary, last N inputs) on both client and server. Use an error boundary in UI frameworks. The game should degrade gracefully, not white-screen.

### Bisecting regressions
- When "it used to feel better", run `git bisect` with a scripted check: a perf script, a snapshot test or a deterministic replay assertion. This is cheap when the sim is deterministic and tests are fast.

### Visual regression testing
- Take screenshots of fixed scenes (seeded, with time frozen or stepped) in CI and diff them against approved baselines with a tolerance. For canvas games, prefer diffing draw command lists, which are stable and readable, plus a few real pixel screenshots. Mask nondeterministic regions.
