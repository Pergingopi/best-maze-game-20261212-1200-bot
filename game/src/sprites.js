// Board sprites: start post, gems, torches, brass key, exit gate, one-way
// turnstile chevrons, wisps, and the lantern-bearer. Pure drawing — all
// rules live in world.js / maze.js.
import { PALETTE } from './config.js';
import { glowCircle, roundRect } from './effects.js';
import { playerPosition, wispPosition } from './world.js';

export function drawStartPost(ctx, run, ox, oy, cs) {
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(ox + (run.start.x + 0.42) * cs, oy + (run.start.y + 0.25) * cs, cs * 0.16, cs * 0.6);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(ox + (run.start.x + 0.5) * cs, oy + (run.start.y + 0.28) * cs, cs * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGems(ctx, run, ox, oy, cs, now) {
  for (const gem of run.gems) {
    if (gem.taken) continue;
    const cx = ox + (gem.x + 0.5) * cs;
    const cy = oy + (gem.y + 0.5) * cs + Math.sin(now / 350 + gem.id) * cs * 0.05;
    const r = cs * 0.24;
    ctx.fillStyle = PALETTE.gem;
    ctx.strokeStyle = '#0b5d6b'; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r * 0.75, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r * 0.75, cy);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(cx - r * 0.25, cy - r * 0.3, r * 0.18, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawTorches(ctx, run, ox, oy, cs, now) {
  for (const torch of run.torches) {
    if (torch.taken) continue;
    const cx = ox + (torch.x + 0.5) * cs;
    const cy = oy + (torch.y + 0.5) * cs;
    glowCircle(ctx, cx, cy, cs * 1.05, 'rgba(255,154,60,0.5)');
    // Handle + flickering flame.
    ctx.fillStyle = '#6b4218';
    ctx.fillRect(cx - cs * 0.06, cy, cs * 0.12, cs * 0.42);
    const flick = Math.sin(now / 90 + torch.id * 2.1) * cs * 0.04;
    ctx.fillStyle = PALETTE.torch;
    ctx.beginPath();
    ctx.moveTo(cx, cy - cs * 0.44 + flick);
    ctx.quadraticCurveTo(cx + cs * 0.22, cy - cs * 0.1, cx + cs * 0.13, cy + cs * 0.08);
    ctx.quadraticCurveTo(cx, cy + cs * 0.18, cx - cs * 0.13, cy + cs * 0.08);
    ctx.quadraticCurveTo(cx - cs * 0.22, cy - cs * 0.1, cx, cy - cs * 0.44 + flick);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.ellipse(cx, cy - cs * 0.08, cs * 0.08, cs * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawKey(ctx, key, ox, oy, cs, now) {
  const cx = ox + (key.x + 0.5) * cs;
  const cy = oy + (key.y + 0.5) * cs + Math.sin(now / 300) * 2;
  glowCircle(ctx, cx, cy, cs * 0.9, 'rgba(255,217,77,0.55)');
  ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = Math.max(2.5, cs * 0.1);
  ctx.fillStyle = PALETTE.key;
  ctx.beginPath(); ctx.arc(cx - cs * 0.14, cy - cs * 0.1, cs * 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + cs * 0.34, cy + cs * 0.3);
  ctx.moveTo(cx + cs * 0.2, cy + cs * 0.16);
  ctx.lineTo(cx + cs * 0.32, cy + cs * 0.08);
  ctx.stroke();
  ctx.fillStyle = '#8a5a00';
  ctx.font = `800 ${Math.max(11, Math.min(15, cs * 0.42))}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('KEY', cx, key.y === 0 ? cy + cs * 0.68 : cy - cs * 0.62);
}

export function drawExit(ctx, run, ox, oy, cs, now) {
  const cx = ox + (run.exit.x + 0.5) * cs;
  const cy = oy + (run.exit.y + 0.5) * cs;
  const pulse = 0.75 + Math.sin(now / 260) * 0.25;
  glowCircle(ctx, cx, cy, cs * 1.7, `rgba(46,230,107,${0.65 * pulse})`);
  // Light pillar so the goal reads from across the board (and in thumbnails).
  const pillar = ctx.createLinearGradient(0, cy - cs * 2.6, 0, cy);
  pillar.addColorStop(0, 'rgba(46,230,107,0)');
  pillar.addColorStop(1, `rgba(46,230,107,${0.34 * pulse})`);
  ctx.fillStyle = pillar;
  ctx.fillRect(cx - cs * 0.3, cy - cs * 2.6, cs * 0.6, cs * 2.6);
  // Door.
  ctx.fillStyle = '#0d5c2e';
  roundRect(ctx, cx - cs * 0.36, cy - cs * 0.44, cs * 0.72, cs * 0.88, cs * 0.3); ctx.fill();
  ctx.fillStyle = PALETTE.exit;
  roundRect(ctx, cx - cs * 0.27, cy - cs * 0.36, cs * 0.54, cs * 0.74, cs * 0.24); ctx.fill();
  ctx.fillStyle = '#eafff0';
  ctx.beginPath(); ctx.arc(cx + cs * 0.14, cy + cs * 0.02, Math.max(2, cs * 0.07), 0, Math.PI * 2); ctx.fill();
  if (!run.hasKey) {
    ctx.strokeStyle = '#2b2f3a'; ctx.lineWidth = Math.max(3, cs * 0.13);
    for (const off of [-0.2, 0, 0.2]) {
      ctx.beginPath();
      ctx.moveTo(cx + off * cs, cy - cs * 0.42);
      ctx.lineTo(cx + off * cs, cy + cs * 0.42);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `${Math.max(13, cs * 0.5)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🔒', cx, cy);
  }
  // EXIT label with backing pill — readable even in a thumbnail.
  ctx.font = `800 ${Math.max(13, Math.min(19, cs * 0.55))}px system-ui, sans-serif`;
  const label = run.hasKey ? 'EXIT ➜' : 'EXIT 🔒';
  const w = ctx.measureText(label).width + 18;
  const ly = run.exit.y === 0 ? cy + cs * 1.0 : cy - cs * 0.95;
  ctx.fillStyle = '#063d1e';
  roundRect(ctx, cx - w / 2, ly - 13, w, 26, 13); ctx.fill();
  ctx.strokeStyle = PALETTE.exit; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d9ffe4';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, cx, ly + 1);
}

// One-way turnstiles: a teal chevron on the shared edge, pointing the only
// way through. Drawn over the walls so the direction is unmissable.
export function drawTurnstiles(ctx, run, ox, oy, cs) {
  for (const gate of run.maze.turnstiles || []) {
    const cx = ox + ((gate.from.x + gate.to.x) / 2 + 0.5) * cs;
    const cy = oy + ((gate.from.y + gate.to.y) / 2 + 0.5) * cs;
    const angle = Math.atan2(gate.dir.dy, gate.dir.dx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(6,61,54,0.92)';
    ctx.beginPath(); ctx.arc(0, 0, cs * 0.34, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.turnstile; ctx.lineWidth = 2; ctx.stroke();
    ctx.rotate(angle);
    ctx.fillStyle = PALETTE.turnstile;
    for (const off of [-0.13, 0.08]) {
      ctx.beginPath();
      ctx.moveTo(cs * (off + 0.16), 0);
      ctx.lineTo(cs * off, -cs * 0.18);
      ctx.lineTo(cs * off, cs * 0.18);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}

export function drawWisp(ctx, wisp, ox, oy, cs, now) {
  const pos = wispPosition(wisp);
  const cx = ox + (pos.x + 0.5) * cs;
  const cy = oy + (pos.y + 0.5) * cs + Math.sin(now / 240 + wisp.phase) * cs * 0.08;
  glowCircle(ctx, cx, cy, cs * 0.95,
    wisp.hunting ? 'rgba(255,90,90,0.65)' : 'rgba(199,146,255,0.6)');
  ctx.fillStyle = wisp.hunting ? '#ff8fa3' : PALETTE.wisp;
  ctx.beginPath();
  ctx.arc(cx, cy - cs * 0.08, cs * 0.3, Math.PI, 0);
  ctx.lineTo(cx + cs * 0.3, cy + cs * 0.34);
  ctx.lineTo(cx + cs * 0.15, cy + cs * 0.2);
  ctx.lineTo(cx, cy + cs * 0.34);
  ctx.lineTo(cx - cs * 0.15, cy + cs * 0.2);
  ctx.lineTo(cx - cs * 0.3, cy + cs * 0.34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#24103f';
  for (const off of [-0.11, 0.11]) {
    ctx.beginPath(); ctx.arc(cx + off * cs, cy - cs * 0.1, cs * 0.055, 0, Math.PI * 2); ctx.fill();
  }
  if (wisp.hunting) {
    ctx.fillStyle = '#ff5a5a';
    ctx.font = `900 ${Math.max(13, cs * 0.55)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', cx, cy - cs * 0.62);
  }
}

export function drawPlayer(ctx, run, ox, oy, cs, now) {
  const pos = playerPosition(run);
  const cx = ox + (pos.x + 0.5) * cs;
  const cy = oy + (pos.y + 0.5) * cs;
  const flicker = 0.9 + Math.sin(now / 130) * 0.1;
  const radiusScale = 0.72 + run.revealRadius * 0.42; // torch-lit lantern reaches farther
  glowCircle(ctx, cx, cy, cs * radiusScale * flicker, 'rgba(255,201,60,0.5)');
  // Ground shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + cs * 0.34, cs * 0.3, cs * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cloak body.
  ctx.fillStyle = PALETTE.accent;
  ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + cs * 0.08, cs * 0.32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Hood + face.
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(cx, cy - cs * 0.1, cs * 0.2, 0, Math.PI * 2); ctx.fill();
  const look = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[run.player.facing];
  ctx.fillStyle = '#26221c';
  for (const off of [-0.07, 0.07]) {
    ctx.beginPath();
    ctx.arc(cx + (off + look[0] * 0.05) * cs, cy + (-0.1 + look[1] * 0.05) * cs,
      Math.max(1.6, cs * 0.04), 0, Math.PI * 2);
    ctx.fill();
  }
  // Lantern in hand.
  const lx = cx + cs * 0.34, ly = cy + cs * 0.16;
  ctx.fillStyle = '#5b3a12';
  ctx.fillRect(lx - cs * 0.09, ly - cs * 0.13, cs * 0.18, cs * 0.26);
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(lx - cs * 0.055, ly - cs * 0.08, cs * 0.11, cs * 0.16);
}
