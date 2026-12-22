// Boss fight. Z slash, X heavy blow, C parry.
const PLAYER_HP = 100, BOSS_HP = 600;
const SLASH = { damage: 12, cooldown: 0.25 };
const HEAVY = { damage: 34, cooldown: 1.1 };
const PARRY = { window: 0.3, cooldown: 0.8, bonus: 20 };
const BOSS = { damage: 9, every: 2.4 };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new AudioContext();
let playerHp, bossHp, ready, parryUntil, nextSwing, t, result;
let last = 0;

function reset() {
  playerHp = PLAYER_HP; bossHp = BOSS_HP;
  ready = { slash: 0, heavy: 0, parry: 0 };
  parryUntil = -1; nextSwing = BOSS.every; t = 0; result = '';
}

function beep(freq) {
  const osc = audio.createOscillator();
  osc.frequency.value = freq;
  osc.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.06);
}

function hitBoss(damage) {
  bossHp = Math.max(0, bossHp - damage);
  beep(220);
  if (bossHp === 0) result = 'You win';
}

document.addEventListener('keydown', (e) => {
  if (result) { if (e.code === 'Enter') reset(); return; }
  if (e.code === 'KeyZ' && t >= ready.slash) { ready.slash = t + SLASH.cooldown; hitBoss(SLASH.damage); }
  if (e.code === 'KeyX' && t >= ready.heavy) { ready.heavy = t + HEAVY.cooldown; hitBoss(HEAVY.damage); }
  if (e.code === 'KeyC' && t >= ready.parry) { ready.parry = t + PARRY.cooldown; parryUntil = t + PARRY.window; }
});

function update(dt) {
  if (result) return;
  t += dt;
  if (t >= nextSwing) {
    nextSwing += BOSS.every;
    if (t <= parryUntil) hitBoss(PARRY.bonus);
    else {
      playerHp = Math.max(0, playerHp - BOSS.damage);
      beep(110);
      if (playerHp === 0) result = 'You lose';
    }
  }
}

function draw() {
  ctx.fillStyle = '#181018';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#b03a4a';
  ctx.fillRect(520, 180, 120, 160);
  ctx.fillStyle = '#6fc3ff';
  ctx.fillRect(200, 260, 40, 80);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(200, 30, 400 * (bossHp / BOSS_HP), 12);
  ctx.fillRect(40, 440, 200 * (playerHp / PLAYER_HP), 12);
  if (result) ctx.fillText(`${result}. Enter to fight again`, 330, 120);
}

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
