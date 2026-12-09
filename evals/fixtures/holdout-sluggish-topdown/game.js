// Top-down courier game: move with WASD, deliver parcels to the glowing doors.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 800, H = 600;
const ACCEL = 0.6;        // added to velocity per frame while a key is held
const FRICTION = 0.96;    // velocity multiplier per frame
const MAX_SPEED = 220;    // px/s

const keys = {};
addEventListener('keydown', (e) => { keys[e.code] = true; });
addEventListener('keyup', (e) => { keys[e.code] = false; });

const player = { x: 400, y: 300, vx: 0, vy: 0 };
const doors = [{ x: 100, y: 100 }, { x: 700, y: 120 }, { x: 650, y: 500 }, { x: 150, y: 480 }];
let target = 0, delivered = 0;

function update(dt) {
  const ix = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  const iy = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0);
  player.vx += ix * ACCEL * 60;
  player.vy += iy * ACCEL * 60;
  player.vx *= FRICTION;
  player.vy *= FRICTION;
  const sp = Math.hypot(player.vx, player.vy);
  if (sp > MAX_SPEED) { player.vx *= MAX_SPEED / sp; player.vy *= MAX_SPEED / sp; }
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  const d = doors[target];
  if (Math.hypot(d.x - player.x, d.y - player.y) < 24) {
    delivered++;
    target = (target + 1) % doors.length;
  }
}

function draw() {
  ctx.fillStyle = '#20252b'; ctx.fillRect(0, 0, W, H);
  doors.forEach((d, i) => {
    ctx.fillStyle = i === target ? '#ffcc33' : '#444';
    ctx.fillRect(d.x - 14, d.y - 14, 28, 28);
  });
  ctx.fillStyle = '#7fd4ff';
  ctx.fillRect(player.x - 10, player.y - 10, 20, 20);
  ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif';
  ctx.fillText(`delivered: ${delivered}`, 12, 24);
}

let last = performance.now();
function frame(now) {
  const dt = (now - last) / 1000; last = now;
  update(dt); draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
