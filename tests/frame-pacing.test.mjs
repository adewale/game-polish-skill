import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { runInNewContext } from 'node:vm';
import { framePacing } from '../skills/game-polish/scripts/frame-pacing.mjs';

test('the paired evaluation hides different rhythms behind identical P99 and callback rates', () => {
  const url = new URL('../evals/fixtures/uneven-scroll/game.js', import.meta.url);
  const captures = runInNewContext(readFileSync(url, 'utf8') + '\ncaptures');
  function analyse({ intervals, callbacks, ticks }, stride) {
    const ms = Object.entries(intervals).flatMap(([beats, count]) =>
      Array(count).fill(Number(beats) * 1000 / 60));
    const result = framePacing(ms, stride * 1000 / 60, 4, 50.2);
    assert.equal(result.elapsedMs, 60000);
    assert.equal(callbacks, 3600);
    assert.equal(ticks, 7200);
    return result;
  }
  const a = analyse(captures.A, 1), b = analyse(captures.B, 2);
  assert.equal(a.p99Ms, b.p99Ms);
  assert.equal(a.p99Ms, 1000 / 30);
  assert.deepEqual([a.count, a.uneven, a.gapCount], [3492, 102, 2]);
  assert.deepEqual([b.count, b.uneven, b.gapCount], [1794, 4, 4]);
  assert.equal(a.drawsPerSecond, 58.2);
  assert.equal(b.drawsPerSecond, 29.9);
  assert.ok(a.unevenPercent > b.unevenPercent);
  assert.ok(captures.A.tapP95Ms < captures.B.tapP95Ms);
});

test('count both tails, include tolerance boundaries and keep original gap positions', () => {
  const input = Object.freeze([30, 26, 55, 34, 25, 35, 50]);
  const s = framePacing(input, 30, 4, 50);
  assert.deepEqual([s.early, s.late, s.unevenPercent], [1, 3, 57.1429]);
  assert.deepEqual(s.gaps, [{ endMs: 111, intervalMs: 55 }]);
  assert.equal(framePacing([50, 50, 50], 33, 4, 60).unevenPercent, 100);
});

test('reject invalid input instead of silently dropping bad samples', () => {
  for (const trace of [[], [0], [-1], [Infinity], [NaN], ['16'], null]) {
    assert.throws(() => framePacing(trace, 33, 4, 50), TypeError);
  }
  for (const args of [[0, 4, 50], [33, 33, 50], [33, -1, 50], [33, 4, NaN]]) {
    assert.throws(() => framePacing([16], ...args), RangeError);
  }
});

test('documented CLI reads JSON on stdin and fails on malformed traces', () => {
  const path = fileURLToPath(new URL('../skills/game-polish/scripts/frame-pacing.mjs', import.meta.url));
  const run = input => spawnSync(process.execPath, [path, '33.33', '4', '50.2'], { input, encoding: 'utf8' });
  const report = JSON.parse(run('[33.3,33.4,16.7,50,83.4]').stdout);
  assert.deepEqual([report.uneven, report.gapCount, report.gapsPerMinute], [3, 1, 276.7528]);
  assert.equal(run('oops').status, 1);
});
