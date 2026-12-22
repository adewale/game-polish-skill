// Daily reward screen. The number counts up, then CLAIM adds the coins to the wallet
// and moves on to the next day.
const REWARDS = [50, 60, 75];
const COUNT_S = 2;        // how long the number takes to count up
const CLAIM_DELAY = 500;  // ms between the click and the coins arriving
const BUTTON = { x: 300, y: 380, w: 200, h: 64 };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new AudioContext();

let day = 0;
let wallet = 0;
let shown = 0;
let phase = 'counting'; // counting -> ready
let last = 0;

function beep(freq) {
  const osc = audio.createOscillator();
  osc.frequency.value = freq;
  osc.connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + 0.1);
}

function update(dt) {
  if (phase !== 'counting') return;
  shown += (REWARDS[day] / COUNT_S) * dt;
  if (Math.round(shown) === REWARDS[day]) {
    shown = REWARDS[day];
    phase = 'ready';
  }
}

function collect() {
  wallet += REWARDS[day];
  day = (day + 1) % REWARDS.length;
  shown = 0;
  phase = 'counting';
}

canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const inside = x > BUTTON.x && x < BUTTON.x + BUTTON.w && y > BUTTON.y && y < BUTTON.y + BUTTON.h;
  if (!inside || phase !== 'ready') return;
  beep(660);
  setTimeout(collect, CLAIM_DELAY);
});

function draw() {
  ctx.fillStyle = '#1b1430';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.font = '20px sans-serif';
  ctx.fillText(`Wallet: ${wallet}`, 400, 60);
  ctx.fillText(`Day ${day + 1} reward`, 400, 200);
  ctx.font = '64px sans-serif';
  ctx.fillText(String(Math.round(shown)), 400, 290);
  if (phase === 'ready') {
    ctx.fillStyle = '#ffd65c';
    ctx.fillRect(BUTTON.x, BUTTON.y, BUTTON.w, BUTTON.h);
    ctx.fillStyle = '#1b1430';
    ctx.font = '24px sans-serif';
    ctx.fillText('CLAIM', 400, 420);
  }
}

function frame(now) {
  const dt = (now - last) / 1000;
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
