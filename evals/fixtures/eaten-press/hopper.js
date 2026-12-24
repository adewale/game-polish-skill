// Hopper. Arrows run, Space jumps, P pauses. Reach the flag.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const RUN = 220, JUMP = 520, GRAVITY = 1500, GROUND = 380;
const pits = [{ x: 420, w: 110 }, { x: 760, w: 130 }];
const FLAG = 1100;
const player = { x: 60, y: GROUND, vx: 0, vy: 0, w: 24, h: 32, grounded: true };
const held = {};
let checkpoint = 60, deaths = 0, paused = false, won = false, last = 0;

function respawn() {
  deaths++;
  player.x = checkpoint;
  player.y = GROUND;
  player.vx = player.vy = 0;
  player.grounded = true;
}

document.addEventListener('keydown', (e) => {
  if (e.code === 'KeyP' && !e.repeat) paused = !paused;
  if (e.code === 'Space' && !e.repeat && !paused && player.grounded) {
    player.vy = -JUMP;
    player.grounded = false;
  }
  held[e.code] = true;
});
document.addEventListener('keyup', (e) => { held[e.code] = false; });

function overPit(x) {
  return pits.some((p) => x > p.x && x < p.x + p.w);
}

function update(dt) {
  player.vx = ((held.ArrowRight ? 1 : 0) - (held.ArrowLeft ? 1 : 0)) * RUN;
  player.x = Math.max(12, player.x + player.vx * dt);
  if (player.grounded && overPit(player.x)) player.grounded = false;
  if (!player.grounded) {
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y >= GROUND && player.y < GROUND + 20 && player.vy > 0 && !overPit(player.x)) {
      player.y = GROUND;
      player.vy = 0;
      player.grounded = true;
      if (player.x > 600) checkpoint = 600;
    }
    if (player.y > GROUND + 120) respawn();
  }
  if (player.x > FLAG) won = true;
}

function draw() {
  const cam = Math.max(0, player.x - 300);
  ctx.fillStyle = '#9fd0e8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#4a6b3a';
  ctx.fillRect(0, GROUND, canvas.width, 200);
  ctx.fillStyle = '#22303a';
  for (const p of pits) ctx.fillRect(p.x - cam, GROUND, p.w, 200);
  ctx.fillStyle = '#d8433a';
  ctx.fillRect(FLAG - cam, GROUND - 60, 6, 60);
  ctx.fillStyle = '#222222';
  ctx.fillRect(player.x - cam - player.w / 2, player.y - player.h, player.w, player.h);
  ctx.fillText(`Falls: ${deaths}`, 20, 30);
  if (paused) ctx.fillText('Paused', 370, 200);
  if (won) ctx.fillText('You made it', 360, 160);
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!paused && !won) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
