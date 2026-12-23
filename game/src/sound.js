// BALD sound: tiny WebAudio bleeps, created on first input (browsers need a gesture). M mutes.
export class Sound {
  constructor() { this.ac = null; this.muted = false; this.engine = null; }
  wake() {
    if (this.ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ac = new AC();
    this.master = this.ac.createGain(); this.master.gain.value = 0.25; this.master.connect(this.ac.destination);
    const o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = 60; g.gain.value = 0;
    o.connect(g).connect(this.master); o.start();
    this.engine = { o, g };
  }
  toggle() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.25; }
  beep(freq, dur = 0.12, type = 'square', vol = 0.5, slide = 0) {
    if (!this.ac || this.muted) return;
    const t = this.ac.currentTime, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + dur + 0.02);
  }
  setEngine(speed, boosting, on) {
    if (!this.engine) return;
    const t = this.ac.currentTime;
    this.engine.o.frequency.setTargetAtTime(48 + Math.abs(speed) * 0.42 + (boosting ? 40 : 0), t, 0.05);
    this.engine.g.gain.setTargetAtTime(on && !this.muted ? 0.07 : 0, t, 0.1);
  }
  play(ev) {
    const map = {
      tick: [440, 0.15], go: [880, 0.35], boost: [220, 0.4, 'sawtooth', 0.5, 500], pad: [330, 0.25, 'sawtooth', 0.4, 300],
      crate: [660, 0.1, 'square', 0.4, 200], save: [520, 0.12, 'triangle', 0.5, -200], wall: [90, 0.22, 'square', 0.7, -50],
      fault: [150, 0.18, 'triangle', 0.5, -60], tar: [180, 0.2, 'triangle'], tarhit: [120, 0.3, 'sawtooth', 0.5, -80],
      dust: [300, 0.3, 'triangle', 0.4, -200], finish: [990, 0.5, 'square', 0.5, 200],
    };
    const m = map[ev];
    if (m) this.beep(...m);
  }
}
