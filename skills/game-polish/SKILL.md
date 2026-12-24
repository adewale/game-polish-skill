---
name: game-polish
description: "Diagnose and improve a video game using game development techniques: game feel and juice (coyote time, input buffering, hitstop, screen shake, squash and stretch, telegraphing), fun and motivation (core loop, difficulty curve, risk vs reward, onboarding), responsiveness and UI, multiplayer netcode and correctness (prediction, reconciliation, interpolation, determinism, idempotency), performance (frame pacing, hitches, draw calls), rendering and camera, audio, and production quality (feature flags, playtesting, visual regression). Use it whenever the user wants a game to feel, play, respond, run, look or sound better; asks for a polish pass, more juice, a game feel or netcode review, playtest triage or what to improve next; or describes a symptom such as floaty, sluggish, laggy, jittery, rubber-banding, unfair, confusing, boring, lifeless, flat, overproduced, disconnected or stuttery. Applies to any game (canvas, WebGL/three.js, terminal/TUI, Unity, Godot, multiplayer), even if the user never says polish."
---

# Game Polish

Players describe **symptoms** ("floaty", "laggy", "unfair", "boring"). Developers fix them with **named techniques** (apex hang, entity interpolation, telegraphing, variable reward). You can only search for, prompt for and build what you can name. This skill maps symptoms to techniques, tells you where to look for each one in the code, and gives starting values and ways to check the result.

The vocabulary comes from Ziwen Xu's game dev vocabulary list (https://x.com/ziwenxu_/status/2129076297951322265). The files in `references/` expand every term. They are lookup tables: read the section you need, not the whole file.

**What matters most here is judgement, not vocabulary.** Capable models already know most of these techniques. In evals, the skill's gain came from scope and safety: not quietly changing the rules, keeping effects out of the simulation, adding reduce-motion paths, and checking before claiming. The parts that last are respecting design intent, measuring before and after, and putting a playable change in front of a person. The lookup tables help most where your own knowledge is thin.

## 1. Size the job

The easiest way to waste the user's time with this skill is to run a full audit when they asked for a fix. Pick the mode from the request before you read anything else.

| The request is | Mode | Read from references | Deliver |
|---|---|---|---|
| A named symptom or one mechanic ("the jump is floaty", "other players jitter") | **Fix** | The symptom index row, then 1–3 sections | The fix, checked, and a short change note |
| "Polish pass", "make it feel good", "add juice" | **Polish** | The sections for the core loop's verbs, from 2–3 lenses | 3–6 changes done well, a change note, next steps |
| "Review", "what should I improve next", "write a plan, don't change code" | **Review** | 2–4 lenses | The review report. No code edits |

- In Fix and Polish mode, skip the audit table and the review report. They cost time and the user asked for a better game, not a document.
- When two modes fit, take the smaller one and offer the larger at the end.
- When the user says not to change code, don't.

## 2. Profile the game

Judge nothing until you know what the game is trying to be. In Fix mode this takes a minute and stays in your head. In Review mode it becomes the first section of the report.

- **Core loop and verbs**: what the player does every few seconds (move, jump, shoot, dodge). Most of the effort goes here.
- **Presentation and platform**: terminal grid, 2D canvas, DOM, WebGL/three.js, engine. Then read the matching section of `references/platforms.md`, because the same technique is built differently on each.
- **Input**: keyboard, mouse, gamepad, touch. Held keys or discrete events.
- **Simulation**: fixed timestep or variable `dt`, tick rate, deterministic or not.
- **Network**: single player, authoritative server, peer-to-peer, rollback. Which side owns which state.
- **Design intent**: the mood and promises the designer made. A "low-pressure ride with no fail states" should not get difficulty spikes. A faithful arcade homage may lack modern forgiveness on purpose.
- **Existing tooling**: tests, tuning constants, flags, debug overlays, perf scripts.

