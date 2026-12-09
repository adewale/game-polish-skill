// Tests for skills/game-polish/scripts/headless-game.mjs. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadGame, mashInput, runWithInput, summarize, soundRepetition, compareGames, machineLoad } from '../skills/game-polish/scripts/headless-game.mjs';

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const TOOL = path.join(ROOT, 'skills/game-polish/scripts/headless-game.mjs');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'headless-game-'));

// A tiny game: Space shoots (with a cooldown), each shot shakes by a magnitude and beeps
// through the AudioParam scheduling calls real games use.
function writeGame(name, { varyPitch = false, cooldownS = 0.2 } = {}) {
  const file = path.join(dir, name);
  fs.writeFileSync(file, `
    const canvas = document.getElementById('c'); const ctx = canvas.getContext('2d');
    const audio = new AudioContext();
    let last = -1e9, shots = 0, now = 0;
    function shake(magnitude) { return magnitude; }
    function beep(freq) {
      const o = audio.createOscillator(); const g = audio.createGain();
      o.frequency.setValueAtTime(freq, audio.currentTime);
      o.frequency.exponentialRampToValueAtTime(freq / 2, audio.currentTime + 0.1);
      g.gain.setValueAtTime(0.0001, audio.currentTime);
      g.gain.linearRampToValueAtTime(0.3, audio.currentTime + 0.004);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.1);
    }
    const quiet = () => 0;
    addEventListener('keydown', (e) => {
      if (e.code !== 'Space' || now - last < ${cooldownS}) return;
      last = now; shots++; shake(shots % 5 === 0 ? 4 : 1);
      beep(880 * (${varyPitch} ? 1 + (Math.random() * 2 - 1) * 0.04 : 1));
    });
    function loop(t) { now = t / 1000; ctx.fillRect(0, 0, 10, 10); requestAnimationFrame(loop); }
    requestAnimationFrame(loop);
  `);
  return file;
}

test('AudioParam scheduling calls work and the start pitch is logged', () => {
  const g = loadGame(writeGame('a.js'));
  g.frame(); g.key('keydown', 'Space'); g.frame();
  assert.equal(g.sounds, 1);
  assert.equal(g.soundLog[0].freq, 880);
  assert.equal(g.soundLog[0].kind, 'osc');
});

test('watch wraps global functions and reports what it cannot wrap', () => {
  const g = loadGame(writeGame('b.js'), { watch: ['shake', 'quiet', 'missing'] });
  g.frame(); g.key('keydown', 'Space'); g.frame();
  assert.deepEqual(g.calls.map((c) => [c.name, c.args[0]]), [['shake', 1]]);
  assert.deepEqual(g.unwatched, ['quiet', 'missing']);
});

test('mashInput is human-like: jittered around the requested rate and repeatable', () => {
  const a = mashInput('Space', 6, 10), b = mashInput('Space', 6, 10);
  assert.deepEqual(a, b);
  const downs = a.filter((e) => e[1] === 'keydown').map((e) => e[0]);
  const gaps = downs.slice(1).map((t, i) => t - downs[i]);
  assert.ok(Math.min(...gaps) >= (1 / 6) * 0.8 - 1e-9 && Math.max(...gaps) <= (1 / 6) * 1.2 + 1e-9);
  assert.ok(new Set(gaps.map((x) => x.toFixed(4))).size > 3, 'gaps vary');
});

test('census: rates, magnitudes and sound repetition', () => {
  const g = loadGame(writeGame('c.js'), { watch: ['shake'] });
  runWithInput(g, 10, mashInput('Space', 4, 10));
  const s = summarize(g, 10);
  assert.ok(s.calls.shake.perMin > 150 && s.calls.shake.perMin < 260, `shake/min ${s.calls.shake.perMin}`);
  assert.equal(s.calls.shake.magnitude.p50, 1);
  assert.equal(s.soundRepeatShare, 1, 'fixed pitch: every sound repeats the last');
  const varied = loadGame(writeGame('d.js', { varyPitch: true }));
  runWithInput(varied, 10, mashInput('Space', 4, 10));
  assert.ok(summarize(varied, 10).soundRepeatShare < 0.2);
});

test('soundRepetition treats sub-0.5% differences as repeats', () => {
  const s = (freq) => ({ kind: 'osc', type: 'square', freq, rate: 1, detune: 0 });
  assert.equal(soundRepetition([s(880), s(881), s(950)]), 0.5);
});

test('compare: a real change is distinguishable; identical files overlap', () => {
  const before = writeGame('before.js', { cooldownS: 0.2 });
  const after = writeGame('after.js', { cooldownS: 0.1 });
  const events = mashInput('Space', 7, 10);
  const r = compareGames(before, after, { runs: 3, seconds: 10, watch: ['shake'], events });
  const row = r.rows.find((x) => x.metric === 'shake/min');
  assert.ok(row.after.median > row.before.median);
  assert.equal(row.overlap, false);
  const same = compareGames(before, before, { runs: 3, seconds: 5, watch: ['shake'], events });
  assert.equal(same.rows.find((x) => x.metric === 'shake/min').overlap, true);
  assert.ok(['load1', 'cores', 'busy'].every((k) => k in machineLoad()));
  // Seeded input varies per run, so the range has width, but before/after share each seed's presses.
  const varied = compareGames(before, before, { runs: 3, seconds: 5, watch: ['shake'], events: (seed) => mashInput('Space', 7, 5, { seed }) });
  const v = varied.rows.find((x) => x.metric === 'shake/min');
  assert.deepEqual(v.before, v.after);
});

test('every eval fixture game still runs headless (smoke)', () => {
  for (const f of ['floaty-platformer-fix/game.js', 'lifeless-shooter-polish/shooter.js', 'boring-runner-review/runner.js']) {
    const out = execFileSync(process.execPath, [TOOL, path.join(ROOT, 'evals/fixtures', f), '2'], { encoding: 'utf8' });
    assert.match(out, /^ok: ran 2 s/m, f);
  }
});

test('CLI census and compare print their reports', () => {
  const file = writeGame('cli.js');
  const census = execFileSync(process.execPath, [TOOL, 'census', file, '--seconds', '5', '--watch', 'shake,quiet', '--mash', 'Space@4'], { encoding: 'utf8' });
  assert.match(census, /shake: \d+ calls/);
  assert.match(census, /quiet: not a global function/);
  assert.match(census, /repeat the previous sound exactly/);
  const cmp = execFileSync(process.execPath, [TOOL, 'compare', file, file, '--runs', '2', '--seconds', '3', '--watch', 'shake', '--mash', 'Space@4'], { encoding: 'utf8' });
  assert.match(cmp, /shake\/min: .* \(ranges overlap/);
});

test('burst records draws and sampled values on every frame', () => {
  const g = loadGame(path.join(ROOT, 'evals/fixtures/floaty-platformer-fix/game.js'));
  g.run(0.2);
  const frames = g.burst(10, { sample: ['player.y', 'no_such_name'] });
  assert.equal(frames.length, 10);
  assert.ok(frames.every((f) => Array.isArray(f.draws) && f.draws.length > 0));
  assert.ok(frames.every((f) => typeof f.values['player.y'] === 'number'));
  assert.match(String(frames[0].values.no_such_name), /^error:/);
  assert.ok(frames[9].t > frames[0].t);
});
