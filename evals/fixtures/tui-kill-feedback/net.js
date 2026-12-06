// Stand-in for the WebSocket connection (server code).
// In production the simulation runs on the server and up to four clients share it.
// Here it runs in-process so the game can be played and tested offline.
import { createState, step, TICK_HZ } from './sim.js';

export function connect(onMessage, { seed = 1 } = {}) {
  const state = createState(seed);
  let pending = {};
  const timer = setInterval(() => {
    const events = step(state, { p1: pending });
    pending = {};
    onMessage(JSON.parse(JSON.stringify({ type: 'sync', state, events })));
  }, 1000 / TICK_HZ);
  return {
    send: (input) => { pending = { ...pending, ...input }; },
    close: () => clearInterval(timer),
  };
}
