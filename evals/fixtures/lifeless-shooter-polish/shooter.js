// Little arcade space shooter. Canvas 800x600. Arrow keys move, Space shoots.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const audio = new AudioContext();

const keys = {};
addEventListener('keydown', (e) => (keys[e.code] = true));
addEventListener('keyup', (e) => (keys[e.code] = false));

const ship = { x: 400, y: 550, cooldown: 0 };
let bullets = [];
let enemies = [];
let score = 0;

for (let r = 0; r < 4; r++)
  for (let c = 0; c < 10; c++) enemies.push({ x: 120 + c * 56, y: 80 + r * 44, alive: true });

function beep(freq) {
  const o = audio.createOscillator();
  const g = audio.createGain();
  o.frequency.value = freq;
  g.gain.value = 0.1;
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + 0.08);
}

let dir = 1;
function update(dt) {
  if (keys.ArrowLeft) ship.x -= 300 * dt;
  if (keys.ArrowRight) ship.x += 300 * dt;
  ship.cooldown -= dt;
  if (keys.Space && ship.cooldown <= 0) {
    bullets.push({ x: ship.x, y: ship.y - 20 });
    ship.cooldown = 0.35;
    beep(880);
  }
  bullets = bullets.map((b) => ({ x: b.x, y: b.y - 500 * dt })).filter((b) => b.y > 0);

  let edge = false;
  for (const e of enemies) {
    if (!e.alive) continue;
    e.x += 40 * dir * dt;
    if (e.x < 20 || e.x > 780) edge = true;
  }
  if (edge) { dir *= -1; for (const e of enemies) e.y += 16; }

  for (const b of bullets) {
    for (const e of enemies) {
      if (e.alive && Math.abs(b.x - e.x) < 18 && Math.abs(b.y - e.y) < 14) {
        e.alive = false;
        b.y = -100;
        score += 10;
        beep(220);
      }
    }
  }
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 800, 600);
  ctx.fillStyle = '#0f0';
  ctx.fillRect(ship.x - 15, ship.y - 8, 30, 16);
  ctx.fillStyle = '#fff';
  for (const b of bullets) ctx.fillRect(b.x - 1, b.y - 6, 2, 12);
  ctx.fillStyle = '#f0f';
  for (const e of enemies) if (e.alive) ctx.fillRect(e.x - 14, e.y - 10, 28, 20);
  ctx.fillStyle = '#fff';
  ctx.font = '16px monospace';
  ctx.fillText('SCORE ' + score, 10, 20);
}

let last = performance.now();
function frame(t) {
  const dt = Math.min((t - last) / 1000, 0.05);
  last = t;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
