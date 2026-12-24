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
9. Re-checking a claim before you build on it
10. Event census: is the feedback in proportion?
11. Measuring on a busy machine, and tools that cannot see the change
12. When a test breaks after you add an API call
13. Real input and human limits
14. Playtests: the gate a checklist cannot pass
15. State versus observation, reset paths and the adversarial order
16. Engines other than the browser
17. What to tell the user
18. Can every level be won? Search, don't judge by eye
19. Is there time to react? Play one encounter many times
20. Can the player see it? A clip, a frame and an overlay
21. Count the near misses

---

## 1. Order of checks

Go from cheap to expensive, and stop when the remaining risk is only "how it feels".

1. **It parses and builds.** `node --check file.js`, the type checker, the bundler.
2. **It runs.** A syntax check does not catch a `ReferenceError` in the draw path. Run a few seconds of frames headlessly (§2) or run the existing tests.
3. **The existing tests pass.** Run the narrow suite for the package you touched first, then the full one.
4. **The number you meant to change did change**, and the numbers you did not mean to change did not (§2–§4).
5. **It looks right.** A screenshot or a captured terminal frame at the moment of the effect (§5, §6).
6. **A human plays it.** Write the playtest checklist (§14, §17).

**Use the tool that can answer the question.** If the question has one right answer, compute it: can this level be won, was the reward paid once, how long was the frame? Don't answer it by reading the code and judging. If the question is about taste (is it fun, does the pace drag), no script can answer it. Watch a recording of a whole session for problems, then ask a person.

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

Two more commands cover the questions this section's table doesn't:

- `node scripts/headless-game.mjs census game.js --seconds 60 --watch shake,spawnParticles --mash Space@6` counts calls to the named top-level functions per minute, with the spread of each call's first numeric argument, plus sounds per minute and the share of sounds that exactly repeat the previous one (§10).
- `node scripts/headless-game.mjs compare before.js after.js --runs 5 --watch shake --mash Space@6` runs both versions over several seeds with the same presses for each seed, and prints median [min..max] per metric. It marks rows whose ranges overlap, and timing rows taken on a busy machine (§11).

`--mash Space@6` presses about six times a second with ±20% jitter, the way a person mashes. `--input keys.json` replays an exact script of `[seconds, "keydown"|"keyup", code]`.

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
- **Draw output.** If rendering goes through a pure "build draw commands" step, snapshot the commands for the frames around an event. With `headless-game.mjs`, `g.draws` holds the canvas calls of the last frame, so you can look for the `translate` that carries the shake. `g.burst(30, { sample: ['player.x', 'score'] })` records the canvas calls and those values for each of the next 30 frames, which is how to observe an effect over time rather than sample it once (§15).

## 5. Browser games with Playwright

Use Playwright when the project already has it or the change is visual. Don't install browsers for a one-line timing fix.

- **Make the run repeatable.** Seed randomness through a query parameter or `page.addInitScript`. Control time with `page.clock` (Playwright 1.45+), which fakes `Date`, timers, `performance.now` and `requestAnimationFrame`: `await page.clock.install()` then `await page.clock.runFor(500)`.
- **Drive input** with `page.keyboard.down('ArrowRight')` and `up`, not `press`, when the game reads held keys.
- **Capture the moment.** Take screenshots just before, during and after the event. Looking at three frames tells you more than reading the code again.
- **Check a phone-sized, high-DPI viewport too** (`deviceScaleFactor: 2`, about 390 px wide). One canvas game drew its sprites at the wrong scale only on real phones, and the desktop DPR-1 tests hid it completely.
- **Collect errors.** `page.on('pageerror', …)` and console errors should be empty. Also collect `page.on('requestfailed', …)` and any `response` with a status of 400 or more: a missing sprite or sound often fails without an exception.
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

### When high fps still feels uneven