For a broad pass, ask **“Take away what the genre supplies. What’s left?”** Pick one promise from the brief or the player's earlier feedback. Find the moment an ordinary player can act on it. If it exists only in a trailer, a menu or a showcase level, say where the gap is. When earlier playtest notes are available, look for a correction the player kept making in different words. Keep their latest decision and the reason for it. Turn it into a test of a specific moment in this build. Leave rejected mechanics out.

Design intent outranks this skill. Every technique here is a tool, not a requirement.

**In a real repository**, don't read it end to end:

1. Read `CLAUDE.md`, the README and any design or spec document. They hold the intent and the constraints, such as import boundaries, test conventions and budgets.
2. Find five places with search rather than by browsing: the main loop or tick, the input handler, the tuning constants, the path that carries game events to sound and effects, and the render entry point.
3. Search for what already exists before you build, for example `grep -rniE 'shake|hitstop|coyote|buffer|interpolat|ease|trauma|flag'`. Mature projects usually have a partial version. Retuning or extending it beats adding a parallel system.
4. Put each change where the architecture says it belongs. Pure maths goes in the shared package, and platform code goes in the frontend. If the game has several frontends, decide whether each one gets the change, and say so.

## 3. Choose lenses and read narrowly

Start from the **symptom index** below when the user reported a symptom. Otherwise pick the 2–4 lenses that matter for this game.

| Lens | Reference | Matters when | Usually skip when |
|---|---|---|---|
| Game feel and juice | `references/game-feel.md` | The player directly controls something | Pure menus or turn-based text |
| Fun and motivation | `references/fun-and-motivation.md` | "Boring", retention, level design, onboarding | Tech or perf tasks |
| Encounters and world | `references/encounters.md` | "It doesn't gel", unreadable interactions, decorative systems, a weak sense of journey, set pieces and endings | Isolated technical fixes |
| Responsiveness and interface | `references/responsiveness-and-interface.md` | Menus, HUD, loading, perceived lag, accessibility | — |
| Multiplayer and systems correctness | `references/multiplayer-and-correctness.md` | Networking, shared state, concurrency, determinism, correctness tests for any sim | Single player with trivial state |
| Performance | `references/performance.md` | Stutter, low fps, battery, big scenes, mobile | Small games well under budget |
| Rendering: light, shadow, materials, sky, camera, geometry, nature | `references/rendering.md` | 3D or 2.5D scenes, "looks flat or cheap" | Terminal and flat 2D games, apart from its colour, camera and dithering ideas |
| Audio | `references/audio.md` | Any game with sound | Silent games (but suggest audio as feedback) |
| Production and quality | `references/production-and-quality.md` | Before shipping, after regressions, risky changes | — |

Three more files cut across the lenses:

- `references/diagnosis.md`: whether a complaint comes from the rules, the controls or the feedback. Read it first for "boring", "shallow", "unfair" and "make it juicier".
- `references/platforms.md`: how the techniques translate to terminal/TUI, Canvas2D and DOM, three.js/WebGL, server-authoritative multiplayer and browsers.
- `references/verification.md`: how to check a feel, netcode or perf change without hands on the controls.

**Reading economically.** Every reference opens with a numbered Contents list. Run `grep -n '^## ' references/<file>.md` to get the line number of each section, then read only the sections you need. Reading all the references costs about 50k tokens, and most of it will not apply. Many rows in `rendering.md` and `performance.md` are marked N/A for small games. They are there so you recognise the term when a user says it, not so you audit it.

## 4. Find the evidence

For each technique that bears on the request, decide whether it is **Present**, **Partial** (it exists but is mistuned, inconsistent or missing a channel) or **Missing**, and note the `file:line`. The references give search patterns under **Find**.

