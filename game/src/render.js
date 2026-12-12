// Board rendering + frame composition. Sprites live in sprites.js, HUD and
// overlays in hud.js, the fog-of-war minimap in minimap.js, shared effects
// (popups, pulse arrow, vignette) in effects.js — this file only paints the
// themed maze floor/walls/chalk and stacks the layers in order.
import { BOARD, VIEW } from './config.js';
import { cellIndex } from './maze.js';
import { drawFx, drawLanternVignette, drawPulseArrow, roundRect } from './effects.js';
import { drawButtons, drawHeader, drawMessage, drawOverlays, drawPanel } from './hud.js';
import {
  drawExit, drawGems, drawKey, drawPlayer, drawStartPost,
  drawTorches, drawTurnstiles, drawWisp,
} from './sprites.js';

function boardOrigin(run) {
  const cs = Math.min(BOARD.width / run.maze.cols, BOARD.height / run.maze.rows);
  return {
    cs,
    ox: BOARD.x + (BOARD.width - cs * run.maze.cols) / 2,
    oy: BOARD.y + (BOARD.height - cs * run.maze.rows) / 2,
  };
}

function drawBackground(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, '#0d1430');
  grad.addColorStop(1, '#070b1a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

// Deterministic per-cell speckle so floors have texture without randomness
// between frames or screenshot runs.
function speckle(ctx, x, y, ox, oy, cs) {
  let hash = (x * 374761393 + y * 668265263) >>> 0;
  ctx.fillStyle = 'rgba(60,40,20,0.13)';
  for (let i = 0; i < 2; i++) {
    hash = (hash * 1103515245 + 12345) >>> 0;
    const px = ox + (x + 0.18 + ((hash >> 8) % 64) / 100) * cs;
    const py = oy + (y + 0.18 + ((hash >> 16) % 64) / 100) * cs;
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1, cs * 0.035), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFloors(ctx, run, ox, oy, cs) {
  const { maze } = run;
  const theme = run.def.theme;
  for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
    const seen = run.seen.has(`${x},${y}`);
    const alt = (x + y) % 2 === 1;
    ctx.fillStyle = seen ? (alt ? theme.seenAlt : theme.seen) : (alt ? theme.dimAlt : theme.dim);
    ctx.fillRect(ox + x * cs, oy + y * cs, cs + 0.5, cs + 0.5);
    if (seen) speckle(ctx, x, y, ox, oy, cs);
  }
  // Chalk trail: where you have actually walked.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const key of run.chalk) {
    const [x, y] = key.split(',').map(Number);
    ctx.beginPath();
    ctx.arc(ox + (x + 0.5) * cs, oy + (y + 0.5) * cs, Math.max(2, cs * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWalls(ctx, run, ox, oy, cs) {
  const { maze } = run;
  const theme = run.def.theme;
  ctx.lineCap = 'square';
  const passes = [
    { color: 'rgba(0,0,0,0.35)', width: Math.max(5, cs * 0.26), dy: Math.max(2, cs * 0.07) },
    { color: theme.wall, width: Math.max(4, cs * 0.22), dy: 0 },
    { color: theme.wallEdge, width: Math.max(1.5, cs * 0.07), dy: 0 },
  ];
  for (const pass of passes) {
    ctx.strokeStyle = pass.color;
    ctx.lineWidth = pass.width;
    ctx.beginPath();
    for (let y = 0; y < maze.rows; y++) for (let x = 0; x < maze.cols; x++) {
      const walls = maze.walls[cellIndex(maze, x, y)];
      const px = ox + x * cs, py = oy + y * cs + pass.dy;
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
      if (x === maze.cols - 1 && (walls & 2)) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
      if (y === maze.rows - 1 && (walls & 4)) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
    }
    ctx.stroke();
  }
}

function drawBoard(ctx, run, now) {
  const { cs, ox, oy } = boardOrigin(run);
  ctx.fillStyle = '#0a0f22';
  roundRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.width + 12, BOARD.height + 12, 14); ctx.fill();

  drawFloors(ctx, run, ox, oy, cs);
  drawStartPost(ctx, run, ox, oy, cs);
  drawGems(ctx, run, ox, oy, cs, now);
  drawTorches(ctx, run, ox, oy, cs, now);
  if (run.key && !run.keyTaken) drawKey(ctx, run.key, ox, oy, cs, now);
  drawExit(ctx, run, ox, oy, cs, now);
  drawWalls(ctx, run, ox, oy, cs);
  drawTurnstiles(ctx, run, ox, oy, cs);
  drawLanternVignette(ctx, run, ox, oy, cs);
  for (const wisp of run.wisps) drawWisp(ctx, wisp, ox, oy, cs, now);
  drawPlayer(ctx, run, ox, oy, cs, now);
  if (run.totalTime < run.pulseUntil) drawPulseArrow(ctx, run, ox, oy, cs);
  drawFx(ctx, run, ox, oy, cs);
}

export function render(ctx, run, now) {
  drawBackground(ctx);
  drawHeader(ctx, run);
  drawBoard(ctx, run, now);
  drawPanel(ctx, run);
  if (run.screen === 'playing') drawMessage(ctx, run);
  drawOverlays(ctx, run);
  drawButtons(ctx, run);
}
