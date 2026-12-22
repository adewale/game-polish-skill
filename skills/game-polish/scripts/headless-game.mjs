#!/usr/bin/env node
// Run a small browser game (a classic, non-module script that uses canvas 2D,
// keyboard events and requestAnimationFrame) in Node with fake browser globals,
// so that feel changes can be measured without a browser.
//
// Shell commands:
//   node headless-game.mjs <game.js> [seconds] [fps]
//       Smoke test: does it still run, draw and make sound?
//   node headless-game.mjs census <game.js> [--seconds 60] [--watch fnA,fnB] [--input keys.json | --mash Space@6]
//       Event census: how often each watched function and each sound fires, at
//       what magnitude, and how repetitive the sounds are. Use it before tuning
//       feedback in a mature game: the gap is often proportion, not a missing effect.
//   node headless-game.mjs compare <before.js> <after.js> [--runs 5] [--seconds 30] [--watch ...] [--input ... | --mash ...]
//       A/B over several seeds with identical input: median [min..max] per metric,
//       and a note when the ranges overlap (you can't tell the change from noise).
//
// Input options:
//   --input keys.json   JSON array of [seconds, 'keydown'|'keyup', code], e.g. [[0.5,"keydown","Space"],[0.55,"keyup","Space"]]
//   --mash Space@6      press Space about 6 times a second with ±20% human-like jitter (own seeded RNG, 50 ms holds)
//
// Measurements from your own script:
//   import { loadGame } from '<skill>/scripts/headless-game.mjs';
//   const g = loadGame('game.js', { seed: 1, reducedMotion: false, watch: ['shake'] });
//   g.key('keydown', 'Space');   // dispatches to the game's own listeners
//   g.frame(1 / 60);             // advances the clock and runs the game's rAF callback
//   g.emit('click', { clientX: 400, clientY: 300 });  // any other event; send two in a row for a double-click
//   g.hide(60);                  // hides the tab for 60 s (no rAF, timers about once a second), then shows it
//   g.get('player.y');           // evaluates an expression in the game's top-level scope
//   g.draws                      // canvas calls made during the last frame: [name, ...args]
//   g.sounds                     // count of audio sources started so far
//   g.soundLog                   // [{ t, kind, freq, rate, detune, gain }] for every source started
//   g.calls                      // [{ name, t, args }] for every call to a watched function
//   g.unwatched                  // watched names that are not global functions (see below)
//   g.cpuMs                      // real CPU milliseconds spent in each frame (noisy; see machineLoad)
//   g.burst(30, { sample: ['player.x', 'score'] })  // per-frame { t, draws, values }: observe, don't sample once
//
// `watch` wraps top-level `function name() {}` declarations, which are properties of
// the global object in a classic script. `const name = () => {}` is not, so it cannot
// be watched: watch the function it calls, or count its effect (draws, sounds) instead.
//
// For games built from ES modules, import the simulation module directly instead.
import vm from 'node:vm';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';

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