1. Reproduce the complaint in the shipping build with real time and normal input. Record startup separately, ordinary play, repeated actions, a scene transition and a stretch long enough for quality recovery or heat to matter. Match route, seed, viewport, pixel density and audio. Repeat in alternating order on an idle machine (§11). Separate throttled runs from native ones. Reserve fake clocks for correctness checks.
2. Count callback opportunities, simulation ticks and main-view draws separately. Timestamp one draw per new picture. A callback can produce zero draws or many passes. Use actual presentation timestamps if available and label the source. A headless draw trace cannot establish display smoothness or input-to-photon latency.
3. For each stable target, report the percentage and count of intervals outside a declared tolerance on either side. Choose a tolerance smaller than a refresh period. Use the intended interval, or the planned sequence for uneven display divisors. A median can hide a sustained slowdown. Keep a separate count and timestamps for gaps over a common absolute threshold. Compare equal durations or gaps per minute. Include the gaps across rate changes in the whole-run totals.
4. Compare how fast a tap reaches the simulation and the next visible response. Check short inputs, landmarks reached at equal elapsed times, cue timing and paired screenshots. Ask the player which mode feels better. Report surviving hitches and tradeoffs even when one metric improves.

**Example.** In two Pengslide runs through the first border, P99 was 33.4 ms in both. After startup, 199 of 7,169 draw intervals in the faster run and 6 of 3,687 in the paced run differed from their respective medians by more than 4 ms. Both had an 83.4 ms worst gap. A separate CPU-throttled jumping test got more regular but recorded more gaps above 50.2 ms. These are observations from one machine. Use an explicit target for new tests.

**Tool.** From the skill directory, pass one segment of consecutive draw intervals in milliseconds to the offline analyser. Set the target, tolerance and gap threshold for the game. Collect the trace outside the tool, keep stalls and split at known pauses. It reports elapsed time at the end of each long interval.

```sh
echo '[33.3,33.4,16.7,50,83.4]' | node scripts/frame-pacing.mjs 33.33 4 50.2
```

## 9. Re-checking a claim before you build on it

A review, a bug report, or your own earlier note is a hypothesis, not a fact. Reviews read code. Code has helpers that a quick read misses, and a small sample can show a pattern that isn't there.

- **Reproduce the symptom first.** Run the scenario the claim describes and look at the cases that fail. In one real review, "3 of 20 jump presses misfire during a skim" turned out to be three presses that were not skims at all: one was near the apex (intended) and two were held through a long air.
- **Write the failing test before the fix.** Phrase the claim as a property ("a press during an air shorter than 0.3 s produces a jump within the buffer window"). If it passes on the current code, keep it as a guard, change nothing, and say so. That is a result, not a failure.
- **"Missing" needs an empty search, and the search has to cover helpers.** A review said a game's landing sounds had fixed pitch. The shared percussion helper already varied the filter cutoff by ±4% and the noise offset per hit, so adding ±3% pitch on top would have doubled the spread. Search the call path down to the audio or draw primitive before calling something absent.
- **Mark every finding measured or read.** `[M]` for something you ran, `[R]` for something you inferred from code. Re-check `[R]` findings before you spend effort on them.

## 10. Event census: is the feedback in proportion?

Mature games usually have every effect already. Their problem is that the effects fire too often, or at the same size for big and small events. Count before you tune.

- **Count each feedback channel per minute in an ordinary run**: shakes, flashes, squashes, blinks, sound starts, music ducks, haptic pulses. Use real input: a passive or scripted run, and a mashing run.
- **Bucket by magnitude.** Plot or list the triggering event's size: air time, damage, speed. In one game, 92% of landings were sub-0.35 s skims over bumps, about 1.3 a second, and each one blinked, squashed to a fixed floor and ducked the music by 45%. Tiering the response cut music ducks from 84 to 7 a minute on rough ground without touching real jumps.
- **Look for repetition.** If most consecutive sounds are identical (same pitch, rate and level), add variation. If they already differ, don't.
- `headless-game.mjs census` does this for single-file games. For a larger game, wrap the effect entry points in a counter in a test or bench script; don't add counters to shipping code.

