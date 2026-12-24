// Proves the planted facts in the eaten-press and unseen-cause fixtures, the eaten-press
// oracle, and the near-miss logger printed in verification.md §21.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadGame } from '../skills/game-polish/scripts/headless-game.mjs';
import { play } from '../evals/oracles/eaten_press.mjs';

const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const hopper = at('evals/fixtures/eaten-press/hopper.js');

function variant(edit) {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hopper-')), 'hopper.js');
  fs.writeFileSync(file, edit(fs.readFileSync(hopper, 'utf8')));
  return file;
}
const buffered = (guard) => (s) => s
  .replace(/if \(e\.code === 'Space'[^{]*\{[^}]*\}/, `if (e.code === 'Space' && !e.repeat${guard}) buffer = 0.12;`)
  .replace('let checkpoint', 'let buffer = 0; let checkpoint')
  .replace('  if (player.x > FLAG)', '  if (buffer > 0 && player.grounded) { buffer = 0; player.vy = -JUMP; player.grounded = false; }\n  buffer = Math.max(0, buffer - dt);\n  if (player.x > FLAG)');

test('eaten-press: the original loses an early press and has neither stale-press bug', () => {
  assert.deepEqual(['early', 'respawn', 'pause'].map((c) => play(hopper, c)), [false, true, true]);
});

test('eaten-press: a buffer that is never cleared jumps by itself after a respawn and a pause', () => {
  const file = variant(buffered(''));
  assert.deepEqual(['early', 'respawn', 'pause'].map((c) => play(file, c)), [true, false, false]);
});

test('eaten-press: a buffer cleared on respawn and closed during a pause passes all three', () => {
  const file = variant((s) => buffered(' && !paused')(s).replace('  deaths++;', '  deaths++; buffer = 0;'));
  assert.deepEqual(['early', 'respawn', 'pause'].map((c) => play(file, c)), [true, true, true]);
});

test('unseen-cause: standing by the wall kills after 6 s with nothing on screen about it', () => {
  const g = loadGame(at('evals/fixtures/unseen-cause/icecave.js'));
  g.key('keydown', 'ArrowLeft');
  for (let i = 0; i < 60 * 7.5 && !g.get('over'); i++) { g.get('(icicles = [], bats = [])'); g.frame(); }
  assert.equal(g.get('over'), true);
  assert.ok(g.get('chill') > 6);
  const words = g.draws.filter(([name]) => name === 'fillText').map(([, text]) => text).join(' ');
  assert.doesNotMatch(words, /cold|chill|froze/i);
});

test('unseen-cause: an icicle kills from 25 px away, 10 px clear of the drawing', () => {
  const g = loadGame(at('evals/fixtures/unseen-cause/icecave.js'));
  g.frame();
  g.get('icicles.push({ x: player.x + 25, y: 330 })');
  for (let i = 0; i < 20; i++) g.frame();
  assert.equal(g.get('over'), true);
  assert.ok(25 > g.get('ICICLE.halfW + player.halfW'));
});

test('the near-miss logger in the docs runs and sorts early, late, mashed and forgotten presses', () => {
  const doc = fs.readFileSync(at('skills/game-polish/references/verification.md'), 'utf8');
  const source = doc.match(/```js\n(\/\/ legal = [\s\S]*?)```/)[1];
  const nearMisses = new Function(`${source}; return nearMisses;`)();
  const n = nearMisses();
  n.tick(0, true);
  n.press(90, false);            // 90 ms after walking off a ledge
  n.press(900, false);           // 100 ms before landing
  n.tick(1000, true);
  n.fired();
  n.press(1050, false);          // a second press just after take-off is neither
  n.tick(1600, true);
  assert.deepEqual(n.log, [{ kind: 'late', ms: 90 }, { kind: 'early', ms: 100 }]);
  n.reset();
  n.press(1650, false);
  n.reset();
  n.tick(1700, true);
  assert.equal(n.log.length, 2, 'a press from before a death is forgotten');
});
