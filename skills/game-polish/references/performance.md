# Performance

Measure first: find the bottleneck, then optimise it. "Smooth" depends more on consistent frame times than on average fps.

Start with §1 and §2 to find out what kind of problem it is, then read only the section that the measurement points to. Several entries in §3–§5 are engine-level and marked N/A for small web games. They are listed so you recognise the term, not so you audit it. An optimisation with no before and after number is a guess: don't ship it as a fix. For terminal games the budget is bytes written per frame (`platforms.md` §1).

## Contents
1. Measuring: frame budget, frame pacing, percentile frame times, hitches/stutter, profiling/GPU timers, thermal throttling, loading, long runs and slow devices
2. Diagnosis: CPU-bound vs GPU-bound, bandwidth/fill-rate-bound, overdraw
3. CPU-side rendering: draw calls, state changes, instancing/batching, GPU-driven rendering, indirect draws
4. Scene complexity: LOD, HLOD, impostors, culling, HZB, streaming, asset compression
5. Shaders: precompilation/pipeline cache, permutations, register pressure/occupancy, async compute, variable rate shading
6. CPU work: time slicing/amortization, job system, data-oriented design, memory pools/allocation-free frames, dynamic resolution/upscaling

---

## 1. Measuring

### Frame budget
- **Budgets:** 16.67 ms at 60 Hz, 8.33 ms at 120 Hz, 33.3 ms at 30 Hz.
- **Headroom:** Target about 70–80% of the budget on the minimum-spec device. Thermal throttling and background work eat the rest.
- **Server tick budget:** For a 30 Hz server, 33 ms per tick, shared across all rooms in that process or isolate.
- **Build:** Break down the budget per system (input, sim, render build, render submit, audio) and track it.

### Frame pacing
- **What:** Even spacing of presented frames. Frame times of 16, 16, 33, 16, 16 ms average 50+ fps but feel like stutter.
- **Causes:** Variable sim work, GC, `setTimeout`-based loops (use `requestAnimationFrame`), vsync misses, and mixing a 30 Hz sim with 60 Hz rendering without interpolation.
- **Build:** Use `requestAnimationFrame`. Interpolate rendering between fixed sim steps. Avoid work bursts.

**When the player prefers consistency.** First profile the expensive frames. Remove redundant work, cache static layers, cull invisible detail and spread uploads across frames. Compare matched captures of the most distinctive materials, silhouettes and action cues before cutting detail. A cap alone leaves a blocking load in place.

If the fast mode still misses deadlines, compare it with a rate the device can sustain. On a fixed 60 Hz display, 30 fps gets two refreshes per picture and 20 gets three. A 40 fps target there alternates one and two refreshes on a fixed 60 Hz screen. Choose for the actual display and genre. A lower rate can delay visible feedback, especially in a timing game. Keep a way to compare the modes.

- **Gate only the draw.** Consume input, advance fixed ticks and service audio even when reusing the previous picture. Interpolate at draw time. Check taps shorter than a draw interval, one-shot cues, jump timing and distance travelled against wall time.
- **After a miss**, resume on the next suitable display beat. Avoid a burst of catch-up draws. A landing can snap the pose on the next scheduled draw. A cleared canvas, pause overlay or resume can need an immediate repaint. Reset timing history across suspension.
- **Verify both tails.** Very short intervals after a hitch can also feel uneven. P99 gives one cutoff and says little about how often the rhythm breaks. Count deviations on both sides of the target and record long gaps separately (`verification.md` §8).

### Percentile frame times (p99 / 1% lows)
- Report p50, p95, p99 and max frame time alongside average fps. A starting target is p99 < 1.5× the budget. Name the interval you measured. A percentile and the average of the slowest 1% answer different questions.
- Measure the work per frame in milliseconds. `requestAnimationFrame` is capped at the display rate, so fps hides both headroom and near misses.
- **Build:** Use a preallocated ring buffer for draw timestamps and work durations. Summarise them after the run. Use the same instrumentation on both builds. In CI compare like-for-like traces and stable work counts. Confirm visible smoothness on the target device.

### Hitches / stutter
- One-off spikes. Usual suspects:
  - GC pauses from allocation churn.
  - First-time shader compilation.
  - Texture uploads.
  - Synchronous asset decode.
  - Layout thrash in DOM UI.
  - Large JSON parse on the main thread.
  - Font loading.
