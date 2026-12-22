# Fun and motivation

This file covers why players keep playing. These are design lenses, not code patterns. Audit them by playing (or reading the design and sim code) and asking the question attached to each term. The evidence is usually in the content data (levels, waves, spawn tables, rewards) and in the progression code.

**Most findings from this lens are rule, content or balance changes.** They are the designer's decision. Report them under "Design recommendations" with the reasoning and a cheap way to try each one. Build them only when the user asked for gameplay changes or agrees. The exceptions, which are safe inside a polish pass, are presentation items: ambient life, signifiers, contextual prompts, and feedback that celebrates a reward that already exists.

## Contents
1. Loops: core loop, meta loop, flow, difficulty curve/pacing, mastery curve
2. Systems: emergence, systemic design, sandbox/toybox
3. Motivation: variable reward, intrinsic vs extrinsic, rubber-banding (difficulty), risk vs reward, meaningful choice, player agency, player expression, collections, satisfaction, signature moment, replayability
4. Communication: affordance, signifiers, discoverability/secrets, onboarding/FTUE, teach by doing, diegetic UI
5. World: environmental storytelling, ambient life, points-of-interest density, weenies/landmarks, golden path, breadcrumbing, daily rhythm, photo mode, social presence

---

## 1. Loops

### Core loop
- **Ask:** What cycle does the player repeat every 5–30 seconds, made of verbs performed every second or two, and is it satisfying on its own, with no rewards attached?
- **Audit:** Write the loop as verbs, for example "dodge → aim → shoot → see the hit → collect". Every verb should have feel and feedback (see game-feel.md). If one step is dead time, cut it, shorten it, or give it a decision.
- **Smell:** Polish is spread evenly across the game instead of concentrated on the core loop.
- **Second-minute hook:** Readable and playable is not the same as wanting another run. Ask what the reason to keep playing is after the first 90 seconds. Loop and runner games tend to wear out about then.

### Meta loop
- **Ask:** What changes between sessions or runs? What does the player look forward to?
- **Examples:** Unlocks, upgrades, new zones, high scores, cosmetics, story beats, mastery goals.
- **Watch:** The meta loop should feed back into the core loop, giving new options, not just bigger numbers.

### Flow
- **What:** The state where challenge matches skill and goals and feedback are clear (Csíkszentmihályi).
- **It isn't the same as fun.** People also have fun while stuck and frustrated, and can be in flow while learning nothing. Remove frustration that comes from unclear causes and slow retries. Keep the kind the player can learn from.
- **Breakers:** Unclear goals, loading interruptions, sudden difficulty spikes or troughs, frequent modal interruptions, slow restarts.
- **Build:** Make the retry after failure instant, under about 1–2 s. Remove confirmation dialogs from the play loop. Keep goals visible.

### Difficulty curve / pacing
- **What:** Intensity over time. A good curve isn't monotonic: it is a sawtooth of tension, release and a new peak. Each wave or level introduces one new thing, then combines it with old things. The quiet stretches should rise over time as well as the peaks: an easy moment late in the game can match an early boss.
- **Audit:** Plot intensity (enemy count, speed, damage, density) against time or level from the content data. Look for flat stretches and cliffs. Then plot what the player feels, not only the raw stats: hits to kill, time to die, and the chance of surviving to the next checkpoint. Health and damage can both double and leave the fight exactly as it was. Chances multiply, so ten fights at 90% each are survived about 35% of the time.
- **Check the levelling curve for kinks.** Count encounters per level, not experience points. One level that suddenly takes twice as long is a common place to quit.
- **Build:** Tune the curve in data, using per-wave tables or curves, not values scattered across code. After a peak, give a quiet beat such as a breather wave, a reward or a vista.

### Mastery curve
- **Ask:** Is there headroom? Can an expert do noticeably better than a novice, and can they see why?
- **Build:** Skill expression through movement tech, risk-for-score options, combo or streak multipliers, speedrun timers, and grades or ranks.

## 2. Systems

### Emergence
- **What:** Interesting situations that arise from simple rules interacting, rather than being scripted.
- **Build:** Give entities properties and let the rules act on the properties, for example "fire burns flammable things" rather than "this crate burns". Log surprising outcomes from playtests and lean into them.

### Systemic design
- **What:** Consistent, general rules that the player can learn and exploit. The opposite is one-off special cases.
- **Smell:** Many `if (level === 3 && enemy.type === 'boss')` special cases.

