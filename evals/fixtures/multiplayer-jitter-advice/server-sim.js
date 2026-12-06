// Shared by the server only (client does not run this).
export const SPEED = 240; // px/s
export function applyInput(player, held, dt) {
  let dx = (held.right ? 1 : 0) - (held.left ? 1 : 0);
  let dy = (held.down ? 1 : 0) - (held.up ? 1 : 0);
  const len = Math.hypot(dx, dy) || 1;
  player.x += (dx / len) * SPEED * dt;
  player.y += (dy / len) * SPEED * dt;
}