## 11. Measuring on a busy machine, and tools that cannot see the change

- **Wall-clock timings on a loaded machine are noise.** Check the load average against the core count first (`os.loadavg()`; `headless-game.mjs compare` warns when load is above 70% of cores). Parallel agents, test suites and builds on the same machine can stretch a 7-minute suite to 18 minutes and swamp a 5% improvement. Run performance work alone, after other work has finished.
- **Interleave A and B** (before, after, before, after) over several runs or seeds, and report median [min..max]. If the ranges overlap, say "not distinguishable", not "faster".
- **Prefer counts to times.** Allocations, GC events, draw calls, operation counts, per-phase work and call counts are stable when wall time isn't. In one perf change the whole tick time did not move under load, while allocation fell 8.6% run after run and the targeted phase's ranges did not overlap.
- **Check that the tool can see the change.** An allocation sampler that only records objects that survive will never show a fix to short-lived per-tick garbage. A frame-time meter capped at the display rate can't show anything faster than vsync. If the tool is blind to the change, use another one, and say why.

## 12. When a test breaks after you add an API call

If a test fails right after you start calling a platform API the code didn't use before (`linearRampToValueAtTime`, `playbackRate`, `matchMedia`, `navigator.vibrate`), look at the test double first. A hand-written mock usually implements only the methods the old code called. Add the missing method to the double; don't weaken the assertion and don't revert the change. Then grep the repo for other copies of the same mock, because there usually is more than one.

## 13. Real input and human limits

A headless run presses keys perfectly and never misses a target. People do both. One AI-built game was nearly unplayable with a real mouse because nobody had tried its snap distance by hand; the same prompt run with a human playtest slowed the moving piece and added a drop shadow so players could judge placement.

Check tolerances against human limits:

| Tolerance | Rough human limit |
|---|---|
| Visual reaction time | 200–250 ms; under fatigue or for a new player, more |
| A timing window the player must hit deliberately | 100 ms is tight, 150–250 ms is comfortable |
| Two presses the player means as one | Under ~70 ms apart |
| A comfortable mash rate | 5–8 presses a second; 10+ is a burst, not sustainable |
| A click or tap target | At least 24 px; 44 px on touch |
| Text and HUD readability | Readable at the size and distance the game is played, in motion |

Use `--mash` with jitter rather than perfectly periodic input when you measure anything a person presses repeatedly. The jitter is what exposes buffer and cooldown edges.

## 14. Playtests: the gate a checklist cannot pass

Games that pass every automated check are often still not fun. Feel and fun are the parts of this work that are slowest to automate. Treat the human playtest as a gate, not a courtesy.

- **Get something playable early.** A rough, playable change after the first step beats a polished one after a long unattended run. Ask the user to try it before stacking more changes on top.
- **Ask questions the player can answer**: "Did any press feel ignored?", "Could you tell why that landing failed?", "Did anything feel unfair?", "Where did you stop wanting to play?"
- **Ask "What do you remember?"** a while after the session, a day later if you can, and before you mention any feature. Compare the answers with what the game is meant to be about (`fun-and-motivation.md` §3, signature moment).
- **Watch, don't explain.** If you have to tell the player what a cue means, the cue doesn't work yet.
- **Give answers a scale.** "Shake on hit: didn't notice / too subtle / right / too much / nauseating" is quicker to answer, and easier to turn into a change, than "how does it feel?". Map each answer off "right" to a specific constant.
- **Ask again once it is familiar.** New effects win a first-minute vote. Repeat the question in a later session, or after the effect has fired a hundred times.
- **Trust the symptom, not the cure.** Players are usually right that something is wrong and often wrong about why. Write down what they felt, then find the cause yourself.
- **One effect at a time, then compare.** Ask after each change, not after six. End with: "Is it more fun than before these changes?" If the answer is "the same" or "worse", back the juice off. "Okay-ish" is not yes.
- **AI review of recorded play can help, not replace.** A model watching a recording can catch an unreadable cue or a stuck state. It doesn't know whether the game is fun for this designer's audience.

