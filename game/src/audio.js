// Tiny WebAudio synth: every sound is generated, no audio files, works offline.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  stitch() { tone(880, 0.12, 'triangle', 0.14, 1320); tone(1560, 0.08, 'sine', 0.07, null, 0.05); },
  select() { tone(660, 0.07, 'triangle', 0.08, 880); },
  telegraph() { tone(196, 0.28, 'sawtooth', 0.05, 294); },
  charge() { tone(220, 0.22, 'sawtooth', 0.07, 440); },
  thud() { tone(90, 0.22, 'sine', 0.22, 45); tone(1400, 0.05, 'square', 0.04); },
  poke() { tone(520, 0.09, 'triangle', 0.1, 300); },
  hurt() { tone(330, 0.2, 'square', 0.08, 165); },
  pickup() { tone(784, 0.1, 'triangle', 0.12); tone(1175, 0.14, 'triangle', 0.12, null, 0.08); },
  unlock() { tone(523, 0.12, 'triangle', 0.12); tone(784, 0.12, 'triangle', 0.12, null, 0.1); tone(1047, 0.2, 'triangle', 0.12, null, 0.2); },
  door() { tone(392, 0.16, 'triangle', 0.1, 587); },
  snip() { tone(1800, 0.06, 'square', 0.09, 900); tone(1500, 0.06, 'square', 0.09, 750, 0.09); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, 'triangle', 0.12, null, i * 0.15)); },
};
