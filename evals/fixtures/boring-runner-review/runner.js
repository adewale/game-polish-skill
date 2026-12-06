// Endless runner, canvas 960x300. Space to jump. Score = seconds survived.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const SPEED = 320;            // px/s, constant for the whole run
const GRAVITY = 2200;
const JUMP_V = 820;
const SPAWN_EVERY = 1.4;      // seconds, constant

const player = { x: 120, y: 240, vy: 0, onGround: true };
let obstacles = [];
let spawnTimer = 0;
let time = 0;
let best = Number(localStorage.getItem('best') || 0);
let dead = false;

addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return;
  if (dead) return restart();
  if (player.onGround) { player.vy = -JUMP_V; player.onGround = false; }
});

function restart() {
  obstacles = []; spawnTimer = 0; time = 0; dead = false;
  Object.assign(player, { y: 240, vy: 0, onGround: true });
}

function update(dt) {
  if (dead) return;
  time += dt;
  player.vy += GRAVITY * dt;
  player.y += player.vy * dt;
  if (player.y >= 240) { player.y = 240; player.vy = 0; player.onGround = true; }

  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    obstacles.push({ x: 980, w: 24, h: 40 });   // the only obstacle type
    spawnTimer = SPAWN_EVERY;
  }
  for (const o of obstacles) o.x -= SPEED * dt;
  obstacles = obstacles.filter((o) => o.x > -40);

  for (const o of obstacles) {
    if (player.x + 24 > o.x && player.x < o.x + o.w && player.y + 30 > 280 - o.h) {
      dead = true;
      best = Math.max(best, Math.floor(time));
      localStorage.setItem('best', best);
    }
  }
}

function draw() {
  ctx.fillStyle = '#87ceeb'; ctx.fillRect(0, 0, 960, 300);
  ctx.fillStyle = '#3a5'; ctx.fillRect(0, 270, 960, 30);
  ctx.fillStyle = '#222'; ctx.fillRect(player.x, player.y, 24, 30);
  ctx.fillStyle = '#a33';
  for (const o of obstacles) ctx.fillRect(o.x, 280 - o.h, o.w, o.h);
  ctx.fillStyle = '#000'; ctx.font = '18px sans-serif';
  ctx.fillText(`TIME ${Math.floor(time)}   BEST ${best}`, 16, 28);
  if (dead) ctx.fillText('GAME OVER - press Space', 380, 150);
}

let last = performance.now();
function frame(t) {
  const dt = Math.min((t - last) / 1000, 0.05); last = t;
  update(dt); draw(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
