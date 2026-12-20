// Carpet cleaning game. Drag the mouse over the carpet to scrub dirt away.
// Clean every patch to finish the room; the next room loads straight after.
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = 800, H = 600;
const audio = new AudioContext();

const TILE = 20;            // dirt grid cell size in px
const BRUSH_RADIUS = 24;    // px
const SCRUB_RATE = 1.5;     // dirt removed per second while the brush is over a cell
const ROOMS = [
  { name: 'Hallway', dirt: 0.6 },
  { name: 'Living room', dirt: 0.8 },
  { name: 'Kitchen', dirt: 1.0 },
];

let room = 0, cells = [], mouse = { x: 0, y: 0, down: false };

function loadRoom(i) {
  cells = [];
  for (let y = 0; y < H; y += TILE) for (let x = 0; x < W; x += TILE) {
    if (Math.random() < ROOMS[i].dirt) cells.push({ x, y, dirt: 1 });
  }
}
loadRoom(0);

canvas.addEventListener('mousedown', () => { mouse.down = true; audio.resume(); });
addEventListener('mouseup', () => { mouse.down = false; });
canvas.addEventListener('mousemove', (e) => { mouse.x = e.offsetX; mouse.y = e.offsetY; });

function tick() {
  const osc = audio.createOscillator(); const g = audio.createGain();
  osc.frequency.value = 660; g.gain.value = 0.1;
  osc.connect(g).connect(audio.destination); osc.start(); osc.stop(audio.currentTime + 0.05);
}

function update(dt) {
  if (mouse.down) {
    for (const c of cells) {
      if (c.dirt > 0 && Math.hypot(c.x + TILE / 2 - mouse.x, c.y + TILE / 2 - mouse.y) < BRUSH_RADIUS) {
        c.dirt = Math.max(0, c.dirt - SCRUB_RATE * dt);
        if (c.dirt === 0) tick();
      }
    }
  }
  if (cells.every((c) => c.dirt === 0)) {
    room = (room + 1) % ROOMS.length;
    loadRoom(room);
  }
}

function draw() {
  ctx.fillStyle = '#8a5a44'; ctx.fillRect(0, 0, W, H);          // carpet
  for (const c of cells) {
    if (c.dirt > 0) { ctx.fillStyle = '#4a3a2a'; ctx.fillRect(c.x, c.y, TILE, TILE); }
  }
  const clean = cells.filter((c) => c.dirt === 0).length / cells.length;
  ctx.fillStyle = '#fff'; ctx.font = '16px sans-serif';
  ctx.fillText(`${ROOMS[room].name}: ${(clean * 100).toFixed(0)}% clean`, 10, 20);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  update(dt); draw(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