- **Find:** The Performance panel in DevTools, long tasks (`PerformanceObserver` with `longtask`).

### Profiling / GPU timers
- **CPU:** Chrome DevTools Performance, `performance.mark` and `measure`, Bun or Node `--cpu-prof`.
- **GPU:** `EXT_disjoint_timer_query_webgl2` (often unavailable or coarse, so feature-detect it), Spector.js, RenderDoc, and three.js `renderer.info` for draw calls, triangles and textures.
- **Rule:** Profile on representative hardware and builds. Dev builds lie.

### Thermal throttling
- Phones and laptops slow down after minutes of load. Test 10+ minute sessions. Cap the frame rate when nothing is moving, use dynamic resolution, and pause rendering when the tab is hidden.

### Loading, long runs and slow devices
A smooth minute on the developer's machine doesn't cover these three.
- **Time to the first playable frame.** Measure from navigation to the first frame that accepts input, not to the first paint. Use an empty cache and a throttled network, and note the total download size.
- **A long run.** Play or script 10 minutes, then compare minute 1 with minute 10: frame time, `performance.memory.usedJSHeapSize` (Chrome only) after a forced collection, and the length of every list that grows (particles, listeners, timers, sound nodes). Memory that rises and falls is normal. A floor that keeps rising is a leak. Restart the level 20 times as well, because listeners added on every start are a common cause.
- **An old clock.** Start the game's clock at three days (`259200`) and look for motion that moves in steps. Shaders usually store time as a 32-bit float. Its smallest step is 0.25 ms after an hour, 8 ms after a day and 16 ms after three days. A `mediump` float can be 16-bit, and there the steps are 0.5 s after ten minutes. Wrap the clock before it reaches the shader, after a whole number of cycles so the wrap doesn't show, then watch across the wrap ([Jonathan Blow's version](http://the-witness.net/news/2022/02/a-shader-trick/)). It matters for games left running, not for a ten-minute session at `highp`.
- **A slow device.** Slow the CPU 4–6× in the DevTools Performance panel, or with `Emulation.setCPUThrottlingRate` over CDP in Playwright. This approximates a cheap phone's CPU but not its GPU, memory or heat, so say that a real device is still untested.

## 2. Diagnosis

### CPU-bound vs GPU-bound
- **Test:** Shrink the resolution or canvas size. If frame time improves, the game is GPU (fill) bound. If not, it is CPU bound or limited by geometry and draw calls. Test on a scene that is already missing its budget, because a vsync-capped 60 fps will not move. In DevTools, look at whether the main thread is busy or idle while waiting on the GPU.

### Bandwidth-bound / fill-rate-bound
- **Fill-rate bound:** Too many pixels shaded, too many times. Common with full-screen effects, large transparent particles and high DPR.
- **Bandwidth bound:** Too much memory traffic, from large uncompressed textures or many render targets.
- **Fixes:** Cap `devicePixelRatio` (e.g. at 2), use smaller render targets for effects, compress textures, merge passes.

### Overdraw
- The same pixel shaded many times by stacked transparent layers: particles, fog cards, parallax layers, UI.
- **Fixes:** Draw opaque objects front-to-back and transparent objects back-to-front with tight geometry. Use fewer, smaller particles. Trim sprite quads to their alpha bounds.

## 3. CPU-side rendering

### Draw calls
- Each draw has CPU overhead. Budgets for WebGL are roughly in the low hundreds on mobile and low thousands on desktop.
- **Canvas2D:** Many `fillText` or `fillRect` calls per frame add up. Batch by style and cache static layers in offscreen canvases.

### State changes
- Switching shader, texture, blend mode or `fillStyle` is costly. Sort draws by material or style.

### Instancing / batching
- **Instancing:** Draw many copies of one mesh in one call (`InstancedMesh` in three.js), for example aliens, trees, snowflakes or particles.
- **Batching:** Merge static geometry or use texture atlases.

### GPU-driven rendering / indirect draws
- The GPU decides what to draw (culling on the GPU, indirect draw buffers). WebGPU territory. Usually N/A for small web games.

## 4. Scene complexity

### LOD (level of detail)
- Use simpler meshes, textures and shaders far away. Use distance-based swaps with hysteresis to prevent popping, or cross-fade.

### HLOD
- Merge groups of far objects into one simplified proxy. Useful for big open worlds.

### Impostors
- Replace far 3D objects with billboards rendered from that object, which works well for distant trees and buildings. Painterly 2.5D games often use only impostors (cards).

### Culling (frustum, occlusion, distance, small-object)
- **Frustum:** Skip objects outside the camera view. Three.js does this per object, so give objects correct bounding spheres.
- **Distance:** Skip objects beyond a range.
- **Small-object:** Skip things that are a few pixels on screen.
- **Occlusion:** Skip objects hidden behind others. It is harder; use it in dense 3D scenes.
- **Also cull simulation:** Don't update offscreen ambient-life entities every frame.

### Hierarchical Z-buffer (HZB)
- A depth pyramid used for GPU occlusion culling. Engine-level technique. Usually N/A.

### Streaming
- Load chunks of the world, audio or textures as they become needed, and unload behind the player. Pair with prefetching and loading masking.

### Asset compression (texture, mesh)
- **Textures:** KTX2/Basis for GPU-compressed textures, WebP or AVIF for 2D.
- **Meshes and audio:** Draco or meshopt for meshes, Opus or AAC for audio.
- **Measure:** Check download size and GPU memory separately.

## 5. Shaders

### Shader precompilation / pipeline cache
- First use of a material compiles a shader, which causes a hitch.
- **Build:** Warm up at load with `renderer.compile(scene, camera)` in three.js, or render every material once offscreen behind a loading screen.

### Shader permutations
- Every combination of defines or features gives a separate program. Too many means compile hitches and memory use. Consolidate materials and limit feature toggles.

### Register pressure / occupancy
- Complex shaders use many registers, so fewer threads run in parallel. Simplify per-pixel math and move work to the vertex shader or to lookup textures. This is advanced, so only optimise it when profiling points there.

### Async compute
- Overlaps compute work with graphics on modern APIs. Usually N/A for WebGL.

### Variable rate shading (VRS)
- Shade at lower rates in low-detail regions. Engine and API dependent, usually N/A on the web. The web analogue is rendering effects at half resolution.

## 6. CPU work

**Check that an optimisation didn't change the game.** Updating distant enemies less often, cutting an update radius or lowering a tick rate can remove behaviour the design depends on, such as long-range weapons that no longer matter or a food chain that stops working. Compare gameplay numbers before and after, as well as frame time.

### Time slicing / amortization
- Spread expensive work over frames: pathfinding for N agents per frame, terrain generation in chunks, AI updates at staggered rates. Give each frame a time budget (for example 2–4 ms) and stop when it is spent. Use Workers, or `requestIdleCallback` where it exists (feature-detect it, with a `setTimeout` fallback), for non-urgent work.

### Job system / multithreading
- Web: Web Workers or OffscreenCanvas for generation, audio analysis and physics. Engines: job systems. Keep the main thread for input and render submit.

### Data-oriented design / cache locality
- Store hot data in contiguous arrays (struct of arrays, typed arrays) and iterate linearly. For thousands of particles or entities in JS, `Float32Array` pools beat arrays of objects.

### Memory pools / allocation-free frames
- **What:** No allocations in the steady-state frame loop. Reuse bullets, particles, vectors and arrays from pools, which avoids GC hitches.
- **Find:** `new `, object literals, `.map(`, `.filter(`, spread syntax and template strings inside per-frame functions.
- **Proportion:** This matters when there are thousands of objects per frame or measured GC hitches. A few dozen short-lived objects per frame in a small game are not worth restructuring the code for.
- **Test:** A DevTools allocation timeline during steady gameplay should be flat-ish.

### Dynamic resolution / upscaling
- **Use hysteresis.** Change one setting at a time. For example, step down after two seconds of frequent misses, try one step up after ten quiet seconds and lengthen the wait if the attempt fails. Ignore isolated stalls. Log changes in render scale, effects and cadence to spot oscillation.
- Judge pressure against the **active** target. A planned 33 ms interval at 30 fps is healthy. Track work time separately to tell whether there is room to recover. Reset the measurement window on a target change.
- If fill cost dominates, try lowering the scene's render scale. Keep UI and prints sharp. Check the result during movement and transitions. Upscale with bilinear filtering, or FSR or TAAU in engines.
