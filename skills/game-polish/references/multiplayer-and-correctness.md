# Multiplayer responsiveness and systems correctness

## Contents
1. Netcode models: authoritative server, tick rate, client-side prediction, server reconciliation, rubber-banding, entity interpolation, extrapolation/dead reckoning, lag compensation, rollback netcode
2. Transport and timing: snapshot compression/delta encoding, interest management, jitter buffer, clock synchronization, input-to-photon latency, bandwidth budget, cheat resistance
3. Concurrency correctness: liveness, deadlock freedom, livelock, starvation, race conditions, linearizability, serializability, eventual consistency, idempotency, atomicity
4. Simulation correctness: determinism, fixed timestep, floating-point determinism, large-world coordinates
5. Verification: invariants, vacuously true, fuzzing, property-based testing, golden/snapshot tests, regression gates

First decide which model the game uses. Many problems come from mixing models, for example predicting on the client while also smoothing that same entity with interpolation.

Read the sections that match the symptom. §1–§2 are netcode, §3–§5 apply to any game with shared state or a simulation worth testing. Changing the netcode model, the tick rate or the wire format is an architectural change: plan it in steps that can each be verified and switched off, and agree it with the user before building. `platforms.md` §4 has the table of which side owns what.

---

## 1. Netcode models

### Authoritative server
- **What:** The server owns the truth. Clients send inputs (intent), not results. This is the baseline for cheat resistance.
- **Audit:** Grep the message handlers. Does any client message set positions, health or score directly? It should not. Validate every input: rate, range, current state and ownership.

### Tick rate
- **What:** How often the server simulates and sends updates (e.g. 20, 30, 60 Hz). A higher rate means lower latency and fewer missed interactions, at the cost of more CPU and bandwidth.
- **Build:** Use a fixed-step loop with an accumulator. If the sim tick and the send rate differ, document both. Watch out for `setInterval` drift and timer clamping in some runtimes. Measure the real tick interval and log p99 lateness.
- **Don't raise it to fix feel.** Jitter and input lag at 20–30 Hz are fixed by interpolation and prediction on the client. A higher tick rate costs CPU and bandwidth on every room and still looks steppy without them.

### Client-side prediction
- **What:** The client applies its own inputs to its local copy immediately, so the local player responds at 0 ms, without waiting a round trip.
- **Missing →** Controls feel "laggy" or "underwater", with input lag equal to the RTT.
- **Build:**
  1. Number each input (`seq`) and keep the unacknowledged inputs in a buffer.
  2. Run the same movement code as the server. Share it in a common package so the logic can't diverge.
  3. Step it with the server's fixed `dt`, in an accumulator, one numbered input per step. Predicting with the render frame's variable `dt` drifts from the server on every frame and shows up as constant small corrections.
  4. Predict only the things the client can know: own movement and own shot spawn. Don't predict others' deaths.
- **Input transport:** Sending input only when a key changes is enough for a server that just needs the held state. Prediction needs more: each simulated step must be identifiable, so send one numbered input per tick, or number the changes and stamp them with the tick they apply from.
- **Find:** `predict|pendingInputs|seq|ack|lastProcessedInput`

### Server reconciliation
- **What:** When an authoritative state for the local player arrives (with the last processed input `seq`), reset to it and replay the unacknowledged inputs on top.
- **Build:** If the error after replay is small, smooth the correction over 50–150 ms. If it is large (say > 1–2 units or cells), snap.
- **Ack exactly what was applied.** The server's `lastProcessedInput` must be the seq of the last input it actually simulated. A common bug: when a tick has no new input, the server re-applies the previous input (to hide packet loss) without advancing the ack. The client then replays one input fewer than the server applied, and mispredicts on every gap. Choose one rule: either don't move on empty ticks, or have the client model the same repeat rule. Then test it.
- **Without an ack, prediction flickers.** If the client applies its own move and the next sync was produced before the server saw that input, the avatar steps back and then forward again. Either carry the last processed `seq` in every sync and replay, or don't predict.
- **Test:** A deterministic test: client and server run the same input stream with random delay, loss and empty ticks, and they converge (`verification.md` §7).

### Rubber-banding (network)
- **What:** Visible snapping back caused by mis-prediction or packet loss. It is the symptom of missing or bad reconciliation, a non-shared movement codepath, or server-side speed checks that disagree with the client.

### Entity interpolation
- **What:** Render remote entities slightly in the past, interpolating between two received snapshots, so they move smoothly despite discrete, jittery updates.
- **Missing →** Other players and enemies stutter or teleport at the snapshot rate.
- **Build:**
  - Buffer snapshots with server timestamps. Place them on the timeline by that timestamp, not by arrival time, or network jitter becomes visual jitter.
  - Set `renderTime = serverNow - interpDelay` and lerp between the two snapshots around it. `serverNow` comes from clock synchronization (§2).
  - Set `interpDelay` to about 2–3 snapshot intervals: 100–150 ms at 20 Hz, 66–100 ms at 30 Hz. Two intervals is the minimum that survives one late snapshot.
  - Interpolate positions, not discrete state (alive or dead, score). Interpolate angles along the shortest arc.
  - Don't interpolate across teleports or spawns. Mark them so the client snaps.
  - Exclude the locally predicted player. It runs in the present. Remote entities run in the past.
  - When the buffer runs dry, hold or extrapolate briefly. When the tab returns from the background with a stale buffer, clear it and snap.
