// Maze generation: recursive backtracker, partial braiding (loops), BFS placement.
// Walls are a bitmask per cell: 1=N, 2=E, 4=S, 8=W.
// Turnstiles are one-way edges on top of open passages: maze.oneWays holds
// "x,y>nx,ny" for the allowed direction; the reverse crossing is blocked.
// Every BFS / canMove below is direction-aware, so wisps, par and screenshot
// staging all obey the same one-way rules as the player.
import { makeRng, randomInt, shuffled } from './random.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, bit: 1, opposite: 4 },
  { name: 'east', dx: 1, dy: 0, bit: 2, opposite: 8 },
  { name: 'south', dx: 0, dy: 1, bit: 4, opposite: 1 },
  { name: 'west', dx: -1, dy: 0, bit: 8, opposite: 2 },
];

export const cellIndex = (maze, x, y) => y * maze.cols + x;
export const inBounds = (maze, x, y) => x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;

export function openNeighbours(maze, x, y) {
  const out = [];
  for (const dir of DIRS) {
    if (canMove(maze, x, y, dir)) out.push({ x: x + dir.dx, y: y + dir.dy, dir });
  }
  return out;
}

export const edgeKey = (x, y, nx, ny) => `${x},${y}>${nx},${ny}`;

// True when a turnstile on this edge allows only the opposite crossing.
export function isTurnstileBlocked(maze, x, y, dir) {
  if (!maze.oneWays || !maze.oneWays.size) return false;
  const nx = x + dir.dx, ny = y + dir.dy;
  return maze.oneWays.has(edgeKey(nx, ny, x, y)) && !maze.oneWays.has(edgeKey(x, y, nx, ny));
}

export function canMove(maze, x, y, dir) {
  return !(maze.walls[cellIndex(maze, x, y)] & dir.bit)
    && inBounds(maze, x + dir.dx, y + dir.dy)
    && !isTurnstileBlocked(maze, x, y, dir);
}

function carvePassage(maze, x, y, dir) {
  maze.walls[cellIndex(maze, x, y)] &= ~dir.bit;
  maze.walls[cellIndex(maze, x + dir.dx, y + dir.dy)] &= ~dir.opposite;
}

function carvePerfectMaze(maze, rng) {
  const visited = new Uint8Array(maze.cols * maze.rows);
  const stack = [{ x: 0, y: 0 }];
  visited[0] = 1;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const options = shuffled(rng, DIRS).filter((dir) => {
      const nx = current.x + dir.dx, ny = current.y + dir.dy;
      return inBounds(maze, nx, ny) && !visited[cellIndex(maze, nx, ny)];
    });
    if (!options.length) { stack.pop(); continue; }
    const dir = options[0];
    carvePassage(maze, current.x, current.y, dir);
    const next = { x: current.x + dir.dx, y: current.y + dir.dy };
    visited[cellIndex(maze, next.x, next.y)] = 1;
    stack.push(next);
  }
}

// Knock out a share of remaining interior walls so dead ends become loops to escape through.
function braidMaze(maze, rng, fraction) {
  const candidates = [];
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    for (const dir of [DIRS[1], DIRS[2]]) { // east + south cover each wall once
      const nx = x + dir.dx, ny = y + dir.dy;
      if (inBounds(maze, nx, ny) && (maze.walls[cellIndex(maze, x, y)] & dir.bit)) {
        candidates.push({ x, y, dir });
      }
    }
  }
  const removeCount = Math.floor(candidates.length * fraction);
  for (const wall of shuffled(rng, candidates).slice(0, removeCount)) {
    carvePassage(maze, wall.x, wall.y, wall.dir);
  }
}

export function bfsDistances(maze, start) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [start];
  dist[cellIndex(maze, start.x, start.y)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const next of openNeighbours(maze, cell.x, cell.y)) {
      const i = cellIndex(maze, next.x, next.y);
      if (dist[i] === -1) { dist[i] = dist[cellIndex(maze, cell.x, cell.y)] + 1; queue.push(next); }
    }
  }
  return dist;
}

export function bfsPath(maze, start, goal) {
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [start];
  prev[cellIndex(maze, start.x, start.y)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    if (cell.x === goal.x && cell.y === goal.y) break;
    for (const next of openNeighbours(maze, cell.x, cell.y)) {
      const i = cellIndex(maze, next.x, next.y);
      if (prev[i] === -2) { prev[i] = cellIndex(maze, cell.x, cell.y); queue.push(next); }
    }
  }
  if (prev[cellIndex(maze, goal.x, goal.y)] === -2) return [];
  const path = [];
  let cursor = cellIndex(maze, goal.x, goal.y);
  while (cursor !== -1) {
    path.push({ x: cursor % maze.cols, y: Math.floor(cursor / maze.cols) });
    cursor = prev[cursor];
  }
  return path.reverse();
}

function farthestCell(maze, dist, excluded) {
  let best = null, bestDist = -1;
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const d = dist[cellIndex(maze, x, y)];
    if (d > bestDist && !excluded.has(`${x},${y}`)) { bestDist = d; best = { x, y }; }
  }
  return best;
}

// Cells that can still reach `goal` following directed edges (reverse BFS:
// predecessors of a cell are its in-bounds neighbours that may move into it).
function cellsThatCanReach(maze, goal) {
  const seen = new Set([`${goal.x},${goal.y}`]);
  const queue = [goal];
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head];
    for (const dir of DIRS) {
      const ux = cell.x - dir.dx, uy = cell.y - dir.dy;
      if (!inBounds(maze, ux, uy) || seen.has(`${ux},${uy}`)) continue;
      if (canMove(maze, ux, uy, dir)) { seen.add(`${ux},${uy}`); queue.push({ x: ux, y: uy }); }
    }
  }
  return seen;
}