- "It exists" is not "it works". Read the constants and the timing.
- Look for anti-patterns as well as gaps. The common ones are `lerp(a, b, 0.1)` or `x *= 0.9` once per frame (both change with frame rate), input read as "is the key down" where "was it just pressed" is meant, allocation in the hot loop, effects that write to simulation state, and shake or flashes with no reduce-motion path.
- Measure when you can (`references/verification.md`). Mark each finding **[M]** (measured by running) or **[R]** (inferred from reading).
- **"Missing" needs an empty search that reached the primitives.** Follow the call path down to the audio, draw or input primitive first: variation, buffering or easing often lives in a shared helper.
- **In a mature game, count before you tune.** When the basics are all present, the gap is usually proportion: effects that fire on every minor event at the size of a major one. Take an event census: how often each feedback channel fires per minute, and at what magnitude of triggering event (`verification.md` §10; `headless-game.mjs census` for single-file games).
- **Check the closest miss.** Find the input just short of success. Compare the cue, the actual rule and the downstream result with the successful input. A convincing animation can promise a result the game refused. For interactions that depend on context, try the same action after the object changes hands or the conditions change (`encounters.md` §2).
- Report any crash, freeze or stuck state you come across, whatever the question was. Look for values that can still be null when they are first read.
- Stay on the request. Don't classify every term in a lens. An N/A is worth writing down only when the user would expect the technique and you left it out on purpose.

## 5. Prioritise and scope

Rank candidates by **player impact × confidence ÷ cost**, with these first:

1. Whatever fixes the symptom the user reported.
2. The core loop: the thing the player does hundreds of times per session. Within it, put the most polish on the game's signature action or moment, the one a player would describe to a friend.
3. Cheap, high-leverage fixes: input buffering, hit feedback, telegraphing, frame-rate-independent smoothing.
4. Correctness and fairness (desyncs, lost inputs, unreadable deaths) ahead of spectacle.

Then sort every candidate by whose decision it is:

| Bucket | Examples | Default for a "polish", "feel" or "fix" request |
|---|---|---|
| **Presentation** | Hitstop, shake, particles, flashes, squash, easing, camera, audio, HUD, transitions | Do it |
| **Forgiveness and responsiveness** | Coyote time, input buffering, corner correction, hitbox generosity, prediction, interpolation | Do it. It makes the existing rules play the way the player intends |
| **Rules and balance** | New mechanics (enemy fire, lives, power-ups, double jump), changed cooldowns, speeds, jump height, scoring, difficulty, level layout, win and lose conditions | Recommend it. This is the designer's call |

A polish pass is judged by whether the user's game got better, not by whether it became a different game. Rewriting rules also makes it impossible to tell which change improved the feel, and it overrides choices that may be deliberate.

- **Find out whether polish is the cure.** A deep game that hides its state looks shallow, and showing it is a polish fix. A game with no decision needs a rules change. If the game can be won or lost, do this sum before adding effects: for each move, payoff ÷ cooldown (damage per second, points per second). Then suppose the player only repeats the best one, or, if the cooldowns are separate, presses everything the moment it is ready. How long until they win, and what does it cost them by then? If either wins comfortably, there is no decision, however good each move looks on paper. More tests are in `diagnosis.md` §2.
- **Say when the core loop is missing something** (no threat, no failure state, no goal, or one move that always wins). Juice amplifies a good loop and cannot rescue a broken one, so this is often the most valuable finding. Put it at the top of the note under "Design recommendations". Build it only if the user asked for gameplay changes or agrees.
- **A feel fix can change a rule by accident.** Raising gravity lowers the jump, and hitstop that pauses the world delays enemy fire. Check that the level is still completable and that reach, timing and scores are as before, or state the `old → new` values and why.
- **Forgiveness changes balance too.** An input buffer leaves the maximum fire rate alone but can raise the effective rate by half for someone pressing just faster than the cooldown. Measure the effective rate with jittered, human-like input, report it, and name the window as a constant where `0` turns it off (`references/game-feel.md`, input buffering).
- **Never retune an existing number silently.** If a rule change must ship with the polish, put it behind a flag that is off by default.
- **Protect the pillar.** Write down the number that carries the game's fantasy (top speed, jump height, time to kill) before you start, and check it at the end. Small tuning rounds add up: in one AI-built game they walked top speed from 12 to 4.5 m/s, and the fantasy went with it.
- **Back balance recommendations with a run when you can.** If the game has AI players or scripted input, put the proposed change behind an override and run both versions, reporting outcome numbers such as match length, comeback rate or completion time. That gives the designer something better than an opinion to decide on.
- **Keep the diff proportionate.** Aim for the smallest change that clearly fixes the symptom. An 80-line game that becomes 1,200 lines has been rewritten. Do the top 3–6 items well and list the rest as next steps.
- **Ask before architectural changes**: a new netcode model, a different renderer, a new tick rate, a new dependency.

