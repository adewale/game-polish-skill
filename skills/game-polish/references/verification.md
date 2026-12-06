# Verifying changes without hands on the controls

Feel cannot be fully verified by a script, but most of what makes a feel change right or wrong can be measured: how high, how long, how far, how many milliseconds, and whether anything else changed. The aim is a few numbers taken before and after from a repeatable run, plus a short list of what a human still has to try.

## Contents
1. Order of checks
2. Measuring motion in a headless simulation
3. Frame-rate independence
4. Presentation effects
5. Browser games with Playwright
6. Terminal games
7. Netcode
8. Performance
9. What to tell the user

---

## 1. Order of checks

Go from cheap to expensive, and stop when the remaining risk is only "how it feels".

1. **It parses and builds.** `node --check file.js`, the type checker, the bundler.
2. **It runs.** A syntax check does not catch a `ReferenceError` in the draw path. Run a few seconds of frames headlessly (§2) or run the existing tests.
3. **The existing tests pass.** Run the narrow suite for the package you touched first, then the full one.
4. **The number you meant to change did change**, and the numbers you did not mean to change did not (§2–§4).
5. **It looks right.** A screenshot or a captured terminal frame at the moment of the effect (§5, §6).
6. **A human plays it.** Write the playtest checklist (§9).

Keep the effort proportionate. One small script that prints before and after values is enough for a jump fix. Don't build a harness.

## 2. Measuring motion in a headless simulation

Feed the game a scripted input sequence at a fixed `dt` and record positions.

**Getting a runnable sim:**

- If the simulation is a pure module (`update(state, input, dt)` or a reducer), import it in a Node or Bun script and call it in a loop.
- If the game is a single classic browser script, use the bundled `scripts/headless-game.mjs`. It loads the file in Node with fake `document`, canvas, audio and `requestAnimationFrame`, a controllable clock and a seeded `Math.random`.

```js
import { loadGame } from '<path to this skill>/scripts/headless-game.mjs';
const g = loadGame('game.js');
g.run(1);                               // settle for one second at 60 fps
const y0 = g.get('player.y');
let apex = 0, t = 0;
g.key('keydown', 'Space');
do { g.frame(1 / 60); t += 1 / 60; apex = Math.max(apex, y0 - g.get('player.y')); }
while (!g.get('player.onGround') || t < 0.1);
console.log({ apex, airTime: t });
```

`node scripts/headless-game.mjs game.js 3` on its own is a smoke test: it runs three seconds of frames and reports canvas calls and sounds started. Copy the original file aside before you edit, so you can run the same script on both versions.

**What to measure:**

| Change | Metrics |
|---|---|
| Jump | Apex height, time to apex, total air time, apex of a tap against a hold, horizontal distance covered |
| Run | Time to top speed, stopping time and distance, turnaround time |
| Coyote time | Press jump N ms after leaving a ledge. It should fire up to the window and never after it. Then check that it cannot fire twice |
| Jump or input buffer | Press N ms before the action becomes legal. It should fire on the first legal tick inside the window and never outside it |
| Camera | Distance from target after 0.5 s, and maximum speed of the camera |
| Hitstop | Sim time lost per hit, and that held inputs still act when it ends |

**Check reach after any jump or speed change.** Compare the new apex height and jump distance with the level: the tallest step and the widest gap. A jump that feels tighter but no longer reaches a platform is a broken game, and it is the most common side effect of "fixing floaty" by raising gravity.

## 3. Frame-rate independence

Run the same scripted input at `dt = 1/30`, `1/60` and `1/144` for the same elapsed time, and compare the results.

- Camera or smoothing position after 0.5 s should agree within about 1%. If it does not, a per-frame constant such as `* 0.1` or `*= 0.9` is still in there.
- Timers and windows should expire at the same time, within one frame.
- Jump apex will differ by a few percent between frame rates if the game integrates with a variable `dt`. That is integration error, not a bug in your change. A fixed timestep removes it. Report it rather than hiding it, and suggest the fixed timestep if the game doesn't have one.

## 4. Presentation effects

The claim to prove is "the effects changed how it looks and sounds, and nothing else".

