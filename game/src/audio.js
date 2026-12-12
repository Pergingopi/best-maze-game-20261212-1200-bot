// Procedural WebAudio synth — no audio files. Starts on first user gesture; M toggles mute.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, seconds, { type = 'sine', gain = 0.12, slideTo = null, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + seconds + 0.02);
}

const SOUNDS = {
  step: () => tone(180 + Math.random() * 40, 0.05, { type: 'triangle', gain: 0.03 }),
  gem: () => { tone(880, 0.12, { gain: 0.1 }); tone(1318, 0.18, { gain: 0.1, delay: 0.07 }); },
  key: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.11, delay: i * 0.08 })),
  gate: () => { tone(196, 0.4, { type: 'sawtooth', gain: 0.05, slideTo: 392 }); tone(784, 0.3, { delay: 0.25 }); },
  locked: () => tone(140, 0.18, { type: 'square', gain: 0.06 }),
  wisp: () => tone(1200, 0.45, { gain: 0.1, slideTo: 240 }),
  pulse: () => tone(660, 0.35, { gain: 0.08, slideTo: 990 }),
  torch: () => { tone(392, 0.22, { type: 'triangle', gain: 0.1, slideTo: 587 }); tone(1175, 0.2, { gain: 0.06, delay: 0.1 }); },
  victory: () => [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.32, { type: 'triangle', gain: 0.12, delay: i * 0.13 })),
  click: () => tone(520, 0.06, { type: 'triangle', gain: 0.07 }),
};

export function playSound(name) {
  if (SOUNDS[name]) SOUNDS[name]();
}
