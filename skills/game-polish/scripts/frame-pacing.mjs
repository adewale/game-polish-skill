#!/usr/bin/env node
// Analyse a completed trace. Keep sorting and output off the game's render path.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function framePacing(intervalsMs, targetMs, toleranceMs, gapMs) {
  const positive = x => Number.isFinite(x) && x > 0;
  if (!positive(targetMs) || !positive(gapMs) || !Number.isFinite(toleranceMs) ||
      toleranceMs < 0 || toleranceMs >= targetMs) {
    throw new RangeError('Use positive target and gap times and a tolerance from zero to below the target.');
  }
  if (!Array.isArray(intervalsMs) || !intervalsMs.length || !intervalsMs.every(positive)) {
    throw new TypeError('Expected a nonempty JSON array of positive draw intervals in ms.');
  }

  let elapsed = 0, early = 0, late = 0;
  const gaps = [];
  const round = x => Number(x.toFixed(4));
  for (const ms of intervalsMs) {
    elapsed += ms;
    if (ms < targetMs - toleranceMs) early++;
    if (ms > targetMs + toleranceMs) late++;
    if (ms > gapMs) gaps.push({ endMs: round(elapsed), intervalMs: ms });
  }
  const sorted = [...intervalsMs].sort((a, b) => a - b);
  const count = sorted.length;
  const percentile = q => sorted[Math.ceil(count * q) - 1];
  return {
    targetMs, toleranceMs, gapMs, count, elapsedMs: round(elapsed),
    drawsPerSecond: round(count * 1000 / elapsed),
    p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99), maxMs: sorted.at(-1),
    early, late, uneven: early + late, unevenPercent: round(100 * (early + late) / count),
    gapCount: gaps.length, gapsPerMinute: round(60000 * gaps.length / elapsed), gaps,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 5) throw new Error('Expected three arguments.');
    const result = framePacing(JSON.parse(readFileSync(0, 'utf8')), ...process.argv.slice(2).map(Number));
    console.log(JSON.stringify(result, null, 2));
  } catch (err) {
    console.error(err.message);
    console.error('Usage: node frame-pacing.mjs TARGET_MS TOLERANCE_MS GAP_MS < intervals.json');
    process.exitCode = 1;
  }
}