- **Same outcome with effects on and off.** Run the same seed and inputs with effects enabled and disabled. Score, positions, lives and the PRNG state should be identical. This catches shake applied to world positions, particles drawn from the sim's random source, and hitstop that shifts cooldowns.
- **Effects end.** After the last event, shake offset returns to exactly zero, particle count returns to zero, and no timer is left negative or running.
- **Bounds.** Trauma stays in [0, 1]. The shake offset never exceeds its maximum.
- **Reduce motion.** With the reduce-motion setting on, the shake offset stays at or near zero and flashes are replaced or dimmed.
- **Draw output.** If rendering goes through a pure "build draw commands" step, snapshot the commands for the frames around an event. With `headless-game.mjs`, `g.draws` holds the canvas calls of the last frame, so you can look for the `translate` that carries the shake.

## 5. Browser games with Playwright

Use Playwright when the project already has it or the change is visual. Don't install browsers for a one-line timing fix.

- **Make the run repeatable.** Seed randomness through a query parameter or `page.addInitScript`. Control time with `page.clock` (Playwright 1.45+), which fakes `Date`, timers, `performance.now` and `requestAnimationFrame`: `await page.clock.install()` then `await page.clock.runFor(500)`.
- **Drive input** with `page.keyboard.down('ArrowRight')` and `up`, not `press`, when the game reads held keys.
- **Capture the moment.** Take screenshots just before, during and after the event. Looking at three frames tells you more than reading the code again.
- **Collect errors.** `page.on('pageerror', …)` and console errors should be empty.
- **Reduce motion.** `await page.emulateMedia({ reducedMotion: 'reduce' })`.
- **WebGL.** Headless Chromium usually renders with software GL. Screenshots are valid. Frame times are not, so compare draw calls, triangles and program counts instead (`platforms.md` §3). If a canvas screenshot is blank, capture in the same task as the render or create the renderer with `preserveDrawingBuffer: true` in the test build.

## 6. Terminal games

- **Snapshot frames as text.** Render to a string through the framework's test renderer or the game's own frame builder, and compare the frames around an event. A one-cell shake or an inverse-video flash is easy to see in a text diff.
- **Check the grid.** Every line has the same display width, and no sprite uses a double-width character.
- **Don't launch the interactive game in a plain agent shell.** It expects a TTY and may never exit. If you need the real thing, run it in a detached tmux session with the game's own size, and add a timeout:

  ```bash
  tmux new-session -d -s game -x 120 -y 36 '<command>'
  tmux send-keys -t game Space
  tmux capture-pane -t game -p -e    # -e keeps the colour escape codes
  tmux kill-session -t game
  ```

- A captured frame proves layout and colour codes. It does not prove how a particular terminal emulator draws or times them.

## 7. Netcode

Put the client and server logic in one process with a fake network between them, and assert on convergence.

- **The fake network** delays each message by `latency ± jitter`. For UDP-like transports, also drop, duplicate and reorder. WebSocket is ordered and reliable, so model its failure mode instead: a stall followed by a burst of queued messages, and a reconnect.
- **Prediction and reconciliation:** drive random inputs for a few thousand ticks, including ticks with no input. After the inputs stop and messages drain, the predicted position equals the server position exactly. Log the size of every correction. With no loss it should be zero.
- **Interpolation:** the rendered position of a remote entity never moves further in one frame than its maximum speed allows, except across a flagged teleport or respawn.
- **Idempotency:** deliver every message twice. The final state is the same.
- **By hand:** add a dev-only delay on send and receive (for example `?lag=120&jitter=40`), or use an OS tool (`tc netem` on Linux, Network Link Conditioner on macOS, clumsy on Windows). Test at 50, 150 and 300 ms.

## 8. Performance

- **Measure frame time in milliseconds, not fps.** `requestAnimationFrame` is capped at the display rate, so a game that takes 4 ms and one that takes 14 ms both report 60 fps.
- **Report percentiles** (p50, p95, p99, max) over a scripted scene of at least 10–20 seconds, before and after, on the same machine in the same session.
- **For a server tick**, time a few thousand ticks of the pure sim in a loop and report the mean and the worst case.
- **For three.js**, read `renderer.info.render.calls`, `.triangles` and `renderer.info.programs.length`. These are stable across machines, which frame times are not.
- **For allocation**, the DevTools allocation timeline during steady play should be nearly flat. In Node, compare `process.memoryUsage().heapUsed` across many ticks as a rough check.

## 9. What to tell the user

- A small table of measured values, before → after.
- What you checked by running, and what you only inferred from reading.
- What you could not verify: the feel itself, real devices, real terminals, real network conditions.
- A playtest checklist of concrete actions with the expected sensation. For example: "Run off the left edge of the top platform and press jump just after leaving it. You should still jump." "Press jump just before you land. You should jump again on touchdown." "Tap jump. It should be a short hop."
