// Mar, pulos e fogos sintetizados.
const SCALE = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33];

export class Sound {
  constructor() { this.on = true; }

  async unlock() {
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext();
      this.out = ctx.createGain();
      this.out.gain.value = this.on ? 0.8 : 0;
      this.out.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.sea();
    }
    if (this.ctx.state !== 'running') await this.ctx.resume();
  }

  toggle() {
    this.on = !this.on;
    if (this.ctx) this.out.gain.setTargetAtTime(this.on ? 0.8 : 0, this.ctx.currentTime, 0.05);
    return this.on;
  }

  sea() {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const low = ctx.createBiquadFilter();
    low.type = 'lowpass';
    low.frequency.value = 520;
    const gain = ctx.createGain();
    gain.gain.value = 0.1;
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.13;
    const depth = ctx.createGain();
    depth.gain.value = 0.05;
    swell.connect(depth).connect(gain.gain);
    src.connect(low).connect(gain).connect(this.out);
    src.start();
    swell.start();
  }

  burst({ delay = 0, type = 'lowpass', from, to, peak, attack = 0.005, decay, q = 0.7 }) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + attack + decay);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    src.connect(f).connect(g).connect(this.out);
    src.start(t, Math.random() * 2);
    src.stop(t + attack + decay + 0.05);
  }

  tone(hz, delay = 0, peak = 0.16, decay = 1.6) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    for (const [ratio, level] of [[1, 1], [2, 0.35], [3.01, 0.12]]) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.frequency.value = hz * ratio;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak * level, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay / ratio);
      o.connect(g).connect(this.out);
      o.start(t);
      o.stop(t + decay);
    }
  }

  wave() { this.burst({ from: 300, to: 1500, peak: 0.42, attack: 1.8, decay: 2.6 }); }
  hop() { this.burst({ type: 'bandpass', from: 900, to: 2600, peak: 0.16, attack: 0.03, decay: 0.2 }); }
  splash() { this.burst({ type: 'bandpass', from: 2200, to: 500, peak: 0.5, attack: 0.01, decay: 0.6 }); }
  /** Cada onda pulada sobe um degrau da escala. */
  wish(i) { this.tone(SCALE[i]); this.tone(SCALE[i] * 1.5, 0.09, 0.07); }
  chord() { SCALE.forEach((hz, i) => this.tone(hz, i * 0.07, 0.11, 3.2)); }
  launch() { this.burst({ type: 'bandpass', from: 500, to: 2400, peak: 0.05, attack: 0.3, decay: 0.6, q: 4 }); }
  boom(size = 1) {
    this.burst({ from: 380, to: 50, peak: 0.75 * size, decay: 0.95 });
    for (let i = 0; i < 9; i++) this.burst({ delay: 0.25 + Math.random() * 0.75, type: 'highpass', from: 3500, to: 5000, peak: 0.045 * size, decay: 0.035 });
  }
}