### Sandbox / toybox
- **What:** Play with no goal. The verbs are fun to mess with, like a toy.
- **Test:** Is the game fun with no objectives at all, for 60 seconds? If so, the core feel is strong. This measures delight, which fades, so it doesn't show that the game will last (`diagnosis.md` §2).
- **Take care when adding a goal.** Scoring or a fail state can kill a toy people enjoyed. Suggest it as a separate mode.

## 3. Motivation

### Variable reward
- **What:** Unpredictable reward timing or magnitude, such as UFO bonus scores, random drops or rare events. It is powerful, so use it ethically. It should add surprise, not compulsion.
- **Build:** Make rare, delightful events (a mystery bonus, rare weather, a shiny variant) visible and celebrated with feedback.

### Intrinsic vs extrinsic motivation
- **Intrinsic:** The activity is rewarding in itself: mastery, curiosity, expression, beauty.
- **Extrinsic:** Points, unlocks, streaks, badges.
- **Risk:** Extrinsic rewards can crowd out intrinsic fun (the overjustification effect). In low-pressure or cozy games, keep collectibles optional and framed as souvenirs, not chores.

### Rubber-banding (difficulty)
- **What:** Dynamic difficulty that eases up for struggling players or pushes leaders, as in Mario Kart items.
- **Caution:** Visible rubber-banding feels unfair to skilled players. Prefer invisible, gentle help (slightly more generous drops, a slightly slower spawn ramp after deaths), or player-chosen assist options.
- **Distinguish:** This is unrelated to network rubber-banding (see multiplayer-and-correctness.md).

### Risk vs reward
- **Ask:** Does the player get offered tempting gambles? Examples: shoot the high-value target while exposed, grab the pickup near the hazard, keep the combo going.
- **Build:** Put rewards in danger, use score multipliers for proximity or speed, and give optional harder routes.

### Meaningful choice
- **What:** A choice with tradeoffs, visible consequences and no dominant option (Sid Meier: "a series of interesting decisions").
- **Audit:** For each choice point (upgrade, route, loadout), is one option always correct? If so, it isn't a choice.

### Player agency
- **Ask:** Do outcomes come from player decisions and skill, or from things done to them? Cutscenes, unavoidable damage and RNG-only results reduce agency.

### Player expression
- **What:** Ways to play with personal style, such as cosmetics, names, character choice, playstyle variety and emotes.
- **Build:** Even small touches help, like a chosen colour, a name above the ship or a rider choice.

### Collections / completionism
- **Build:** Collections should be visible (a gallery or log), show progress, and be satisfying to complete. Make them optional in low-pressure designs.

### Satisfaction (relaxation, order, accomplishment)
- **What:** The pleasure of making something clean, tidy or complete. Cleaning, sorting, packing and mowing games run on it, and most games have satisfying chores somewhere: inventory, crafting, building, collecting.
- **Missing →** "It's not satisfying", "it's a chore", "nothing feels finished".
- **Build** (presentation, so it belongs in a polish pass):
  - **Progress you can see in the world:** mowing stripes, a clean patch spreading under the brush, shelves filling up. A percentage is a backup, not the main cue.
  - **Feedback that follows the input continuously:** a scrub sound whose volume or pitch tracks how fast the player moves, resistance before something gives. One-shot sounds on a continuous action feel disconnected.
  - **Snap and click:** pieces settle into place with a small overshoot (`easeOutBack`, `game-feel.md` §5) and a crisp sound, and the alignment is visible.
  - **Before and after:** briefly show the starting state at the end.
  - **A moment of completion:** when the last piece lands, a response bigger than any per-item one, then a beat of quiet before the next task.
  - **The real action as the spec** (`game-feel.md` §3): people know what the real chore looks and sounds like.
