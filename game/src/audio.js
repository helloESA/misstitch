// Tiny WebAudio sewing kit: needle ticks, thread twangs, soft thuds.
// No assets, no network — everything is synthesized on first input.
let ctx = null, muted = false;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
export const sfx = {
  unlock() { ensure(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  stitch() { tone(880, 0.09, 'triangle', 0.07, 320); },
  poke() { tone(520, 0.07, 'square', 0.045, -160); },
  hurt() { tone(160, 0.16, 'sawtooth', 0.07, -70); },
  drag() { tone(300, 0.14, 'triangle', 0.06, 240); },
  bonk() { tone(110, 0.12, 'sine', 0.11, -40); },
  loot() { tone(660, 0.1, 'triangle', 0.07); setTimeout(() => tone(990, 0.14, 'triangle', 0.07), 70); },
  level() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.08), i * 90)); },
  door() { tone(240, 0.18, 'triangle', 0.06, 120); },
  denied() { tone(190, 0.14, 'square', 0.05, -60); },
  boss() { tone(98, 0.4, 'sawtooth', 0.08, 40); },
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'triangle', 0.09), i * 130)); },
};