## 6. Implement

- **Name the technique in code.** Constants such as `COYOTE_TIME_S`, `JUMP_BUFFER_S`, `HITSTOP_HEAVY_S` and `TRAUMA_DECAY_PER_S` let the next person, or the next prompt, find it.
- **Keep the tuning together.** Put feel numbers in one block or module, with units in the names. Use the reference values as starting points.
- **Keep time frame-rate independent.** Count timers in seconds, or in ticks if the sim has a fixed step. Smooth with `1 - exp(-k * dt)`, never with a constant per-frame factor.
- **Keep presentation out of the simulation.** Shake, particles, flashes and squash live in the draw path and never write to gameplay state. Give them their own random source, because drawing from the simulation's seeded PRNG changes the game and breaks replays. In a networked game, decide for each change which side owns it (`references/platforms.md` §4).
- **Give motion and flashes a reduce-motion path.** Respect `prefers-reduced-motion` on the web and offer a flag elsewhere. Reduce-motion removes motion, not information: drop the shake, keep a short low-contrast flash or pose that still says what happened. Colour must not be the only signal.
- **Keep optimistic feedback honest.** In a server-authoritative game, a local sound or flash for an action the server will refuse is a small lie each time. Mirror the server's acceptance rule in the client and play the cue now, when a buffered action fires, or not at all (`references/platforms.md` §4).
- **Answer every press of the main verbs.** Look at what happens to a press that comes slightly too soon. Remember it for a moment and fire it, or show a quiet "not yet", because silence reads as a broken key. Check this in every Polish pass, whatever effects were asked for. Then forget the remembered press on death, respawn, pause and scene change, or the character acts by itself.
- **Match the codebase.** Use its style, structure, event system and test conventions. Don't add a framework, a settings menu, a debug overlay or a class hierarchy to deliver a feel fix.
- **Flag what is risky or subjective**, so it can be compared and switched off. One flag per effect is clutter. Approved presentation and forgiveness changes default on; rule changes default off.
- **Test what the repository tests.** Timers, curves and windows are pure functions and suit unit or property tests ("the buffered jump fires if and only if ground is touched inside the window", "trauma stays in [0, 1] and only decays without new hits"). If the project has no tests, a measured before and after is enough. Don't introduce a test framework for a polish pass.

## 7. Verify and hand off

Read `references/verification.md` §1 for the order of checks. The short version:

1. Make sure it still parses, builds and passes the existing tests.
2. Measure the thing you changed, before and after, in a headless run: jump height and air time, time to top speed, correction size, frame time. One small script is enough. For a single-file browser game, `scripts/headless-game.mjs` runs it in Node with a fake canvas, clock and keyboard (`node scripts/headless-game.mjs game.js` is a smoke test, and `verification.md` §2 shows how to measure with it). For a puzzle, `scripts/solve.mjs` proves whether each level can be won and finds dead ends (`verification.md` §18). For "is this fight fair?", `scripts/encounter.mjs` plays one encounter many times with players who react late and reports how often they are caught (`verification.md` §19).
3. Look at the output if you can (screenshot, terminal frame capture).
4. Say plainly what you could not verify. Feel needs hands on the controls.

