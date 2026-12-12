// LANTERN DEPTHS — boot, game loop, screen flow, button actions.
import { VIEW } from './config.js';
import { advanceLevel, createRun, fireCompassPulse, queueDirection, updateWorld } from './world.js';
import { render } from './render.js';
import { getButtons } from './hud.js';
import { createInput } from './input.js';
import { ensureAudio, playSound, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1_000_000) + 1;
let run = createRun(seed);
const staged = params.get('shot') ? stageShot(run, params.get('shot')) : false;

function restartRun() {
  run = createRun(Math.floor(Math.random() * 1_000_000) + 1);
  run.screen = 'playing';
}

function confirm() {
  ensureAudio();
  if (run.screen === 'title') { run.screen = 'playing'; playSound('click'); }
  else if (run.screen === 'levelComplete') { advanceLevel(run); playSound('click'); }
  else if (run.screen === 'victory') { restartRun(); playSound('click'); }
  else if (run.screen === 'paused') { run.screen = 'playing'; playSound('click'); }
}

function handleButton(id) {
  ensureAudio();
  if (id === 'start' || id === 'next' || id === 'again' || id === 'resume') confirm();
  else if (id === 'pulse') fireCompassPulse(run);
  else if (id === 'pause' && run.screen === 'playing') { run.screen = 'paused'; playSound('click'); }
  else if (id === 'restart') { restartRun(); playSound('click'); }
  else if (id === 'mute') { toggleMute(); playSound('click'); }
}

const input = createInput(canvas, {
  onDirection(dir) {
    ensureAudio();
    if (run.screen === 'playing') queueDirection(run, dir);
  },
  onPulse() { ensureAudio(); fireCompassPulse(run); },
  onPauseToggle() {
    if (run.screen === 'playing') run.screen = 'paused';
    else if (run.screen === 'paused') run.screen = 'playing';
  },
  onRestart() { if (run.screen !== 'title') restartRun(); },
  onMuteToggle() { toggleMute(); },
  onConfirm: confirm,
  onClick(x, y) {
    const button = getButtons(run).find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) handleButton(button.id);
    else if (run.screen === 'playing') { ensureAudio(); fireCompassPulse(run); }
  },
});

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!staged) {
    const held = input.held[input.held.length - 1];
    if (held && run.screen === 'playing') queueDirection(run, held);
    updateWorld(run, dt, input);
    for (const event of run.events.splice(0)) {
      if (event !== 'step' || Math.random() < 0.6) playSound(event);
    }
  }
  render(ctx, run, staged ? 1200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for screenshot tooling and curious judges in the console.
window.LANTERN_DEPTHS = { get run() { return run; } };
