// Turret dodge. Survive as long as you can. Arrow keys move.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 640, H = 480;
const PLAYER_SPEED = 200;      // px/s
const BULLET_SPEED = 420;      // px/s
const FIRE_MIN_S = 0.8, FIRE_MAX_S = 2.2;

const keys = {};
addEventListener('keydown', (e) => { keys[e.code] = true; });
addEventListener('keyup', (e) => { keys[e.code] = false; });

let player, bullets, turrets, time;
function reset() {
  player = { x: W / 2, y: H / 2, r: 8 };
  bullets = [];
  time = 0;
  turrets = [
    { x: 20, y: 20 }, { x: W - 20, y: 20 }, { x: 20, y: H - 20 }, { x: W - 20, y: H - 20 },
  ].map((t) => ({ ...t, next: FIRE_MIN_S + Math.random() * (FIRE_MAX_S - FIRE_MIN_S) }));
}
reset();

function update(dt) {
  time += dt;
  const dx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  const dy = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0);
  player.x = Math.max(0, Math.min(W, player.x + dx * PLAYER_SPEED * dt));
  player.y = Math.max(0, Math.min(H, player.y + dy * PLAYER_SPEED * dt));

  for (const t of turrets) {
    t.next -= dt;
    if (t.next <= 0) {
      const a = Math.atan2(player.y - t.y, player.x - t.x);
      bullets.push({ x: t.x, y: t.y, vx: Math.cos(a) * BULLET_SPEED, vy: Math.sin(a) * BULLET_SPEED });
      t.next = FIRE_MIN_S + Math.random() * (FIRE_MAX_S - FIRE_MIN_S);
    }
  }
  for (const b of bullets) { b.x += b.vx * dt; b.y += b.vy * dt; }
  bullets = bullets.filter((b) => b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10);

  for (const b of bullets) {
    if (Math.hypot(b.x - player.x, b.y - player.y) < player.r + 2) {
      best = Math.max(best, time);
      reset();
      return;
    }
  }
}
let best = 0;

function draw() {
  ctx.fillStyle = '#111'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#555';
  for (const t of turrets) ctx.fillRect(t.x - 10, t.y - 10, 20, 20);
  ctx.fillStyle = '#ddd';
  for (const b of bullets) ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
  ctx.fillStyle = '#4cf';
  ctx.beginPath(); ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '14px monospace';
  ctx.fillText(`time ${time.toFixed(1)}  best ${best.toFixed(1)}`, 10, H - 10);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