- **Find:** `interpolat|snapshotBuffer|renderTime|interpDelay`
- **Grid/TUI note:** Interpolation on a character grid still helps when the client has sub-cell rendering, as on a web canvas. On a hard grid, prefer consistent pacing, using a jitter buffer and rendering at an even cadence.

### Extrapolation / dead reckoning
- **What:** Predict where a remote entity is now from its last known velocity. It fills gaps when snapshots are late.
- **Build:** Cap the extrapolation time (~100–250 ms), then freeze or ease, because over-extrapolation causes overshoot and snap-back. Works best for predictable movers such as projectiles, alien formations and vehicles.

### Lag compensation / rewind
- **What:** For hit detection, the server rewinds other entities to where the shooter saw them (the shooter's RTT plus their interpolation delay) before testing the hit. It favours the shooter.
- **Build:** Keep a ring buffer of past entity positions on the server. Cap the rewind (~200–250 ms).
- **When:** Hitscan or fast PvP. For slow projectiles against server-moved enemies, it is often unnecessary.

### Rollback netcode
- **What:** All peers simulate deterministically from inputs. They predict remote inputs (usually by repeating the last ones), and when the real input arrives, they roll back to that frame and resimulate. Fighting games use it (GGPO).
- **Requires:** A fully deterministic sim, cheap state save and restore, and the ability to run several frames per frame.
- **When:** Low player counts and precise timing. It is a big architectural change, so propose it, don't just do it.

## 2. Transport and timing

### Snapshot compression / delta encoding
- **What:** Send only what changed since the last state the client acknowledged, and quantise values (e.g. positions as integers, angles as bytes).
- **When:** Full-state sync at a high rate is simple and robust. Delta encoding only once bandwidth is measured as a problem. Start by measuring bytes per message × rate × players.

### Transport: WebSocket (TCP) versus UDP-like channels
- Not in the source list, but it decides which symptoms you see. WebSocket is ordered and reliable, so nothing is lost or reordered. A dropped packet instead stalls everything behind it, and the stalled messages then arrive in a burst. Players see a freeze followed by a fast-forward.
- **Build:** On a burst, apply only the newest state snapshot and keep every event. Don't replay each queued snapshot. Size the jitter buffer for stalls. WebRTC data channels or WebTransport give unordered, unreliable delivery if the game needs it, at a large cost in complexity.

### Interest management / relevancy
- Send each client only what's relevant to it, by area of interest, visibility or team. This matters for large worlds. Small single-screen games can skip it.

### Jitter buffer
- **What:** Hold incoming packets briefly so they can be consumed at an even cadence, trading a little latency for smoothness.
- **Build:** Make the buffer depth adaptive to the measured jitter (e.g. mean plus 2σ of arrival variance).

### Clock synchronization
- **What:** The client estimates the server time offset, NTP-style: `offset = serverTime - (sendTime + rtt/2)`. Take several samples, keep the ones with the lowest RTT, and smooth the result.
- **Needed for:** Interpolation timelines, countdowns and timed events that should appear at the same moment for all players.
- **Find:** `ping|pong|rtt|offset|serverTime`

### Input-to-photon latency
- **What:** The full chain from a physical input to the pixels changing: input polling, sim tick wait, network RTT (if not predicted), render, compositor, display.
- **Build:** Measure it. Timestamp the input event and timestamp the first frame that reflects it (log it in dev builds). Cut stages: poll input just before the sim, render right after, avoid an extra frame of buffering, and predict locally.

### Bandwidth budget
- **Build:** Compute bytes/s per client = message size × send rate, and compare it with targets (e.g. < 10–20 KB/s for casual web games). JSON is fine until it isn't. Measure before switching to binary.

### Cheat resistance
- Use server authority, input validation (rate limits, max speed, cooldowns enforced on the server) and minimal hidden-information leakage (don't send what the client shouldn't see). Never trust client timestamps for outcomes.

## 3. Concurrency correctness

These apply to servers (rooms, matchmakers, Durable Objects, actors), to async client code and to game state machines.

- **Liveness:** Something good eventually happens. A countdown always reaches `playing`, and a lobby with all players ready always starts. Test it by simulating disconnects at every state.
- **Deadlock freedom:** Nothing waits on something that waits on it. For example, "wait for all players ready" when a player has disconnected. Every wait needs a timeout or a removal path.
- **Livelock:** States keep changing but never progress, for example two players toggling ready and restarting the countdown forever. Add hysteresis and limits.
- **Starvation:** One participant never gets served, for example a player's inputs always processed last or dropped under load. Use fair ordering.
- **Race conditions:** The outcome depends on timing. Examples: two "join" messages claim the same slot, the game starts while a player is leaving, or async storage writes interleave. Serialise per room. In actor or Durable Object models, remember that `await` yields, so re-check state after every await.
- **Linearizability:** Each operation appears to take effect atomically at some point between its start and end, consistent with real time. Matters for room creation and matchmaking assignment.
- **Serializability:** Concurrent transactions are equivalent to some serial order. Matters for persisted scores, inventories and matchmaking pools.
- **Eventual consistency:** Replicas converge if updates stop. Fine for leaderboards and presence. Not fine for "who got the kill".
- **Idempotency:** Applying a message twice has the same effect as once. Reconnect retries, duplicate WebSocket messages and double-clicks happen. Give messages IDs or sequence numbers, and make handlers like "join", "ready" and "shoot seq 42" safe to repeat. A single-player game has the same bug in its claim, buy and next-level buttons (`verification.md` §15).
- **Atomicity:** A multi-step state change happens completely or not at all. Examples: "remove player and reassign slot and broadcast", or a wave transition that clears bullets and spawns aliens. Use pure reducers that return the new state in one step.

## 4. Simulation correctness

### Determinism
- **What:** The same initial state plus the same inputs gives the same result every time.
- **Build:** Use a seeded PRNG passed through state (never `Math.random()` in the sim). Don't let wall-clock time leak into the sim. Use a stable iteration order (no relying on object key order from untrusted sources, and don't use unordered sets for sim order). Write a pure `reduce(state, input) → state`.
- **Benefits:** Replays, rollback, reproducible bug reports and property tests.
- **Cross-platform trap:** `Math.sin`, `cos`, `exp` and `pow` can return slightly different results in different browsers and CPUs. That is enough to desync lockstep play and replays across machines (one browser RTS hit this). Use your own maths or fixed point in the sim if results must match across machines.
- **Find:** `Math.random|Date.now|performance.now` inside sim code