Three traps from real runs (`verification.md` §11–§13):
- **Timings on a busy machine are noise.** Check the load first, interleave before and after over several runs, report median [min..max], and prefer counts (allocations, calls, draw calls) to wall time. Make sure your tool can see the change at all.
- **A test that breaks right after you call a new platform API is usually a mock that lacks the method.** Fix the double, not the assertion.
- **Synthetic input is perfect; people aren't.** Use jittered input, and check timing windows and targets against human limits.

**The playtest is the gate.** A game can pass every check and still not be fun, and feel is the part of this work that automation reaches last. Put a playable change in front of the user early instead of stacking changes in one long unattended run, and ask questions they can answer ("did any press feel ignored?", "could you tell why that failed?"), with a scale for the answer (`verification.md` §14).

**Your own checks are provisional on the human path.** A headless run can't feel cursor lock, sensitivity, harsh audio, flashing, or whether a hazard reads as a reward. Say what each pass covers and what it doesn't, and check restart and transition paths against world state, not flags (`verification.md` §15).

**Change note (Fix and Polish modes).** Keep it under a page:

```markdown
# <What changed, in the player's words>

## Changes
- **<Technique>**: what the player now experiences. `CONSTANT = value` (`file:line`)

## Tuning
| Constant | Value | Raise it if | Lower it if |
|---|---|---|---|

## Checked
- Measured: <metric> <before> → <after>
- Mashing: <one move repeated, and all of them at once: wins or loses, seconds, health left. If it wins, say so in the first line of the note. Leave out if there is nothing to win>
- Side effects measured: <rule-level numbers a feel change moved, e.g. effective fire rate>
- Not verified: <what needs a human or hardware>

## Switches
- <flag or constant>: default <on/off>; how to turn it off

## Playtest
- [ ] <a concrete thing to try, and what good feels like>

## Design recommendations (not implemented)
- <rule or balance change>: why, and how to try it
```

**Review report (Review mode).**

```markdown
# Game polish review: <game>

## Profile
<5–8 lines from step 2, including design intent and constraints>

## Top recommendations
1. **<Technique>** (<lens>): impact High/Med/Low · cost S/M/L
   - Symptom [M or R]: what the player experiences now (`path/file.ts:123`)
   - Change: what to build, where, with starting values
   - Verify: the test or measurement, and what to feel for
   - Disconfirm: the check that would show this recommendation is wrong (run it first when building)
2. ...

## Audit
| Lens | Technique | Status | Evidence | Note |
|---|---|---|---|---|
<Only the techniques that matter here. About 10–20 rows, not the whole vocabulary>

## Design recommendations
- <rule or balance change>: why, expected effect, how to try it

## Deliberately not recommended
- <Technique>: how it conflicts with intent, platform or cost

## Open questions
- <what you need from the designer before building>

## Playtest checklist
- [ ] ...
```

For a plan, put the recommendations in the order they should be built, so that each step can be verified and switched off on its own.

## 8. Splitting the work across agents

For a large pass, split by area (one subsystem or set of files per agent, each in its own branch or worktree), not by role: role-based "studios" tend to fail where their work meets. Keep one orchestrator who merges, connects the seams between changes, re-checks each agent's claims, and runs the full test suite once on the merged result. Don't take performance measurements while other agents share the machine (`references/production-and-quality.md`).

## Symptom index

`§` numbers refer to the numbered sections in each reference's Contents.

