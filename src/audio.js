export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.windGain = null;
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
    this.master.gain.value = this.enabled ? 0.45 : 0;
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

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.09;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.master);
    src.start();
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    if (this.enabled && !this.ctx) this.init();
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? 0.45 : 0, this.ctx.currentTime, 0.12);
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
      // 沙礫石板腳步聲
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
      bp.frequency.value = 520 + Math.random() * 180;
      const g = this.ctx.createGain();
      g.gain.value = 0.08;
      src.connect(bp);
      bp.connect(g);
      g.connect(this.master);
      src.start();
    }
  }

  playRelicPickup() {
    this.tone(440, 0.9, "triangle", 0.1, 0);
    this.tone(554.37, 1.0, "sine", 0.08, 0.08);
    this.tone(659.25, 1.3, "sine", 0.09, 0.16);
  }

  playLodestoneGate() {
    this.tone(110, 2.4, "sawtooth", 0.08, 0, 72);
    this.tone(587.33, 1.0, "sine", 0.08, 0.06, 880);
    this.tone(293.66, 1.8, "triangle", 0.09, 0.25, 220);
  }

  playMirageWell() {
    const notes = [392, 440, 523.25, 659.25, 783.99];
    notes.forEach((f, i) => this.tone(f, 2.0, "sine", 0.06, i * 0.11));
  }

  playZoneBell() {
    this.tone(293.66, 1.7, "sine", 0.08, 0);
    this.tone(587.33, 1.1, "triangle", 0.03, 0.02);
  }

  playGuqinFinale() {
    const chord = [293.66, 261.63, 220.0, 146.83];
    chord.forEach((f, i) => {
      this.tone(f, 3.6, "triangle", 0.11, i * 0.52, f * 0.992);
      this.tone(f * 2, 2.2, "sine", 0.04, i * 0.52 + 0.02);
    });
  }
}