### Fixed timestep
- **What:** Advance the sim in constant `dt` steps with an accumulator, and render with interpolation between the last two states ("Fix Your Timestep", Glenn Fiedler).
- **Missing →** Physics and feel change with frame rate. A 144 Hz player jumps differently from a 60 Hz one.
- **Build:** `accumulator += frameDt; while (accumulator >= STEP) { update(STEP); accumulator -= STEP; }`, then draw with `alpha = accumulator / STEP` blended between the previous and current state. Clamp the accumulator to avoid the spiral of death (cap at about 5 steps per frame).
- **Scope:** Converting a variable-`dt` game to a fixed step changes its feel slightly and touches the main loop. In a small fix, clamp `dt` and make the maths `dt`-correct, and recommend the fixed step separately.
- **Test:** The same input stream at different render rates gives the same sim result.

### Floating-point determinism
- Floats can differ across platforms, compilers and JS engines for transcendental functions. For cross-platform lockstep or rollback, use integer or fixed-point math in the sim, or keep the sim on one authority. Server-authoritative designs are mostly immune.

### Large-world coordinates / origin rebasing
- Float precision degrades far from the origin (jitter at large coordinates). Periodically shift the world so the player stays near the origin, or use doubles or chunk-relative positions. This matters for long side-scrollers and runners in WebGL.

## 5. Verification

To check that every level can be won, search its states (`verification.md` §18).

### Invariants
- **What:** Things that must always be true. Examples: `0 ≤ lives`, player count ≤ max, no two players share a slot, every alien is inside the playfield, the score never decreases, every bullet has an owner that exists.
- **Build:** Write `assertInvariants(state)`. Run it after every reducer step in tests, and optionally in dev builds.

### Vacuously true
- **Warning:** A test or invariant over an empty set always passes. "All aliens are in bounds" passes when there are no aliens. A property test whose generator never produces the interesting case proves nothing. Assert non-emptiness and coverage, for example "at least N generated cases had a collision".

### Fuzzing
- Throw random or malformed inputs at the message handlers and the reducer: random message types, out-of-range values, wrong-state messages, huge payloads, rapid connect and disconnect. The server must never crash or break invariants.

### Property-based testing
- **What:** Generate many random inputs and check properties (e.g. with fast-check).
- **Good game properties:**
  - Invariants hold after any input sequence.
  - Replays are deterministic.
  - Reconciliation converges.
  - Collision is symmetric.
  - Easing functions hit their endpoints.
  - Timers decay monotonically.
  - Serialise then parse is the identity.

### Golden / snapshot tests
- Record the output for a fixed input and compare future runs against it. Examples: a sim state after N ticks with a seed, renderer draw commands, a TUI frame string, a canvas screenshot. Review diffs deliberately and never auto-accept them.

### Regression gates
- CI checks that block merges when a known-good metric regresses: tests, perf budgets, bundle size, snapshot diffs, bans on forbidden imports.