| Player says | Read |
|---|---|
| "Floaty", "moon jump" | `game-feel` §2: jump design by height and time, variable jump height, apex hang/gravity modulation, fast fall |
| "I pressed it and nothing happened", "it eats my inputs" | `game-feel` §1: input buffering, jump buffering, coyote time. §5: animation cancelling. `verification` §21: count the near misses. `platforms` for key-up and key-repeat traps. `multiplayer` §2: input-to-photon latency |
| "Hits feel weak", "no impact", "lifeless" | `game-feel` §3: hitstop, impact frame, screen shake/trauma, feedback layering. §5: squash and stretch. `audio`: randomized variation |
| "Slippery", "sluggish", "on ice" | `game-feel` §2: acceleration, deceleration/friction, air control, momentum preservation. §6: turn rate |
| "Cheap death", "unfair", "random" deaths | `verification` §20: could a viewer say what killed me, and does the hit shape match the art? `diagnosis` §4: what does a failure rule out? `game-feel` §7: readability/telegraphing. §1: ledge forgiveness, corner correction. `verification` §19: is there time to react? `fun-and-motivation` §1: difficulty curve |
| "Can't see what's coming", "motion sick" | `game-feel` §4: camera lead, camera damping. `responsiveness-and-interface` §2: accessibility (motion comfort) |
| "Shallow", "random", "make it juicier", "needs more content" | `diagnosis` §§1–2: is there a decision, and can the player see it? §5: four questions for every action |
| "Boring", "samey", "nothing to do" | `diagnosis` §3: which kind of boring. `fun-and-motivation` §1: core loop, meta loop, pacing. §3: variable reward, risk vs reward, meaningful choice |
| "Everything works but it doesn’t gel", "just a genre demo" | `encounters` §§1–3. Find the distinctive decision, test the cheapest input, give an existing property a competing use |
| "I can see the label, how do I use it?", "I thought I got it" | `encounters` §2. Check who holds the object and the exact point of commitment. Compare a near miss with a success |
| "Empty", "just a backdrop", "the scale feels off" | `encounters` §§4–5. Trace one dependency, compare scale across views and check what the player can predict |
| "Too much going on", "I can’t tell the versions apart" | `verification` §20: what grabs the eye, and why? `encounters` §6 and `production-and-quality` A/B captures. Subtract a competing cue and name the comparison |
| "The ending is a let-down", "the big moment doesn't land", "it just stops" | `encounters` §7. Before adding effects, write down when it peaks, what triggers it, how long until a menu covers it and whether its words are true |
| "This level is impossible", "I got stuck" | `verification` §18: search the level for a solution and for dead ends before you believe it or deny it |
| "I got the reward twice", "it broke when I clicked fast", "it broke when I came back to the tab" | `verification` §15: the adversarial order. `multiplayer` §3: idempotency. `platforms` §5: background tabs |
| "Forgettable", "like every other game" | `fun-and-motivation` §3: signature moment. `encounters` §1 |
| "Too hard", "too easy", "I quit at level 3" | `fun-and-motivation` §1: difficulty curve, mastery curve, flow. §3: rubber-banding (difficulty). `production-and-quality`: telemetry |
| "I don't know what to do" | `fun-and-motivation` §4: onboarding/FTUE, teach by doing, affordance, signifiers. `responsiveness-and-interface` §2: contextual prompts |
| "I got lost" | `fun-and-motivation` §5: weenies/landmarks, breadcrumbing, golden path. `responsiveness-and-interface` §2: wayfinding, waypoints, minimap |
| "Other players teleport or jitter" | `multiplayer` §1: entity interpolation, extrapolation. §2: jitter buffer, clock synchronization |
| "My character snaps back", "moving through mud online" | `multiplayer` §1: client-side prediction, server reconciliation, rubber-banding (network) |
| "I hit them on my screen!" | `multiplayer` §1: lag compensation/rewind, authoritative server, tick rate |
| "Desync", "it broke when two people…" | `multiplayer` §3: race conditions, idempotency, atomicity. §4: determinism. §5: invariants |
| "Plays differently on a fast monitor", "speeds up when the frame rate drops" | `multiplayer` §4: fixed timestep. `game-feel` §4: the damping anti-pattern |
| "High fps but still jerky", "I'd take a steady lower frame rate" | `performance` §1 and §6, `verification` §8. Trace actual draws, test a sustainable cadence and check the cost in latency and detail |
| "Stutters", "hitches", "fans spin up" | `performance` §1: frame pacing, percentile frame times, hitches. §5: shader precompilation. §6: allocation-free frames |
| "Low fps", "slow on my laptop or phone" | `performance` §2 to find the bottleneck, then §3 or §4 |
| "Looks flat or cheap" | `rendering` §9 checklist first, then the sections it points to. `fun-and-motivation` §5: ambient life |
| "Washed out", "colours look wrong" | `rendering` §1: linear colour space. §6: tone mapping. `platforms` §3 for three.js |
| "Shimmering", "crawling edges", "ghosting" | `rendering` §6: TAA, ghosting, specular aliasing, mip mapping, temporal stability |
| "Sound is annoying or repetitive" | `audio`: randomized variation, sound priority/voice limiting, ambience beds |
| "Sluggish UI", "menus feel slow", "robotic", "cheap and bouncy" | `game-feel` §5: easing curves and springs |
| "Not satisfying", "it's a chore", "feels wrong for what it is" | `fun-and-motivation` §3: satisfaction. `game-feel` §3: the real action as the spec |
| "UI is confusing or slow" | `responsiveness-and-interface` §2: visual hierarchy, Hick's law, Fitts's law, recognition over recall, focus states |
| "Loading takes forever" | `responsiveness-and-interface` §1: loading masking, prefetching, skeleton screens. `performance` §4: streaming |
| "It used to feel better" | `production-and-quality`: bisecting regressions, A/B captures |

