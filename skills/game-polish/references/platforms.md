# Platform notes

The idea behind a technique carries over to every medium. The implementation does not. Read the section for the platform in front of you.

## Contents
1. Terminal / TUI (character grid)
2. Canvas2D and DOM
3. three.js / WebGL
4. Server-authoritative multiplayer
5. Browsers in general

---

## 1. Terminal / TUI (character grid)

### What the medium gives you

- **Cells are about twice as tall as they are wide.** One cell of vertical movement covers twice the distance of one cell of horizontal movement. Horizontal speeds in cells need to be about double the vertical ones to look equal, and a one-cell vertical shake is twice as violent as a horizontal one.
- **Resolution is the cell, unless you use block glyphs.** Half blocks (`▀ ▄`) with separate foreground and background colours give two vertical pixels per cell. Eighth blocks (`▁▂▃▄▅▆▇█`, `▏▎▍▌▋▊▉`) give smooth bars and sub-cell edges. Braille gives 2×4 dots per cell in one colour.
- **Colour depends on the terminal and the user's theme.** Check `COLORTERM` for truecolor, fall back to 256 or 16 colours, and honour `NO_COLOR`. The 16 named colours are whatever the theme says, so test contrast on a light and a dark theme.
- **You do not control when a frame appears.** The emulator, a multiplexer or an SSH link may merge or drop frames. Hold any effect that matters for about three frames or 80–100 ms.

### Translating the techniques

| Technique | Terminal version |
|---|---|
| Screen shake | Offset the whole playfield by ±1 cell, mostly horizontally, for 2–4 frames. Keep the HUD still. A one-cell offset can't fade in amplitude, so decay it by shortening the pattern (`[1, -1, 1, -1]`, then `[1, -1]` if it's too much) |
| Impact frame, hit flash | Inverse video or a bright colour on the entity for 2–3 frames. Flash the entity, not the whole screen. For a hit on the player, colouring the playfield border is a quiet whole-screen signal that suits co-op |
| Squash and stretch | Alternate sprite frames: a flattened glyph set on landing, a tall one on launch |
| Particles, debris | A few glyphs (`· * ' .`) that drift and fade through 2–3 colour steps |
| Hitstop | Hold the presentation of the entities involved while the tick continues. Pause the sim only in single player |
| Easing and smoothing | Keep float positions in the presentation layer and round when drawing. Ease colour and timing where position cannot be eased |
| Telegraphing | Blink, colour shift or a glyph change before the attack, plus a sound if audio is available |
| Colour grading, emissive glow | Palette shifts, colour cycling, bold or bright variants |
| Haptics | Not available. Use the terminal bell sparingly, or nothing |

### Input

- **Most terminals send no key-up event.** A held key arrives as one press, a pause of roughly 250–500 ms (the OS repeat delay), then repeats every 25–40 ms. Naive handling makes movement start, stall, then resume.
- **Use the Kitty keyboard protocol where the terminal supports it** (kitty, Ghostty, WezTerm, foot and others). It reports press, repeat and release. Treat it as progressive enhancement and keep a fallback.
- **The fallback is a release timeout**: treat the key as released when no repeat has arrived for a short time. The timeout has to be longer than the repeat interval, and it has to bridge the initial repeat delay or the first step stutters. A longer timeout after the first press and a short one once repeats are flowing handles both. Whatever the choice, measure it (`verification.md` §6) and make it tunable.
- **Discrete actions** such as shoot should fire on press and use an input buffer, not rely on repeat.

### Output and performance

- Write each frame in a single write, and only the cells that changed. Bytes per frame are the budget, especially over SSH.
- Wrap a frame in synchronized output (`CSI ? 2026 h` … `CSI ? 2026 l`) to prevent tearing. Terminals that don't support it ignore it.
- Use single-width glyphs in sprites. CJK characters and emoji take two cells, and some symbols are ambiguous-width and render differently between terminals.
- Handle resize. A fixed-grid game should centre itself and show a clear message when the terminal is too small.
- On exit and on crash, restore the terminal: leave the alternate screen, show the cursor, and switch off any keyboard or mouse modes you enabled.

### Audio and accessibility

