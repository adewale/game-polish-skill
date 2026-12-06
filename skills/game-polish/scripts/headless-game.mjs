#!/usr/bin/env node
// Run a small browser game (a classic, non-module script that uses canvas 2D,
// keyboard events and requestAnimationFrame) in Node with fake browser globals,
// so that feel changes can be measured without a browser.
//
// Smoke test from the shell (does it still run, draw and make sound?):
//   node headless-game.mjs path/to/game.js [seconds] [fps]
//
// Measurements from your own script:
//   import { loadGame } from '<skill>/scripts/headless-game.mjs';
//   const g = loadGame('game.js', { seed: 1, reducedMotion: false });
//   g.key('keydown', 'Space');   // dispatches to the game's own listeners
//   g.frame(1 / 60);             // advances the clock and runs the game's rAF callback
//   g.get('player.y');           // evaluates an expression in the game's top-level scope
//   g.draws                      // canvas calls made during the last frame: [name, ...args]
//   g.sounds                     // count of audio sources started so far
//
// For games built from ES modules, import the simulation module directly instead.
import vm from 'node:vm';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function loadGame(file, { seed = 1, width = 800, height = 600, reducedMotion = false } = {}) {
  const game = { draws: [], sounds: 0, errors: [], now: 0 };
  const listeners = {};
  let rafQueue = [];
  let timers = [];
  let rng = seed >>> 0;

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
  function AudioContext() {
    const node = () => recorder({ frequency: { value: 0 }, detune: { value: 0 }, playbackRate: { value: 1 }, gain: { value: 1 }, connect: (n) => n },
      (name) => { if (name === 'start') game.sounds++; });
    return recorder({ get currentTime() { return game.now / 1000; }, state: 'running', destination: {}, sampleRate: 44100,
      createOscillator: node, createGain: node, createBufferSource: node, resume: async () => {} }, () => {});
  }
  const fakeMath = Object.create(Math);
  fakeMath.random = () => { // mulberry32, so runs are repeatable
    rng = (rng + 0x6d2b79f5) >>> 0;
    let t = rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const win = {
    console, Math: fakeMath, URLSearchParams, AudioContext, webkitAudioContext: AudioContext,
    document: { getElementById: () => canvas, querySelector: () => canvas, createElement: () => canvas, addEventListener: on, body: stub, hidden: false, visibilityState: 'visible' },
    addEventListener: on, removeEventListener: () => {},
    requestAnimationFrame: (fn) => rafQueue.push(fn),
    cancelAnimationFrame: () => {},
    setTimeout: (fn, ms = 0) => timers.push({ at: game.now + ms, fn }),
    setInterval: () => 0, clearTimeout: () => {}, clearInterval: () => {},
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

  game.get = (expr) => vm.runInContext(expr, context);
  game.key = (type, code, extra = {}) => {
    const ev = { type, code, key: code === 'Space' ? ' ' : code.replace(/^Key/, '').toLowerCase(), repeat: false, preventDefault() {}, ...extra };
    for (const fn of listeners[type] ?? []) fn(ev);
  };
  game.emit = (type, ev = {}) => { for (const fn of listeners[type] ?? []) fn({ type, preventDefault() {}, ...ev }); };
  game.frame = (dt = 1 / 60) => {
    game.now += dt * 1000;
    game.draws = [];
    const due = timers.filter((t) => t.at <= game.now);
    timers = timers.filter((t) => t.at > game.now);
    const callbacks = rafQueue;
    rafQueue = [];
    try {
      for (const t of due) t.fn();
      for (const fn of callbacks) fn(game.now);
    } catch (err) {
      game.errors.push(err);
      throw err;
    }
  };
  game.run = (seconds, dt = 1 / 60) => { for (let t = 0; t < seconds; t += dt) game.frame(dt); };
  return game;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [file, seconds = '3', fps = '60'] = process.argv.slice(2);
  if (!file) {
    console.error('usage: node headless-game.mjs <game.js> [seconds] [fps]');
    process.exit(2);
  }
  const g = loadGame(file);
  g.run(Number(seconds), 1 / Number(fps));
  const names = {};
  for (const [name] of g.draws) names[name] = (names[name] ?? 0) + 1;
  console.log(`ok: ran ${seconds} s at ${fps} fps with no input and no exception`);
  console.log(`last frame canvas calls: ${JSON.stringify(names)}`);
  console.log(`sounds started: ${g.sounds}`);
}
