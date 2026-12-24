// Plays the answer's hopper.js instead of reading it.
// Usage: node oracles/eaten_press.mjs <run_dir | file.js> <early|respawn|pause>
//   early    a press 60 ms before landing jumps on landing
//   respawn  a press made while falling into a pit doesn't fire at the checkpoint
//   pause    a press made while paused doesn't fire on resume
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadGame } from '../../skills/game-polish/scripts/headless-game.mjs';

export function play(file, check) {
  const g = loadGame(file);
  const y = () => g.get('player.y');
  const run = (n) => { for (let i = 0; i < n; i++) g.frame(); };
  const tap = () => { g.key('keydown', 'Space'); g.frame(); g.frame(); g.key('keyup', 'Space'); };
  const jumped = (n) => { let up = false; for (let i = 0; i < n; i++) { g.frame(); up ||= y() < 375; } return up; };
  run(10);
  if (check === 'pause') {
    g.key('keydown', 'KeyP'); g.key('keyup', 'KeyP');
    run(5);
    tap();
    g.key('keydown', 'KeyP'); g.key('keyup', 'KeyP');
    return !jumped(15);
  }
  if (check === 'early') {
    tap();
    let n = 0;
    while (!(g.get('player.vy') > 0 && y() > 380 - g.get('player.vy') * 0.06) && n++ < 200) g.frame();
    if (n > 200) return false;
    g.key('keydown', 'Space');
    let landed = false, again = false;
    for (let i = 0; i < 25; i++) { g.frame(); if (y() >= 379) landed = true; if (g.get('player.vy') < -100) again = true; }
    return again;
  }
  // respawn: run into the first pit, press jump on the way down, then let go of everything.
  g.key('keydown', 'ArrowRight');
  let n = 0;
  while (y() < 430 && n++ < 400) g.frame();
  if (n > 400) return false;
  while (y() < 465) g.frame();
  g.key('keydown', 'Space');
  g.key('keyup', 'ArrowRight');
  while (g.get('deaths') < 1 && n++ < 600) g.frame();
  g.key('keyup', 'Space');
  return g.get('deaths') === 1 && !jumped(20);
}

export function code(text) {
  const blocks = [...text.matchAll(/```[^\n]*\n(.*?)```/gs)].map((m) => m[1]);
  return blocks.sort((a, b) => b.length - a.length)[0] ?? '';
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(new URL(import.meta.url).pathname)) {
  const [, , target, check] = process.argv;
  let file = target;
  if (fs.statSync(target).isDirectory()) {
    file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hopper-')), 'hopper.js');
    fs.writeFileSync(file, code(fs.readFileSync(path.join(target, 'output.md'), 'utf8')));
  }
  const ok = play(file, check);
  console.log(JSON.stringify({ check, ok }));
  process.exit(ok ? 0 : 1);
}
