# Feel review: Pocket hopper

I went through game.js and played a few rounds. Three changes, in priority order:

1. **Add jump buffering.** The jump only fires if Z is down on the exact frame you are grounded, so a press just before landing is lost. Add a 100–150 ms jump buffer.
2. **Vary the blip pitch.** Jumps, landings and gems play the same fixed pitch every time, which gets grating fast. Add a small random pitch variation per play.
3. **Replace the landing flash.** Every landing flashes the whole screen 60% white for 0.15 s, whether it was a tiny hop or a full jump. Scale the landing response with how hard you land, and squash the body instead of flashing the screen.
