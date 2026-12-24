# Game feel and juice

How it feels to control the game, moment to moment. Read the sections that match the symptom, not the whole file. Each entry has some of:

- **What** it is.
- **Missing →** what the player experiences without it.
- **Build:** how to implement it.
- **Start:** typical starting values. Frame counts assume 60 fps. Write the code in seconds.
- **Find:** search patterns for auditing the code.
- **Test:** how to verify it.

Entries in §1, §2 and §6, and animation cancelling in §5, change how input becomes outcome, so in a networked game they belong wherever the simulation runs. The rest of §3–§5 is presentation and should never write to simulation state.

## Contents
1. Input forgiveness: coyote time, jump buffering, input buffering, corner correction, ledge forgiveness, step-up, slope handling
2. Movement curves: acceleration, deceleration/friction, air control, jump design by height and time, variable jump height, apex hang, fast fall, momentum preservation, weight/heft
3. Impact: hitstop, impact frame, screen shake/trauma, feedback layering, the real action as the spec, haptics, adaptive triggers, juice
4. Camera: look-ahead, damping, sense of speed
5. Animation: animation cancelling, animation principles, squash and stretch, easing curves and springs, root motion, motion matching, IK/foot planting, procedural animation, ragdoll
6. Aim and analog input: aim assist, dead zones/response curves, turn rate/sensitivity
7. Readability/telegraphing

---

## 1. Input forgiveness

The player's intent is what counts, not the exact frame they pressed. Forgiveness windows are invisible when they work and infuriating when they're missing.

**Press, not held.** Buffers and coyote time work on the moment a button goes down. Code that tests `keys.Space` every frame reads "is it held", so a held button refills the buffer forever and the character bounces on every landing. Record the press edge (the `keydown` that is not a repeat, or `down && !wasDown`) and decide separately whether holding should repeat the action.

**Forget on every reset.** A remembered press belongs to the moment it was made. Clear buffers and coyote timers on death, respawn, pause, cutscene and scene change, and ignore presses made while paused. Otherwise someone who mashes jump as they die leaps by themselves at the checkpoint. Test just inside the window, just outside it, across a death and across a pause.

