# Feel review: Pocket hopper (from a contractor, read-only skim of game.js)

1. **No jump buffering.** Pressing Z a moment before you land does nothing; the press is simply lost. Add a 100–150 ms jump buffer.
2. **Hit sounds are identical every time.** Every jump, landing and gem uses a fixed oscillator pitch, which gets grating. Add random pitch variation.
3. **Every landing gets the same big white flash.** A tiny hop and a full jump both flash 60% white over the whole screen for 0.15 s. Scale the landing response with how hard you land, and give the body a squash instead of flashing the screen.
