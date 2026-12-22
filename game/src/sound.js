// BALD sound: tiny WebAudio synth — engine buzz, item chime, wall thud,
// boost roar. No audio files, no network, muted until the first key/click.

let ctx = null, engine = null, engineGain = null, muted = false;

export function unlockSound() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 60;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 700;
    engine.connect(filter); filter.connect(engineGain); engineGain.connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}

export function engineSound(speedRatio, boosting) {
  if (!ctx || muted) return;
  engine.frequency.value = 55 + speedRatio * 165 + (boosting ? 45 : 0);
  engineGain.gain.value = 0.015 + speedRatio * 0.035;
}

function blip(freq, dur, type = 'square', gain = 0.06) {
  if (!ctx || muted) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + dur);
}

export const itemChime = () => { blip(880, 0.12); setTimeout(() => blip(1320, 0.16), 80); };
export const boostRoar = () => blip(180, 0.5, 'sawtooth', 0.09);
export const wallThud = () => blip(70, 0.28, 'sine', 0.14);
export const finishFanfare = () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'triangle', 0.08), i * 140));
export function toggleMute() { muted = !muted; if (engineGain) engineGain.gain.value = 0; return muted; }
