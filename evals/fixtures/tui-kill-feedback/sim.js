// AUTHORITATIVE SIMULATION (server code).
// Runs on the server at 30 Hz. After every tick each connected client receives the
// same { state, events }. Clients only ever send inputs. Replays and the anti-cheat
// check re-run this file from a seed, so it must stay deterministic.
export const W = 40;
export const H = 16;
export const TICK_HZ = 30;

export function createState(seed = 1) {
  const aliens = [];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 8; c++) aliens.push({ id: r * 8 + c, x: 3 + c * 4, y: 1 + r * 2, alive: true });
  return { tick: 0, rng: seed >>> 0, dir: 1, aliens, bullets: [], players: { p1: { x: 20, cooldown: 0 } }, score: 0, nextEventId: 1 };
}

// xorshift32. The generator state is part of the replicated game state.
function rand(state) {
  let x = state.rng;
  x ^= x << 13; x >>>= 0;
  x ^= x >>> 17;
  x ^= x << 5; x >>>= 0;
  state.rng = x;
  return x / 4294967296;
}

// inputs: { [playerId]: { left?, right?, shoot? } }. Returns the events of this tick.
export function step(state, inputs) {
  const events = [];
  state.tick++;

  for (const [id, input] of Object.entries(inputs)) {
    const p = state.players[id];
    if (!p) continue;
    if (input.left) p.x = Math.max(1, p.x - 1);
    if (input.right) p.x = Math.min(W - 2, p.x + 1);
    if (p.cooldown > 0) p.cooldown--;
    if (input.shoot && p.cooldown === 0) {
      state.bullets.push({ x: p.x, y: H - 3, owner: id });
      p.cooldown = 10;
      events.push({ id: state.nextEventId++, type: 'shot', owner: id, x: p.x, y: H - 3 });
    }
  }

  for (const b of state.bullets) b.y--;

  // The formation marches one cell every half second and drops at the edges.
  if (state.tick % 15 === 0) {
    const alive = state.aliens.filter((a) => a.alive);
    const hitEdge = alive.some((a) => a.x + state.dir < 0 || a.x + state.dir + 2 > W - 1);
    if (hitEdge) {
      state.dir *= -1;
      for (const a of alive) a.y++;
    } else {
      for (const a of alive) a.x += state.dir;
    }
  }

  for (const b of state.bullets) {
    for (const a of state.aliens) {
      if (a.alive && b.y === a.y && b.x >= a.x && b.x <= a.x + 2) {
        a.alive = false;
        b.y = -1;
        const bonus = rand(state) < 0.1; // one kill in ten is worth 50
        state.score += bonus ? 50 : 10;
        events.push({ id: state.nextEventId++, type: 'alien_killed', owner: b.owner, alienId: a.id, x: a.x, y: a.y, bonus });
        break;
      }
    }
  }
  state.bullets = state.bullets.filter((b) => b.y >= 0);
  return events;
}
