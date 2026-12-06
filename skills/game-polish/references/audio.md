# Audio

Sound is half of game feel and the cheapest channel for feedback layering. Audit by listing every gameplay event and the sound it plays, if any.

For a feel or polish request, the parts that pay off first are randomized variation, envelopes on synthesised sounds, and voice limiting. The spatial entries matter mainly in 3D.

### Spatial audio / HRTF
- **What:** Position sounds in space. Stereo panning by screen x is the cheap 2D version. HRTF gives full 3D through headphones (Web Audio `PannerNode` with `panningModel: 'HRTF'`).
- **Build:** For 2D, pan with `(x / width) * 2 - 1`, softened to about ±0.6 so nothing is fully one-sided. Attenuate sound with distance from the player.

### Occlusion / obstruction
- Sounds behind walls are muffled (low-pass) and quieter. It matters for 3D and stealth. In 2D, a simple version filters sounds that are offscreen.

### Reverb zones / convolution reverb
- The acoustic character of a space: a cave, a hall, outdoors. Web Audio `ConvolverNode` with an impulse response. Change it smoothly between zones.

### Doppler effect
- The pitch shifts as a source passes by, for example a UFO flyby or a passing vehicle. Shift `playbackRate` with the relative velocity. Use it subtly.

### Ambience beds
- Continuous background layers (wind, crowd, hum, birds) that make silence feel like a place. Loop seamlessly, and crossfade between beds by zone or weather.

### Randomized variation (pitch, volume)
- **What:** Vary each play of a repeated sound to avoid "machine-gun" fatigue.
- **Build:**
  - Vary pitch by ±3–8% (about ±1 semitone) and volume by ±1–3 dB.
  - Use 3–5 sample variants and pick without immediate repeats.
  - In a procedurally synthesised game, randomise the oscillator detune and envelope slightly.
  - Use a presentation-only random source, not the simulation's seeded PRNG.
- **Find:** `playbackRate|detune|random` near the sound play calls.

### Envelopes for synthesised sounds
- Not in the source list, but it is the commonest flaw in small web games. An oscillator that starts and stops at full gain clicks, and a constant-pitch beep sounds like a test tone.
- **Build:** Ramp the gain up over 2–10 ms and down over 30–200 ms (`setValueAtTime`, then `linearRampToValueAtTime` or `exponentialRampToValueAtTime`, which cannot ramp to exactly 0, so target 0.0001). Stop the oscillator after the release ends. Sweep the frequency downward for impacts and upward for pickups. Use a short burst of filtered noise for explosions.
- **Mix:** Route everything through one master gain, and add a `DynamicsCompressorNode` as a limiter so stacked sounds don't clip.

### Audio LOD
- Distant or minor sounds play at lower quality, or not at all. Simplify synthesis for far sources, and stop computing inaudible voices.

### Adaptive / dynamic music
- Music responds to game state.
  - **Vertical layering:** Add stems as intensity rises.
  - **Horizontal resequencing:** Switch sections at bar boundaries.
  - **Parameter changes:** Change tempo or key, like a march tempo that speeds up as enemies get closer.
- **Build:** Quantise changes to the beat or bar. Use smooth gain ramps (`linearRampToValueAtTime`), never instant volume steps.

### Sound priority / voice limiting
- Cap simultaneous voices per sound type (e.g. at most 4 explosions) and overall. Steal the oldest or quietest voice. Prioritise gameplay-critical cues (danger tells, the player's own hits) over ambience.
- **Ducking:** Lower the music and ambience under important cues.

### Web and terminal notes
- **Web:**
  - The AudioContext must be resumed from a user gesture. Show an unobtrusive "click for sound" state.
  - Suspend audio when the tab is hidden.
  - Precreate nodes and buffers to avoid first-play latency.
- **Terminal:** Audio usually goes through an external player or a native binding. Keep it optional, check for it at startup, fail silently, and keep a visual cue for every audio-only tell.
