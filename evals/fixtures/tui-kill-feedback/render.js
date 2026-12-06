// Client rendering. Pure: state in, H strings of exactly W characters out.
import { W, H } from './sim.js';

export function buildFrame(state) {
  const grid = Array.from({ length: H }, () => Array(W).fill(' '));
  const put = (x, y, text) => {
    for (let i = 0; i < text.length; i++)
      if (y >= 0 && y < H && x + i >= 0 && x + i < W) grid[y][x + i] = text[i];
  };
  for (const a of state.aliens) if (a.alive) put(a.x, a.y, '/M\\');
  for (const b of state.bullets) put(b.x, b.y, '|');
  for (const p of Object.values(state.players)) put(p.x - 1, H - 2, '_A_');
  put(0, H - 1, `SCORE ${state.score}`);
  return grid.map((row) => row.join(''));
}
