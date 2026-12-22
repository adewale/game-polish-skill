// Search every state a puzzle level can reach, and report whether it can be won,
// the shortest solution, and the dead ends: states the player can reach but can
// no longer win from (soft-locks).
//
//   node solve.mjs <adapter.mjs> [--max-states 500000] [--json]
//
// The adapter is a small module you write next to the game. Import the game's own
// rules when you can, because a re-typed copy of the rules can be wrong.
//
//   export const levels = [{ name: 'Level 1', start: { x: 1, y: 1, keys: 0 } }];
//   export const next = (state, level) => [['right', { ...state, x: state.x + 1 }]];  // every legal move
//   export const isWin = (state, level) => state.x === 9;
//   export const isLost = (state, level) => state.hp === 0;  // optional: a loss the game announces
//   export const key = (state) => `${state.x},${state.y}`;    // optional: defaults to JSON.stringify
//
// - `next` must return new states and never modify the one it was given.
// - Keep only what affects the rules in the state. Animation, score and timers make
//   the search endless.
// - For random events, list every outcome. "Winnable" then means "winnable with luck".
// - When the search hits --max-states, the result is "unknown", never "impossible".
//
// Exit code: 0 all winnable, 1 at least one level can't be won, 2 usage error,
// 3 none proved impossible but at least one is unknown. Dead ends don't change it.
//
// A solver says whether a level can be won. It says nothing about whether it is fun.

import path from 'node:path';
import { pathToFileURL } from 'node:url';

export function solveLevel({ start, next, isWin, isLost = () => false, key = JSON.stringify, maxStates = 500000 }, level) {
  // Breadth-first, so the first win found is a shortest solution.
  const nodes = [{ state: start, from: -1, move: null, depth: 0 }];
  const seen = new Map([[key(start), 0]]);
  const parents = [[]]; // reverse edges, used to find dead ends
  const wins = [];
  const lost = new Set();
  let capped = false;

  for (let i = 0; i < nodes.length; i++) {
    const { state, depth } = nodes[i];
    if (isWin(state, level)) { wins.push(i); continue; }
    if (isLost(state, level)) { lost.add(i); continue; }
    for (const [move, to] of next(state, level)) {
      const k = key(to);
      let j = seen.get(k);
      if (j === undefined) {
        if (nodes.length >= maxStates) { capped = true; continue; }
        j = nodes.length;
        seen.set(k, j);
        nodes.push({ state: to, from: i, move, depth: depth + 1 });
        parents.push([]);
      }
      parents[j].push(i);
    }
  }

  const route = (i) => { const moves = []; for (; nodes[i].from >= 0; i = nodes[i].from) moves.unshift(nodes[i].move); return moves; };
  const result = {
    status: wins.length ? 'winnable' : capped ? 'unknown' : 'impossible',
    states: nodes.length,
    capped,
    shortest: wins.length ? route(wins[0]) : null,
    deadEnds: null, // null: not known, because the search was capped or there is no win to compare with
  };
  if (!wins.length || capped) return result;

  const canWin = new Set(wins);
  const queue = [...wins];
  while (queue.length) for (const p of parents[queue.pop()]) if (!canWin.has(p)) { canWin.add(p); queue.push(p); }
  const stuck = nodes.map((_, i) => i).filter((i) => !canWin.has(i) && !lost.has(i));
  // Nodes are in breadth-first order, so the first stuck node is the quickest way in.
  result.deadEnds = { count: stuck.length, share: stuck.length / nodes.length, route: stuck.length ? route(stuck[0]) : null, example: stuck.length ? nodes[stuck[0]].state : null };
  return result;
}

export function solveAll(adapter, options = {}) {
  const { levels, next, isWin, isLost, key } = adapter;
  if (!Array.isArray(levels) || !levels.length || typeof next !== 'function' || typeof isWin !== 'function') {
    throw new TypeError('the adapter must export a non-empty `levels` array, and `next` and `isWin` functions');
  }
  return levels.map((level, i) => ({ name: level.name ?? `Level ${i + 1}`, ...solveLevel({ start: level.start, next, isWin, isLost, key, ...options }, level) }));
}

const brief = (moves) => (moves.length > 40 ? `${moves.slice(0, 40).join(' ')} … (${moves.length} moves)` : moves.join(' ') || '(at the start)');

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const args = process.argv.slice(2);
  const cap = args.indexOf('--max-states');
  const maxStates = cap >= 0 ? Number(args.splice(cap, 2)[1]) : 500000;
  const json = args.includes('--json');
  const file = args.find((a) => !a.startsWith('--'));
  if (!file || !(maxStates > 0)) {
    console.error('usage: node solve.mjs <adapter.mjs> [--max-states 500000] [--json]');
    process.exit(2);
  }
  const results = solveAll(await import(pathToFileURL(path.resolve(file)).href), { maxStates });
  if (json) console.log(JSON.stringify(results, null, 2));
  else for (const r of results) {
    console.log(`${r.name}: ${r.status}${r.shortest ? `, shortest solution ${r.shortest.length} moves` : ''} (${r.states} states${r.capped ? ', search capped' : ''})`);
    if (r.status === 'unknown') console.log('  not proved either way: raise --max-states or drop fields from the state');
    if (r.deadEnds?.count) {
      console.log(`  dead ends: ${r.deadEnds.count} states (${(100 * r.deadEnds.share).toFixed(1)}%) where the player can no longer win`);
      console.log(`  quickest way into one: ${brief(r.deadEnds.route)}`);
    }
  }
  process.exitCode = results.some((r) => r.status === 'impossible') ? 1 : results.some((r) => r.status === 'unknown') ? 3 : 0;
}