- **Design side (recommend, don't build):** "Familiar setting plus an unexpected mechanic" keeps a chore game surprising: package sorting as a spatial puzzle, restoring old objects with merging, dispatching trains as resource management. The best of these are understood at a glance and still surprise later. Any such twist is a rules change.
- **Find:** `progress|complete|clean|sort|snap|reveal|mask`
- **Test:** An event census (`verification.md` §10): the completion response should be the largest single response in the session, and continuous feedback should fire while the player acts, not only when an item finishes.

### Signature moment
- **What:** The one thing a player would describe to a friend or clip to share. Fun decides whether they keep playing; this decides whether they remember the game afterwards.
- **Ask:** What do players say when you ask "What do you remember?" (`verification.md` §14). If each names something different, or nothing, the game has no signature yet.
- **Where one can come from:** a mechanic that surprises but makes sense; a look nobody mistakes for another game; how one action feels; a subject that touches the player's own life (sorting childhood keepsakes, not shelves of stock); a single moment worth a screenshot.
- **Build** (presentation): Find the moment the game already has and give it the largest response, the best sound and the cleanest frame. Quieten what competes with it. Don't spread the same effort over everything.
- **Design side (recommend, don't build):** Start from a proven mechanic, keep its easily understood controls, and change one dimension: subject, space, interaction or win condition. Prototype several versions and ask what people remember, as well as whether they had fun. See `encounters.md` §1 for testing whether the distinctive part changes a decision in play.
- **Test:** An event census (`verification.md` §10): the signature moment's response is the largest in an ordinary run, and it isn't matched by routine events.

### Replayability
- **Sources:** Procedural variation, scoring and mastery, multiple routes, varied characters, social play, daily seeds.
- **Ask:** What is different on run 10 compared with run 1?

## 4. Communication

### Affordance
- **What:** What an object looks like it can do. A ledge looks grabbable and a button looks pressable.
- **Audit:** Do interactable things look interactable, and do decorations look non-interactive?

### Signifiers
- **What:** Explicit cues that show an affordance, such as yellow paint on climbable ledges, a glow on pickups or an outline on interactables.
- **Build:** Use a consistent colour or shape language across the whole game.

### Discoverability / secrets
- **Build:** Reward curiosity with hidden areas, easter eggs and rare events. Hint at them with environmental tells, such as a crack in the wall or a suspicious gap.

### Onboarding / first-time user experience (FTUE)
- **Ask:** In the first 60 seconds, does the player do the core verb, succeed, and understand the goal?
- **Build:** Put the player in control within seconds, introduce one mechanic at a time, and defer menus, options and account friction. Measure the drop-off.

### Teach by doing
- **One layer at a time.** Add a new skill when the last one has become automatic, and build it on the old one: jump first, then shoot while jumping.
- **What:** Teach through level design, not text. Example: the first enemy is placed so jumping on it is the natural outcome (the World 1-1 principle).
- **Build:** Create safe spaces to try each new verb. Replace text tutorials with contextual prompts that disappear once the action has been performed.

### Diegetic UI
- **What:** UI that exists in the game world, such as a health bar on the character's back or ammo on the gun.
- **Build:** Use it where it improves immersion without hurting readability. Keep critical info legible.

## 5. World

### Environmental storytelling
- **What:** Story told by placement and props: abandoned camps, footprints, wreckage.
- **Build:** Use a few deliberate vignettes, not noise.

### Ambient life
- **What:** The world moves without the player: birds, wind, NPC routines, idle animations, drifting particles.
- **Build:** Use cheap procedural motion such as sine sways, particle drifts and occasional critters. Ambient life makes static scenes feel alive.

### Points of interest density
- **Ask:** How long does the player travel between interesting things? Long empty stretches kill pacing unless the emptiness is the point, as in meditative games.
- **Build:** Space POIs at a rough cadence and vary their scale: a big landmark, medium encounters and small details.

### Weenies / landmarks (navigation magnets)
- **What:** Big, visible landmarks that draw the player toward them. The term is Disney's: Cinderella's castle at the end of the street.
- **Build:** Make a tall, unique silhouette visible from a distance, aligned with the intended direction.

### Golden path
- **What:** The intended main route, which should be the most legible.
- **Build:** Use lighting, contrast and composition to lead along it. Side paths can be dimmer.

### Breadcrumbing
- **What:** A trail of small rewards or cues (coins, lights, footprints) leading the player forward.

### Daily rhythm / day-night routines
- **Build:** Time-of-day cycles, weather, and world states that change across a session or real time. These give variety cheaply and support a living world.

### Photo mode
- **Build:** Pause plus a free camera plus hidden UI plus a few filters. It is cheap if the camera and UI are already decoupled. It works well for beautiful or atmospheric games.

### Social presence
- **What:** Feeling other players exist: visible avatars, names, emotes, ghosts, leaderboards, shared events.
- **Build:** Even asynchronous presence helps, such as ghost runs or a "N players online" count.
