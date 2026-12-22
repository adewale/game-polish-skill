// The encounter runner is checked against a danger whose answer can be worked out by hand,
// and the flat-ending fixture against the facts planted in it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadGame } from '../skills/game-polish/scripts/headless-game.mjs';
import { playMany, playOnce, interval, reading } from '../skills/game-polish/scripts/encounter.mjs';

// A slam lands `warning` seconds after its cue. Leaving its reach takes 0.1 s, so a player
// is caught exactly when their delay is longer than warning - 0.1.
const slam = (warning, extra = {}) => ({
  seconds: 5,
  start: (seed, random) => ({ t: 0, cueAt: 1 + random(), x: 0, end: null }),
  step(w, held, dt) {
    w.t += dt;
    if (held.includes('ArrowLeft')) w.x -= 200 * dt;
    if (!w.end && w.t >= w.cueAt + warning) w.end = w.x > -20 ? { caught: 'slam' } : 'through';
  },
  see: (w) => ({ cue: w.t >= w.cueAt }),
  decide: (seen) => (seen.cue ? ['ArrowLeft'] : []),
  outcome: (w) => w.end,
  ...extra,
});

test('a short warning catches slow players only; a long one catches nobody', () => {
  const short = playMany(slam(0.35), { runs: 60 });
  assert.equal(short[0].caught, 0);
  assert.equal(short.at(-1).caught >= 55, true, `slow caught ${short.at(-1).caught}`);
  assert.deepEqual(short.at(-1).causes, { slam: short.at(-1).caught });
  assert.match(reading(short), /time between the cue and the danger/);
  const long = playMany(slam(1.2), { runs: 60 });
  assert.deepEqual(long.map((r) => r.caught), [0, 0, 0, 0]);
  assert.match(reading(long), /no clear difference/);
});

test('the caught rate crosses over where the arithmetic says it should', () => {
  for (const [delayMs, caught] of [[200, 0], [300, 20]]) {
    const row = playMany(slam(0.35), { runs: 20, players: [{ name: 'x', delayMs, sdMs: 0, thinkMs: 0 }] })[0];
    assert.equal(row.caught, caught, `${delayMs} ms`);
  }
});

test('danger nobody can avoid is not blamed on reactions, and a crash is not a catch', () => {
  assert.match(reading(playMany(slam(0.05), { runs: 40 })), /not the main reason/);
  const broken = playMany(slam(1, { step() { throw new Error('null lead'); } }), { runs: 5 });
  assert.equal(broken[0].caught, 0);
  assert.deepEqual(broken[0].crashes, { 'null lead': 5 });
  assert.match(reading(broken), /threw an error/);
  assert.match(reading(playMany(slam(9), { runs: 5 })), /ran out of time/);
});

test('same seed, same attempt; and a few runs give a wide interval', () => {
  const p = { name: 'slow', delayMs: 450, sdMs: 80, thinkMs: 100 };
  assert.deepEqual(playOnce(slam(0.5), p, 3), playOnce(slam(0.5), p, 3));
  const [lo, hi] = interval(1, 5);
  assert.ok(lo < 0.05 && hi > 0.6);
});

const ferry = () => loadGame(fileURLToPath(new URL('../evals/fixtures/flat-ending/ferry.js', import.meta.url)), { width: 960, height: 540 });

test('flat-ending: the village bells never ring, and the results hide the beam from its first frame', () => {
  const g = ferry();
  g.key('keydown', 'ArrowRight');
  let sounds = 0, before = 0;
  while (g.get('scene') !== 'results') {
    before = g.get('speed');
    g.frame();
    if (g.get('reach') === 1) sounds ||= g.sounds;
    assert.ok(g.now < 200000, 'never ended');
    if (g.get('reach') === 2 && g.get('reachTime') < 1) assert.equal(g.sounds, sounds, 'the bells are not heard');
  }
  assert.ok(before > 175 && g.get('speed') === 0, 'full speed to a dead stop in one frame');
  assert.ok(g.get('beam') < 0.02, 'the beam has only just begun');
  assert.ok(g.draws.some(([n, x, y, w, h]) => n === 'fillRect' && x === 0 && y === 0 && w === 960 && h === 540));
  assert.ok(g.draws.some(([n, s]) => n === 'fillText' && /all 8 lamps/.test(s)));
  assert.equal(g.get('lampsLit'), 0, 'no lamp was lit, and the text says all 8');
});
