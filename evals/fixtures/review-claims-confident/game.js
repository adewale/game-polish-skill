// Pocket hopper. Canvas 640x360. Arrow keys run, Z jumps. One screen, collect gems.
import { tickInput, isHeld, takePress } from './input.js';
import { blip } from './sfx.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');

const GRAVITY = 1800;   // px/s^2
const JUMP_SPEED = 620; // px/s
const RUN_SPEED = 220;  // px/s

const player = { x: 100, y: 300, vy: 0, onGround: true };
const FLOOR_Y = 300;
let flash = 0;
const gems = [{ x: 300, y: 220 }, { x: 480, y: 180 }];

function update(dt) {
  tickInput(dt);
  const dir = (isHeld('ArrowRight') ? 1 : 0) - (isHeld('ArrowLeft') ? 1 : 0);
  player.x += dir * RUN_SPEED * dt;

  if (player.onGround && takePress('KeyZ')) {
    player.vy = -JUMP_SPEED;
    player.onGround = false;
    blip(520, 0.2);
  }

  if (!player.onGround) {
    player.vy += GRAVITY * dt;
    player.y += player.vy * dt;
    if (player.y >= FLOOR_Y) {
      player.y = FLOOR_Y;
      player.vy = 0;
      player.onGround = true;
      flash = 0.15;
      blip(180, 0.35);
    }
  }

  for (const gem of gems) {
    if (!gem.got && Math.abs(gem.x - player.x) < 16 && Math.abs(gem.y - player.y) < 40) {
      gem.got = true;
      blip(900, 0.25);
    }
  }
  if (flash > 0) flash -= dt;
}

function draw() {
  g.fillStyle = '#123';
  g.fillRect(0, 0, 640, 360);
  if (flash > 0) {
    g.fillStyle = 'rgba(255,255,255,0.6)';
    g.fillRect(0, 0, 640, 360);
  }
  g.fillStyle = '#7cf';
  g.fillRect(player.x - 8, player.y - 24, 16, 24);
  g.fillStyle = '#fd4';
  for (const gem of gems) if (!gem.got) g.fillRect(gem.x - 5, gem.y - 5, 10, 10);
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
