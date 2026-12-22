// The Last Lamp: row down the river at night, light the lamps, relight the lighthouse.
// Hold ArrowRight to row, Space to light a lamp within reach.
const W = 960, H = 540;
const ROW = 180;             // px/s
const REACH_SECONDS = 40;    // then the river carries you on to the next reach
const REACHES = [
  { name: 'The Reeds', lamps: [900, 2600, 4300], event: { at: 24, what: 'herons' } },
  { name: 'The Drowned Village', lamps: [1200, 3000, 4800], event: { at: 52, what: 'church bells' } },
  { name: 'The Narrows', lamps: [1500, 3900], event: { at: 31, what: 'storm' } },
];
const EVENT_SECONDS = 9;     // each event builds, breaks and settles over this long
const LIGHTHOUSE_X = 2400, BEAM_SECONDS = 5; // the beam sweeps the bay and the waiting ships turn for home

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const audio = new AudioContext();
const keys = {};
let last = 0, scene = 'river', reach = 0, reachTime = 0, x = 0, speed = 0;
let lit = [], lampsLit = 0, beam = 0, ripple = 0;

function note(freq, seconds) {
  const osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.value = freq * (1 + (Math.random() - 0.5) * 0.03);
  gain.gain.setTargetAtTime(0, audio.currentTime, seconds / 3);
  osc.connect(gain).connect(audio.destination);
  osc.start();
}

function lightLamp() {
  const lamps = REACHES[reach].lamps;
  const i = lamps.findIndex((l, k) => Math.abs(l - x) < 90 && !lit.includes(k));
  if (i >= 0) { lit.push(i); lampsLit++; ripple = 1; note(520, 0.6); }
}

function nextReach() {
  reach++; reachTime = 0; x = 0; lit = [];
  if (reach === REACHES.length) scene = 'bay';
}

function update(dt) {
  ripple = Math.max(0, ripple - 2 * dt);
  if (scene === 'results') return;
  speed += ((keys.ArrowRight ? ROW : 0) - speed) * (1 - Math.exp(-6 * dt));
  x += speed * dt;
  if (scene === 'river') {
    reachTime += dt;
    const e = REACHES[reach].event;
    if (reachTime >= e.at && reachTime - dt < e.at) note(e.what === 'storm' ? 60 : 260, EVENT_SECONDS);
    if (reachTime > REACH_SECONDS) nextReach();
  } else if (x > LIGHTHOUSE_X) {
    speed = 0;
    beam = 0.01;
    note(130, BEAM_SECONDS);
    scene = 'results';
  }
}

function drawEvent(e) {
  const p = (reachTime - e.at) / EVENT_SECONDS;
  if (p < 0 || p > 1) return;
  const strength = Math.sin(Math.PI * p);
  ctx.globalAlpha = strength;
  ctx.fillStyle = { herons: '#e8eef2', 'church bells': '#d9a441', storm: '#9fb7ff' }[e.what];
  for (let i = 0; i < 24; i++) ctx.fillRect((i * 73 + 400 * p) % W, 60 + (i * 41) % 160, 14, 5);
  ctx.globalAlpha = 1;
}

function draw(dt) {
  ctx.fillStyle = '#0c1420';
  ctx.fillRect(0, 0, W, H);
  if (scene === 'river') {
    drawEvent(REACHES[reach].event);
    REACHES[reach].lamps.forEach((l, i) => {
      ctx.fillStyle = lit.includes(i) ? '#ffd27a' : '#3a4350';
      ctx.fillRect(l - x + 200, 300, 10, 60);
    });
  } else {
    if (beam > 0 && beam < 1) beam = Math.min(1, beam + dt / BEAM_SECONDS);
    ctx.fillStyle = beam > 0 ? '#fff3c4' : '#3a4350';
    ctx.fillRect(LIGHTHOUSE_X - x + 260, 160, 30, 200);
    ctx.save();
    ctx.translate(LIGHTHOUSE_X - x + 275, 160);
    ctx.rotate(-Math.PI * beam);
    if (beam > 0) ctx.fillRect(0, -6, 900, 12);
    ctx.restore();
    for (let i = 0; i < 5; i++) ctx.fillRect(500 + i * 80 + 120 * beam, 380, 40, 12); // ships
  }
  ctx.fillStyle = '#c98b5a';
  ctx.fillRect(180, 370 + 3 * ripple, 60, 16);
  if (scene === 'results') {
    ctx.fillStyle = '#101820';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('THE END', 440, 220);
    ctx.fillText('You lit all 8 lamps and brought the ships home.', 340, 260);
    ctx.fillText('Press R to play again', 410, 300);
  }
}

document.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (audio.state === 'suspended') audio.resume();
  if (e.code === 'Space' && !e.repeat && scene === 'river') lightLamp();
  if (e.code === 'KeyR' && scene === 'results') location.reload();
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  update(dt);
  draw(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