## 15. State versus observation, reset paths and the adversarial order

- **A state check is not an observation.** Reading a variable once (`timeScale`, `flashTimer > 0`) proves state, not what the player sees. For a claim about motion or a visual, capture several frames over time and look at them. Mark such a claim as read, not measured, until you have.
- **A screenshot you glanced at is not verified either.** One agent reviewed screenshots throughout a build and shipped characters with giant black spheres on them. When anything in a frame looks odd, stop and explain it before moving on.
- **Assert world state on reset and transition paths.** Restart, respawn, level change and game over are where the bugs hide: a restart that resets the cargo but leaves the truck where it was, a stale score after restarting mid-collapse, an instant re-win. Check positions, score and timers, not just the flags.
- **Run the adversarial order** when no fresh tester is available: die in the first second, hold one key for 10 s, mash restart five times in two seconds, switch tabs or blur mid-effect, resize the window during play, and press every key during hitstop and transitions.
- **Press everything that pays out twice.** Double-click, or tap with two fingers, anything that grants something or moves the game on: claim, buy, confirm, next level. Check the total afterwards, because it must change exactly once. The usual bug is a delay (`setTimeout`, a tween, an `await`) between the press and the state change that would block a second press. Fix it by changing the state first, on the press, then playing the animation. Hiding the button is not enough.
- **Leave and come back mid-transition.** Hide the tab for 60 seconds during a count-up, fade or level change (`g.hide(60)` in `headless-game.mjs`). The first frame back can carry a 60-second `dt`. Look for progress that jumps past its end, a check for an exact value (`shown === target`) that never becomes true, and timers that fired while no frame ran. Clamp `dt`, clamp progress to its end, and compare with `>=`.
- **Drag badly.** Drag fast enough to skip past the target between two move events, release outside the canvas, and start a second drag before the first one settles. Use pointer capture, so the release still arrives.
- **Build a movement course for control changes.** Gaps of increasing width, a winding path, slopes, and a timed run through rings. Have the same player run it with the old and new controls, and compare time and falls. A script can run the jumps and slopes, but not judge the controls.
- **Some things only a human can check.** Cursor lock, sensitivity, recovery after a mistake, whether a signal reads correctly, harsh or loud audio, and flashing or nausea. One audio effect gave a playtester a headache, and no automated run would have caught it. Mark any sign-off on these as provisional until a person confirms it.

## 16. Engines other than the browser

`headless-game.mjs` covers single-file browser games. Elsewhere, use the engine's own headless mode:

- **Godot 4:** `godot --headless --path . --quit-after 300 res://main.tscn > run.log 2>&1`, then `grep -nE "SCRIPT ERROR|^ERROR:" run.log`. The exit code stays 0 after script errors, and a failed `assert()` can hang a test runner, so count failures yourself and exit with `quit(1)` when any fail.
- **Unity:** `-batchmode -nographics -runTests -testPlatform PlayMode -testResults results.xml`. Drive timing through `Time.captureDeltaTime` or a fixed step so measurements repeat.
- **Any runner:** before trusting a green run, break one assertion on purpose and confirm the run fails, then put it back. A runner that always passes is worse than none.

## 17. What to tell the user

- A small table of measured values, before → after.
- What you checked by running, and what you only inferred from reading.
- What you could not verify: the feel itself, real devices, real terminals, real network conditions.
- The scope of every "pass": "The smoke run covers launch, input and the effect firing. It says nothing about whether it is fun." Without that line, a pass gets read as "the game is good".
- A playtest checklist of concrete actions with the expected sensation. For example: "Run off the left edge of the top platform and press jump just after leaving it. You should still jump." "Press jump just before you land. You should jump again on touchdown." "Tap jump. It should be a short hop."

## 18. Can every level be won? Search, don't judge by eye