- Sound usually goes through an external player or a native binding. Spawning a process per sound adds tens of milliseconds, so keep a player alive or preload. Detect at startup, fail silently, and give every audio-only cue a visual twin.
- There is no `prefers-reduced-motion` in a terminal. Offer a flag and an environment variable (for example `--reduce-motion` and `GAME_REDUCE_MOTION=1`) that remove shake. Keep a short, low-contrast flash: reduce-motion removes motion, not the signal that something happened.
- **Verify the layout with the framework's headless renderer.** OpenTUI (`createTestRenderer` from `@opentui/core/testing`, then `captureCharFrame()`), Ink (`ink-testing-library`) and Ratatui (`TestBackend`) all render to a string. Assert on the column of a border character to prove a one-cell shake moved the playfield and that reduce-motion kept it still.
- Keep flashes under three per second.

## 2. Canvas2D and DOM

- **Separate building from drawing.** A pure function that turns state into a list of draw commands, and a small executor that issues them, makes every effect snapshot-testable and keeps effects out of the sim.
- **Shake** is `ctx.save(); ctx.translate(shakeX, shakeY); …world…; ctx.restore()`. Draw the HUD outside that block.
- **Hit flash** on a shape is a white `fillStyle` for a few frames. On a sprite, pre-render a white silhouette to an offscreen canvas (`globalCompositeOperation = 'source-atop'`).
- **Glow and additive particles**: `globalCompositeOperation = 'lighter'`. Reset it afterwards.
- **Scaling**: size the backing store by `devicePixelRatio` and scale the context. For pixel art, use integer scale factors, `imageSmoothingEnabled = false` and CSS `image-rendering: pixelated`.
- **Whole pixels**: round sprite positions when drawing, or sprites blur and thin lines shimmer.
- **Cost**: `fillText` and frequent `fillStyle` changes are the usual hot spots. Batch by style, and cache static layers and text in offscreen canvases.
- **Frame loop.** Use `requestAnimationFrame` and a fixed-step accumulator. Bound catch-up for interruptions without discarding ordinary slow frames. Dropping everything past 50 ms at 15 fps slows the game. Check the refresh rate and leave room for timestamp rounding.
- **Browser timing.** Record the callback timestamp once when the game actually draws its main view. Skip callbacks that reuse it. Count offscreen passes separately. Use `performance.now()` around the work for CPU time. GPU completion and physical display timing require separate evidence.
- **DOM games**: animate `transform` and `opacity` only, which stay on the compositor. Animating `top` or `left` causes layout every frame.

## 3. three.js / WebGL

### Colour and tone

- **Colour space**: `renderer.outputColorSpace = THREE.SRGBColorSpace` (the default since r152), and `texture.colorSpace = THREE.SRGBColorSpace` on colour textures only. Data textures (normal, roughness, masks) stay linear. `THREE.Color` hex values are converted to linear, so a colour passed to a custom shader arrives linear.
- **Tone mapping is an art decision.** `ACESFilmicToneMapping` and `AgXToneMapping` compress highlights and also desaturate and shift colours. That suits lit, physically based scenes. It changes a hand-picked painterly palette. For unlit or painterly work, start with `NoToneMapping` or `NeutralToneMapping`, and compare against the palette source side by side.
- **Custom `ShaderMaterial`s opt in by hand.** End the fragment shader with `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`, or its colours will not match the built-in materials. Fog needs `fog: true` and the fog chunks.
- **With `EffectComposer`**, tone mapping and colour conversion happen in `OutputPass`, which goes last. The canvas `antialias` flag no longer applies, so give the composer a render target with `samples: 4`, or add an FXAA or SMAA pass.
- **Fog is the cheap aerial perspective.** Set the `scene.fog` colour to the sky colour at the horizon, and change both together with weather and time of day.

### Frame cost

- **Draw calls**: `InstancedMesh` for anything repeated (trees, rocks, particles, snow). After moving instances, set `instanceMatrix.needsUpdate = true` and call `computeBoundingSphere()`, or culling will use a stale sphere. Merge static geometry and share materials.
- **Shader hitches**: call `renderer.compile(scene, camera)` or `await renderer.compileAsync(scene, camera)` behind the loading screen, with every material variant present in the scene.
- **Allocation**: no `new THREE.Vector3()`, `clone()` or array building in the frame loop. Keep module-level scratch objects.
- **Pixel ratio**: `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`. Fill rate is the usual limit on laptops and phones.
- **Transparency**: three.js sorts transparent objects by their origin, so large or intersecting cards sort wrongly. Prefer cutout (`alphaTest`, or `alphaToCoverage` with MSAA) for foliage and painted cards. Where blending is needed, set `depthWrite: false` and use `renderOrder` for known layers.
- **Shadows**: fit the light's shadow camera tightly around the play area, tune `shadow.bias` and `shadow.normalBias`, and set `renderer.shadowMap.autoUpdate = false` when nothing that casts moves. A blob shadow under the player often does more for grounding than a shadow map.
- **Memory**: call `dispose()` on geometries, materials, textures and render targets you drop. Garbage collection does not free GPU memory.
- **Numbers to watch**: `renderer.info.render.calls`, `renderer.info.render.triangles`, `renderer.info.memory`, `renderer.info.programs.length`.

