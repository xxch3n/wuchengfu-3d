export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.windFilter = null;
    this.windGain = null;
    this.enabled = true;
    this.stepAccum = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended" && this.enabled) this.ctx.resume().catch(() => {});
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.46 : 0;
    this.master.connect(this.ctx.destination);

    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.035 * (Math.random() * 2 - 1)) / 1.035;
      data[i] = last * 2.2;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass";
    this.windFilter.frequency.value = 300;
    this.windFilter.Q.value = 1.2;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.07;
    src.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    src.start();
  }

  setActAmbience(actIndex) {
    if (!this.ctx || !this.windFilter || !this.windGain) return;
    // Act 0: calm river breeze -> Act 1: warm dusk wind -> Act 2: haunted howling -> Act 3: cold border gale
    const freqs = [240, 340, 480, 620];
    const gains = [0.055, 0.085, 0.115, 0.135];
    this.windFilter.frequency.setTargetAtTime(freqs[actIndex] || 320, this.ctx.currentTime, 0.6);
    this.windGain.gain.setTargetAtTime(gains[actIndex] || 0.08, this.ctx.currentTime, 0.6);
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    if (this.enabled && !this.ctx) this.init();
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.enabled ? 0.46 : 0, this.ctx.currentTime, 0.12);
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
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  updateFootstep(dt, moving, onStep = false) {
    if (!moving || !this.enabled || !this.ctx) { this.stepAccum = 0; return; }
    this.stepAccum += dt;
    if (this.stepAccum >= (onStep ? 0.36 : 0.46)) {
      this.stepAccum = 0;
      const len = Math.floor(this.ctx.sampleRate * 0.085);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.022));
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const bp = this.ctx.createBiquadFilter(); bp.type = "bandpass";
      // Crisp higher-pitch knock on stone steps & bridge!
      bp.frequency.value = onStep ? 860 + Math.random() * 220 : 490 + Math.random() * 160;
      const g = this.ctx.createGain(); g.gain.value = onStep ? 0.12 : 0.08;
      src.connect(bp); bp.connect(g); g.connect(this.master);
      src.start();
    }
  }

  playRelicPickup() { this.tone(440, 0.85, "triangle", 0.1, 0); this.tone(554.37, 0.95, "sine", 0.08, 0.08); this.tone(659.25, 1.3, "sine", 0.09, 0.16); }
  playBrazierIgnite() { this.tone(220, 0.7, "sawtooth", 0.05, 0, 140); this.tone(523.25, 0.85, "triangle", 0.08, 0.04); }
  playRuneChime(step) { const f = [392, 493.88, 587.33][step % 3]; this.tone(f, 0.9, "sine", 0.11, 0, f * 1.01); }
  playRuneWrong() { this.tone(185, 0.45, "sawtooth", 0.07, 0, 130); this.tone(155, 0.55, "triangle", 0.07, 0.12, 110); }
  playLodestoneGate() { this.tone(108, 2.5, "sawtooth", 0.08, 0, 72); this.tone(587.33, 1.0, "sine", 0.08, 0.06, 880); this.tone(293.66, 1.8, "triangle", 0.09, 0.25, 220); }
  playMirageWell() { [392, 440, 523.25, 659.25, 783.99].forEach((f, i) => this.tone(f, 2.0, "sine", 0.06, i * 0.11)); }
  playActBell() { this.tone(293.66, 2.2, "sine", 0.1, 0); this.tone(440, 1.6, "triangle", 0.04, 0.03); }
  playGuqinString(step) { const f = [293.66, 261.63, 220.0, 146.83][Math.min(step, 3)]; this.tone(f, step >= 3 ? 3.4 : 1.9, "triangle", 0.14, 0, f * 0.992); this.tone(f * 2, 1.5, "sine", 0.045, 0.01); }
}
