// Browser client for a top-down multiplayer arena shooter.
// Server (authoritative) simulates at 60Hz and broadcasts a full snapshot at 20Hz:
//   { t: serverTimeMs, players: [{ id, x, y, angle, hp }], bullets: [...] }
import { draw } from './render.js';

const ws = new WebSocket(`wss://${location.host}/ws`);
let myId = null;
let state = { players: [], bullets: [] };
const held = { up: false, down: false, left: false, right: false };

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.type === 'welcome') myId = msg.id;
  if (msg.type === 'snapshot') {
    state = msg; // replace everything with latest snapshot
  }
};

function sendInput() {
  ws.send(JSON.stringify({ type: 'input', held }));
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyW') held.up = true;
  if (e.code === 'KeyS') held.down = true;
  if (e.code === 'KeyA') held.left = true;
  if (e.code === 'KeyD') held.right = true;
  sendInput();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyW') held.up = false;
  if (e.code === 'KeyS') held.down = false;
  if (e.code === 'KeyA') held.left = false;
  if (e.code === 'KeyD') held.right = false;
  sendInput();
});
window.addEventListener('mousedown', () => ws.send(JSON.stringify({ type: 'shoot' })));

function loop() {
  draw(state, myId); // draws every player at its snapshot x,y
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