export function loadGame(file, { seed = 1, width = 800, height = 600, reducedMotion = false, watch = [] } = {}) {
  const game = { draws: [], sounds: 0, soundLog: [], calls: [], unwatched: [], cpuMs: [], errors: [], now: 0 };
  const listeners = {};
  let rafQueue = [];
  let timers = [];
  let nextTimerId = 1;

  // Anything we don't model: callable, constructible, chainable, and 0 in arithmetic.
  const stub = new Proxy(function () {}, {
    get: (_, p) => (p === Symbol.toPrimitive ? () => 0 : stub),
    set: () => true,
    apply: () => stub,
    construct: () => stub,
  });
  const recorder = (store, onCall) =>
    new Proxy(store, {
      get: (t, p) => (p in t ? t[p] : (...args) => (onCall(p, args), stub)),
      set: (t, p, v) => ((t[p] = v), true),
    });

  const ctx2d = recorder({ canvas: null }, (name, args) => game.draws.push([name, ...args]));
  const canvas = { width, height, style: {}, getContext: () => ctx2d, addEventListener: on, getBoundingClientRect: () => ({ left: 0, top: 0, width, height }) };
  ctx2d.canvas = canvas;

  function on(type, fn) { (listeners[type] ??= []).push(fn); }

  // AudioParam: holds .value and accepts the scheduling calls real games make
  // (setValueAtTime, ramps, setTargetAtTime). The first scheduled value counts as
  // the start value, which is what soundLog reports.
  function param(initial) {
    const p = { value: initial, connect: () => stub };
    const set = (v) => { if (typeof v === 'number' && Number.isFinite(v)) p.value = v; return p; };
    p.setValueAtTime = (v) => set(v);
    p.linearRampToValueAtTime = () => p;
    p.exponentialRampToValueAtTime = () => p;
    p.setTargetAtTime = () => p;
    p.setValueCurveAtTime = () => p;
    p.cancelScheduledValues = () => p;
    p.cancelAndHoldAtTime = () => p;
    return p;
  }
  function AudioContext() {
    const node = (kind) => () => {
      const n = recorder({ frequency: param(kind === 'osc' ? 440 : 0), detune: param(0), playbackRate: param(1), gain: param(1),
        pan: param(0), Q: param(1), type: 'sine', buffer: null, connect: (to) => to, disconnect: () => {} },
      (name) => {
        if (name !== 'start') return;
        game.sounds++;
        game.soundLog.push({ t: game.now / 1000, kind, type: n.type, freq: n.frequency.value, rate: n.playbackRate.value, detune: n.detune.value });
      });
      return n;
    };
    return recorder({ get currentTime() { return game.now / 1000; }, state: 'running', destination: {}, sampleRate: 44100,
      createOscillator: node('osc'), createBufferSource: node('buffer'), createGain: node('gain'), createStereoPanner: node('pan'),
      createBiquadFilter: node('filter'), createDynamicsCompressor: node('comp'), createConvolver: node('conv'),
      createBuffer: (ch, len, rate) => ({ numberOfChannels: ch, length: len, sampleRate: rate, duration: len / rate, getChannelData: () => new Float32Array(len) }),
      decodeAudioData: async () => ({ duration: 1, length: 44100, sampleRate: 44100, numberOfChannels: 1, getChannelData: () => new Float32Array(44100) }),
      resume: async () => {}, suspend: async () => {} }, () => {});
  }
  const fakeMath = Object.create(Math);
  fakeMath.random = mulberry32(seed); // so runs are repeatable

  const doc = { getElementById: () => canvas, querySelector: () => canvas, createElement: () => canvas, addEventListener: on, body: stub, hidden: false, visibilityState: 'visible' };
  const win = {
    console, Math: fakeMath, URLSearchParams, AudioContext, webkitAudioContext: AudioContext, Float32Array, Uint8Array, Map, Set,
    document: doc,
    addEventListener: on, removeEventListener: () => {},
    requestAnimationFrame: (fn) => rafQueue.push(fn),
    cancelAnimationFrame: () => {},
    setTimeout: (fn, ms = 0) => { timers.push({ id: nextTimerId, at: game.now + ms, fn }); return nextTimerId++; },
    setInterval: () => 0, clearTimeout: (id) => { timers = timers.filter((t) => t.id !== id); }, clearInterval: () => {},
    performance: { now: () => game.now },
    Date: { now: () => game.now },
    matchMedia: (q) => ({ matches: reducedMotion && /reduced-motion/.test(q), addEventListener: () => {}, addListener: () => {} }),
    navigator: { getGamepads: () => [], vibrate: () => false, userAgent: 'headless-game' },
    location: { search: '', hash: '', href: 'http://localhost/' },
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    innerWidth: width, innerHeight: height, devicePixelRatio: 1, Image: stub,
  };
  win.window = win.globalThis = win.self = win;
  const context = vm.createContext(win);
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });

  for (const name of watch) {
    const original = win[name];
    if (typeof original !== 'function') { game.unwatched.push(name); continue; }
    win[name] = function (...args) {
      game.calls.push({ name, t: game.now / 1000, args: args.filter((a) => typeof a === 'number' || typeof a === 'string') });
      return original.apply(this, args);
    };
  }

  game.get = (expr) => vm.runInContext(expr, context);
  game.key = (type, code, extra = {}) => {
    const ev = { type, code, key: code === 'Space' ? ' ' : code.replace(/^Key/, '').toLowerCase(), repeat: false, preventDefault() {}, ...extra };
    for (const fn of listeners[type] ?? []) fn(ev);
  };
  game.emit = (type, ev = {}) => { for (const fn of listeners[type] ?? []) fn({ type, preventDefault() {}, ...ev }); };
  // One at a time, so a timer can clear another that is due in the same frame.
  const runDueTimers = () => {
    const last = nextTimerId; // a timer set by one of these waits for the next frame
    for (let t; (t = timers.find((x) => x.at <= game.now && x.id < last));) {
      timers = timers.filter((x) => x !== t);
      t.fn();
    }
  };
  game.frame = (dt = 1 / 60) => {
    game.now += dt * 1000;
    game.draws = [];
    const callbacks = rafQueue;
    rafQueue = [];
    const start = process.hrtime.bigint();
    try {
      runDueTimers();
      for (const fn of callbacks) fn(game.now);
    } catch (err) {
      game.errors.push(err);
      throw err;
    } finally {
      game.cpuMs.push(Number(process.hrtime.bigint() - start) / 1e6);
    }
  };
  // Hides the tab and brings it back, as a browser does: no animation frames while hidden,
  // timers checked about once a second. The next frame() then sees the whole gap as its dt.
  game.hide = (seconds = 60) => {
    const show = (visible) => {
      doc.hidden = !visible;
      doc.visibilityState = visible ? 'visible' : 'hidden';
      game.emit('visibilitychange');
      game.emit(visible ? 'focus' : 'blur');
    };
    show(false);
    const end = game.now + seconds * 1000;
    try {
      while (game.now < end) { game.now = Math.min(end, game.now + 1000); runDueTimers(); }
    } catch (err) {
      game.errors.push(err);
      throw err;
    }
    show(true);
  };
  game.run = (seconds, dt = 1 / 60) => { for (let t = 0; t < seconds; t += dt) game.frame(dt); };
  // Observe over time instead of sampling once: runs `frames` frames and records, per frame,
  // the canvas calls and the value of each expression in `sample` (e.g. 'player.x', 'score').
  game.burst = (frames, { dt = 1 / 60, sample = [] } = {}) => {
    const out = [];
    for (let i = 0; i < frames; i++) {
      game.frame(dt);
      const values = {};
      for (const expr of sample) {
        try { values[expr] = structuredClone(game.get(expr)); } catch (err) { values[expr] = `error: ${err.message}`; }
      }
      out.push({ t: game.now / 1000, draws: game.draws, values });
    }
    return out;
  };
  return game;
}