**Play both versions.** Leniency can remove the tension along with the frustration. Jonathan Blow took the deaths out of a hard game called *FLYWRENCH* and [found the original far more compelling](http://number-none.com/blow/prototypes/nicewrench/README.txt). After making a game kinder, play it with the change on and off before you keep it.

**Count the near misses** before choosing a window: `verification.md` §21.

### Coyote time
- **What:** A grace period after walking off a ledge during which jump still works.
- **Missing →** "I pressed jump at the edge and just fell."
- **Build:** Track `timeSinceGrounded`. Allow a jump while it is under the window and no jump has been used. Consume it on use, so the player can't double jump. Don't start the timer when the player left the ground by jumping.
- **Start:** 80–150 ms (5–9 frames).
- **Find:** `coyote|grace|lastGrounded|groundedTimer|timeSinceGround`
- **Test:** Property test: a jump is allowed if and only if `0 ≤ t ≤ window`, the player hasn't jumped since leaving the ground, and the player didn't leave the ground by jumping.

### Jump buffering
- **What:** Remember a jump press made shortly before landing, and execute it on touchdown.
- **Missing →** Pressed jumps get "eaten" on landing, and rhythm platforming feels sticky.
- **Build:** On press, store `jumpBufferedUntil = now + window`. On each tick where a jump is legal (grounded, or inside coyote time) and the buffer is live, jump and clear both the buffer and the coyote timer. If the button is already up when a buffered jump fires, apply the short-hop cut at once.
- **Start:** 80–150 ms.
- **Find:** `buffer|bufferedJump|jumpQueued|pressedAt`
- **Test:** The jump fires on the landing tick if the press was within the window, and never if it was earlier.

### Input buffering (general)
- **What:** The jump-buffer idea applied to every action, such as attacks, dodges and shots during cooldown or recovery frames. Execute the most recent valid buffered input as soon as it becomes legal.
- **Missing →** Combos drop and fire buttons feel unresponsive at the end of a cooldown. Players mash.
- **Build:** Keep a small queue or "last input + timestamp" for each action. Drain it when the action becomes legal. Keep the window shorter than the action's own duration, so inputs don't fire long after the player meant them.
- **Start:** 100–200 ms. For a shoot cooldown, buffer exactly one shot.
- **Note for authoritative multiplayer:** The buffer can live on the client (send the input at the legal moment) or on the server (accept early inputs with a timestamp). Choose one place, not both.
- **Side effect to measure:** A buffer leaves the maximum rate alone but raises the *effective* rate for anyone pressing just faster than the cooldown. In one shooter, a 4-tick shot buffer took a steady 6–7 Hz presser from 51% to 78% of presses firing, about 55% more shots, while relaxed pressing was unchanged. That is the point of the fix, and it is also a balance change. Measure the effective rate with jittered input (`verification.md` §2, `--mash`) and report it.
- **Make it switchable:** Name the window as a constant where `0` turns buffering off, so the designer can dial it down instead of reverting.
- **Find:** `cooldown|canShoot|lastShot|queue`

### Corner correction
- **What:** If a jump clips a ceiling corner by a few pixels, nudge the player sideways so they slide past instead of bonking.
- **Missing →** "I barely touched the corner and lost all my height."
- **Build:** On a ceiling collision, test horizontal offsets of ±1..N px. If one is free, shift the player and keep the upward velocity. Apply the same idea to dashing into floor lips.
- **Start:** 2–6 px, or ~10–25% of the player's width.
- **Find:** `ceiling|bonk|nudge|cornerCorrect`

### Ledge forgiveness
- **What:** Generous ledge-grab and landing tolerance, and hitboxes that favour the player: hurtboxes smaller than the sprite, pickup boxes larger.
- **Missing →** Deaths that look undeserved.
- **Build:** Make the player's hurtbox about 60–80% of the visual size. Make pickup and grab radii 110–150% of the visual size. Add ledge snapping when the player lands within a few px of an edge.
- **Example:** Canabalt's runner has a 12×14 hitbox inside a 24×24 sprite, set far enough back that you can run off a roof and still jump, and roofs extend 8 px past their visible edge so a slightly late jump still lands. Forgiveness hidden in hitboxes and ledges is how a hard game feels fair. It is also a difficulty lever, so measure what it changes (§1, input buffering).
- **Find:** `hitbox|hurtbox|collisionRect|radius`
- **Test:** Overlay the shapes on the art (`verification.md` §20). Generosity should never be in the enemy's favour.

### Mercy invincibility
- **What:** A short time after a hit when nothing else can hurt the player.
- **Missing →** One mistake takes several hits, or the player dies without a chance to move away.
- **Build:** Ignore damage while a timer runs, leave movement free, and show when it is active and when it ends. A steady tint or outline works where blinking is a problem.
- **Start:** 0.5–1.5 s. Keep it short if you don't want players running through hazards on purpose.
- **Whose decision:** Adding it or changing its length changes how much damage people take, so recommend it. Making an existing one visible is presentation.
- **Find:** `invuln|iframe|invincib|hurtTimer`

### Step-up / step offset
- **What:** Walk smoothly over small lips without jumping.
- **Missing →** The player snags on 1-px seams and tile edges.
- **Build:** If a horizontal move collides and the obstacle is ≤ the step height, raise the player and retry.
- **Start:** ~15–30% of the character's height.

### Slope handling
- **What:** Consistent speed on slopes, sticking to the ground when going downhill, and no "launching" off the crest of a hill.
- **Missing →** The player bounces down slopes or is suddenly airborne.
- **Build:** Project the velocity onto the ground tangent and snap down to the ground within a small distance. Make the slope-angle limit explicit. For downhill stick, apply a downward force or a raycast snap.
- **Find:** `slope|normal|groundSnap|tangent`

## 2. Movement curves

### Acceleration curves
- **What:** How quickly the avatar reaches top speed.
- **Missing or mistuned →** Instant top speed feels twitchy or weightless. Slow acceleration feels sluggish.
- **Build:** `v = moveTowards(v, target, accel * dt)`. Use separate accel values for ground and air. Use a higher "turnaround accel" when the input opposes the current velocity, which makes direction changes crisp.
- **Start:** Reach top speed in 0.05–0.2 s for a precise platformer, 0.3–0.6 s for a heavy character.
- **Note:** A deliberate exception is the arcade "1 cell per tick" movement with no inertia. That is a valid style choice, so keep it if it's intentional.
- **Find:** `accel|velocity|speed|moveTowards|approach`

### Deceleration / friction curves
- **What:** How quickly the avatar stops.
- **Missing →** Sliding "on ice", or stops so abrupt they feel robotic.
- **Build:** Separate `decel` from `accel`. It is usually higher, so the player can stop precisely. Use a surface-specific friction value only where ice is intended.
- **Start:** Stop in 0.03–0.1 s for precision games.

### Air control
- **What:** How much steering the player has mid-air.
- **Build:** Use an air accel of 50–100% of ground accel. Reduce it to make jumps a commitment, or keep it high for forgiving platformers.

### Jump design by height and time
- **What:** Choose the jump by what the designer cares about, its height and how long it takes to reach the top, and derive gravity and launch speed from those.
- **Why:** "Floaty" means the jump takes too long for its height. Raising gravity alone fixes the time but also lowers the jump, which can make platforms unreachable. Raising both keeps the height.
- **Build:** For apex height `h` and time to apex `t`: `gravity = 2h / t²` and `jumpVelocity = 2h / t`. With constant gravity, `h = v² / (2g)`.
- **Start:** Time to apex 0.25–0.4 s for a tight platformer. Much above 0.45 s tends to read as floaty unless the fall is clearly faster than the rise (see fast fall).
- **Check:** After any change to gravity or jump velocity, compare the new apex height and jump distance with the tallest step and widest gap in the level.
- **Level sizes in jumps:** Write gaps and steps as a share of the longest and highest jump, not in pixels. About 60% is comfortable, 75% takes attention and 90% is hard. Avoid sizes just over 100%: they look possible and aren't. Don't change the jump and the level in the same step, or you won't know which one helped.

### Variable jump height
- **What:** Holding jump longer jumps higher. Tapping does a short hop.
- **Missing →** Every jump is the same height, which gives a lack of control and a "floaty" feel.
- **Build:** On release while rising, multiply the upward velocity by 0.4–0.6 (jump cut). Or apply higher gravity (2–3×) while rising with the button released. Apply the cut once per jump.
- **Find:** `jumpCut|jumpRelease|isJumpHeld`
- **Test:** A tap's apex is lower than a hold's apex. The apex height is monotonic in hold duration up to a cap.

### Apex hang / gravity modulation
- **What:** Reduced gravity near the top of a jump, while the button is held, to give a moment of control.
- **Build:** If `|vy| < apexThreshold` and jump is held, multiply gravity by 0.5.
- **Start:** The threshold is about 10–40% of the jump velocity. Wider gives more hang.
- **Pair with:** Higher gravity on the way down, 1.5–2.5× rising gravity. This makes a jump read as "snappy, not floaty".
- **Caution:** Apex hang adds air time. On a jump that is already floaty, shorten the arc first and add hang only if the top then feels abrupt.

### Fast fall
- **What:** Hold down, or simply fall, to drop faster than you rose. Clamp at a terminal velocity.
- **Build:** `gravity *= fallMultiplier` when `vy` is downward. Use an extra multiplier when down is held. Clamp `vy` to `maxFallSpeed`, about 1.5–2.5× the jump velocity, so long falls stay controllable and fast bodies don't tunnel through thin platforms.
- **Find:** `fallMultiplier|terminal|maxFall`

### Momentum preservation
- **What:** Speed carries through state changes: wall jump, dash end, slope to air, grind to jump.
- **Missing →** Every transition resets speed, so movement never "flows".
- **Build:** On a state transition, keep the tangential velocity (possibly clamped) instead of zeroing it. Decide per transition whether to preserve, cap or reset.
- **Moving platforms:** Add the platform's velocity to the jump when the player leaves it, and remember it for about 0.1 s so a jump just after the platform stops still counts. Cap the total, because stacked platforms can fling a player out of the level.

### Weight / heft
- **What:** The overall perception of mass. It comes from acceleration, anticipation frames, landing squash, camera response, footstep audio and screen response to landing.
- **Build:** Coordinate the motion curves with anticipation, a landing recovery of 2–6 frames of reduced control (only if the game style allows it), low-frequency audio and a small camera dip.

## 3. Impact

### Hitstop (hit pause, freeze frames)
- **What:** Briefly freeze the attacker and the target, or the whole game, on impact.
- **Missing →** "Hits don't connect", and attacks feel like they pass through things.
- **Build:** On hit, set `freezeTimer`. While it runs, skip the sim update for the affected entities, or for the world in single player, but keep rendering, which can include a shake.
- **Start:** Light hits 2–5 frames (30–80 ms). Heavy hits 8–12 frames (130–200 ms). Kills or bosses up to 250 ms. Scale it with damage.
- **Pitfalls:**
  - Keep reading input during the freeze and feed the buffer, or presses made during hitstop are lost.
  - Take the maximum of the current and new freeze. Adding them makes rapid hits stall the game.
  - Match it to the hit rate. In a shooter that kills several enemies a second, use 0–2 frames for ordinary kills and save real hitstop for big ones.
  - A world freeze delays everything, including enemy attacks and cooldowns. Decide whether timers run during the freeze, and keep it consistent.
  - **One writer for the time scale.** When hitstop, slow-mo and pause each set `timeScale` and restore the value they found, they restore each other's values and the game sticks in slow motion. Give each system a factor and set `timeScale = min(factors)` in one place every frame. With overlapping hitstops, only the newest may restore.
  - **Scaled or real time, per effect.** Shake decay and UI tweens usually run on real (unscaled) time, or the camera freezes off-centre and menus crawl during the stop. Engine time scale doesn't slow audio, so a long freeze plays the impact sound over a still picture.
  - Keep routine world freezes under about 150 ms, and save the longer ones above for rare, big moments. Frequent long freezes read as lag.
- **Multiplayer:** Don't pause the authoritative sim. Freeze the presentation of the involved entities locally (hold their sprite pose, delay the interpolation catch-up), then ease back.
- **Find:** `hitstop|hitStop|freeze|hitPause|timeScale|slowMo|slowmo`

### Impact frame
- **What:** One or a few frames of a stylised, high-contrast image at the moment of impact. Examples: a white silhouette, an inverted palette, a flash, a smear frame, or a held "pose" frame.
- **Build:** On hit, render the target in solid white or a bright colour for 1–3 frames. In a TUI, use inverse video or a different glyph set.
- **Start:** 1–3 frames, and only on significant hits.

### Screen shake / trauma
- **What:** Camera displacement that sells impact. With the trauma model, events add trauma in the range 0..1, the shake amplitude is `trauma²` (or `³`), and trauma decays linearly.
- **Missing or mistuned →** No shake makes impacts weak. Random-per-frame shake makes it jittery and nauseating. Constant shake makes it noise.
- **Build:**
  - Add trauma per event: small 0.1–0.2, big 0.4–0.6, capped at 1.
  - Compute `shake = trauma^2` and decay trauma at about 0.8–1.5 per second.
  - Offset = `maxOffset * shake * noise(t * freq)`, using smooth noise such as Perlin or simplex, not `Math.random()`. Add rotation for 3D.
  - Apply the shake to a camera offset, never to world or sim positions. Keep the HUD still, or shake it much less.
  - Decay with `dt`. `shake *= 0.9` per frame lasts twice as long at 30 fps as at 60.
  - If smooth noise is not available, random offsets held for 2–3 frames are acceptable. Take them from a presentation-only random source, never from the simulation's seeded PRNG.
- **Start:** `maxOffset` 8–16 px for 2D at 1080p (1 cell for a TUI). Max rotation 1–3°. Noise frequency 15–30 Hz.
- **Accessibility:** Provide a reduce-motion option that scales the shake to 0–25%.
- **Find:** `shake|trauma|camera.*offset`
- **Test:** Trauma stays in [0, 1] and decreases monotonically without new events. The world state is unchanged by the shake.

### Feedback layering (sound + visual + haptic)
- **What:** Use complementary channels to make the same event legible. A quiet action can land with one unmistakable change.
- **Build:** Make a central `onEvent(type)` that fans out to the presentation systems. That one place makes it easy to audit coverage. Build an "event × channel" table and fill the gaps for important events.
- **Rule of thumb:** Aim to acknowledge an accepted action within about 100 ms. Separate effort, commitment and consequence when they happen at different times. A bow bends while aiming, the string snaps on release, the target rings only on impact. Give critical information a second readable channel. At full speed, remove any flourish that masks the next decision.
- **Find:** Event bus names, `playSound|emit|spawnParticles`

- **Fire bundles, not effects.** Give each event a tier (small, medium, large) and fire that tier's whole bundle from one `feedback(tier, pos)` call, so the game stays in proportion when someone adds an effect later.
- **Stagger chains.** Events that should read as separate moments (a chain of explosions, a combo) need 0.1–0.4 s between them. In one frame they read as one blur.
- **Say whether it helped.** A good hit, a blocked hit and a wasted one should look and sound different, and the same outcome should always get the same kind of signal (`diagnosis.md` §5).
- **Return to rest.** Cache each effect's rest value (camera home, mixer level, scale) once, and snap back to it at the end. Reading the current value as "home" when an effect starts drifts further on every overlapping trigger.

### The real action as the spec
- **What:** When a verb copies something people do (tearing tape, squeezing a tube, scrubbing, snapping a lid shut, mowing), players already know what it should look, sound and feel like. That expectation is the spec for its feedback.
- **Missing →** "It feels wrong" or "it's not satisfying", often without the player being able to say why: toothpaste that flows at the same rate however hard you squeeze, grass that vanishes instead of falling, a scrub that makes no sound until the stain is gone.
- **Build:** Watch or record the real action. List its stages: the effort (resistance, building sound), the moment it gives (snap, pop, release), and the result (what is left behind). Match each stage, and keep the timing between them. The same goes for motion: a drawer slides out fast and slows down (ease-out), and a dropped object speeds up, then bounces (§5).
- **Keep it presentation.** Matching how the real thing looks and sounds is polish. Matching how it behaves (a tube that runs out, tape that tears unevenly) changes the rules, so recommend it instead.

### Haptics / rumble
- **What:** Controller or phone vibration that matches events.
- **Build:** Short sharp pulses (20–60 ms) for hits. Long low pulses for explosions. On the web, use the Gamepad API's `vibrationActuator.playEffect('dual-rumble', …)` or `navigator.vibrate` (Android browsers only; iOS Safari has no support). Feature-detect and always make it optional.

### Adaptive triggers
- **What:** DualSense-style trigger resistance, for example a bowstring tension.
- **Note:** Only applies on supported platforms. Otherwise mark it N/A.

### Juice
- **What:** An umbrella term for excessive positive feedback: tweens, particles, bounces, number popups, flashes, sounds.
- **Audit:** For each core verb, list the feedback it produces. A thin verb is a juice target only if there is something to decide or do well in it. If one press always works, more effects won't hold players for long (`diagnosis.md` §1–§2). Include the signals for bad and wasted actions, not only the rewards. Watch for juice that obscures readability.

## 4. Camera

### Camera lead / look-ahead
- **What:** Offset the camera toward the direction of motion or aim, so the player sees what's coming.
- **Build:** `targetOffset = velocity.normalized * leadDistance` (or toward the aim direction), and smooth it toward the target. Use a smaller vertical lead, and lead down when falling fast.
- **Start:** Lead 10–25% of screen width horizontally. Smooth the lead itself, so a quick direction change doesn't whip the camera.
- **Find:** `lookAhead|lead|cameraOffset`

### Camera damping / smoothing
- **What:** The camera follows a target with smoothing, sometimes with a dead zone or window.
- **Anti-pattern:** `cam += (target - cam) * 0.1` per frame. This is frame-rate dependent.
- **Build:** `cam += (target - cam) * (1 - exp(-k * dt))`, or a critically damped spring (`smoothDamp`). Add a dead zone so small movements don't move the camera, and platform snapping vertically, so the camera moves on landing rather than with every jump.
- **Start:** `k` 5–15 per second (the remaining distance halves every `0.69 / k` seconds). Dead zone about 10% of the screen. A per-frame factor of 0.1 at 60 fps corresponds to `k ≈ 6.3`.
- **Test:** Convergence is the same at 30, 60 and 144 fps for the same elapsed time (within tolerance).

### Sense of speed
- **What:** Not in the source list, but the usual gap in racing, riding and flying games. Speed is read from the camera and the edges of the screen, not from the speedometer.
- **Build:** As speed rises, widen the field of view by 5–15°, pull the camera back and lower it slightly, add fine camera shake, streaks or particles rushing past the edges, and raise wind volume and pitch. Objects close to the camera's path sell speed far more than distant ones. Ease every one of these, and include them in the reduce-motion setting.
- **Give the world something to pass.** Dust, clouds or ground marks that scroll with the real speed and wind change how a movement feels without touching its physics.

## 5. Animation

### Animation cancelling
- **What:** Letting the player interrupt an animation's recovery frames with another action, such as dodge or jump.
- **Missing →** The player feels "locked in" and the controls feel unresponsive.
- **Build:** Define cancel windows per animation (for example, after the active frames). The input buffer feeds the cancel.

### Animation principles (anticipation, follow-through, overshoot)
- **What:** Disney principles.
  - Anticipation is a wind-up that telegraphs the action.
  - Follow-through means parts keep moving after the body stops.
  - Overshoot means going past the target, then settling.
- **Game tension:** Anticipation adds input latency. Keep it short (≤ 3–5 frames) on player actions, and long on enemy actions, where it is the telegraph.
- **Build:** Use `easeOutBack` or springs for overshoot on UI and pickups. Add secondary motion (scarves, ears, antennae) that lags the body.

### Squash and stretch
- **What:** Scale non-uniformly while preserving volume (`sx * sy ≈ 1`). Stretch along the velocity, and squash on impact or landing.
- **Build:** On landing, set the scale to (1.3, 0.7) and spring back over 100–200 ms. On jump, stretch to (0.8, 1.2). Pivot at the feet. Scale the drawn sprite only, never the collision box.
- **In a TUI:** Use alternate glyph frames: a flattened sprite on landing, a tall one on jump.
- **Find:** `scale|squash|stretch`

### Easing curves and springs
- **What:** A curve that maps a tween's progress (0..1) to how far the value has moved. "In" starts slow, "out" ends slow, "in-out" does both. Back overshoots, elastic oscillates, bounce rebounds. https://easings.net shows the 30 standard curves side by side; the formulas are Robert Penner's.
- **Rule:** Things entering the screen ease out (decelerate). Things leaving ease in. UI responses should be fast and ease out, at 100–250 ms. Avoid linear tweens for anything organic.
- **Pick by job:**

  | Job | Curve |
  |---|---|
  | Panel, menu or toast entering | `easeOutCubic`, or `easeOutQuint` for snappier |
  | Panel leaving | `easeInCubic`, shorter than its entrance |
  | Pickup, button or score pop | `easeOutBack` |
  | Item flying to the HUD | `easeInBack`: the small dip first reads as anticipation |
  | Camera move between fixed shots | `easeInOutSine` or `easeInOutCubic` |
  | Cartoon landing or drop | `easeOutBounce`, rarely |
  | Jelly or wobbly UI | `easeOutElastic`, rarely |
  | Anything retargeted mid-move (follow camera, cursor highlight, health bar hit again) | A spring or exponential approach, not a tween |

- **What the curves do** (measured from the standard formulas):

  | Curve | Overshoot | 90% of the way at |
  |---|---|---|
  | `easeOutBack` | 10%, at 58% of the duration | 30% |
  | `easeOutQuint` | none | 37% |
  | `easeOutCubic` | none | 54% |
  | linear | none | 90% |
  | `easeInCubic` | none | 97% |
  | `easeInBack` | dips 10% backwards first | 97% |
  | `easeOutElastic` | 37%, at 14% of the duration | n/a (oscillates) |

  How soon a curve is 90% there is roughly how responsive it feels. An ease-in on a response feels late even at 150 ms, because nearly all the movement is at the end.
- **Missing or mistuned →** "Sluggish" (ease-in on things entering, or a long in-out on instant feedback), "robotic" (linear), "cheap", "bouncy" or "tiring" (elastic or bounce on routine events), "jerky when I press it again" (a tween restarted from its start while still moving).
- **Build:**
  - Drive a tween by elapsed time: `p = Math.min(1, (now - start) / duration)`, `value = from + (to - from) * ease(p)`. Set exactly `to` when `p` reaches 1. A fixed step per frame (`t += 0.05`) makes the tween last longer at low frame rates and shorter on fast monitors.
  - **Don't tween what the player controls.** A fixed-length tween on player movement ignores new input until it ends, which feels like lag. Movement belongs to acceleration curves (§2). Tweens are for presentation.
  - **Use a spring or an exponential approach for anything that can be retargeted.** Restarting a tween from the current position resets its speed to zero, which shows as a jerk. Exponential approach, `x += (target - x) * (1 - Math.exp(-k * dt))`, follows a moving target smoothly. A critically damped spring also carries speed through the change.
  - Real motion is the reference: a drawer slides out fast and slows (ease-out), a dropped object speeds up and then bounces (§3, the real action as the spec).
  - **CSS:** back curves fit in `cubic-bezier` because its y values may leave 0..1. easings.net gives `easeOutBack` as `cubic-bezier(0.34, 1.56, 0.64, 1)`. Elastic and bounce can't be written that way. Use keyframes or the CSS `linear()` function with sampled points.
  - **Terminal:** positions snap to whole cells, so a short ease across one or two cells is invisible. Ease over several cells, or swap glyphs instead.
- **Find:** `lerp|tween|ease|cubic-bezier|transition|animate\(`
- **Test:** The value equals `to` exactly at and after the end. Overshoot stays within its budget. The tween takes the same wall time at 30, 60 and 144 fps (`g.burst` in `scripts/headless-game.mjs` samples it frame by frame).

### Root motion
- **What:** Animation data drives character translation, for authentic footfalls.
- **Tradeoff:** It looks authentic but responds worse than code-driven movement. Many action games blend the two.
- **Applies to:** Skeletal 3D characters. N/A for sprite and TUI games.

### Motion matching
- **What:** Picking the animation frame from a large mocap database by matching the pose and future trajectory.
- **Applies to:** Big 3D productions. Usually N/A for small games. A simplified version is to pick the animation by speed and turn rate.

### Inverse kinematics (IK) / foot planting
- **What:** Solve limb poses so feet sit on uneven ground and hands reach targets.
- **Build:** Two-bone analytic IK is cheap. Raycast to the ground for each foot and offset the pelvis.
- **Missing →** Feet float or sink on slopes.

### Procedural animation
- **What:** Motion generated by code: bobbing, lean into turns, tail physics, breathing, idle sway.
- **Build:** Lean angle proportional to lateral acceleration. Use sine-based idle bob and springs for secondary parts. This is cheap and adds a lot of life.

### Ragdoll / active ragdoll
- **What:** Physics-driven bodies on death or impact. Active ragdoll uses motors that try to hold a pose.
- **Applies to:** Physics-based 3D. In 2D, a cheap version is to tumble the sprite with angular velocity on knockback.

## 6. Aim and analog input

### Aim assist / magnetism
- **What:** Helping imprecise inputs, especially on gamepad.
  - Slowdown: reduce sensitivity near targets.
  - Magnetism: pull the reticle toward targets.
  - Bullet bending: widen the hit cone.
- **Build:** Use a cone check toward valid targets and scale with distance. Disable or reduce it for mouse input. Make it fair in PvP.

### Input dead zones / response curves
- **What:** Ignore stick noise near centre and map stick deflection to output non-linearly.
- **Build:** Use a radial dead zone (not axial) and rescale, so output starts at 0 just past the dead zone: `out = (|v| - dz) / (1 - dz)`. Apply a response exponent of about 1.5–2.5 for precision at small deflection. Add an outer dead zone of about 5%.
- **Start:** Inner dead zone 0.1–0.2.

### Turn rate / sensitivity curves
- **What:** Camera or aim rotation speed as a function of input, sometimes accelerating over time when the stick is held at its edge.
- **Build:** Expose sensitivity in options. Add acceleration ramps for gamepad. Never add acceleration to mouse input by default.
- **Mouse is distance, stick is speed.** A mouse event already says how far the hand moved, so `yaw += movementX * sensitivity`. Multiplying it by `dt` makes aim change with the frame rate. Stick turning is a rate and does need `dt`.

## 7. Readability / telegraphing

### Readability / telegraphing
- **What:** The player can tell what's dangerous, what's about to happen and what just happened.
  - Telegraphing: enemies show a clear wind-up before attacks.
  - Readability: silhouettes, colour language and contrast keep threats and the player distinct from the background.
- **Missing →** "That came out of nowhere", which feels unfair even when it is technically avoidable.
- **Build:**
  - Give enemy attacks a wind-up with a distinctive pose, colour flash or sound.
  - Use a minimum telegraph time of 300–600 ms for avoidable attacks (shorter for weak chip damage).
  - Reserve one hue for "danger".
  - Keep projectiles high-contrast and distinct from the player's own.
  - Check the game in greyscale.
  - Give an attack from off screen a warning the player can see or hear before it arrives.
- **Taking turns:** When several enemies can attack at once, readable wind-ups overlap into noise. Let only one or two hold permission to attack, while the rest circle, threaten or reposition. Pass it on when an attack ends, and take it back if the holder dies or is stunned, or nobody attacks again. This changes difficulty, so recommend it.
- **Comprehension is a gate, not polish.** Ask of every element: how does the player know the difference between dangerous and helpful, interactive and decorative? One AI-built game shipped a lethal hazard that read as a power-up while every automated test passed.
- **Test:** A screenshot test or contrast report on projectiles against the background. In a TUI, check the colours on both light and dark terminal themes.