// Place one-way turnstiles on open edges. A gate is accepted only if the maze
// stays fully traversable both ways that matter: start still reaches every
// cell, and every cell can still reach the exit — so a turnstile can force a
// longer route, but can never soft-lock the player, key, gems or torches.
function placeTurnstiles(maze, rng, count, start, exit) {
  maze.oneWays = new Set();
  maze.turnstiles = [];
  if (!count) return;
  const total = maze.cols * maze.rows;
  const candidates = [];
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    for (const dir of [DIRS[1], DIRS[2]]) { // east + south cover each edge once
      if (canMove(maze, x, y, dir)) candidates.push({ x, y, dir });
    }
  }
  let attempts = 0;
  for (const edge of shuffled(rng, candidates)) {
    if (maze.turnstiles.length >= count || attempts++ > 90) break;
    const nx = edge.x + edge.dir.dx, ny = edge.y + edge.dir.dy;
    // Random allowed direction; keep gates away from the start/exit doorsteps.
    const forward = rng() < 0.5;
    const gate = forward
      ? { from: { x: edge.x, y: edge.y }, to: { x: nx, y: ny }, dir: edge.dir }
      : { from: { x: nx, y: ny }, to: { x: edge.x, y: edge.y },
          dir: DIRS.find((d) => d.bit === edge.dir.opposite) };
    const nearDoor = [start, exit].some((c) =>
      Math.abs(c.x - gate.from.x) + Math.abs(c.y - gate.from.y) <= 1
      || Math.abs(c.x - gate.to.x) + Math.abs(c.y - gate.to.y) <= 1);
    if (nearDoor) continue;
    const key = edgeKey(gate.from.x, gate.from.y, gate.to.x, gate.to.y);
    maze.oneWays.add(key);
    const fromStart = bfsDistances(maze, start);
    const reachesAll = fromStart.every((d) => d >= 0);
    const canEscape = cellsThatCanReach(maze, exit).size === total;
    if (reachesAll && canEscape) maze.turnstiles.push(gate);
    else maze.oneWays.delete(key);
  }
}

// Build one level: exit at the BFS-farthest cell, key on a far branch, gems scattered deep.
export function generateLevel(levelDef, seed) {
  const rng = makeRng(seed);
  const maze = {
    cols: levelDef.cols, rows: levelDef.rows,
    walls: new Uint8Array(levelDef.cols * levelDef.rows).fill(15),
  };
  carvePerfectMaze(maze, rng);
  braidMaze(maze, rng, levelDef.braid);

  const start = { x: 0, y: levelDef.rows - 1 };
  const fromStart = bfsDistances(maze, start);
  const exit = farthestCell(maze, fromStart, new Set([`${start.x},${start.y}`]));
  const fromExit = bfsDistances(maze, exit);

  let key = null;
  if (levelDef.needsKey) {
    // A cell far from both start and exit: a genuine detour, never on the doorstep.
    let bestScore = -1;
    for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
      if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
      const score = Math.min(fromStart[cellIndex(maze, x, y)], fromExit[cellIndex(maze, x, y)]);
      if (score > bestScore) { bestScore = score; key = { x, y }; }
    }
  }

  const reserved = new Set([`${start.x},${start.y}`, `${exit.x},${exit.y}`]);
  if (key) reserved.add(`${key.x},${key.y}`);
  const gemSpots = [];
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    if (!reserved.has(`${x},${y}`) && fromStart[cellIndex(maze, x, y)] >= 4) gemSpots.push({ x, y });
  }
  const gems = shuffled(rng, gemSpots).slice(0, levelDef.gems)
    .map((spot, i) => ({ ...spot, id: i, taken: false }));

  const wispSpawns = [];
  const spawnSpots = gemSpots.filter((s) => fromStart[cellIndex(maze, s.x, s.y)] >= 8);
  for (const spot of shuffled(rng, spawnSpots)) {
    if (wispSpawns.length >= levelDef.wisps) break;
    if (wispSpawns.every((w) => Math.abs(w.x - spot.x) + Math.abs(w.y - spot.y) >= 6)) {
      wispSpawns.push(spot);
    }
  }
  while (wispSpawns.length < levelDef.wisps && spawnSpots.length) {
    wispSpawns.push(spawnSpots[randomInt(rng, spawnSpots.length)]);
  }

  // Torches: a detour that widens the lantern radius for the rest of the level.
  const occupied = new Set(reserved);
  for (const g of gems) occupied.add(`${g.x},${g.y}`);
  for (const w of wispSpawns) occupied.add(`${w.x},${w.y}`);
  const torchSpots = gemSpots.filter((s) =>
    !occupied.has(`${s.x},${s.y}`) && fromStart[cellIndex(maze, s.x, s.y)] >= 6);
  const torches = shuffled(rng, torchSpots).slice(0, levelDef.torches || 0)
    .map((spot, i) => ({ ...spot, id: i, taken: false }));

  // Turnstiles last, validated against the finished maze (see placeTurnstiles).
  placeTurnstiles(maze, rng, levelDef.turnstiles || 0, start, exit);

  // Par = the honest optimal route under one-way rules: start -> key -> exit.
  const legA = bfsPath(maze, start, key || exit).length - 1;
  const legB = key ? bfsPath(maze, key, exit).length - 1 : 0;
  const parSteps = legA + legB;

  return { maze, start, exit, key, gems, torches, wispSpawns, parSteps,
           solution: bfsPath(maze, start, exit) };
}
