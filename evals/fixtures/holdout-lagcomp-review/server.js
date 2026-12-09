// Authoritative arena server. 20 Hz tick. Hitscan rifles.
const TICK_MS = 50;
const players = new Map(); // id -> { x, y, hp, lastSeq }

function onInput(id, msg) {
  const p = players.get(id);
  if (!p || msg.seq <= p.lastSeq) return;
  p.lastSeq = msg.seq;
  p.x += msg.dx; p.y += msg.dy;
  if (msg.fire) fireHitscan(p, msg.aimX, msg.aimY);
}

function fireHitscan(shooter, aimX, aimY) {
  // Ray from the shooter toward the aim point, tested against where targets are NOW.
  for (const [, target] of players) {
    if (target === shooter) continue;
    if (rayHitsCircle(shooter.x, shooter.y, aimX, aimY, target.x, target.y, 0.5)) {
      target.hp -= 25;
      return;
    }
  }
}

function rayHitsCircle(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const t = Math.max(0, ((cx - x0) * dx + (cy - y0) * dy) / (len * len));
  const px = x0 + dx * t, py = y0 + dy * t;
  return Math.hypot(cx - px, cy - py) <= r;
}

setInterval(() => {
  const snapshot = [...players].map(([id, p]) => ({ id, x: p.x, y: p.y, hp: p.hp, ack: p.lastSeq }));
  broadcast({ type: 'snapshot', t: Date.now(), players: snapshot });
}, TICK_MS);

function broadcast() { /* websocket send to all */ }
module.exports = { onInput };
