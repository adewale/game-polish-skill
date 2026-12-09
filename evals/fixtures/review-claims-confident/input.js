// Keyboard state shared by every scene.
// A press is remembered for a short while, so a key tapped slightly early still counts
// when the game asks for it a few frames later.
export const PRESS_MEMORY_S = 0.12;

const held = {};
const pressedAt = {};
let now = 0;

export function tickInput(dt) { now += dt; }

addEventListener('keydown', (e) => {
  if (!held[e.code]) pressedAt[e.code] = now;
  held[e.code] = true;
});
addEventListener('keyup', (e) => { held[e.code] = false; });

export function isHeld(code) { return !!held[code]; }

/** True if `code` went down within the last PRESS_MEMORY_S seconds. Consumes the press. */
export function takePress(code) {
  const t = pressedAt[code];
  if (t !== undefined && now - t <= PRESS_MEMORY_S) {
    delete pressedAt[code];
    return true;
  }
  return false;
}
