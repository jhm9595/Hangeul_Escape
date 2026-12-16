/* The opening's music and the three marks' placeholder voice, synthesised with Web Audio
   (no recordings). Open fifths on D grow with the scene; the major third arrives only with the sky.
   The voice is a plain formant synth: the real one will come from the voice engine. */
const D = 36.71; // D1
const note = (semi) => D * Math.pow(2, semi / 12);

class Score {
  constructor(ctx) {
    this.ctx = ctx;
    this.out = ctx.createGain(); this.out.gain.value = 0.62;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -9; limit.knee.value = 6; limit.ratio.value = 14; limit.attack.value = 0.004; limit.release.value = 0.3;
    this.analyser = ctx.createAnalyser();
    this.mute = ctx.createGain();
    this.out.connect(limit).connect(this.mute).connect(this.analyser).connect(ctx.destination);
    this.room = ctx.createConvolver(); this.room.buffer = this.impulse(4.5);
    this.room.connect(this.out);
    this.noiseBuf = this.noise(3);
    this.open();
  }
  noise(sec) {
    const b = this.ctx.createBuffer(1, sec * this.ctx.sampleRate, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  impulse(sec) { // a large stone space: darker as it dies away
    const sr = this.ctx.sampleRate, n = sec * sr, b = this.ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c); let lp = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.5 * (1 - u) + 0.03);
        d[i] = lp * Math.pow(1 - u, 2.6) * Math.min(1, i / (0.012 * sr));
      }
    }
    return b;
  }
  open() { // the bus every cue plays into, so a skipped beat can be faded as one
    this.bus = this.ctx.createGain();
    if (!this.low) { this.low = this.ctx.createGain(); this.low.connect(this.out); } // turned down under a voice
    this.bus.connect(this.low);
    this.send = this.ctx.createGain(); this.send.gain.value = 0.55; this.bus.connect(this.send).connect(this.lowRoom ??= (() => { const g = this.ctx.createGain(); g.connect(this.room); return g; })());
  }
  hush(sec = 0.5) {
    const { bus, send, ctx } = this;
    bus.gain.setTargetAtTime(0, ctx.currentTime, sec / 3);
    setTimeout(() => { bus.disconnect(); send.disconnect(); }, (sec * 3 + 0.2) * 1000);
    this.open();
  }
  setMuted(m) { this.mute.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.03); }

  // an amplitude envelope: rise over a, hold, fall over r
  env(at, dur, peak, a, r) {
    const g = this.ctx.createGain(), p = g.gain;
    p.setValueAtTime(0, at); p.linearRampToValueAtTime(peak, at + a);
    p.setValueAtTime(peak, Math.max(at + a, at + dur - r)); p.linearRampToValueAtTime(0, at + dur);
    return g;
  }
  osc(type, f, at, dur, det = 0, to = 0) {
    const o = this.ctx.createOscillator(); o.type = type; o.detune.value = det;
    o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur * 0.8);
    o.start(at); o.stop(at + dur + 0.05); return o;
  }
  filter(type, f, q = 0.7) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
  pan(x) { const n = this.ctx.createStereoPanner(); n.pan.value = x; return n; }

  // strings: detuned saws behind a filter that opens as they swell
  strings(freqs, at, dur, peak, a, r, lo = 300, hi = 1800) {
    const lp = this.filter("lowpass", lo), g = this.env(at, dur, peak, a, r);
    lp.frequency.setValueAtTime(lo, at); lp.frequency.exponentialRampToValueAtTime(hi, at + a); lp.frequency.exponentialRampToValueAtTime(lo, at + dur);
    lp.connect(g).connect(this.bus);
    for (const f of freqs) for (const [det, x] of [[-9, -0.6], [0, 0], [8, 0.6]]) {
      const v = this.ctx.createGain(); v.gain.value = 0.33 / freqs.length;
      this.osc("sawtooth", f, at, dur, det).connect(v).connect(this.pan(x)).connect(lp);
    }
  }
  // a wordless choir: a round, dark vowel so it hints at none of the three sounds
  choir(freqs, at, dur, peak, a, r) {
    const g = this.env(at, dur, peak, a, r), mixIn = this.ctx.createGain(); g.connect(this.bus);
    for (const [f, q, v] of [[430, 6, 1], [820, 8, 0.55], [2600, 10, 0.1]]) {
      const b = this.filter("bandpass", f, q), k = this.ctx.createGain(); k.gain.value = v; mixIn.connect(b).connect(k).connect(g);
    }
    freqs.forEach((f, i) => [-1, 1].forEach((s) => {
      const o = this.osc("sawtooth", f, at, dur, s * 7), vib = this.osc("sine", 4.6 + i * 0.23 + s * 0.2, at, dur), d = this.ctx.createGain();
      d.gain.value = 9; vib.connect(d).connect(o.detune);
      const v = this.ctx.createGain(); v.gain.value = 1.3 / freqs.length; o.connect(v).connect(this.pan(s * 0.5)).connect(mixIn);
    }));
  }
  boom(at, peak, tail = 2.6) {
    const o = this.osc("sine", 105, at, tail), g = this.ctx.createGain();
    o.frequency.exponentialRampToValueAtTime(34, at + 0.35);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + 0.008); g.gain.exponentialRampToValueAtTime(0.001, at + tail);
    o.connect(g).connect(this.bus);
    this.breath(at, 0.35, peak * 0.5, 0.005, 0.33, "lowpass", 420, 120);
  }
  breath(at, dur, peak, a, r, type, f, to, q = 0.7) { // shaped noise
    const s = this.ctx.createBufferSource(), n = this.filter(type, f, q); s.buffer = this.noiseBuf; s.loop = true;
    n.frequency.setValueAtTime(f, at); n.frequency.exponentialRampToValueAtTime(to, at + dur);
    s.connect(n).connect(this.env(at, dur, peak, a, r)).connect(this.bus); s.start(at); s.stop(at + dur + 0.05);
  }
  bell(f, at, peak, tail = 4, parts = [[1, 1], [2, 0.5], [3.01, 0.22], [4.2, 0.12]]) {
    for (const [k, v] of parts) {
      const g = this.ctx.createGain(), life = tail / Math.sqrt(k);
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak * v, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, at + life);
      this.osc("sine", f * k, at, life).connect(g).connect(this.bus);
    }
  }
  gong(at, peak) { this.bell(note(12), at, peak, 8, [[1, 1], [1.483, 0.7], [2.01, 0.6], [2.76, 0.5], [3.41, 0.34], [4.53, 0.22], [6.1, 0.12]]); }

  play(name, at = this.ctx.currentTime) {
    const s = (...x) => x.map(note); // semitones above D1
    switch (name) {
      case "night": // the world, before anything happens
        this.strings(s(0, 12, 19), at, 26, 0.3, 6, 6, 90, 260);
        this.choir(s(24, 31), at + 0.5, 7, 0.24, 3, 3);
        break;
      case "step": this.boom(at, 0.16, 0.35); break;
      case "look": // the gaze lifts
        this.choir(s(24, 31, 36), at, 5.5, 0.55, 2.2, 2.6);
        break;
      case "stand": // the body becomes a line
        this.strings(s(24, 31, 36, 43), at, 5, 0.62, 2, 2.6, 250, 2300);
        this.breath(at, 2.2, 0.05, 2, 0.2, "bandpass", 300, 1800, 1.5);
        break;
      case "stood": this.boom(at, 0.55); this.bell(note(48), at, 0.07); break;
      case "land": // mountains sink
        this.breath(at, 3.8, 0.5, 1.2, 2, "lowpass", 190, 60);
        this.strings(s(0, 12, 19, 24), at, 5.5, 0.6, 2.4, 2.6, 110, 900);
        break;
      case "landed": this.boom(at, 0.85, 3.4); this.gong(at, 0.07); break;
      case "star": this.bell(note(67), at, 0.06, 5); this.bell(note(72), at + 0.35, 0.05, 5); break;
      case "turn": { // the night turns, and gathers: 7.7 s of rise that stops dead
        const L = 7.7;
        this.strings(s(12, 19, 24, 31, 36), at, L, 0.75, L - 0.2, 0.12, 160, 3600);
        this.choir(s(24, 31, 36, 40, 43), at + 1.5, L - 1.5, 0.75, L - 1.8, 0.12);
        this.breath(at + 2, L - 2, 0.16, L - 2.2, 0.1, "bandpass", 250, 5200, 1.2);
        for (let i = 0, x = 0; x < L - 0.2; i++) { // stars: closer and closer together
          this.bell(note([55, 60, 62, 67, 72, 74][(i * 5) % 6]), at + x, 0.012 + 0.02 * (x / L), 1.6, [[1, 1], [2, 0.3]]);
          x += 0.55 - 0.45 * (x / L);
        }
        for (const x of [2.2, 4, 5.4, 6.4, 7.1]) this.boom(at + x, 0.2 + 0.05 * x, 1.2);
        break;
      }
      case "point": // everything is one point
        this.boom(at, 1.0, 5); this.gong(at, 0.16);
        this.choir(s(12, 24, 31, 36, 40), at, 6, 0.5, 0.05, 5.6);
        this.strings(s(0, 12, 19, 24), at, 6, 0.5, 0.05, 5.6, 200, 1500);
        break;
      case "unfold": // the marks open back into a world
        this.choir(s(24, 31, 36, 43), at, 6.5, 0.45, 2.6, 3.4);
        this.strings(s(12, 19, 24, 31), at, 6.5, 0.4, 2.6, 3.4, 140, 1500);
        [60, 67, 72].forEach((n, i) => this.bell(note(n), at + 0.8 + i * 0.5, 0.035, 4));
        break;
      case "flush": // wings
        for (let i = 0; i < 14; i++) this.breath(at + i * 0.075 + Math.random() * 0.04, 0.07, 0.05 * (1 - i / 16), 0.012, 0.05, "bandpass", 900 + Math.random() * 900, 500, 1.4);
        break;
      case "wander": // before anything is found: one low string, no voices
        this.strings(s(0, 12, 19), at, 24, 0.16, 6, 8, 80, 200);
        break;
      case "woke": // a face is awake
        this.boom(at, 0.45, 2.6);
        [60, 67].forEach((n, i) => this.bell(note(n), at + i * 0.2, 0.03, 3));
        break;
      case "whole": // all four found
        this.choir(s(24, 31, 36, 40), at, 6, 0.5, 1.2, 4);
        this.strings(s(12, 19, 24, 31), at, 6, 0.4, 1.2, 4, 200, 1600);
        this.boom(at, 0.5, 3); this.gong(at, 0.05);
        [48, 52, 55, 60].forEach((n, i) => this.bell(note(n + 12), at + 0.3 + i * 0.45, 0.05, 4));
        break;
    }
  }

  // ---------------------------------------------------------------- the mountain's voices
  // The marks' own sounds, made by the same engine and mouths, held long and low (art/voices.mjs). Nothing
  // else that sings is played with them, and the music gives way, so that each is heard for what it is.
  async loadVoices(base) {
    this.held = {};
    await Promise.all([3, 4, 5, 6].map(async (i) => {
      const buf = await this.ctx.decodeAudioData(await (await fetch(base + "v" + i + ".m4a")).arrayBuffer());
      const src = this.ctx.createBufferSource(), g = this.ctx.createGain(), wet = this.ctx.createGain();
      src.buffer = buf; src.loop = true; src.loopStart = 3; src.loopEnd = 9; g.gain.value = 0; wet.gain.value = 0.22;
      const clear = this.filter("highshelf", 700); clear.gain.value = i === 3 ? 0 : 7; // what tells vowels apart, kept clear when it is faint
      src.connect(clear).connect(g); g.connect(this.out); g.connect(wet).connect(this.room); src.start(0, 3 + Math.random() * 3);
      this.held[i] = g;
    }));
  }
  /** Mark i held as loud as vol (0..1), the others silent. */
  hold(i, vol) {
    const t = this.ctx.currentTime;
    if (this.held) for (const k in this.held) this.held[k].gain.setTargetAtTime(+k === i ? vol * 1.5 : 0, t, 0.09);
    const under = 1 - 0.8 * Math.min(1, vol * 1.6);
    this.low.gain.setTargetAtTime(under, t, 0.25); this.lowRoom.gain.setTargetAtTime(under, t, 0.25);
  }

  // ---------------------------------------------------------------- the marks' placeholder voice
  // One voice that never restarts: a new mark glides the formants, as the tongue glides.
  startVoice() {
    const c = this.ctx, src = this.osc("sawtooth", 128, c.currentTime, 1e7), tilt = this.filter("lowpass", 2400, 0.5);
    const vib = this.osc("sine", 5.2, c.currentTime, 1e7), depth = c.createGain(); depth.gain.value = 1.3; vib.connect(depth).connect(src.frequency);
    this.vGate = c.createGain(); this.vGate.gain.value = 0; src.connect(tilt);
    this.formants = [1, 0.9, 0.6, 0.25].map((v) => {
      const b = this.filter("bandpass", 500, 6), g = c.createGain(); g.gain.value = v; tilt.connect(b).connect(g).connect(this.vGate); return b;
    });
    const wet = c.createGain(); wet.gain.value = 0.22; this.vGate.connect(wet).connect(this.room);
    this.vGate.connect(this.out); this.vSrc = src; this.silent = true;
  }
  // formants of the engine's male [ʌ ɯ i], in the order of the marks
  say(i, dur = 1.5) {
    if (!this.vGate) this.startVoice();
    const t = this.ctx.currentTime, F = [[622, 1212, 2550, 3500], [341, 1350, 2400, 3500], [337, 2225, 2901, 3909]][i], bw = [70, 90, 140, 220];
    const fresh = this.silent || t > this.vEnd;
    this.formants.forEach((b, k) => {
      for (const [p, v] of [[b.frequency, F[k]], [b.Q, F[k] / bw[k]]]) {
        p.cancelScheduledValues(t); if (fresh) p.setValueAtTime(v, t); else p.setTargetAtTime(v, t, 0.07);
      }
    });
    const f = this.vSrc.frequency; f.cancelScheduledValues(t); f.setValueAtTime(122, t); f.linearRampToValueAtTime(130, t + 0.25); f.linearRampToValueAtTime(116, t + dur);
    const g = this.vGate.gain; g.cancelScheduledValues(t); g.setTargetAtTime([1.5, 1.6, 1.9][i], t, 0.05); g.setTargetAtTime(0, t + dur - 0.3, 0.12);
    this.silent = false; this.vEnd = t + dur + 0.3;
  }
}
