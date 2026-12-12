// World state and rules: movement (input queue + instant reverse), wisps
// (patrol, then hunt when close), fog-of-war memory, torches that widen the
// lantern, one-way turnstiles (enforced in maze.js), par + star scoring.
import { LEVELS, TUNING } from './config.js';
import { DIRS, bfsDistances, bfsPath, canMove, cellIndex, generateLevel, openNeighbours } from './maze.js';
import { makeRng, pick } from './random.js';

export function createRun(seed) {
  const run = {
    seed, screen: 'title', levelIndex: 0,
    totalTime: 0, totalSteps: 0, totalScore: 0, totalGems: 0, wispHits: 0,
    totalStars: 0, levelStars: [],
    message: '', messageUntil: 0, events: [], fx: [], fxSeq: 0,
  };
  loadLevel(run, 0);
  return run;
}

export function loadLevel(run, levelIndex) {
  const def = LEVELS[levelIndex];
  const levelSeed = run.seed * 7919 + levelIndex * 104729 + 13;
  const built = generateLevel(def, levelSeed);
  run.levelIndex = levelIndex;
  run.def = def;
  run.maze = built.maze;
  run.start = built.start;
  run.exit = built.exit;
  run.key = built.key;
  run.gems = built.gems;
  run.torches = built.torches;
  run.torchesTaken = 0;
  run.revealRadius = TUNING.revealRadius;
  run.parSteps = built.parSteps;
  run.parTime = Math.max(6, Math.round(built.parSteps * TUNING.parSecondsPerStep));
  run.solution = built.solution;
  run.hasKey = !def.needsKey;
  run.keyTaken = false;
  run.gemsTaken = 0;
  run.levelTime = 0;
  run.levelSteps = 0;
  run.pulseCharges = TUNING.pulseChargesPerLevel;
  run.pulseUntil = 0;
  run.stamina = TUNING.staminaMax;
  run.seen = new Set();
  run.chalk = new Set();
  run.player = {
    cell: { ...built.start }, from: { ...built.start }, to: { ...built.start },
    progress: 1, facing: 'east', queue: [], travelDir: null, moving: false,
  };
  run.fx = [];
  run.wisps = built.wispSpawns.map((spawn, i) => ({
    cell: { ...spawn }, from: { ...spawn }, to: { ...spawn }, progress: 1,
    path: [], rng: makeRng(levelSeed + 500 + i), phase: i * 1.7,
  }));
  revealAround(run, run.player.cell);
  run.chalk.add(`${run.player.cell.x},${run.player.cell.y}`);
}

function revealAround(run, center) {
  const r = run.revealRadius || TUNING.revealRadius;
  for (let y = center.y - r; y <= center.y + r; y++) {
    for (let x = center.x - r; x <= center.x + r; x++) {
      if (x < 0 || y < 0 || x >= run.maze.cols || y >= run.maze.rows) continue;
      if (Math.hypot(x - center.x, y - center.y) <= r + 0.4) run.seen.add(`${x},${y}`);
    }
  }
}

export function playerPosition(run) {
  const p = run.player;
  return {
    x: p.from.x + (p.to.x - p.from.x) * p.progress,
    y: p.from.y + (p.to.y - p.from.y) * p.progress,
  };
}

export function wispPosition(wisp) {
  return {
    x: wisp.from.x + (wisp.to.x - wisp.from.x) * wisp.progress,
    y: wisp.from.y + (wisp.to.y - wisp.from.y) * wisp.progress,
  };
}

function say(run, text, seconds = 2.6) {
  run.message = text;
  run.messageUntil = run.totalTime + seconds;
}

function emit(run, type) { run.events.push(type); }

// Floating score popups + spark bursts, rendered by effects.js. Positions and
// spark angles derive from a sequence counter, never Math.random, so staged
// screenshot scenes stay deterministic.
export function addFx(run, x, y, text, color) {
  run.fx.push({ id: run.fxSeq++, x, y, text, color, born: run.totalTime, life: 1.15 });
  if (run.fx.length > 24) run.fx.splice(0, run.fx.length - 24);
}

