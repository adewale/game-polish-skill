// Ice cave. Left and right to move. Last as long as you can.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const FLOOR = 420, SPEED = 240;
const ICICLE = { halfW: 5, h: 34, reach: 30, fall: 360 };
const BAT = { r: 12, speed: 130 };
const CHILL_LIMIT = 6;

const crystals = [{ x: 120, y: 90 }, { x: 390, y: 60 }, { x: 640, y: 120 }];
const keys = {};
let player, icicles, bats, chill, t, over, dropIn;
let last = 0;

function reset() {
  player = { x: 400, halfW: 10, h: 28 };
  icicles = [];
  bats = [{ x: 0, y: FLOOR - 14 }];
  chill = 0; t = 0; over = false; dropIn = 1;
}

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (over && e.code === 'Enter') reset();
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });

function update(dt) {
  t += dt;
  const dir = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  player.x = Math.min(780, Math.max(20, player.x + dir * SPEED * dt));

  // Staying close to a wall is cold.
  const nearWall = player.x < 180 || player.x > 620;
  chill = Math.max(0, chill + (nearWall ? dt : -dt * 0.5));
  if (chill > CHILL_LIMIT) over = true;

  dropIn -= dt;
  if (dropIn <= 0) {
    dropIn = Math.max(0.35, 1 - t * 0.01);
    icicles.push({ x: 20 + Math.random() * 760, y: 0 });
  }
  for (const i of icicles) {
    i.y += ICICLE.fall * dt;
    if (Math.abs(i.x - player.x) < ICICLE.reach && i.y + ICICLE.h > FLOOR - player.h && i.y < FLOOR) over = true;
  }
  icicles = icicles.filter((i) => i.y < FLOOR);

  for (const b of bats) {
    b.x += BAT.speed * dt;
    if (b.x > 860) b.x = -60;
    if (Math.abs(b.x - player.x) < BAT.r + player.halfW - 4 && t > 5) over = true;
  }
}

function draw() {
  ctx.fillStyle = '#1d2a3a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (const c of crystals) {
    const glow = 60 + 30 * Math.sin(t * 6 + c.x);
    ctx.fillStyle = '#ff5be0';
    ctx.beginPath();
    ctx.arc(c.x, c.y, glow, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(c.x - 8, c.y - 24, 16, 48);
  }
  ctx.fillStyle = '#2b3b4f';
  ctx.fillRect(0, FLOOR, canvas.width, 80);
  ctx.fillStyle = '#31445a';
  for (const i of icicles) {
    ctx.beginPath();
    ctx.moveTo(i.x - ICICLE.halfW, i.y);
    ctx.lineTo(i.x + ICICLE.halfW, i.y);
    ctx.lineTo(i.x, i.y + ICICLE.h);
    ctx.fill();
  }
  ctx.fillStyle = '#c9a24a';
  for (const b of bats) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, BAT.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e8f1f8';
  ctx.fillRect(player.x - player.halfW, FLOOR - player.h, player.halfW * 2, player.h);
  ctx.fillText(`${t.toFixed(1)} s`, 380, 30);
  if (over) ctx.fillText('Game over. Enter to try again', 320, 240);
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!over) update(dt);
  draw();
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
