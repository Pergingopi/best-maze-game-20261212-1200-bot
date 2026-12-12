// HUD: header stat chips, side panel (minimap, stamina, par pace, help),
// clickable buttons, toast message, and the title/pause/clear/victory overlays.
import { BOARD, LEVELS, PALETTE, PANEL, TUNING, VIEW } from './config.js';
import { roundRect } from './effects.js';
import { drawMinimap, MINIMAP_BOX_HEIGHT } from './minimap.js';
import { formatTime, paceStars } from './world.js';
import { isMuted } from './audio.js';

export function getButtons(run) {
  if (run.screen === 'title') return [{ id: 'start', label: '▶  BEGIN THE DESCENT', x: 440, y: 520, w: 400, h: 58 }];
  if (run.screen === 'paused') return [
    { id: 'resume', label: '▶  RESUME', x: 490, y: 400, w: 300, h: 52 },
    { id: 'restart', label: '↻  RESTART RUN', x: 490, y: 466, w: 300, h: 52 },
  ];
  if (run.screen === 'levelComplete') return [{ id: 'next', label: '▼  DESCEND DEEPER', x: 470, y: 470, w: 340, h: 56 }];
  if (run.screen === 'victory') return [{ id: 'again', label: '↻  PLAY AGAIN', x: 490, y: 540, w: 300, h: 56 }];
  return [
    { id: 'pulse', label: `◎ COMPASS PULSE (${run.pulseCharges})`, x: PANEL.x + 16, y: 528, w: 264, h: 42 },
    { id: 'pause', label: '❚❚ PAUSE', x: PANEL.x + 16, y: 578, w: 128, h: 40 },
    { id: 'restart', label: '↻ RESTART', x: PANEL.x + 152, y: 578, w: 128, h: 40 },
    { id: 'mute', label: isMuted() ? '♪ SOUND: OFF' : '♪ SOUND: ON', x: PANEL.x + 16, y: 626, w: 264, h: 40 },
  ];
}

const starRow = (stars) => '★'.repeat(stars) + '☆'.repeat(Math.max(0, 3 - stars));

export function drawHeader(ctx, run) {
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 30px Georgia, serif';
  ctx.fillText('🏮 LANTERN DEPTHS', 28, 34);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 15px system-ui, sans-serif';
  const stars = run.totalStars ? `   ·   ★ ${run.totalStars}/${LEVELS.length * 3}` : '';
  ctx.fillText(`Level ${run.levelIndex + 1}/${LEVELS.length} — ${run.def.name}${stars}`, 30, 68);

  const stats = [
    ['⏱ TIME', formatTime(run.totalTime)],
    ['👣 STEPS', String(run.totalSteps)],
    ['★ SCORE', String(run.totalScore)],
    ['◆ GEMS', `${run.gemsTaken}/${run.gems.length}`],
    ['⚿ KEY', run.def.needsKey ? (run.hasKey ? 'HELD ✓' : 'FIND IT') : 'NO GATE'],
  ];
  let x = 520;
  for (const [label, value] of stats) {
    ctx.fillStyle = 'rgba(255,255,255,0.07)';
    roundRect(ctx, x, 14, 138, 62, 10); ctx.fill();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(label, x + 14, 32);
    ctx.fillStyle = label.includes('KEY') && run.def.needsKey && !run.hasKey ? PALETTE.accent : PALETTE.text;
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(value, x + 14, 58);
    x += 148;
  }
}

export function drawPanel(ctx, run) {
  drawMinimap(ctx, run);
  const x = PANEL.x + 16;
  let y = PANEL.y + MINIMAP_BOX_HEIGHT + 14;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('⚡ SPRINT STAMINA (Shift)', x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  roundRect(ctx, x, y + 12, PANEL.width - 32, 14, 7); ctx.fill();
  ctx.fillStyle = run.stamina > 25 ? PALETTE.gold : PALETTE.accent;
  roundRect(ctx, x, y + 12, (PANEL.width - 32) * (run.stamina / TUNING.staminaMax), 14, 7); ctx.fill();

  // Par pace: the benchmark this level is judged against, live.
  y += 46;
  const pace = paceStars(run);
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, PANEL.x, y - 14, PANEL.width, 62, 12); ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`◎ PAR ${run.parSteps} steps · ${formatTime(run.parTime)}`, x, y + 2);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillText(`This level: ${run.levelSteps} steps · ${formatTime(run.levelTime)}`, x, y + 24);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(starRow(pace), PANEL.x + PANEL.width - 16, y + 12);
  ctx.textAlign = 'left';

  y += 62;
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '600 13px system-ui, sans-serif';
  const torchLine = run.torches.length
    ? `🔥 Torch widens lantern (${run.torchesTaken}/${run.torches.length} lit)`
    : 'Chalk dots = where you walked.';
  const lines = [
    'WASD / arrows — move · Shift sprint',
    'Space pulse · ➜ turnstiles one-way',
    torchLine,
    'Wisps: +10s, back to start · P · R · M',
  ];
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * 19));
}