// Input feel: a 2-deep direction queue (tap a turn early and it is remembered
// at the junction), plus an instant mid-cell reverse — pressing the opposite
// direction swaps the current step instead of waiting for the cell boundary.
export function queueDirection(run, dirName) {
  const p = run.player;
  const dir = DIRS.find((d) => d.name === dirName);
  if (!dir) return;
  p.facing = dirName;
  if (p.moving && p.travelDir && dir.bit === p.travelDir.opposite) {
    const back = { ...p.from };
    p.from = { ...p.to };
    p.to = back;
    p.progress = 1 - p.progress;
    p.travelDir = dir;
    p.queue = [];
    return;
  }
  if (p.queue[p.queue.length - 1] !== dir) {
    p.queue.push(dir);
    if (p.queue.length > 2) p.queue.shift();
  }
}

function tryStartStep(run) {
  const p = run.player;
  while (p.queue.length) {
    const dir = p.queue[0];
    if (!canMove(run.maze, p.cell.x, p.cell.y, dir)) { p.queue.shift(); continue; }
    p.queue.shift();
    p.from = { ...p.cell };
    p.to = { x: p.cell.x + dir.dx, y: p.cell.y + dir.dy };
    p.progress = 0;
    p.moving = true;
    p.travelDir = dir;
    p.facing = dir.name;
    return true;
  }
  return false;
}

function arriveAtCell(run) {
  const p = run.player;
  p.cell = { ...p.to };
  p.from = { ...p.to };
  p.progress = 1;
  p.moving = false;
  run.levelSteps++;
  run.totalSteps++;
  run.chalk.add(`${p.cell.x},${p.cell.y}`);
  revealAround(run, p.cell);
  emit(run, 'step');

  for (const gem of run.gems) {
    if (!gem.taken && gem.x === p.cell.x && gem.y === p.cell.y) {
      gem.taken = true;
      run.gemsTaken++;
      run.totalGems++;
      run.totalScore += TUNING.gemScore;
      emit(run, 'gem');
      addFx(run, p.cell.x, p.cell.y, `+${TUNING.gemScore}`, '#37d5e8');
      say(run, `Gem claimed  +${TUNING.gemScore}`);
    }
  }
  if (run.key && !run.keyTaken && run.key.x === p.cell.x && run.key.y === p.cell.y) {
    run.keyTaken = true;
    run.hasKey = true;
    run.totalScore += TUNING.keyScore;
    emit(run, 'key');
    addFx(run, p.cell.x, p.cell.y, `KEY +${TUNING.keyScore}`, '#ffd94d');
    say(run, `Brass key found! The exit gate can open.  +${TUNING.keyScore}`, 3.4);
  }
  for (const torch of run.torches) {
    if (!torch.taken && torch.x === p.cell.x && torch.y === p.cell.y) {
      torch.taken = true;
      run.torchesTaken++;
      run.totalScore += TUNING.torchScore;
      run.revealRadius = Math.min(TUNING.revealRadiusMax, run.revealRadius + 1);
      revealAround(run, p.cell);
      emit(run, 'torch');
      addFx(run, p.cell.x, p.cell.y, `TORCH +${TUNING.torchScore}`, '#ff9a3c');
      say(run, `Torch lit — your lantern now reveals radius ${run.revealRadius}.  +${TUNING.torchScore}`, 3.2);
    }
  }
  if (p.cell.x === run.exit.x && p.cell.y === run.exit.y) {
    if (run.hasKey) completeLevel(run);
    else { emit(run, 'locked'); say(run, 'The exit gate is locked — find the brass key first.', 3.2); }
  }
}

// Stars judge the route against par (optimal start->key->exit under one-way
// rules): 3 for a near-optimal clean run, 2 for a solid one, 1 for escaping.
function starsForRatios(stepRatio, timeRatio) {
  if (stepRatio <= 1.3 && timeRatio <= 1.25) return 3;
  if (stepRatio <= 1.9 && timeRatio <= 1.9) return 2;
  return 1;
}

