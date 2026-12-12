// Shared canvas effects: rounded shapes, glows, floating score popups with
// spark bursts, the compass-pulse arrow, and the lantern vignette.
import { BOARD, PALETTE } from './config.js';
import { playerPosition, pulseTarget } from './world.js';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function glowCircle(ctx, cx, cy, radius, rgbaInner) {
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
  glow.addColorStop(0, rgbaInner);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

// Popups rise and fade; sparks fly on deterministic angles from the fx id.
export function drawFx(ctx, run, ox, oy, cs) {
  for (const fx of run.fx) {
    const age = run.totalTime - fx.born;
    if (age < 0 || age > fx.life) continue;
    const t = age / fx.life;
    const cx = ox + (fx.x + 0.5) * cs;
    const cy = oy + (fx.y + 0.5) * cs;
    ctx.save();
    ctx.globalAlpha = 1 - t * t;
    for (let i = 0; i < 8; i++) {
      const angle = ((fx.id * 37 + i * 45) % 360) * Math.PI / 180;
      const dist = cs * (0.25 + t * 0.75);
      ctx.fillStyle = fx.color;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * dist, cy + Math.sin(angle) * dist - t * cs * 0.4,
        Math.max(1.5, cs * 0.06 * (1 - t)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.font = `800 ${Math.max(14, cs * 0.52)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(7,11,26,0.85)';
    const labelY = cy - cs * (0.55 + t * 0.85);
    ctx.strokeText(fx.text, cx, labelY);
    ctx.fillStyle = fx.color;
    ctx.fillText(fx.text, cx, labelY);
    ctx.restore();
  }
}

export function drawPulseArrow(ctx, run, ox, oy, cs) {
  const pos = playerPosition(run);
  const target = pulseTarget(run);
  const cx = ox + (pos.x + 0.5) * cs, cy = oy + (pos.y + 0.5) * cs;
  const angle = Math.atan2(target.y - pos.y, target.x - pos.x);
  // Dashed sight-line toward the target, then the arrowhead at the player.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,201,60,0.45)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(ox + (target.x + 0.5) * cs, oy + (target.y + 0.5) * cs);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.fillStyle = PALETTE.gold;
  ctx.strokeStyle = '#7c4d00'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cs * 1.15, 0);
  ctx.lineTo(cs * 0.55, -cs * 0.3);
  ctx.lineTo(cs * 0.68, 0);
  ctx.lineTo(cs * 0.55, cs * 0.3);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Soft darkness away from the lantern — atmosphere without hiding the maze:
// the whole board (and the EXIT) stays readable, explored or not.
export function drawLanternVignette(ctx, run, ox, oy, cs) {
  const pos = playerPosition(run);
  const cx = ox + (pos.x + 0.5) * cs, cy = oy + (pos.y + 0.5) * cs;
  const radius = cs * (run.revealRadius + 3.2);
  const grad = ctx.createRadialGradient(cx, cy, radius * 0.45, cx, cy, radius * 1.9);
  grad.addColorStop(0, 'rgba(5,8,20,0)');
  grad.addColorStop(1, 'rgba(5,8,20,0.34)');
  ctx.fillStyle = grad;
  ctx.fillRect(BOARD.x, BOARD.y, BOARD.width, BOARD.height);
}
