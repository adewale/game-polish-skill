#!/usr/bin/env node
// Play one encounter many times with a player who sees late, and report how often they are
// caught, by what, and whether slower reactions are the reason.
//
//   node encounter.mjs adapter.mjs [--runs 100]
//
// You write the adapter: how to start the encounter, what is on screen, and what a sensible
// player does about it. For a single-file canvas game:
//
//   import { loadGame } from '<skill>/scripts/headless-game.mjs';
//   export default {
//     seconds: 30,
//     start(seed, random) {            // a fresh attempt; use `random` to vary where and when it begins
//       const g = loadGame('game.js', { seed });
//       g.get(`player.x = ${100 + 40 * random()}, 0`);
//       return g;
//     },
//     see: (g) => g.get('({ shots: shots.map((s) => ({ x: s.x, y: s.y, vx: s.vx })) })'),
//     self: (g) => g.get('({ x: player.x, y: player.y })'),   // optional: known without delay
//     decide(seen, self, { age, memory, random }) {           // -> the keys held now
//       return seen.shots.some((s) => Math.abs(s.y - self.y) < 20) ? ['ArrowUp'] : ['ArrowRight'];
//     },
//     outcome: (g) => (g.get('dead') ? { caught: 'turret shot' } : g.get('won') ? 'through' : null),
//   };
//
// For a game built from modules, return your own world from start() and add
// step(world, heldKeys, dt), which advances it by one tick.
//
// Rules for an honest result:
//   - see() returns ONLY what is drawn or heard. A timer, a mood or a target the player can't
//     perceive must stay out; to learn what a new cue would be worth, add it and run again.
//   - The player sees the world as it was `age` seconds ago. People follow steady movement, so
//     decide() may extrapolate (x + vx * age). They can't foresee something that wasn't there yet.
//   - `delayMs` is how late they see. `thinkMs` is how often they change their mind. Changing
//     only the second does not model a reaction: each new plan would still use the present.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// Laboratory simple reactions are typically 200-350 ms, and choosing between responses adds
// 100-300 ms. Rough stand-ins, not a model of your audience.
export const PLAYERS = [
  { name: 'no delay', delayMs: 0, sdMs: 0, thinkMs: 0 },
  { name: 'quick', delayMs: 200, sdMs: 30, thinkMs: 50 },
  { name: 'typical', delayMs: 300, sdMs: 50, thinkMs: 100 },
  { name: 'slow', delayMs: 450, sdMs: 80, thinkMs: 100 },
];

function mulberry32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Default step for a loadGame() world: turn the set of held keys into keydown and keyup events.
function pressAndFrame(game, held, dt, down) {
  for (const k of [...down]) if (!held.includes(k)) { game.key('keyup', k); down.delete(k); }
  for (const k of held) if (!down.has(k)) { game.key('keydown', k); down.add(k); }
  game.frame(dt);
}

/** One attempt. Returns { result: 'caught' | 'through' | 'timeout' | 'crashed', cause, seconds }. */
export function playOnce(adapter, player, seed, { dt = 1 / 60 } = {}) {
  const world = adapter.start(seed, mulberry32(seed));
  const random = mulberry32(seed ^ 0x9e3779b9); // the player's own chance, apart from the game's
  const down = new Set(), memory = {}, past = [];
  let held = [], nextThink = 0, seenAt = 0;
  const frames = Math.round((adapter.seconds ?? 30) / dt);
  const keep = Math.ceil((player.delayMs + 6 * player.sdMs) / 1000 / dt) + 2;
  for (let i = 0; i < frames; i++) {
    const t = i * dt;
    past[i] = structuredClone(adapter.see(world));
    delete past[i - keep];
    if (t + 1e-9 >= nextThink) {
      const u = Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
      const delay = Math.max(0, player.delayMs + player.sdMs * Math.max(-3, Math.min(3, u))) / 1000;
      seenAt = Math.max(seenAt, i - Math.round(delay / dt), i - keep + 1); // never un-see something
      held = adapter.decide(past[seenAt], adapter.self?.(world), { age: (i - seenAt) * dt, t, memory, random }) ?? [];
      nextThink = t + player.thinkMs / 1000;
    }
    try {
      if (adapter.step) adapter.step(world, held, dt); else pressAndFrame(world, held, dt, down);
    } catch (err) {
      return { result: 'crashed', cause: err.message, seconds: t };
    }
    const end = adapter.outcome(world);
    if (end) return { result: end.caught ? 'caught' : 'through', cause: end.caught ?? null, seconds: t + dt };
  }
  return { result: 'timeout', cause: null, seconds: frames * dt };
}

