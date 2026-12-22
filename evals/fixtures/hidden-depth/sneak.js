// Night Shift: get from the left edge to the vault without being caught.
// Arrows move, Shift walks quietly, Space throws a coin.
const W = 960, H = 540;
const FLOORS = [
  { x: 0, w: 320, noise: 0.4 },    // carpet
  { x: 320, w: 320, noise: 1.0 },  // wood
  { x: 640, w: 320, noise: 1.6 },  // tile
];
const LAMPS = [{ x: 260, y: 160, r: 130 }, { x: 560, y: 380, r: 150 }, { x: 800, y: 200, r: 120 }];
const WALK = 150, QUIET = 70;
const THROW_NOISE = 45, THROW_RANGE = 220;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keys = {};
let last = 0, message = '';

const player = { x: 30, y: 270, facing: 1 };
const guards = [
  { x: 420, y: 140, path: [[420, 140], [420, 420]], nerve: 0.7 },
  { x: 600, y: 420, path: [[600, 420], [760, 420]], nerve: 1.0 },
  { x: 820, y: 120, path: [[820, 120], [820, 440]], nerve: 1.5 },
].map((g) => ({ ...g, leg: 0, suspicion: 0, mood: 'calm', lead: null, seenBefore: 0, dirX: 0, dirY: 1 }));

function floorNoise(x) { return FLOORS.find((f) => x >= f.x && x < f.x + f.w)?.noise ?? 1; }
function inLight(x, y) { return LAMPS.some((l) => Math.hypot(x - l.x, y - l.y) < l.r); }

function hear(g, x, y, loudness) {
  const d = Math.hypot(g.x - x, g.y - y);
  const heard = loudness * Math.max(0, 1 - d / 260) * g.nerve;
  if (heard < 0.05) return;
  g.suspicion = Math.min(100, g.suspicion + heard);
  if (heard > 0.3) g.lead = { x, y };
}

function look(g, dt) {
  const dx = player.x - g.x, dy = player.y - g.y, d = Math.hypot(dx, dy);
  const facing = (dx * g.dirX + dy * g.dirY) / (d || 1);
  if (d > 240 || facing < 0.5) return;
  const light = inLight(player.x, player.y) ? 1 : 0.25;
  g.suspicion = Math.min(100, g.suspicion + 90 * light * (1 - d / 240) * (1 + 0.4 * g.seenBefore) * dt);
  g.lead = { x: player.x, y: player.y };
}

function think(g, dt) {
  look(g, dt);
  const before = g.mood;
  if (g.suspicion >= 85) g.mood = 'chasing';
  else if (g.suspicion >= 60) g.mood = 'alerting';      // tells nearby guards where to look
  else if (g.suspicion >= 35) g.mood = 'investigating'; // walks to the last lead
  else if (g.suspicion >= 15) g.mood = 'listening';     // stops and turns towards the noise
  else g.mood = 'calm';
  if (g.mood === 'chasing' && before !== 'chasing') g.seenBefore++; // more wary for the rest of the night
  if (g.mood === 'alerting') for (const o of guards) {
    if (o !== g && Math.hypot(o.x - g.x, o.y - g.y) < 300) { o.suspicion = Math.max(o.suspicion, 36); o.lead = g.lead; }
  }
  g.suspicion = Math.max(5 * g.seenBefore, g.suspicion - 9 * dt / g.nerve);

  let target = g.path[g.leg], speed = 60;
  if (g.mood === 'listening') speed = 0;
  if (g.mood === 'investigating' || g.mood === 'alerting') { target = [g.lead.x, g.lead.y]; speed = 80; }
  if (g.mood === 'chasing') { target = [player.x, player.y]; speed = 135; }
  const aim = g.mood === 'listening' && g.lead ? [g.lead.x, g.lead.y] : target;
  const d = Math.hypot(aim[0] - g.x, aim[1] - g.y);
  if (d > 4) {
    g.dirX = (aim[0] - g.x) / d; g.dirY = (aim[1] - g.y) / d;
    g.x += g.dirX * speed * dt; g.y += g.dirY * speed * dt;
  } else if (g.mood === 'calm') g.leg = (g.leg + 1) % g.path.length;
}

function update(dt) {
  const speed = keys.ShiftLeft ? QUIET : WALK;
  const mx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  const my = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  player.x = Math.max(8, Math.min(W - 8, player.x + mx * speed * dt));
  player.y = Math.max(8, Math.min(H - 8, player.y + my * speed * dt));
  if (mx) player.facing = mx;
  if (mx || my) {
    const loud = (keys.ShiftLeft ? 12 : 55) * floorNoise(player.x) * dt;
    for (const g of guards) hear(g, player.x, player.y, loud);
  }
  for (const g of guards) {
    think(g, dt);
    if (g.mood === 'chasing' && Math.hypot(g.x - player.x, g.y - player.y) < 20) { message = 'Caught!'; player.x = 30; player.y = 270; }
  }
  if (player.x > W - 30) message = 'You got in!';
}

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space' && !e.repeat) {
    const x = player.x + player.facing * THROW_RANGE;
    for (const g of guards) hear(g, x, player.y, THROW_NOISE);
  }
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });

function draw() {
  ctx.fillStyle = '#20242c';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#e05555';
  for (const g of guards) ctx.fillRect(g.x - 10, g.y - 10, 20, 20);
  ctx.fillStyle = '#6fc3ff';
  ctx.fillRect(player.x - 8, player.y - 8, 16, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(message, 20, 24);
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