// ── Input scripts ──────────────────────────────────────────────────────────

/** Presses `code` about `hz` times a second with ±jitter, like a person mashing a button. */
export function mashInput(code, hz, seconds, { seed = 7, jitter = 0.2, holdS = 0.05 } = {}) {
  const rand = mulberry32(seed);
  const events = [];
  for (let t = 0.25; t < seconds; t += (1 / hz) * (1 + (rand() * 2 - 1) * jitter)) {
    events.push([t, 'keydown', code], [t + holdS, 'keyup', code]);
  }
  return events;
}

/** Runs `game` for `seconds`, dispatching [seconds, type, code] events on the frame they fall in. */
export function runWithInput(game, seconds, events = [], dt = 1 / 60) {
  const queue = [...events].sort((a, b) => a[0] - b[0]);
  let i = 0;
  for (let t = 0; t < seconds; t += dt) {
    while (i < queue.length && queue[i][0] <= t) { const [, type, code] = queue[i++]; game.key(type, code); }
    game.frame(dt);
  }
}

// ── Census and comparison ──────────────────────────────────────────────────

const quantile = (xs, q) => {
  if (!xs.length) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))];
};

/** Share of sounds that repeat the previous sound exactly (same kind, type, pitch and rate within 0.5%). */
export function soundRepetition(log) {
  if (log.length < 2) return 0;
  const same = (a, b) => a.kind === b.kind && a.type === b.type
    && Math.abs(a.freq - b.freq) <= 0.005 * Math.max(1, Math.abs(b.freq))
    && Math.abs(a.rate - b.rate) <= 0.005 * Math.max(1, Math.abs(b.rate)) && a.detune === b.detune;
  let repeats = 0;
  for (let i = 1; i < log.length; i++) if (same(log[i], log[i - 1])) repeats++;
  return repeats / (log.length - 1);
}

