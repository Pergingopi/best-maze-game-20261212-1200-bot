// Fog-of-war minimap: only cells the lantern has revealed are drawn, chalk
// cells brighter, with player / exit / key / torch markers once seen.
import { PALETTE, PANEL } from './config.js';
import { roundRect } from './effects.js';
import { playerPosition } from './world.js';

export const MINIMAP_BOX_HEIGHT = 230;

export function drawMinimap(ctx, run) {
  const x0 = PANEL.x + 16, y0 = PANEL.y + 44, w = PANEL.width - 32, h = 150;
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, MINIMAP_BOX_HEIGHT, 14); ctx.fill();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🗺  MAP — explored only', x0, PANEL.y + 24);
  ctx.fillStyle = '#0a0f22';
  ctx.fillRect(x0, y0, w, h);
  const cs = Math.min(w / run.maze.cols, h / run.maze.rows);
  const ox = x0 + (w - cs * run.maze.cols) / 2;
  const oy = y0 + (h - cs * run.maze.rows) / 2;
  for (let y = 0; y < run.maze.rows; y++) for (let x = 0; x < run.maze.cols; x++) {
    if (!run.seen.has(`${x},${y}`)) continue;
    ctx.fillStyle = run.chalk.has(`${x},${y}`) ? '#f4e3ba' : '#5d6f9e';
    ctx.fillRect(ox + x * cs, oy + y * cs, cs - 0.5, cs - 0.5);
  }
  const dot = (cell, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cell.x + 0.5) * cs, oy + (cell.y + 0.5) * cs, r, 0, Math.PI * 2);
    ctx.fill();
  };
  if (run.seen.has(`${run.exit.x},${run.exit.y}`)) dot(run.exit, PALETTE.exit, Math.max(4, cs * 0.45));
  if (run.key && !run.keyTaken && run.seen.has(`${run.key.x},${run.key.y}`)) {
    dot(run.key, PALETTE.key, Math.max(3.5, cs * 0.4));
  }
  for (const gem of run.gems) {
    if (!gem.taken && run.seen.has(`${gem.x},${gem.y}`)) dot(gem, PALETTE.gem, Math.max(2, cs * 0.22));
  }
  for (const torch of run.torches) {
    if (!torch.taken && run.seen.has(`${torch.x},${torch.y}`)) dot(torch, PALETTE.torch, Math.max(3, cs * 0.34));
  }
  const pos = playerPosition(run);
  dot(pos, PALETTE.accent, Math.max(4.5, cs * 0.5));
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ox + (pos.x + 0.5) * cs, oy + (pos.y + 0.5) * cs, Math.max(4.5, cs * 0.5), 0, Math.PI * 2);
  ctx.stroke();
  const explored = Math.round((run.seen.size / (run.maze.cols * run.maze.rows)) * 100);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(`Explored ${explored}%  • you  • exit  • key  • torch`, x0, y0 + h + 20);
}