export function starsFor(run) {
  return starsForRatios(
    run.levelSteps / Math.max(1, run.parSteps),
    run.levelTime / Math.max(1, run.parTime));
}

// Live pace: project the finish from here — steps already taken plus the
// optimal remaining route (via the key if needed), time likewise. This is
// the star rating you are on track for if you walk clean from now on.
export function paceStars(run) {
  const fromPlayer = bfsDistances(run.maze, run.player.cell);
  const distTo = (cell) => Math.max(0, fromPlayer[cellIndex(run.maze, cell.x, cell.y)]);
  let remaining = distTo(run.exit);
  if (run.key && !run.hasKey) {
    const keyToExit = bfsPath(run.maze, run.key, run.exit).length - 1;
    remaining = distTo(run.key) + keyToExit;
  }
  const projectedSteps = run.levelSteps + remaining;
  const projectedTime = run.levelTime + remaining * TUNING.parSecondsPerStep;
  return starsForRatios(
    projectedSteps / Math.max(1, run.parSteps),
    projectedTime / Math.max(1, run.parTime));
}

function completeLevel(run) {
  const timeBonus = Math.max(0, 300 - Math.floor(run.levelTime) * 2);
  const parBonus = run.levelSteps <= run.parSteps ? 200
    : run.levelSteps <= run.parSteps * 1.3 ? 100 : 0;
  run.lastStars = starsFor(run);
  run.levelStars[run.levelIndex] = run.lastStars;
  run.totalStars = run.levelStars.reduce((sum, s) => sum + (s || 0), 0);
  run.totalScore += TUNING.levelClearScore + timeBonus + parBonus;
  run.lastLevelBonus = TUNING.levelClearScore + timeBonus + parBonus;
  run.lastParBonus = parBonus;
  addFx(run, run.exit.x, run.exit.y, '★'.repeat(run.lastStars), '#ffc93c');
  emit(run, run.levelIndex === LEVELS.length - 1 ? 'victory' : 'gate');
  run.screen = run.levelIndex === LEVELS.length - 1 ? 'victory' : 'levelComplete';
}

export function advanceLevel(run) {
  if (run.levelIndex < LEVELS.length - 1) {
    loadLevel(run, run.levelIndex + 1);
    run.screen = 'playing';
    say(run, `Level ${run.levelIndex + 1} — ${run.def.name}`, 3);
  }
}

export function fireCompassPulse(run) {
  if (run.screen !== 'playing') return;
  if (run.pulseCharges <= 0) { say(run, 'No compass pulses left this level.'); return; }
  run.pulseCharges--;
  run.pulseUntil = run.totalTime + TUNING.pulseSeconds;
  emit(run, 'pulse');
  say(run, run.hasKey ? 'Compass pulse: follow the gold arrow to the EXIT.' : 'Compass pulse: gold arrow points to the KEY.', 2.2);
}

export function pulseTarget(run) {
  return run.hasKey || !run.key ? run.exit : run.key;
}

function updatePlayer(run, dt, input) {
  const p = run.player;
  const sprinting = input.sprint && run.stamina > 1 && (p.moving || p.queue.length);
  if (sprinting) run.stamina = Math.max(0, run.stamina - TUNING.staminaDrainPerSecond * dt);
  else run.stamina = Math.min(TUNING.staminaMax, run.stamina + TUNING.staminaRegenPerSecond * dt);

  if (!p.moving) tryStartStep(run);
  if (!p.moving) return;
  const speed = TUNING.walkCellsPerSecond * (sprinting ? TUNING.sprintMultiplier : 1);
  p.progress += speed * dt;
  while (p.progress >= 1 && run.screen === 'playing') {
    const carry = p.progress - 1;
    arriveAtCell(run);
    if (run.screen !== 'playing') return;
    if (!tryStartStep(run)) break;
    p.progress = carry;
  }
  if (!p.moving) p.progress = 1;
}