/** 95% Wilson interval for k out of n, so a handful of runs can't pass for a finding. */
export function interval(k, n) {
  const z = 1.96, p = k / n, d = 1 + (z * z) / n;
  const mid = (p + (z * z) / (2 * n)) / d, half = (z / d) * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, mid - half), Math.min(1, mid + half)];
}

/** Every kind of player plays the same seeds, so a difference between rows is the player's. */
export function playMany(adapter, { runs = 100, players = PLAYERS, dt } = {}) {
  return players.map((player) => {
    const row = { player: player.name, runs, caught: 0, through: 0, timeout: 0, crashed: 0, causes: {}, crashes: {}, times: [] };
    for (let seed = 1; seed <= runs; seed++) {
      const r = playOnce(adapter, player, seed, { dt });
      row[r.result]++;
      if (r.result === 'caught') { row.causes[r.cause] = (row.causes[r.cause] ?? 0) + 1; row.times.push(r.seconds); }
      if (r.result === 'crashed') row.crashes[r.cause] = (row.crashes[r.cause] ?? 0) + 1;
    }
    row.interval = interval(row.caught, runs);
    row.medianCaughtAt = row.times.sort((a, b) => a - b)[row.times.length >> 1] ?? null;
    return row;
  });
}

/** What the first and last rows say about reactions, in words. */
export function reading(rows) {
  const first = rows[0], last = rows.at(-1);
  if (rows.some((r) => r.crashed)) {
    const rest = rows.map((r) => ({ ...r, crashed: 0 })), all = rows.every((r) => r.crashed === r.runs);
    return `The game threw an error in some runs. Fix that first; those runs are not counted as caught.${all ? '' : ` ${reading(rest)}`}`;
  }
  if (rows.every((r) => r.timeout > r.runs / 2)) return 'Most runs ran out of time. The policy may be stuck, or `seconds` too short: watch one run before you trust this.';
  if (first.interval[0] > 0.2) return 'Even a player with no delay is often caught, so reaction time is not the main reason. Either the policy is poor, the danger is not on screen, or there is no safe place to go. Watch one run to see which.';
  if (last.interval[0] > first.interval[1]) return 'Slower players are caught clearly more often: the time between the cue and the danger is part of the difficulty.';
  return 'Delay makes no clear difference at this number of runs.';
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--runs');
  const runs = at >= 0 ? Number(args.splice(at, 2)[1]) : 100;
  if (!args[0] || !(runs > 0)) { console.error('usage: node encounter.mjs adapter.mjs [--runs 100]'); process.exit(2); }
  const adapter = (await import(pathToFileURL(path.resolve(args[0])).href)).default;
  const pct = (x) => `${Math.round(100 * x)}%`;
  const list = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ×${n}`).join(', ');
  const rows = playMany(adapter, { runs, players: adapter.players });
  console.log(`${runs} runs for each player, same seeds`);
  for (const r of rows) {
    console.log(`  ${r.player.padEnd(9)} caught ${pct(r.caught / runs)} (95% ${pct(r.interval[0])}-${pct(r.interval[1])}), through ${pct(r.through / runs)}${r.timeout ? `, out of time ${pct(r.timeout / runs)}` : ''}${r.crashed ? `, crashed ${pct(r.crashed / runs)}: ${list(r.crashes)}` : ''}`);
    if (r.caught) console.log(`            by ${list(r.causes)}; median ${r.medianCaughtAt.toFixed(1)} s in`);
  }
  console.log(reading(rows));
  console.log('Simulated players follow your policy, so compare rows or versions and ignore the headline rate. They show whether there is time to react, not whether people will notice, understand or enjoy it.');
}