/** Summarises a finished run: rates per minute, magnitudes of watched calls, sound repetition. */
export function summarize(game, seconds) {
  const perMin = (n) => (n * 60) / seconds;
  const out = { seconds, errors: game.errors.length, soundsPerMin: perMin(game.sounds), soundRepeatShare: soundRepetition(game.soundLog), calls: {} };
  for (const c of game.calls) {
    const entry = (out.calls[c.name] ??= { count: 0, perMin: 0, magnitudes: [] });
    entry.count++;
    const m = c.args.find((a) => typeof a === 'number');
    if (m !== undefined) entry.magnitudes.push(m);
  }
  for (const entry of Object.values(out.calls)) {
    entry.perMin = perMin(entry.count);
    const mags = entry.magnitudes;
    entry.magnitude = mags.length ? { p10: quantile(mags, 0.1), p50: quantile(mags, 0.5), p90: quantile(mags, 0.9) } : null;
    delete entry.magnitudes;
  }
  out.cpuMsPerFrame = { p50: quantile(game.cpuMs, 0.5), p95: quantile(game.cpuMs, 0.95) };
  return out;
}

/** Load average against core count. Wall-clock timings taken on a busy machine are noise. */
export function machineLoad() {
  const cores = os.cpus().length || 1;
  const load1 = os.loadavg()[0];
  return { load1, cores, busy: load1 > 0.7 * cores };
}

function flatten(summary) {
  const m = { soundsPerMin: summary.soundsPerMin, soundRepeatShare: summary.soundRepeatShare, errors: summary.errors,
    cpuMsP50: summary.cpuMsPerFrame.p50 };
  for (const [name, c] of Object.entries(summary.calls)) {
    m[`${name}/min`] = c.perMin;
    if (c.magnitude) m[`${name} magnitude p50`] = c.magnitude.p50;
  }
  return m;
}

/**
 * Runs before and after interleaved over seeds 1..runs and returns median and range per metric.
 * `events` is an input array, or a function of the seed (so mashed input varies run to run the
 * way a person's would, while before and after still get the same presses for each seed).
 */
export function compareGames(beforeFile, afterFile, { runs = 5, seconds = 30, watch = [], events = [], fps = 60 } = {}) {
  const samples = { before: [], after: [] };
  for (let seed = 1; seed <= runs; seed++) {
    const input = typeof events === 'function' ? events(seed) : events;
    for (const [label, file] of [['before', beforeFile], ['after', afterFile]]) {
      const g = loadGame(file, { seed, watch });
      runWithInput(g, seconds, input, 1 / fps);
      samples[label].push(flatten(summarize(g, seconds)));
    }
  }
  const metrics = [...new Set([...samples.before, ...samples.after].flatMap((s) => Object.keys(s)))];
  const stat = (xs) => ({ median: quantile(xs, 0.5), min: Math.min(...xs), max: Math.max(...xs) });
  const rows = metrics.map((metric) => {
    const b = stat(samples.before.map((s) => s[metric] ?? 0));
    const a = stat(samples.after.map((s) => s[metric] ?? 0));
    return { metric, before: b, after: a, overlap: !(a.min > b.max || a.max < b.min), timing: metric.startsWith('cpu') };
  });
  return { runs, seconds, load: machineLoad(), rows };
}

// ── CLI ────────────────────────────────────────────────────────────────────

function parseFlags(args) {
  const flags = { _: [] };
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) flags[args[i].slice(2)] = args[i + 1]?.startsWith('--') || args[i + 1] === undefined ? true : args[++i];
    else flags._.push(args[i]);
  }
  return flags;
}

