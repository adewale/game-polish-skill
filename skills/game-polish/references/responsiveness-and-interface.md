# Responsiveness and interface

## Contents
1. Responsiveness: perceived latency, optimistic UI, graceful degradation, progressive enhancement, skeleton screens, instant feedback, debounce/throttle, prefetching, loading masking
2. Interface: progressive disclosure, information scent, visual hierarchy, Gestalt, Fitts's law, Hick's law, recognition over recall, consistency, mental model, wayfinding, minimap/compass, waypoints, contextual prompts, focus states, legibility, safe area, accessibility, localization

Response-time thresholds (Nielsen):
- < 100 ms feels instantaneous.
- < 1 s keeps the flow of thought.
- > 10 s loses attention.

For direct manipulation in games, aim for input-to-visible-response within 1–3 frames (about 50 ms at 60 Hz). The 100 ms figure is for buttons and menus, and is too slow for steering a character.

---

## 1. Responsiveness

### Perceived latency
- **What:** The latency the player feels, which can differ from the real latency. Immediate local feedback such as a sound, an animation start or a button depress hides network or processing delay.
- **Audit:** For each input, what changes on screen or in the speakers in the very next frame? If nothing does until the server replies, add local feedback.

### Optimistic UI
- **What:** Show the expected result immediately, then reconcile when the authority confirms it. Examples: a "Ready" toggle that flips instantly, or a muzzle flash before the server confirms the shot.
- **Build:** Show the pending state visually. Roll back gracefully, with a subtle revert and a reason, if the server rejects.

### Instant feedback
- Every button press gets a press state within one frame, and every action gets acknowledged, even "can't do that right now", with a dull click or shake.

### Graceful degradation
- **What:** When a capability is missing (no audio, no WebGL2, slow network, small screen, no gamepad), the game still works at a lower fidelity instead of breaking.
- **Build:** Use capability checks with fallbacks. Show a clear message when something is unavailable. Keep critical paths independent of optional features.

### Progressive enhancement
- **What:** Start with a baseline that works everywhere, then layer on enhancements (shaders, high-DPI, haptics, audio) where they are supported.

### Skeleton screens / placeholders
- **What:** Show the layout immediately with placeholder blocks while content loads, instead of a blank screen or spinner.
- **Examples:** A lobby list shape, a level select with grey tiles.

### Debounce / throttle
- **Debounce:** Act after input settles, as in search boxes or resize handlers.
- **Throttle:** Act at most every N ms, as in network sends or expensive recompute.
- **Warning:** Never debounce gameplay inputs, because it adds latency. Throttle network sends sensibly, and coalesce held-key state rather than sending every repeat.

### Prefetching
- **Build:** Load the next level, its audio and its textures while the player is in the current level or a menu. Start a WebSocket connection while the player is still on the title screen.

### Loading masking (corridors, elevators, fades)
- **What:** Hide loading behind gameplay or transitions: squeeze-through corridors, elevators, wipe transitions, countdowns.
- **Build:** Transitions should be fixed-duration choreography, so they don't stretch with load time. Load during them, and only show a spinner if the load overruns.

## 2. Interface

### Progressive disclosure
- Show only what's needed now, and reveal advanced options when they become relevant. Keep the first screen down to 2–4 choices.

### Information scent
- Labels and icons should predict what's behind them. "Play" vs "Start" vs "Solo": does the player know what each does before clicking?

### Visual hierarchy
- **What:** The most important thing is the most visually prominent, through size, contrast, colour, position and motion.
- **Audit:** Squint at a screenshot or blur it. What stands out? In gameplay, it should be the player, threats and the goal. In menus, it should be the primary action.

### Gestalt principles
- Proximity, similarity, continuity, closure, and common region and fate. Group related HUD elements and keep spacing consistent. Things that move together read as one object.

### Fitts's law
- **What:** The time to hit a target grows with distance and shrinks with target size.
- **Build:** Make frequent actions big and close. Screen edges and corners are infinitely deep for the mouse. Touch targets should be ≥ 44–48 px.

### Hick's law
- **What:** Decision time grows with the number of choices.
- **Build:** Cut menu options, use sensible defaults, and group or hide the rest.

### Recognition over recall
- Show controls, keys and options rather than making players remember them. Use on-screen key hints that match the active input device.

### Consistency / standards
- The same action uses the same key and the same visual everywhere. Follow platform conventions: Esc goes back or pauses, Enter confirms, arrows and WASD move. Keep the colour meaning stable.

### Mental model
- **Ask:** What does the player believe the game is doing? Mismatches look like bugs. One example is believing a bullet hit because it overlapped on screen. Another is believing "Ready" means the game starts now.

### Wayfinding
- The player knows where they are, where they can go and how to get there. See also landmarks and the golden path in fun-and-motivation.md.

### Minimap / compass
- Useful for large worlds. Keep it minimal and orientable, and consider whether diegetic landmarks could replace it.

### Waypoints / markers
- Off-screen indicators pointing to objectives or teammates. They clamp to the screen edge with distance. Also use them for off-screen threats.

### Contextual prompts
- Show the button prompt near the object only when the action is available. Hide it once the player has learned it.

### Focus states / controller navigation
- **What:** Every menu is fully navigable by keyboard or gamepad, with a clearly visible focus ring and a logical order. Back always works.
- **Test:** In a Playwright or E2E test, complete the menu flow with the keyboard only.

### Readable text at distance (legibility)
- **Sizes:** For TV or couch play, a minimum of about 28 px at 1080p. Desktop body text about 16 px. Use high-contrast outlines or shadows over busy backgrounds.
- **Contrast:** Meet WCAG contrast of at least 4.5:1 for text.

### Safe area / overscan
- Keep critical UI out of the outer 5% (TV safe area), away from mobile notches and rounded corners (`env(safe-area-inset-*)`), and away from the terminal's border or status lines.

### Accessibility (remapping, subtitles, colour-blind modes, motion comfort)
- **Checklist:**
  - Remappable controls.
  - Subtitles and captions for important sounds, including a visual cue for audio-only tells.
  - Colour-blind-safe palette, with shape as well as hue.
  - Reduce-motion toggle covering shake, flashes, parallax and camera bob. Respect `prefers-reduced-motion`.
  - No more than three flashes per second, and no large full-screen flashes.
  - Hold/toggle options.
  - Adjustable game speed or assist mode where the design allows it.
- **Test:** A contrast report. Render the game in simulated deuteranopia or protanopia.

### Localization
- **Build:** Externalise strings. Allow for 30–40% text expansion. Avoid text baked into images. Use Unicode-safe fonts. In terminal games, watch for wide characters (CJK and emoji take 2 cells).
