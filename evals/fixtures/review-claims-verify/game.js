// Pocket hopper. Canvas 640x360. Arrow keys run, Z jumps. One screen, collect gems.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new AudioContext();

const GRAVITY = 1800;          // px/s^2
const JUMP_SPEED = 620;        // px/s
const RUN_SPEED = 220;         // px/s
const EARLY_PRESS_GRACE_S = 0.12; // a jump pressed this long before touchdown still fires on landing

const keys = {};
let lastJumpPressAt = -Infinity;
addEventListener('keydown', (e) => {
  if (e.code === 'KeyZ' && !keys.KeyZ) lastJumpPressAt = clock;
  keys[e.code] = true;
});
addEventListener('keyup', (e) => (keys[e.code] = false));

function pressedRecently(now) {
  return now - lastJumpPressAt <= EARLY_PRESS_GRACE_S;
}

// Every hit sound goes through here.
function playHit(baseFreq, volume) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, audio.currentTime);
  osc.detune.setValueAtTime((Math.random() * 2 - 1) * 60, audio.currentTime); // ±60 cents
  gain.gain.setValueAtTime(volume, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.12);
}

const player = { x: 100, y: 300, vx: 0, vy: 0, onGround: true, airTime: 0 };
const floorY = 300;
let clock = 0;
let flash = 0;
const gems = [{ x: 300, y: 220 }, { x: 480, y: 180 }];

function update(dt) {
  clock += dt;
  player.vx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  player.x += player.vx * RUN_SPEED * dt;

  if (player.onGround && pressedRecently(clock)) {
    player.vy = -JUMP_SPEED;
    player.onGround = false;
    lastJumpPressAt = -Infinity;
    playHit(520, 0.2);
  }

  if (!player.onGround) {
    player.airTime += dt;
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y >= floorY) {
      player.y = floorY;
      player.vy = 0;
      player.onGround = true;
      // Landing feedback
      flash = 0.15;
      playHit(180, 0.35);
      player.airTime = 0;
    }
  }

  for (const g of gems) {
    if (!g.got && Math.abs(g.x - player.x) < 16 && Math.abs(g.y - player.y) < 40) {
      g.got = true;
      playHit(900, 0.25);
    }
  }
  if (flash > 0) flash -= dt;
}

function draw() {
  ctx.fillStyle = '#123';
  ctx.fillRect(0, 0, 640, 360);
  if (flash > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillRect(0, 0, 640, 360);
  }
  ctx.fillStyle = '#7cf';
  ctx.fillRect(player.x - 8, player.y - 24, 16, 24);
  ctx.fillStyle = '#fd4';
  for (const g of gems) if (!g.got) ctx.fillRect(g.x - 5, g.y - 5, 10, 10);
}

let last = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0);
  last = t;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