## Platforms in one line each

Translate the technique to the medium; don't drop it. Details and traps are in `references/platforms.md`.

- **Terminal/TUI** (§1): shake is a one-cell frame offset, impact frames are inverse video or glyph swaps, and hitstop freezes presentation. Cells are about twice as tall as wide, most terminals send no key-up event, and effects shorter than about three frames may never be drawn.
- **Canvas2D and DOM** (§2): build draw commands in a pure step and execute them separately, so effects are snapshot-testable. Clamp `dt`.
- **three.js/WebGL** (§3): choose tone mapping and colour space on purpose (filmic tone mapping shifts a hand-painted palette), instance repeated meshes, precompile shaders, and reuse vectors in the frame loop.
- **Server-authoritative multiplayer** (§4): feedback can be immediate and local, while outcomes come from the server. Interpolate remote entities, and predict and reconcile the local one.
- **Browsers** (§5): audio needs a user gesture, background tabs throttle timers, and key repeat is not held-key state.

## Principles

- **Protect continuity.** Frame rate, resolution and rendering complexity serve the player's experience. When motion stutters, compare the spacing of actual draws, the longest stalls and input response. Try a steadier rate if it fits the game. Keep the simulation and score on their own clocks.
- **Let the response carry information.** Acknowledge input promptly. Reserve the success cue for the moment the rule commits. Prefer a change to the thing the player touched. Remove a competing cue before increasing intensity, and preserve an accessible way to read the outcome.
- **Scale the response to the event.** If everything shakes, nothing does. Feedback intensity should follow the importance of the event.
- **Readability beats spectacle** at gameplay-critical moments. Effects must not hide threats or the player's avatar.
- **Numbers are starting points.** The reference values are conventional defaults. Tune by playing, and make tuning cheap.
- **Keep the look coherent.** Don't bolt photoreal techniques onto a stylised game.
- **Leave a trail.** Name techniques in code, commit messages and notes, so the next session, human or AI, can find and build on them.

## Keeping this skill current

Scaffolding built around a model's current weaknesses expires quickly. Re-run this skill's evals (`evals/` in the source repository) when the model changes. Where the no-skill baseline now matches the skill, cut that material rather than adding more. Keep what still separates the arms: scope discipline, design intent, measurement, and the playtest gate.