For puzzles, mazes, key-and-door layouts and anything with limited resources, "is this level possible?" has an exact answer. Reading the map doesn't give it: a level can have enough keys and an open-looking route and still be impossible, and a hard level can look broken when it isn't. This matters most when levels were generated in bulk.

- **Run a search.** `node scripts/solve.mjs adapter.mjs` visits every state each level can reach. You write the adapter: the levels, the legal moves from a state, and the win test. The comment at the top of the script shows its shape. Reuse the game's own move function, because a re-typed copy of the rules can be wrong.
- **Report three things per level:**
  - **Winnable, impossible or unknown.** A search that hit its state limit is *unknown*, never *impossible*.
  - **Dead ends (soft-locks).** States the player can reach but can no longer win from, such as after spending the only key on the wrong door. The script gives the quickest way into one.
  - **Shortest solution.** A rough guide to how hard the level is. A level much longer than its neighbours is a spike in the difficulty curve.
- **Check the claim, not only the level.** Players say "impossible" about levels that can be won. Often they are describing a dead end the game never told them about.
- **Check the adapter.** Replay the shortest solution through the real game. If it doesn't win there, the adapter is wrong.
- **Who decides the fix.** Changing a layout is a rules change, so recommend it: name the level and the smallest change, and run the search again on the changed level. Offering a restart or an undo when the player is stuck is forgiveness. In a small game a restart key is enough.
- **When a search won't finish.** Drop state that doesn't affect the rules (score, animation, facing). For real-time games, search a coarser version, such as which platforms are within one jump of each other, and say that it is an approximation.
- **What it can't tell you.** Whether the level is fun. A solver finds a 78-move solution without knowing that nobody would enjoy it.

## 19. Is there time to react? Play one encounter many times

“Unfair” is often a claim about time: the danger arrived before anyone could respond. You can test that part. `node scripts/encounter.mjs adapter.mjs` plays one encounter 100 times for each of four players. One reacts at once. The others see the screen 200, 300 or 450 ms late, with some variation. It reports how often each is caught, by what and how far in. The comment at the top of the script shows the adapter you write.

| Result | What it suggests |
|---|---|
| Nobody is caught much | There is time to react. If people still complain, they may not notice the cue or know what it means |
| Slow players are caught, the one with no delay isn't | The warning is too short, or too much happens at once. Lengthen the warning, move the cue earlier or make it easier to spot |
| Even the player with no delay is caught | Reaction time isn't the main cause. The danger is hidden, there is nowhere safe, or your policy plays badly |
| Runs crash | A policy with a goal reaches states that random input doesn't. Fix the crash first |

- **Delay what the player sees, not how often they decide.** A bot that re-plans every 300 ms but reads the current state has no reaction delay. It just steers coarsely. Keep the two apart, or you will blame the warnings for bad steering.
- **Only pass in what is drawn or heard.** Then add one hidden value, such as a guard's mood, and run again. The difference is an estimate of what showing it would be worth, for a player who understands it.
- **Vary the start.** A hundred identical attempts are one attempt.
- **Trust the differences, not the percentage.** The policy is your guess at sensible play. On one stealth game, three reasonable policies were caught 5%, 29% and 34% of the time with no delay at all. So don't report “34% of players get caught”. Report how the rate moves between rows, or between two versions of the game, and check that a second policy agrees.
- **Watch one run before you trust the table.** A bot stuck on a wall looks like an unfair game.
- **Compare versions with the same seeds and policy**, and read the interval. Ten runs can't separate 20% from 40%.
- **Reacting to something expected takes roughly 200–350 ms** in laboratory tasks, and choosing between responses adds about 100–300 ms. A new player, a phone or a busy screen adds more. A player who has learned the pattern acts before the cue.
- **Report it as simulated players.** This shows whether there is time. Whether people notice the cue, understand it or enjoy the fight needs people (§14).

Changing warning times, speeds or damage is a balance change. Recommend it with both tables unless the user asked for it.

## 20. Can the player see it? A clip, a frame and an overlay

