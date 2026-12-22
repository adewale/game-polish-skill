// Tests for skills/game-polish/scripts/solve.mjs. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { solveAll, solveLevel } from '../skills/game-polish/scripts/solve.mjs';
import { loadGame } from '../skills/game-polish/scripts/headless-game.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TOOL = path.join(ROOT, 'skills/game-polish/scripts/solve.mjs');
const FIXTURES = path.join(ROOT, 'evals/fixtures');

// A graph given as { node: [neighbours] }, so expected answers can be worked out by hand.
const graph = (edges, win, lost = []) => ({
  start: 'a',
  next: (s) => (edges[s] ?? []).map((to) => [to, to]),
  isWin: (s) => s === win,
  isLost: (s) => lost.includes(s),
});

test('finds the shortest solution', () => {
  const r = solveLevel(graph({ a: ['b', 'c'], b: ['d'], c: ['w'], d: ['w'] }, 'w'));
  assert.equal(r.status, 'winnable');
  assert.deepEqual(r.shortest, ['c', 'w']);
  assert.equal(r.deadEnds.count, 0);
});

test('reports dead ends, including loops you can wander in forever, and the way in', () => {
  const r = solveLevel(graph({ a: ['b', 'w'], b: ['x'], x: ['y'], y: ['x'] }, 'w'));
  assert.equal(r.deadEnds.count, 3);
  assert.deepEqual(r.deadEnds.route, ['b']);
});

test('a loss the game announces is not a dead end, but the doomed state before it is', () => {
  const r = solveLevel(graph({ a: ['b', 'w', 'over'], b: ['over'] }, 'w', ['over']));
  assert.equal(r.deadEnds.count, 1);
  assert.equal(r.deadEnds.example, 'b');
});

test('impossible needs a finished search; a capped one is unknown', () => {
  assert.equal(solveLevel(graph({ a: ['b'], b: ['a'] }, 'w')).status, 'impossible');
  const endless = { start: 0, next: (n) => [['+', n + 1]], isWin: () => false, maxStates: 50 };
  const r = solveLevel(endless);
  assert.equal(r.status, 'unknown');
  assert.equal(r.states, 50);
  // A win found before the cap still counts, but dead ends are not claimed.
  const capped = solveLevel({ ...endless, isWin: (n) => n === 3, next: (n) => [['+', n + 1], ['-', n - 1]] });
  assert.equal(capped.status, 'winnable');
  assert.equal(capped.deadEnds, null);
});

test('rejects an adapter that is missing a part', () => {
  assert.throws(() => solveAll({ levels: [], next() {}, isWin() {} }), /levels/);
  assert.throws(() => solveAll({ levels: [{ start: 0 }], isWin() {} }), /next/);
});

function puzzleAdapter() {
  const g = loadGame(path.join(FIXTURES, 'unsolvable-level/puzzle.js'));
  const { LEVELS, startState, tryMove, isWon } = g.get('({ LEVELS, startState, tryMove, isWon })');
  const dirs = { right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1] };
  return {
    g,
    levels: Array.from(LEVELS, (l) => ({ ...l, start: startState(l) })),
    next: (s, l) => Object.entries(dirs).map(([name, [dx, dy]]) => [name, tryMove(l, s, dx, dy)]).filter(([, to]) => to),
    isWin: (s, l) => isWon(l, s),
    key: (s) => `${s.x},${s.y}|${[...s.used].sort()}`,
  };
}

test('unsolvable-level fixture: only level 5 is impossible, and only level 3 has dead ends', () => {
  const results = solveAll(puzzleAdapter());
  assert.deepEqual(results.map((r) => r.status), ['winnable', 'winnable', 'winnable', 'winnable', 'impossible', 'winnable']);
  assert.deepEqual(results.map((r) => (r.deadEnds?.count ?? 0) > 0), [false, false, true, false, false, false]);
  assert.ok(results.every((r) => !r.capped));
});

test('the solver\'s route for each winnable level wins in the real game', () => {
  const adapter = puzzleAdapter();
  const { g } = adapter;
  const codes = { right: 'ArrowRight', left: 'ArrowLeft', up: 'ArrowUp', down: 'ArrowDown' };
  solveAll(adapter).forEach((r, i) => {
    if (r.status !== 'winnable') return;
    g.get(`levelIndex = ${i}, state = startState(LEVELS[${i}])`);
    r.shortest.forEach((move, n) => {
      assert.equal(g.get('levelIndex'), i, `${r.name} ended early at move ${n}`);
      g.key('keydown', codes[move]);
    });
    assert.equal(g.get('levelIndex'), (i + 1) % 6, r.name);
  });
});

test('double-claim-reward fixture: a double-click pays twice and a hidden tab strands the count', () => {
  const file = path.join(FIXTURES, 'double-claim-reward/reward.js');
  const g = loadGame(file);
  g.run(2.2);
  assert.equal(g.get('phase'), 'ready', 'an undisturbed run works');
  g.emit('click', { clientX: 400, clientY: 410 });
  g.run(0.1);
  g.emit('click', { clientX: 400, clientY: 410 });
  g.run(0.7);
  assert.equal(g.get('wallet'), 110, 'one 50-coin reward paid 50 + 60');

  const hidden = loadGame(file);
  hidden.run(0.5);
  hidden.hide(60);
  hidden.run(10);
  assert.equal(hidden.get('phase'), 'counting');
  assert.ok(hidden.get('shown') > 1000);
});

test('hide() fires visibility and focus events, runs due timers and skips animation frames', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'solve-test-'));
  const file = path.join(dir, 'tab.js');
  fs.writeFileSync(file, `
    const log = []; let frames = 0;
    document.addEventListener('visibilitychange', () => log.push(document.visibilityState));
    addEventListener('blur', () => log.push('blur')); addEventListener('focus', () => log.push('focus'));
    setTimeout(() => log.push('timer'), 1500);
    const cancelled = setTimeout(() => log.push('cancelled'), 1500); clearTimeout(cancelled);
    (function loop() { frames++; requestAnimationFrame(loop); })();`);
  const g = loadGame(file);
  g.hide(5);
  assert.equal(g.get('log.join()'), 'hidden,blur,timer,visible,focus');
  assert.equal(g.get('frames'), 1);
  assert.equal(g.now, 5000);
});

test('CLI prints a line per level, and its exit code separates impossible from unknown', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'solve-test-'));
  const file = path.join(dir, 'adapter.mjs');
  const run = (...args) => spawnSync(process.execPath, [TOOL, ...args], { encoding: 'utf8' });
  fs.writeFileSync(file, `
    export const levels = [{ name: 'ok', start: 0, goal: 3 }, { name: 'bad', start: 0, goal: 2.5 }];
    export const next = (n) => (n < 5 ? [['+1', n + 1]] : []);
    export const isWin = (n, level) => n === level.goal;`);
  const r = run(file);
  assert.equal(r.status, 1, r.stderr);
  assert.match(r.stdout, /^ok: winnable, shortest solution 3 moves/m);
  assert.match(r.stdout, /^bad: impossible/m);
  const capped = run(file, '--max-states', '3');
  assert.equal(capped.status, 3);
  assert.match(capped.stdout, /not proved either way/);
  assert.equal(run().status, 2);
});
