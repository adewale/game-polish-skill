// Tiny canvas platformer. Open index.html to play.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const GRAVITY = 1400;
const JUMP_VELOCITY = 620;
const MOVE_SPEED = 260;

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

const platforms = [
  { x: 0, y: 440, w: 960, h: 40 },
  { x: 220, y: 340, w: 160, h: 16 },
  { x: 460, y: 260, w: 160, h: 16 },
  { x: 700, y: 180, w: 160, h: 16 },
];

const player = { x: 60, y: 380, w: 24, h: 32, vx: 0, vy: 0, onGround: false };
const camera = { x: 0, y: 0 };

function update(dt) {
  // horizontal: instant speed
  player.vx = 0;
  if (keys.ArrowLeft) player.vx = -MOVE_SPEED;
  if (keys.ArrowRight) player.vx = MOVE_SPEED;

  // jump only on the exact frame we're grounded
  if (keys.Space && player.onGround) {
    player.vy = -JUMP_VELOCITY;
    player.onGround = false;
  }

  player.vy += GRAVITY * dt;
  player.x += player.vx * dt;
  player.y += player.vy * dt;

  player.onGround = false;
  for (const p of platforms) {
    if (player.x + player.w > p.x && player.x < p.x + p.w &&
        player.y + player.h > p.y && player.y + player.h < p.y + p.h + 20 && player.vy >= 0) {
      player.y = p.y - player.h;
      player.vy = 0;
      player.onGround = true;
    }
  }

  // camera follows player
  camera.x += (player.x - 400 - camera.x) * 0.1;
  camera.y += (player.y - 300 - camera.y) * 0.1;
}

function draw() {
  ctx.fillStyle = '#1b1d2a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.save();
  ctx.translate(-camera.x, -camera.y);
  ctx.fillStyle = '#5c6b8a';
  for (const p of platforms) ctx.fillRect(p.x, p.y, p.w, p.h);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(player.x, player.y, player.w, player.h);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