function updateWisp(run, wisp, dt) {
  if (wisp.progress >= 1) {
    wisp.cell = { ...wisp.to };
    // Deep levels: a wisp that can reach you within huntRadius stops patrolling
    // and paths straight at you (one-way rules apply to it too). Break line of
    // route — get farther than the radius — and it drifts back to patrol.
    const huntRadius = run.def.huntRadius || 0;
    let hunting = false;
    if (huntRadius > 0) {
      const dist = bfsDistances(run.maze, wisp.cell);
      const toPlayer = dist[cellIndex(run.maze, run.player.cell.x, run.player.cell.y)];
      if (toPlayer >= 0 && toPlayer <= huntRadius) {
        wisp.path = bfsPath(run.maze, wisp.cell, run.player.cell).slice(1);
        hunting = wisp.path.length > 0;
      }
    }
    wisp.hunting = hunting;
    if (!hunting && !wisp.path.length) {
      // Patrol: pick a random reachable cell and path to it, forever.
      const goal = {
        x: Math.floor(wisp.rng() * run.maze.cols),
        y: Math.floor(wisp.rng() * run.maze.rows),
      };
      wisp.path = bfsPath(run.maze, wisp.cell, goal).slice(1);
      if (!wisp.path.length) {
        const options = openNeighbours(run.maze, wisp.cell.x, wisp.cell.y);
        if (options.length) wisp.path = [pick(wisp.rng, options)];
      }
    }
    if (wisp.path.length) {
      wisp.from = { ...wisp.cell };
      wisp.to = wisp.path.shift();
      wisp.progress = 0;
    }
  }
  const speed = run.def.wispSpeed || 2.1;
  wisp.progress = Math.min(1, wisp.progress + speed * dt);
}

function checkWispTouch(run) {
  const pos = playerPosition(run);
  for (const wisp of run.wisps) {
    const wp = wispPosition(wisp);
    if (Math.hypot(pos.x - wp.x, pos.y - wp.y) < 0.42) {
      run.wispHits++;
      run.totalTime += TUNING.wispTimePenaltySeconds;
      run.levelTime += TUNING.wispTimePenaltySeconds;
      run.totalScore = Math.max(0, run.totalScore - 150);
      const p = run.player;
      p.cell = { ...run.start }; p.from = { ...run.start }; p.to = { ...run.start };
      p.progress = 1; p.moving = false; p.queue = []; p.travelDir = null;
      addFx(run, run.start.x, run.start.y, `+${TUNING.wispTimePenaltySeconds}s`, '#c792ff');
      revealAround(run, p.cell);
      emit(run, 'wisp');
      say(run, `A wisp caught you! Back to the lantern post, +${TUNING.wispTimePenaltySeconds}s penalty.`, 3.4);
      return;
    }
  }
}

export function updateWorld(run, dt, input) {
  if (run.screen !== 'playing') return;
  run.totalTime += dt;
  run.levelTime += dt;
  run.fx = run.fx.filter((fx) => run.totalTime - fx.born < fx.life);
  updatePlayer(run, dt, input);
  if (run.screen !== 'playing') return;
  for (const wisp of run.wisps) updateWisp(run, wisp, dt);
  checkWispTouch(run);
}

// Instantly walk the player along a real path (used to stage screenshot scenes honestly:
// every step goes through the same arrival rules — gems, key, chalk, fog all update).
export function walkPathInstantly(run, path) {
  run.screen = 'playing';
  for (const cell of path.slice(1)) {
    const p = run.player;
    p.from = { ...p.cell };
    p.to = { ...cell };
    p.progress = 1;
    p.facing = cell.x > p.cell.x ? 'east' : cell.x < p.cell.x ? 'west' : cell.y > p.cell.y ? 'south' : 'north';
    arriveAtCell(run);
    if (run.screen !== 'playing') break;
  }
}

export function formatTime(seconds) {
  const total = Math.floor(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export { cellIndex };
