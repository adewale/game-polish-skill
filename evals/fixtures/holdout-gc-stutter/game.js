// Asteroid-mining arcade game. Lots of sparks and debris.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 960, H = 540;

let sparks = [];
let rocks = [];
for (let i = 0; i < 40; i++) rocks.push({ x: Math.random() * W, y: Math.random() * H, r: 10 + Math.random() * 30, vx: Math.random() * 40 - 20, vy: Math.random() * 40 - 20 });
const ship = { x: W / 2, y: H / 2 };

function update(dt) {
  // Spawn sparks from every rock every frame for the shimmer effect
  for (const r of rocks) {
    for (let i = 0; i < 6; i++) {
      sparks.push({ pos: { x: r.x, y: r.y }, vel: { x: Math.random() * 120 - 60, y: Math.random() * 120 - 60 }, life: 0.6, color: `rgba(255,${180 + (Math.random() * 60) | 0},80,1)` });
    }
  }
  sparks = sparks
    .map((s) => ({ ...s, pos: { x: s.pos.x + s.vel.x * dt, y: s.pos.y + s.vel.y * dt }, life: s.life - dt }))
    .filter((s) => s.life > 0);

  rocks = rocks.map((r) => {
    const n = { ...r, x: r.x + r.vx * dt, y: r.y + r.vy * dt };
    if (n.x < 0 || n.x > W) n.vx = -n.vx;
    if (n.y < 0 || n.y > H) n.vy = -n.vy;
    return n;
  });
  const nearest = [...rocks].sort((a, b) => Math.hypot(a.x - ship.x, a.y - ship.y) - Math.hypot(b.x - ship.x, b.y - ship.y))[0];
  ship.target = nearest;
}

function draw() {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  for (const r of rocks) { ctx.fillStyle = '#887'; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.fill(); }
  for (const s of sparks) {
    ctx.fillStyle = s.color.replace(',1)', `,${(s.life / 0.6).toFixed(2)})`);
    ctx.fillRect(s.pos.x, s.pos.y, 2, 2);
  }
  ctx.fillStyle = '#6cf'; ctx.fillRect(ship.x - 8, ship.y - 8, 16, 16);
}

let last = performance.now(), frames = 0, fpsT = 0, fps = 60;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw();
  frames++; fpsT += dt;
  if (fpsT >= 1) { fps = frames / fpsT; frames = 0; fpsT = 0; }
  ctx.fillStyle = '#fff'; ctx.font = '14px monospace'; ctx.fillText(`FPS ${fps.toFixed(0)}`, 10, 20);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
