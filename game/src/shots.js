// Deterministic screenshot staging (?shot=play|title|deep|victory&seed=7).
// Scenes are staged by really walking the player through the world rules —
// gems, key, chalk trail and fog-of-war all end up exactly as in live play.
import { bfsPath } from './maze.js';
import { addFx, loadLevel, walkPathInstantly } from './world.js';

function walkTowards(run, goal, fraction = 1) {
  const path = bfsPath(run.maze, run.player.cell, goal);
  const steps = Math.max(1, Math.floor((path.length - 1) * fraction));
  walkPathInstantly(run, path.slice(0, steps + 1));
  return path;
}

function placeWispInView(run) {
  // Park the first wisp a few cells ahead on the route to the exit, in plain sight.
  if (!run.wisps.length) return;
  const ahead = bfsPath(run.maze, run.player.cell, run.exit);
  const spot = ahead[Math.min(5, ahead.length - 1)] || run.player.cell;
  const wisp = run.wisps[0];
  wisp.cell = { ...spot }; wisp.from = { ...spot }; wisp.to = { ...spot };
  wisp.progress = 1; wisp.path = [];
  run.seen.add(`${spot.x},${spot.y}`);
}

function stagePlay(run) {
  loadLevel(run, 1); // Level 2 — first locked gate, first wisp, turnstiles + torch.
  run.screen = 'playing';
  walkTowards(run, run.key, 1);            // detour to the brass key
  walkTowards(run, run.exit, 0.38);        // then part-way to the gate
  run.totalTime = 74.6;
  run.levelTime = 19.4;
  run.totalStars = 3;
  run.levelStars = [3];
  run.pulseCharges = 2;
  run.pulseUntil = run.totalTime + 2;
  run.stamina = 68;
  run.fx = [];
  addFx(run, run.player.cell.x, run.player.cell.y, 'KEY +250', '#ffd94d');
  run.message = 'Key held — compass pulse points to the EXIT!';
  run.messageUntil = run.totalTime + 30;
  placeWispInView(run);
}

function stageDeep(run) {
  run.totalTime = 196.4;
  run.totalSteps = 438;
  run.totalScore = 2150;
  run.totalGems = 17;
  loadLevel(run, 4); // Level 5 — the biggest maze, four wisps.
  run.screen = 'playing';
  walkTowards(run, run.key, 0.62);
  run.levelTime = 58.2;
  run.totalStars = 9;
  run.levelStars = [3, 2, 2, 2];
  run.pulseCharges = 1;
  run.pulseUntil = run.totalTime + 2;
  run.stamina = 44;
  run.message = 'Deep in the Heart — the key is still out there…';
  run.messageUntil = run.totalTime + 30;
  placeWispInView(run);
}

function stageVictory(run) {
  run.totalTime = 312.8;
  run.totalSteps = 689;
  run.totalScore = 3400;
  run.totalGems = 31;
  run.wispHits = 2;
  loadLevel(run, 4);
  run.screen = 'playing';
  run.levelStars = [3, 3, 2, 3];
  run.totalStars = 11;
  walkTowards(run, run.key, 1);
  run.levelTime = run.parTime * 1.1; // a strong but human final level: ★★★ pace
  walkTowards(run, run.exit, 1); // arriving with the key triggers the real victory screen
  run.fx = []; // clean backdrop behind the victory overlay
}

export function stageShot(run, shot) {
  if (shot === 'title') { loadLevel(run, 0); run.screen = 'title'; }
  else if (shot === 'play') stagePlay(run);
  else if (shot === 'deep') stageDeep(run);
  else if (shot === 'victory') stageVictory(run);
  else return false;
  return true;
}