export function drawButtons(ctx, run) {
  for (const button of getButtons(run)) {
    const primary = ['start', 'next', 'again', 'resume', 'pulse'].includes(button.id);
    ctx.fillStyle = primary ? PALETTE.gold : 'rgba(255,255,255,0.1)';
    roundRect(ctx, button.x, button.y, button.w, button.h, 12); ctx.fill();
    if (!primary) { ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.stroke(); }
    ctx.fillStyle = primary ? '#3a2700' : PALETTE.text;
    ctx.font = `800 ${button.h > 50 ? 21 : 16}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(button.label, button.x + button.w / 2, button.y + button.h / 2 + 1);
  }
}

export function drawMessage(ctx, run) {
  if (!run.message || run.totalTime > run.messageUntil) return;
  ctx.font = '700 19px system-ui, sans-serif';
  const w = ctx.measureText(run.message).width + 44;
  const x = BOARD.x + (BOARD.width - w) / 2;
  ctx.fillStyle = 'rgba(10,15,34,0.88)';
  roundRect(ctx, x, BOARD.y + BOARD.height - 52, w, 40, 20); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(run.message, BOARD.x + BOARD.width / 2, BOARD.y + BOARD.height - 31);
}

function overlay(ctx, title, subtitle, bodyLines) {
  ctx.fillStyle = 'rgba(5,8,20,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(17,26,51,0.96)';
  roundRect(ctx, 300, 96, 680, 528, 22); ctx.fill();
  ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `800 ${title.length > 24 ? 40 : 52}px Georgia, serif`;
  ctx.fillText(title, 640, 176);
  ctx.fillStyle = PALETTE.text;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(subtitle, 640, 228);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = '500 18px system-ui, sans-serif';
  bodyLines.forEach((line, i) => ctx.fillText(line, 640, 282 + i * 32));
}

function gradeFor(totalStars) {
  if (totalStars >= 14) return 'S — Lantern Master';
  if (totalStars >= 11) return 'A — Deep Runner';
  if (totalStars >= 8) return 'B — Steady Explorer';
  return 'C — Out Alive';
}

export function drawOverlays(ctx, run) {
  if (run.screen === 'title') {
    overlay(ctx, '🏮 LANTERN DEPTHS', 'Five seeded mazes. One lantern. Mind the wisps.', [
      'Reach the glowing green EXIT in every level.',
      'From level 2 the exit gate is locked — detour for the brass key.',
      '➜ Teal turnstiles are one-way. 🔥 Torches widen your lantern.',
      'Beat par steps + par time for ★★★. Gems and chalk mark your route.',
      'Compass pulses point the way. Wisps hunt you in the deep levels.',
      'WASD / arrows move · Shift sprint · Space pulse · P pause',
    ]);
  } else if (run.screen === 'paused') {
    overlay(ctx, '❚❚ PAUSED', `Level ${run.levelIndex + 1} — ${run.def.name}`, [
      `Time ${formatTime(run.totalTime)}   ·   Steps ${run.totalSteps}   ·   Score ${run.totalScore}`,
      `Par ${run.parSteps} steps · ${formatTime(run.parTime)}   ·   Stars so far ★ ${run.totalStars}`,
      'The lantern waits. The wisps wait too.',
    ]);
  } else if (run.screen === 'levelComplete') {
    overlay(ctx, '✦ LEVEL CLEAR ✦',
      `${run.def.name} escaped!  ${starRow(run.lastStars || 1)}  Bonus +${run.lastLevelBonus || 0}`, [
      `Level: ${run.levelSteps} steps (par ${run.parSteps}) · ${formatTime(run.levelTime)} (par ${formatTime(run.parTime)})`,
      `Run time ${formatTime(run.totalTime)}   ·   Steps ${run.totalSteps}   ·   Score ${run.totalScore}`,
      `Gems ${run.totalGems}   ·   Wisp catches ${run.wispHits}   ·   Stars ★ ${run.totalStars}/${LEVELS.length * 3}`,
      `Next: Level ${run.levelIndex + 2} — ${LEVELS[run.levelIndex + 1].name}`,
      'Bigger maze, more turnstiles, wisps that hunt.',
    ]);
  } else if (run.screen === 'victory') {
    overlay(ctx, '🏆 YOU ESCAPED THE DEPTHS',
      `All five mazes cleared — grade ${gradeFor(run.totalStars)}`, [
      `STARS  ${'★'.repeat(run.totalStars)}${'☆'.repeat(Math.max(0, LEVELS.length * 3 - run.totalStars))}  ${run.totalStars}/${LEVELS.length * 3}`,
      `FINAL TIME   ${formatTime(run.totalTime)}      TOTAL STEPS  ${run.totalSteps}`,
      `FINAL SCORE  ${run.totalScore}`,
      `Gems collected ${run.totalGems}   ·   Wisp catches ${run.wispHits}`,
      'Press Enter or click below to descend again with a new seed.',
    ]);
  }
}