### Camera and feel

- Smooth with `THREE.MathUtils.damp(current, target, lambda, dt)`, which is the frame-rate-independent lerp. `lerp(a, b, 0.1)` per frame is not.
- Apply shake to the camera as a small rotation and offset after the follow logic has run, and remove it before the next follow step, so shake never feeds back into the camera's target.
- For speed, widen the field of view a little, pull the camera back, add wind and streaks, and raise wind audio. See "Sense of speed" in `game-feel.md` §4.
- Clamp `dt` from the clock, and pause the loop when the tab is hidden.

## 4. Server-authoritative multiplayer

Decide for every change which side owns it. Getting this wrong produces either lag (everything waits for the server) or lies (the client shows outcomes that did not happen).

| Thing | Owner | Notes |
|---|---|---|
| Own input feedback: sound, muzzle flash, animation start, button state | Client, immediately | Optimistic. Show a pending state where it could be rejected |
| Outcomes: damage, score, death, pickups, spawns | Server | The client shows them when told |
| Own movement | Client predicts, server confirms | Same movement code on both sides, reconciled by input sequence number |
| Other entities | Server, interpolated on the client | Rendered slightly in the past |
| Shake, particles, hitstop, squash, flashes | Client presentation only | Never sent, never simulated. A cosmetic change that needs a server change is a warning sign |
| Forgiveness that changes outcomes: coyote time, input buffers, hitbox leniency | Wherever the rule is simulated | If the server simulates jumps, the window lives in shared sim code. A client-only window will be reverted by the server |

- **Make optimistic feedback honest.** Local feedback for an action the server can refuse (a shot during cooldown, a move while dead, an input during a countdown) is a small lie each time it plays for nothing. Mirror the server's acceptance rule in the client in wall-clock time (cooldown, buffer window, alive, game phase) and play the cue now, at the moment a buffered action will fire, or not at all. Keep sending every input; the mirror decides only the cue. Put the rule's numbers in shared code so the client and server can't drift, and test the mirror with a property ("predicted shots are at least one cooldown apart").
- **Play each effect once.** Give game events an id or a tick, and trigger effects from events rather than by comparing successive states, which misses changes that happen and revert between syncs. If the client already played a predicted cue, such as its own shot sound, skip it when the server's event arrives.
- **Hitstop cannot pause a shared simulation.** Freeze the presentation of the entities involved for the duration, then let them catch up over a few frames.
- **Several frontends on one server**: put presentation maths (easing, shake, timers) in the shared client package, and let each frontend draw it its own way. A feel change that lands in only one frontend should be a decision, not an accident.
- **Low tick rates** (20–30 Hz) on a 60 Hz display need interpolation or the motion visibly steps. On a hard character grid, even pacing matters more than interpolation.

See `multiplayer-and-correctness.md` for the techniques themselves.

## 5. Browsers in general

- **Audio** needs a user gesture. Create or `resume()` the `AudioContext` in the first key or pointer handler, and show a small "press any key for sound" state until then.
- **Keys**: track `keydown` and `keyup` yourself and ignore events with `e.repeat`. Use `e.code` for layout-independent bindings such as WASD. Call `preventDefault()` for Space and the arrow keys so the page does not scroll.
- **Focus loss**: on `blur` and `visibilitychange`, release all held keys and pause or mute. Otherwise a key held during alt-tab stays down forever.
- **Background tabs** stop `requestAnimationFrame` and throttle timers to about once per second, while WebSocket messages keep arriving. On return, clamp `dt`, drop stale snapshots and snap to the latest state instead of fast-forwarding.
- **Reduced motion**: read `matchMedia('(prefers-reduced-motion: reduce)')` and listen for changes.
- **Gamepads** are polled, not evented. Call `navigator.getGamepads()` every frame.
