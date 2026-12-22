// Keys and Gates: a small maze puzzle. Arrow keys move one tile.
//   @ start   E exit   # wall   k key (picked up by walking over it)
//   D door (uses up one key, then stays open)
//   > < ^ v   one-way tile: you can only step onto it moving that way
const LEVELS = [
  { name: 'Level 1', map: [
    '#################',
    '#.........#.DE..#',
    '#.###.###.#.#.#.#',
    '#...#...#.#.#.#.#',
    '###.#.#.#.#.#.###',
    '#k..#.#@>.#.....#',
    '#.#####.#.#.#.#.#',
    '#.D.....#.#.>.#.#',
    '#.#.#####.#####.#',
    '#k..#k......D...#',
    '#################',
  ] },
  { name: 'Level 2', map: [
    '#################',
    '#........k......#',
    '#.#.#####.#####.#',
    '#.#.D....k..#...#',
    '#.#########^#.###',
    '#...#.....#.#.<k#',
    '###.#.###D#.###.#',
    '#.#...#@..#...#.#',
    '#.#.###^#.#.#.#.#',
    '#E......D...#...#',
    '#################',
  ] },
  { name: 'Level 3', map: [
    '#################',
    '#k..#.....#.....#',
    '###.#.###.#.#.#.#',
    '#E#...#.#...D...#',
    '#.#####.#######.#',
    '#...D.#..@......#',
    '#v###.#.#.#v#.#.#',
    '#.D.#...#.#...#.#',
    '#.#.#.###.###.#.#',
    '#k#.....#.......#',
    '#################',
  ] },
  { name: 'Level 4', map: [
    '#################',
    '#...#..k......<.#',
    '#D#.###.###D#.###',
    '#@..#...#...#...#',
    '#.###.###D#####.#',
    '#.<.#..E#.#.....#',
    '#.#.###.#.#.###.#',
    '#.#k....#.#...#.#',
    '#.#######.#.#.#.#',
    '#....k......#k..#',
    '#################',
  ] },
  { name: 'Level 5', map: [
    '#################',
    '#.#...#@.k#.....#',
    '#.#.#.#.#.###.#.#',
    '#k..<.#.#.D.D.#.#',
    '#####.#v#####^#D#',
    '#.#k..#...#.....#',
    '#.#.#####.#.###.#',
    '#.........#.#..k#',
    '#.###.#####.#.#^#',
    '#...D.#..E......#',
    '#################',
  ] },
  { name: 'Level 6', map: [
    '#################',
    '#.#.....D.......#',
    '#.#.#######.#.#.#',
    '#.#.....#.....>.#',
    '#.#.#.#.#######.#',
    '#..k#k#@..#...#.#',
    '###.#.#.#.#.###.#',
    '#...#.D.<.#.D.#.#',
    '#.#.###.###.#.#.#',
    '#......k#..E#...#',
    '#################',
  ] },
];

const TILE = 32;
const ONE_WAY = { '>': [1, 0], '<': [-1, 0], '^': [0, -1], 'v': [0, 1] };
const DIRS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let levelIndex = 0;
let state;

function startState(level) {
  const y = level.map.findIndex((row) => row.includes('@'));
  return { x: level.map[y].indexOf('@'), y, keys: 0, used: [] };
}

// Returns the new state, or null when the move isn't allowed.
function tryMove(level, s, dx, dy) {
  const x = s.x + dx, y = s.y + dy;
  const tile = level.map[y][x];
  if (tile === '#') return null;
  const way = ONE_WAY[tile];
  if (way && (way[0] !== dx || way[1] !== dy)) return null;
  const id = `${x},${y}`;
  let { keys, used } = s;
  if (tile === 'k' && !used.includes(id)) { keys++; used = [...used, id]; }
  if (tile === 'D' && !used.includes(id)) {
    if (keys === 0) return null;
    keys--;
    used = [...used, id];
  }
  return { x, y, keys, used };
}

function isWon(level, s) { return level.map[s.y][s.x] === 'E'; }

function draw() {
  const level = LEVELS[levelIndex];
  ctx.fillStyle = '#14161c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  level.map.forEach((row, y) => [...row].forEach((tile, x) => {
    if (tile === '#') { ctx.fillStyle = '#3a4152'; ctx.fillRect(x * TILE, y * TILE, TILE, TILE); return; }
    if (tile === '.' || tile === '@' || state.used.includes(`${x},${y}`)) return;
    ctx.fillStyle = { E: '#7ddc7d', k: '#ffd65c', D: '#c07a45' }[tile] ?? '#7aa2ff';
    ctx.fillText(tile, x * TILE + 11, y * TILE + 21);
  }));
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(state.x * TILE + 8, state.y * TILE + 8, 16, 16);
  ctx.fillText(`${level.name}   keys: ${state.keys}`, 8, level.map.length * TILE + 20);
}

document.addEventListener('keydown', (e) => {
  const dir = DIRS[e.code];
  if (!dir) return;
  const moved = tryMove(LEVELS[levelIndex], state, dir[0], dir[1]);
  if (!moved) return;
  state = moved;
  if (isWon(LEVELS[levelIndex], state)) {
    levelIndex = (levelIndex + 1) % LEVELS.length;
    state = startState(LEVELS[levelIndex]);
  }
});

state = startState(LEVELS[0]);
(function loop() { draw(); requestAnimationFrame(loop); })();
