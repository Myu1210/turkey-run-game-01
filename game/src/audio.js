// WebAudio synth only: no audio files. All sounds are tiny oscillator/noise
// blips built on first user gesture (browsers block audio before that).
export class AudioSys {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.wind = null;
  }
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.startWind();
    } catch (e) { this.ctx = null; }
  }
  startWind() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 320;
    const g = this.ctx.createGain(); g.gain.value = 0.035;
    src.connect(filt); filt.connect(g); g.connect(this.ctx.destination);
    src.start();
    this.wind = g;
  }
  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.15, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) { /* ignore */ }
  }
  noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = freq || 900;
      const g = this.ctx.createGain(); g.gain.value = vol || 0.2;
      src.connect(filt); filt.connect(g); g.connect(this.ctx.destination);
      src.start(t);
    } catch (e) { /* ignore */ }
  }
  jump() { this.tone(280, 0.18, 'sine', 0.16, 620); }
  corn() { this.tone(880, 0.09, 'square', 0.10, 1320); this.tone(1320, 0.07, 'sine', 0.08, 1760); }
  feather() { this.tone(660, 0.12, 'triangle', 0.14, 990); this.tone(990, 0.14, 'triangle', 0.12, 1480); }
  pie() { this.tone(523, 0.12, 'triangle', 0.14); setTimeout(() => this.tone(784, 0.16, 'triangle', 0.14), 110); }
  whoosh() { this.noise(0.22, 0.16, 2400); }
  thud() { this.tone(110, 0.22, 'sine', 0.28, 45); this.noise(0.15, 0.22, 400); }
  grumble() { this.tone(95, 0.3, 'sawtooth', 0.10, 70); }
  fanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.16), i * 130));
    setTimeout(() => this.tone(1319, 0.4, 'triangle', 0.16), 540);
  }
  caught() { this.tone(220, 0.3, 'sawtooth', 0.14, 110); setTimeout(() => this.tone(165, 0.4, 'sawtooth', 0.14, 82), 260); }
}