function inputFrom(flags, seconds, seed = 7) {
  if (flags.input) return JSON.parse(fs.readFileSync(flags.input, 'utf8'));
  if (flags.mash) {
    const [code, hz] = String(flags.mash).split('@');
    return mashInput(code, Number(hz || 6), seconds, { seed });
  }
  return [];
}

const fmt = (x) => (Number.isFinite(x) ? (Math.abs(x) >= 100 ? x.toFixed(0) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(3)) : 'n/a');

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const argv = process.argv.slice(2);
  const command = argv[0] === 'census' || argv[0] === 'compare' ? argv.shift() : 'smoke';
  const flags = parseFlags(argv);
  const watch = flags.watch ? String(flags.watch).split(',').filter(Boolean) : [];

  if (command === 'smoke') {
    const [file, seconds = '3', fps = '60'] = flags._;
    if (!file) {
      console.error('usage: node headless-game.mjs <game.js> [seconds] [fps]\n       node headless-game.mjs census <game.js> [--seconds 60] [--watch a,b] [--input keys.json | --mash Space@6]\n       node headless-game.mjs compare <before.js> <after.js> [--runs 5] [--seconds 30] [--watch a,b] [--input ... | --mash ...]');
      process.exit(2);
    }
    const g = loadGame(file);
    g.run(Number(seconds), 1 / Number(fps));
    const names = {};
    for (const [name] of g.draws) names[name] = (names[name] ?? 0) + 1;
    console.log(`ok: ran ${seconds} s at ${fps} fps with no input and no exception`);
    console.log(`last frame canvas calls: ${JSON.stringify(names)}`);
    console.log(`sounds started: ${g.sounds}`);
  } else if (command === 'census') {
    const [file] = flags._;
    const seconds = Number(flags.seconds ?? 60);
    const g = loadGame(file, { seed: Number(flags.seed ?? 1), watch });
    runWithInput(g, seconds, inputFrom(flags, seconds));
    const s = summarize(g, seconds);
    console.log(`census: ${file}, ${seconds} s${flags.mash ? `, mashing ${flags.mash}` : flags.input ? `, input ${flags.input}` : ', no input'}`);
    for (const [name, c] of Object.entries(s.calls)) {
      const mag = c.magnitude ? `  first-number arg p10/p50/p90 ${fmt(c.magnitude.p10)} / ${fmt(c.magnitude.p50)} / ${fmt(c.magnitude.p90)}` : '';
      console.log(`  ${name}: ${c.count} calls, ${fmt(c.perMin)}/min${mag}`);
    }
    for (const name of g.unwatched) console.log(`  ${name}: not a global function (const/let/arrow or nested); cannot watch it`);
    for (const name of watch) if (!s.calls[name] && !g.unwatched.includes(name)) console.log(`  ${name}: never called`);
    console.log(`  sounds: ${g.sounds}, ${fmt(s.soundsPerMin)}/min, ${(100 * s.soundRepeatShare).toFixed(0)}% repeat the previous sound exactly`);
    if (s.errors) console.log(`  errors: ${s.errors}`);
  } else {
    const [before, after] = flags._;
    if (!before || !after) { console.error('usage: node headless-game.mjs compare <before.js> <after.js> [options]'); process.exit(2); }
    const seconds = Number(flags.seconds ?? 30);
    const r = compareGames(before, after, { runs: Number(flags.runs ?? 5), seconds, watch, events: (seed) => inputFrom(flags, seconds, 100 + seed) });
    console.log(`compare: ${r.runs} seeds × ${seconds} s each, interleaved; median [min..max]`);
    for (const row of r.rows) {
      const note = row.timing && r.load.busy ? '  (machine busy: timing is noise)' : row.overlap ? '  (ranges overlap: not distinguishable)' : '';
      console.log(`  ${row.metric}: ${fmt(row.before.median)} [${fmt(row.before.min)}..${fmt(row.before.max)}] -> ${fmt(row.after.median)} [${fmt(row.after.min)}..${fmt(row.after.max)}]${note}`);
    }
    if (r.load.busy) console.log(`  load average ${r.load.load1.toFixed(1)} on ${r.load.cores} cores: rerun timings on an idle machine; counts are still valid`);
  }
}
