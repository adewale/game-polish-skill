// Terminal client. Run with: node client.js   (a/d or arrows to move, space to shoot, q to quit)
import { connect } from './net.js';
import { buildFrame } from './render.js';

let state = null;
const conn = connect((msg) => {
  if (msg.type === 'sync') state = msg.state; // msg.events is ignored for now
});

if (process.stdin.isTTY) process.stdin.setRawMode(true);
process.stdin.on('data', (buf) => {
  const key = buf.toString();
  if (key === 'q' || key === '\u0003') quit();
  if (key === 'a' || key === '\u001b[D') conn.send({ left: true });
  if (key === 'd' || key === '\u001b[C') conn.send({ right: true });
  if (key === ' ') conn.send({ shoot: true });
});

process.stdout.write('\u001b[?1049h\u001b[?25l'); // alternate screen, hide cursor
const timer = setInterval(() => {
  if (!state) return;
  process.stdout.write('\u001b[H' + buildFrame(state).join('\n'));
}, 1000 / 30);

function quit() {
  clearInterval(timer);
  conn.close();
  process.stdout.write('\u001b[?25h\u001b[?1049l');
  process.exit(0);
}