Polish earns its place when it shows the player something they need and would otherwise have to guess. These three checks look for what is still hidden. They come from Jonathan Blow's writing and talks about *Braid* and *The Witness* ([hidden causes](http://braid-game.com/news/2007/05/how-to-make-a-mediocre-game/), [attention](https://blog.playstation.com/2015/09/21/the-witness-inside-one-of-2016s-most-important-games-2/), [shapes](https://archive.org/details/GDC2008Blow)).

**The clip: when, where and why did I lose?**
1. List everything in the code that can hurt the player or end the run, including timers and meters.
2. For each, write what is drawn or heard before it, at that moment, and on the result screen. An empty cell is a finding. So is a damage event that doesn't carry its cause, because then nothing downstream can say it.
3. Capture the last three to five seconds before a loss, once for each cause. Show the frames to someone who hasn't read the code (a fresh sub-agent will do for a first pass) and ask when, where and why. Compare the answers with the log.

**The frame: what grabs the eye?**
1. Take a busy frame, not a tidy one. Name the three most eye-catching things: the strongest contrast, the fastest movement, the only flash, the one saturated colour.
2. Give each a reason in terms of play: a threat, a target, a way forward, the player. "It looks nice" isn't one while the player has something to do.
3. If scenery wins, quieten it before making the threat louder. When there is nothing to do, as in a calm ride or a finale, scenery may be the point.

**The overlay: does the shape tell the truth?**
1. Draw every collision shape over its art, or compare the two rectangles in numbers for each edge. In a terminal, count the cells where the hit test is true and nothing is drawn.
2. Sort the mismatches by who they favour. A hazard that hits outside its drawing is a fault. A hurtbox smaller than the player is forgiveness.
3. Look at the edge the player judges by, such as the feet for landing. Scenery shouldn't continue the line of a ledge, or look like something solid.

**Some things are hidden on purpose**, such as a guard round a corner or the answer to a puzzle. Ask whether the player can work it out afterwards. If not, it will feel random. Showing a cause or calming a background is presentation, so do it. Changing a hit shape is forgiveness when it helps the player, and it still moves the difficulty, so report the old and new sizes.

## 21. Count the near misses

"It eats my presses" can be a number. Log each press that was refused and how many milliseconds it missed by:

```js
// legal = the strict rule, before any forgiveness: on the ground, cooldown over.
function nearMisses(withinMs = 250) {
  let lastLegal = -Infinity, waiting = [];
  const log = [];
  return {
    log,
    // Every tick, after movement. t is game time in ms, so a pause doesn't count.
    tick(t, legal) {
      if (!legal) return;
      for (const p of waiting) if (t - p <= withinMs) log.push({ kind: 'early', ms: t - p });
      waiting = [];
      lastLegal = t;
    },
    // Every new press, not key repeat.
    press(t, legal) {
      if (legal) return;
      if (t - lastLegal <= withinMs) log.push({ kind: 'late', ms: t - lastLegal });
      else waiting.push(t);
    },
    // When the action fires: a second press in the air isn't a late first one.
    fired() { lastLegal = -Infinity; waiting = []; },
    // Death, respawn, scene change.
    reset() { lastLegal = -Infinity; waiting = []; },
  };
}
```

When a buffered press fires on the same tick it becomes legal, call `tick` before `fired`.

- **Read it against the window.** Presses that missed by less than the window were saved. Those just outside it are the ones people feel. If many miss by 110–140 ms and the buffer is 100, you have a reason to widen it. If they are spread evenly, people are mashing, and a wider window won't fix that.
- **Early and late are different faults.** Early presses need a buffer. Late ones need coyote time, or a ledge whose edge is easier to see.
- **It has to be a person.** A bot's near misses are whatever jitter you gave it. Ask the designer to play for five minutes and print the table.
- **Keep it on the machine.** It is a development log. Sending it anywhere needs the player's consent.
- **Say what it can't tell you.** A press made 90 ms early may be a mash. Watch one or two before you trust the total.
