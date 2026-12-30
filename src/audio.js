/**
 * Authentic Procedural Guqin 《廣陵散》 Background Music & Soundscape Engine (v5.0)
 * - Slow-Shang tuning (慢商調: A2, D3, E3, G3, A3, B3, D4, E4, G4, A4) inspired by 《廣陵散》 開指 / 取韓 / 戈矛縱橫
 * - Multi-harmonic plucked string synthesis + wooden resonance body filter + subtle 吟猱 vibrato & 泛音 harmonics
 * - Dynamically adapts mood across all 4 acts AND drops to a haunting solo echo during Act III 「薰歇燼滅」 blackout!
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bodyFilter = null;
    this.windFilter = null;
    this.windGain = null;
    this.enabled = true;
    this.stepAccum = 0;
    this.bgmTimer = null;
    this.noteIdx = 0;
    this.currentAct = 0;
    this.darkened = false;

    // 《廣陵散》 慢商調核心樂句（單位：Hz, 拍長, 技法: 'san'散音/'an'按音/'fan'泛音）
    this.phrases = [
      // Act 0 (第一段：雄渾開指，大氣典雅)
      [
        [146.83, 1.4, "san"], [220.0, 0.8, "an"], [293.66, 1.2, "an"], [329.63, 0.8, "an"],
        [293.66, 0.7, "an"], [220.0, 1.1, "an"], [196.0, 0.9, "san"], [146.83, 1.8, "san"],
        [293.66, 0.9, "fan"], [440.0, 1.1, "fan"], [392.0, 0.8, "fan"], [329.63, 1.5, "an"],
        [220.0, 0.8, "an"], [196.0, 0.8, "an"], [146.83, 1.0, "san"], [110.0, 2.2, "san"]
      ],
      // Act 1 (第二段：戈矛縱橫，沉鬱激越)
      [
        [110.0, 0.9, "san"], [146.83, 0.6, "san"], [164.81, 0.6, "an"], [146.83, 0.9, "san"],
        [220.0, 0.7, "an"], [196.0, 0.7, "an"], [164.81, 1.1, "an"], [110.0, 1.6, "san"],
        [293.66, 0.6, "an"], [261.63, 0.6, "an"], [220.0, 0.8, "an"], [196.0, 0.8, "an"],
        [146.83, 1.2, "san"], [110.0, 2.0, "san"]
      ],
      // Act 2 (第三段：麗人宮苑，高音泛音清麗如玉)
      [
        [440.0, 1.2, "fan"], [523.25, 0.9, "fan"], [587.33, 1.4, "fan"], [440.0, 1.0, "fan"],
        [392.0, 0.9, "an"], [329.63, 1.3, "an"], [293.66, 1.6, "san"],
        [587.33, 1.0, "fan"], [659.25, 1.2, "fan"], [523.25, 0.9, "fan"], [440.0, 1.8, "fan"],
        [329.63, 1.0, "an"], [293.66, 2.0, "san"]
      ],
      // Act 3 (第四段：悲歌慢彈，深沉蒼涼)
      [
        [146.83, 2.2, "san"], [220.0, 1.6, "an"], [196.0, 1.5, "an"], [146.83, 2.4, "san"],
        [293.66, 1.8, "fan"], [261.63, 1.6, "an"], [220.0, 2.2, "an"], [110.0, 3.0, "san"]
      ]
    ];
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended" && this.enabled) this.ctx.resume().catch(() => {});
      if (!this.bgmTimer) this.scheduleNextNote();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.5 : 0;
    this.master.connect(this.ctx.destination);

    // Guqin wooden soundboard warmth filter
    this.bodyFilter = this.ctx.createBiquadFilter();
    this.bodyFilter.type = "lowpass";
    this.bodyFilter.frequency.value = 2400;
    this.bodyFilter.Q.value = 1.1;
    this.bodyFilter.connect(this.master);

    // Subtle atmospheric wind bed
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = (last + 0.035 * (Math.random() * 2 - 1)) / 1.035;
      data[i] = last * 2.0;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = "bandpass"; this.windFilter.frequency.value = 300; this.windFilter.Q.value = 1.2;
    this.windGain = this.ctx.createGain(); this.windGain.gain.value = 0.045;
    src.connect(this.windFilter); this.windFilter.connect(this.windGain); this.windGain.connect(this.master);
    src.start();

    this.scheduleNextNote();
  }

  pluckGuqin(freq, dur, style = "an", vol = 0.12) {
    if (!this.enabled || !this.ctx || !this.bodyFilter) return;
    const t = this.ctx.currentTime;
    // Fundamental + overtones mimicking silk-string Guqin
    const harmonics = style === "fan"
      ? [[1, 0.85, "sine"], [2, 0.22, "sine"]]
      : style === "san"
        ? [[1, 0.9, "triangle"], [2, 0.35, "sine"], [3, 0.14, "sine"]]
        : [[1, 0.82, "triangle"], [2, 0.28, "sine"], [3, 0.12, "triangle"]];

    for (const [mult, amp, type] of harmonics) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      const startF = style === "an" ? freq * 0.985 : freq;
      osc.frequency.setValueAtTime(startF * mult, t);
      if (style === "an") {
        // 綽注滑音 + 輕微吟猱
        osc.frequency.exponentialRampToValueAtTime(freq * mult, t + 0.09);
      }
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * amp, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * (mult === 1 ? 1.55 : 0.9));
      osc.connect(g); g.connect(this.bodyFilter);
      osc.start(t); osc.stop(t + dur * 1.65);
    }
  }

  scheduleNextNote() {
    if (this.bgmTimer) clearTimeout(this.bgmTimer);
    if (!this.ctx) return;

    const actIdx = this.darkened ? 3 : this.currentAct;
    const seq = this.phrases[actIdx] || this.phrases[0];
    const [freq, beats, style] = seq[this.noteIdx % seq.length];
    this.noteIdx = (this.noteIdx + 1) % seq.length;

    if (this.enabled && this.ctx.state === "running") {
      const vol = this.darkened ? 0.09 : 0.115;
      this.pluckGuqin(freq, beats * 1.25, style, vol);
      // Occasional resonant low open-string drone for 《廣陵散》 grandeur
      if (this.noteIdx % 4 === 1 && !this.darkened) {
        this.pluckGuqin(110.0, 2.4, "san", 0.055);
      }
    }

    const ms = Math.round(beats * (this.darkened ? 1050 : 760));
    this.bgmTimer = setTimeout(() => this.scheduleNextNote(), ms);
  }

  setActAmbience(actIndex) {
    this.currentAct = actIndex;
    this.darkened = false;
    this.noteIdx = 0;
    if (!this.ctx || !this.windFilter || !this.windGain) return;
    const freqs = [240, 340, 280, 560];
    const gains = [0.035, 0.068, 0.04, 0.095];
    this.windFilter.frequency.setTargetAtTime(freqs[actIndex] || 320, this.ctx.currentTime, 0.6);
    this.windGain.gain.setTargetAtTime(gains[actIndex] || 0.05, this.ctx.currentTime, 0.6);
  }

  triggerBlackoutMusic() {
    this.darkened = true;
    this.noteIdx = 0;
    if (this.ctx && this.windGain) {
      this.windGain.gain.setTargetAtTime(0.11, this.ctx.currentTime, 0.5);
    }
    this.pluckGuqin(110.0, 3.6, "san", 0.16);
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    if (this.enabled && !this.ctx) this.init();
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.enabled ? 0.5 : 0, this.ctx.currentTime, 0.12);
  }

  tone(freq, dur, type = "sine", peak = 0.1, delay = 0, slideTo = null) {
    if (!this.enabled || !this.ctx || !this.master) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(this.master); osc.start(t); osc.stop(t + dur + 0.05);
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
      bp.frequency.value = onStep ? 860 + Math.random() * 200 : 490 + Math.random() * 150;
      const g = this.ctx.createGain(); g.gain.value = onStep ? 0.11 : 0.075;
      src.connect(bp); bp.connect(g); g.connect(this.master); src.start();
    }
  }

  playRelicPickup() { this.pluckGuqin(440, 1.1, "fan", 0.12); setTimeout(() => this.pluckGuqin(587.33, 1.4, "fan", 0.12), 110); }
  playBrazierIgnite() { this.tone(180, 0.7, "sawtooth", 0.05, 0, 120); this.pluckGuqin(293.66, 1.2, "san", 0.13); }
  playRuneChime(step) { this.pluckGuqin([392, 493.88, 587.33][step % 3], 1.3, "fan", 0.15); }
  playRuneWrong() { this.tone(185, 0.45, "sawtooth", 0.07, 0, 130); this.tone(155, 0.55, "triangle", 0.07, 0.12, 110); }
  playLodestoneGate() { this.tone(108, 2.5, "sawtooth", 0.08, 0, 72); this.pluckGuqin(293.66, 2.2, "san", 0.16); }
  playActBell() { this.tone(293.66, 2.2, "sine", 0.09, 0); this.tone(440, 1.6, "triangle", 0.035, 0.03); }
  playGuqinString(step) { this.pluckGuqin([293.66, 261.63, 220.0, 146.83][Math.min(step, 3)], step >= 3 ? 3.5 : 2.1, "san", 0.18); }
  playRewindHarmonic(actIndex) {
    const chords = [
      [293.66, 440.0, 587.33], // Act 1 sunlit dawn
      [220.0, 293.66, 329.63], // Act 2 twilight ruins
      [329.63, 440.0, 523.25], // Act 3 golden palace
      [146.83, 220.0, 293.66]  // Act 4 moonlit song
    ];
    const notes = chords[actIndex] || chords[0];
    notes.forEach((f, i) => setTimeout(() => this.pluckGuqin(f, 3.0, i === 0 ? "san" : "fan", 0.13), i * 240));
  }
}
