// Sons sintetizados com WebAudio: nenhum arquivo de áudio externo.

export class Sfx {
  constructor() { this.ctx = null; this.musicOn = false; this.lastWhoosh = 0; }

  // Precisa ser chamado num gesto do usuário (clique/tecla).
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.8;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp).connect(this.ctx.destination);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.22;
      this.musicBus.connect(this.master);
      const len = this.ctx.sampleRate;
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  get ok() { return this.ctx && this.ctx.state === 'running'; }

  env(node, t, a, peak, dec) {
    node.gain.setValueAtTime(0.0001, t);
    node.gain.exponentialRampToValueAtTime(peak, t + a);
    node.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }

  noiseBurst({ t, dur, freq, q = 1, type = 'bandpass', peak = 0.5, sweep, dest }) {
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t);
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    this.env(g, t, 0.005, peak, dur);
    src.connect(f).connect(g).connect(dest || this.master);
    src.start(t, Math.random() * 0.5, dur + 0.1);
  }

  tone({ t, freq, to, dur, type = 'sine', peak = 0.3, a = 0.005, dest }) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    this.env(g, t, a, peak, dur);
    o.connect(g).connect(dest || this.master);
    o.start(t); o.stop(t + a + dur + 0.05);
  }

  whoosh(speed) {
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    if (t - this.lastWhoosh < 0.18) return;
    this.lastWhoosh = t;
    const k = Math.min(1, speed / 4000);
    this.noiseBurst({ t, dur: 0.16, freq: 600 + k * 900, sweep: 2500 + k * 2500, q: 2, peak: 0.12 + k * 0.15 });
  }

  slice(n = 1) {
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.noiseBurst({ t, dur: 0.09, freq: 3500, sweep: 1200, q: 3, peak: 0.45 });
    this.noiseBurst({ t: t + 0.02, dur: 0.18, freq: 500, type: 'lowpass', q: 0.7, peak: 0.35 }); // "splash"
    const base = 520 * Math.pow(2, Math.min(n - 1, 8) / 12 * 2);
    this.tone({ t, freq: base, to: base * 1.5, dur: 0.12, type: 'triangle', peak: 0.18 });
  }

  bomb() {
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.noiseBurst({ t, dur: 0.9, freq: 1800, sweep: 80, type: 'lowpass', q: 0.5, peak: 0.9 });
    this.tone({ t, freq: 140, to: 35, dur: 0.8, type: 'sine', peak: 0.8 });
    this.tone({ t: t + 0.05, freq: 220, to: 110, dur: 0.5, type: 'sawtooth', peak: 0.1 });
  }

  combo(n) {
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    const notes = [0, 4, 7, 12, 16, 19, 24].slice(0, Math.min(n + 1, 7));
    notes.forEach((s, i) => this.tone({ t: t + i * 0.06, freq: 660 * Math.pow(2, s / 12), dur: 0.22, type: 'square', peak: 0.09 }));
  }

  tick(high = false) {
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    this.tone({ t, freq: high ? 1320 : 880, dur: high ? 0.4 : 0.12, type: 'triangle', peak: 0.3 });
  }

  hover() {
    if (!this.ok) return;
    this.tone({ t: this.ctx.currentTime, freq: 1200, dur: 0.03, type: 'sine', peak: 0.05 });
  }

  end() {
    if (!this.ok) return;
    const t = this.ctx.currentTime;
    [0, 3, 7, 12, 7, 12].forEach((s, i) => this.tone({ t: t + i * 0.12, freq: 523 * Math.pow(2, s / 12), dur: 0.25, type: 'square', peak: 0.1 }));
  }

  // Trilha simples em loop: baixo + percussão + acordes, agendada à frente.
  startMusic() {
    if (!this.ok || this.musicOn) return;
    this.musicOn = true;
    const bpm = 118, step = 60 / bpm / 2; // colcheias
    const bass = [0, 0, 7, 0, 5, 5, 3, 5, 0, 0, 7, 0, 10, 10, 7, 5];
    const chords = [[0, 3, 7], [5, 8, 12], [3, 7, 10], [7, 10, 14]];
    let i = 0, next = this.ctx.currentTime + 0.1;
    const root = 98; // Sol
    const sched = () => {
      if (!this.musicOn) return;
      while (next < this.ctx.currentTime + 0.25) {
        const b = this.musicBus, s = i % 16, bar = Math.floor(i / 16) % 4;
        this.tone({ t: next, freq: root * Math.pow(2, bass[s] / 12), dur: step * 0.9, type: 'triangle', peak: 0.5, dest: b });
        if (s % 4 === 0) this.tone({ t: next, freq: 120, to: 40, dur: 0.18, type: 'sine', peak: 0.9, dest: b });
        if (s % 4 === 2) this.noiseBurst({ t: next, dur: 0.05, freq: 7000, type: 'highpass', peak: 0.25, dest: b });
        if (s % 8 === 4) this.noiseBurst({ t: next, dur: 0.14, freq: 1500, q: 0.8, peak: 0.5, dest: b });
        if (s === 0 || s === 10) chords[bar].forEach((c) => this.tone({ t: next, freq: root * 4 * Math.pow(2, c / 12), dur: step * 3, type: 'sine', peak: 0.12, a: 0.02, dest: b }));
        next += step; i++;
      }
      this.musicTimer = setTimeout(sched, 60);
    };
    sched();
  }

  stopMusic() { this.musicOn = false; clearTimeout(this.musicTimer); }
}
