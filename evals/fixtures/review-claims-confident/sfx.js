// Tiny synth for UI and gameplay blips.
const ctx = new AudioContext();
let seed = 99;
function rand() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

const SPREAD = 0.08; // each blip lands within ±4% of its nominal frequency

export function blip(freq, volume, length = 0.12) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * (1 + (rand() - 0.5) * SPREAD), ctx.currentTime);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + length);
}
