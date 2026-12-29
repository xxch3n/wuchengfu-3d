export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.stepAccum = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended" && this.enabled) {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.46 : 0;
    this.master.connect(this.ctx.destination);

    // 殘陽黃埃風聲
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      data[i] = (last + 0.035 * w) / 1.035;
      last = data[i];
      data[i] *= 2.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 340;
    filter.Q.value = 1.2;

    const g = this.ctx.createGain();
    g.gain.value = 0.09;

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start();
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    if (this.enabled && !this.ctx) this.init();
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.46 : 0, this.ctx.currentTime, 0.12);
    }
  }

  tone(freq, dur, type = "sine", peak = 0.1, delay = 0, slideTo = null) {
    if (!this.enabled || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  updateFootstep(dt, moving) {
    if (!moving || !this.enabled || !this.ctx) {
      this.stepAccum = 0;
      return;
    }
    this.stepAccum += dt;
    if (this.stepAccum >= 0.46) {
      this.stepAccum = 0;
      const len = Math.floor(this.ctx.sampleRate * 0.085);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.025));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 500 + Math.random() * 200;
      const g = this.ctx.createGain();
      g.gain.value = 0.085;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start();
    }
  }

  playRelicPickup() {
    this.tone(440, 0.85, "triangle", 0.1, 0);
    this.tone(554.37, 0.95, "sine", 0.08, 0.08);
    this.tone(659.25, 1.3, "sine", 0.09, 0.16);
  }

  playRuneChime(step) {
    const freqs = [392.0, 493.88, 587.33];
    this.tone(freqs[step % 3], 0.9, "sine", 0.11, 0, freqs[step % 3] * 1.01);
  }

  playRuneWrong() {
    this.tone(185, 0.45, "sawtooth", 0.07, 0, 130);
    this.tone(155, 0.55, "triangle", 0.07, 0.12, 110);
  }

  playLodestoneGate() {
    this.tone(108, 2.5, "sawtooth", 0.08, 0, 72);
    this.tone(587.33, 1.0, "sine", 0.08, 0.06, 880);
    this.tone(293.66, 1.8, "triangle", 0.09, 0.25, 220);
  }

  playMirageWell() {
    [392, 440, 523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 2.0, "sine", 0.06, i * 0.11));
  }

  playZoneBell() {
    this.tone(293.66, 1.7, "sine", 0.08, 0);
    this.tone(587.33, 1.1, "triangle", 0.03, 0.02);
  }

  playGuqinString(step) {
    const freqs = [293.66, 261.63, 220.0, 146.83];
    const f = freqs[Math.min(step, 3)];
    this.tone(f, step >= 3 ? 3.2 : 1.9, "triangle", 0.14, 0, f * 0.992);
    this.tone(f * 2, 1.5, "sine", 0.045, 0.01);
  }
}
