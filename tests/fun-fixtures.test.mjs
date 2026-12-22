// Proves the planted facts in the hidden-depth and juice-over-nothing eval fixtures.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadGame } from '../skills/game-polish/scripts/headless-game.mjs';

const fixture = (p) => fileURLToPath(new URL(`../evals/fixtures/${p}`, import.meta.url));

function fight(policy, seconds = 60) {
  const g = loadGame(fixture('juice-over-nothing/boss.js'));
  let frames = 0;
  while (!g.get('result') && frames < seconds * 60) {
    policy(g);
    g.frame();
    frames++;
  }
  return { result: g.get('result'), hp: g.get('playerHp'), seconds: frames / 60 };
}

test('juice-over-nothing: mashing slash wins with most health left, and beats using heavy or parry alone', () => {
  const mash = fight((g) => g.key('keydown', 'KeyZ'));
  assert.equal(mash.result, 'You win');
  assert.ok(mash.hp >= 50, `hp ${mash.hp}`);
  const heavy = fight((g) => g.key('keydown', 'KeyX'));
  assert.ok(heavy.seconds > mash.seconds);
  const parry = fight((g) => { if (g.get('nextSwing - t') < 0.2) g.key('keydown', 'KeyC'); });
  assert.notEqual(parry.result, 'You win');
});

test('hidden-depth: guards pass through all five moods, and the screen shows none of them', () => {
  const g = loadGame(fixture('hidden-depth/sneak.js'));
  g.key('keydown', 'ArrowRight');
  const moods = new Set(), looks = new Map();
  for (let i = 0; i < 60 * 12; i++) {
    g.frame();
    for (const m of g.get('guards.map((x) => x.mood).join()').split(',')) moods.add(m);
    looks.set(g.draws.map(([name]) => name).join(), true);
  }
  assert.deepEqual([...moods].sort(), ['alerting', 'calm', 'chasing', 'investigating', 'listening']);
  assert.equal(looks.size, 1, 'the same draw calls every frame, whatever the guards are thinking');
});

test('hidden-depth: sneaking level with a guard on tile raises suspicion with no lead, and the loop throws', () => {
  const g = loadGame(fixture('hidden-depth/sneak.js'));
  g.get('player.x = 690, player.y = 130, 0');
  g.key('keydown', 'ShiftLeft');
  assert.throws(() => {
    for (let i = 0; i < 60 * 10; i++) {
      const gap = g.get('guards[2].y - player.y');
      g.key(gap > 2 ? 'keydown' : 'keyup', 'ArrowDown');
      g.key(gap < -2 ? 'keydown' : 'keyup', 'ArrowUp');
      g.key(i % 20 < 10 ? 'keydown' : 'keyup', 'ArrowRight');
      g.key(i % 20 < 10 ? 'keyup' : 'keydown', 'ArrowLeft');
      g.frame();
    }
  }, /null/);
});
