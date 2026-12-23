// ───────── サウンド(すべてその場で合成) ─────────
const CYL = { hayate: 4, mizuki: 4, kurogane: 6, raiden: 6, shiranui: 10, amatsu: 8 };
class GameAudio {
  constructor() { this.on = false; this.vol = { bgm: 0.6, sfx: 0.9 }; }
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    let c; try { c = this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
    const G2 = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18; comp.connect(c.destination);
    this.master = G2(0.85, comp); this.sfx = G2(this.vol.sfx, this.master); this.bgm = G2(this.vol.bgm * 0.5, this.master); this.world = G2(1, this.sfx);
    const L = c.sampleRate * 2, nb = (this.noise = c.createBuffer(1, L, c.sampleRate)), d = nb.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.3, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.6); }
    const cv = c.createConvolver(); cv.buffer = ir; this.rev = G2(0, cv); this.world.connect(this.rev); cv.connect(this.sfx);
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = G2(0, this.world); s.connect(b); b.connect(g); s.start(0, Math.random()); return { s, b, g }; };
    this.sq1 = loop('bandpass', 1150, 9); this.sq2 = loop('bandpass', 1780, 12); this.wind = loop('lowpass', 500, 0.4); this.road = loop('lowpass', 180, 0.6); this.scr = loop('bandpass', 2600, 1.2); this.bst = loop('bandpass', 700, 1.0);
    this.on = true; this.ctx.resume?.(); this.setTrack(this.want || 'menu');
  }
  setVol(k, v) { this.vol[k] = v; if (this.on) this[k].gain.setTargetAtTime(k === 'bgm' ? v * 0.5 : v, this.ctx.currentTime, 0.03); }
  engineBuf(cyl, bright) { // 爆発パルス列を1ループ分描く
    const c = this.ctx, sr = c.sampleRate, f = 3000 / 60 * cyl / 2, cycles = 6, n = cyl * cycles, len = Math.round(sr * n / f), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), r = makeRng(cyl * 7 + (bright ? 3 : 1)), per = Array.from({ length: cyl }, () => 0.75 + r() * 0.5);
    for (let k = 0; k < n; k++) { const s0 = k / f * sr, a = per[k % cyl] * (0.94 + r() * 0.12), T1 = sr / f; for (let i = 0; i < T1 * 3; i++) { const t = i / sr, p = Math.floor(s0 + i) % len; const e1 = Math.exp(-t * f * (bright ? 1.5 : 2.2)), e2 = Math.exp(-t * f * 5); d[p] += a * (Math.sin(TAU * f * 1.0 * t) * e1 * 0.9 + Math.sin(TAU * (bright ? f * 3.1 : f * 2.02) * t + 0.4) * e1 * (bright ? 0.55 : 0.3) + (r() * 2 - 1) * e2 * (bright ? 0.55 : 0.28) + Math.sin(TAU * f * 0.5 * t) * e1 * 0.5); } }
    let m = 0; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] = Math.tanh(d[i] / m * (bright ? 2.4 : 1.7)); return b;
  }
  startEngine(id) {
    if (!this.on) { this.pendingEngine = id; return; } this.stopEngine(); const c = this.ctx, cyl = CYL[id] || 4;
    const voice = (br) => { const s = c.createBufferSource(); s.buffer = this.engineBuf(cyl, br); s.loop = true; const g = c.createGain(); g.gain.value = 0; s.connect(g); s.start(); return { s, g }; };
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.7; const out = c.createGain(); out.gain.value = 0; lp.connect(out); out.connect(this.world); const lo = voice(false), hi = voice(true); lo.g.connect(lp); hi.g.connect(lp);
    const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = 4000; og.gain.value = 0; o.connect(og); og.connect(this.world); o.start(); // 過給機
    const rs = c.createBufferSource(); rs.buffer = this.engineBuf(6, true); rs.loop = true; const rg = c.createGain(), rf = c.createBiquadFilter(), pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); rg.gain.value = 0; rf.type = 'lowpass'; rf.frequency.value = 1300; rs.connect(rf); rf.connect(rg); rg.connect(pan); pan.connect(this.world); rs.start();
    this.eng = { lo, hi, lp, out, o, og, rs, rg, pan, cyl };
  }
  stopEngine() { const e = this.eng; if (!e) return; const t = this.ctx.currentTime; for (const g of [e.out, e.og, e.rg]) g.gain.setTargetAtTime(0, t, 0.08); for (const s of [e.lo.s, e.hi.s, e.o, e.rs]) s.stop(t + 0.6); this.eng = null; for (const k of ['sq1', 'sq2', 'wind', 'road', 'scr', 'bst']) this[k].g.gain.setTargetAtTime(0, t, 0.08); }
  update(c, T, near) {
    if (!this.on || !this.eng || !c) return; const e = this.eng, t = this.ctx.currentTime, q = 0.035, r = c.rpm / 3000, u = c.rpm / REDLINE, th = c.thr * (c.shiftT > 0 ? 0.3 : 1), V = carSpeed(c), S = (p, v, k = q) => p.setTargetAtTime(v, t, k);
    S(e.lo.s.playbackRate, r); S(e.hi.s.playbackRate, r); const x = sstep(0.4, 0.85, u); S(e.lo.g.gain, (1 - x * 0.8) * 0.8); S(e.hi.g.gain, x * (0.35 + 0.65 * th)); S(e.lp.frequency, 380 + 5200 * u * (0.25 + 0.75 * th)); S(e.out.gain, 0.17 + 0.15 * th + 0.07 * u);
    S(e.o.frequency, 2600 + 5200 * u); S(e.og.gain, th * u * u * 0.011);
    const sl = clamp(c.slip, 0, 1) * (V > 5 ? 1 : 0) * (T.def.theme === 'yuki' ? 0.12 : 1); S(this.sq1.g.gain, sl * 0.55); S(this.sq2.g.gain, sl * sl * 0.4); S(this.sq1.b.frequency, 900 + V * 7 + sl * 200); S(this.sq2.b.frequency, 1500 + V * 9);
    S(this.wind.g.gain, Math.min(0.34, V * V * 0.00009)); S(this.wind.b.frequency, 300 + V * 16); S(this.road.g.gain, Math.min(0.5, V * 0.006) * (c.off ? 2.4 : 1) * (c.air ? 0 : 1)); S(this.road.b.frequency, c.off ? 420 : T.def.theme === 'yuki' ? 520 : 190);
    S(this.scr.g.gain, c.wall > 0.6 && V > 6 ? 0.3 : 0, 0.02); S(this.bst.g.gain, c.boosting ? 0.5 : 0, 0.05); S(this.bst.b.frequency, c.boosting ? 1500 : 500, 0.25); S(this.rev.gain, T.tunnel[c.idx] ? 0.5 : 0, 0.12);
    if (near) { const g = clamp(1 - near.dist / 34, 0, 1); S(e.rg.gain, g * g * 0.3); S(e.rs.playbackRate, near.rpm / 3000 * (1 + near.rel * 0.0032)); if (e.pan.pan) S(e.pan.pan, clamp(near.side / 6, -0.9, 0.9)); } else S(e.rg.gain, 0);
    if (c.gear > (this.lg ?? 0) && th > 0.4) this.burst('highpass', 2300, 0.13, 0.1); this.lg = c.gear;
  }
  tone(f, d, v = 0.2, type = 'square', when = 0, to = this.sfx, slide = 0) { if (!this.on) return; const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d + 0.02); }
  burst(type, f, d, v, when = 0, to = this.sfx, q = 0.8) { if (!this.on) return; const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + d + 0.02); }
  play(n, p = 1) {
    if (!this.on) return; const T1 = (...a) => this.tone(...a);
    switch (n) {
      case 'tap': T1(880, 0.05, 0.09, 'triangle'); this.burst('highpass', 3000, 0.03, 0.06); break;
      case 'ok': T1(660, 0.07, 0.12, 'triangle'); T1(990, 0.13, 0.13, 'triangle', 0.06); break;
      case 'back': T1(520, 0.08, 0.1, 'triangle', 0, this.sfx, 380); break;
      case 'no': T1(180, 0.14, 0.12, 'square'); break;
      case 'count': T1(620, 0.16, 0.2, 'square'); break;
      case 'go': T1(1240, 0.55, 0.22, 'square'); this.burst('highpass', 1800, 0.4, 0.12); break;
      case 'hit': this.burst('lowpass', 240, 0.26, 0.9 * p); this.burst('bandpass', 1900, 0.12, 0.45 * p); T1(95, 0.16, 0.3 * p, 'sine', 0, this.sfx, 45); break;
      case 'land': this.burst('lowpass', 150, 0.2, 0.7 * p); break;
      case 'boost': this.burst('bandpass', 900, 0.5, 0.5); T1(180, 0.4, 0.14, 'sawtooth', 0, this.sfx, 620); break;
      case 'up': T1(784, 0.07, 0.13, 'triangle'); T1(1175, 0.12, 0.13, 'triangle', 0.07); break;
      case 'down': T1(440, 0.12, 0.1, 'triangle', 0, this.sfx, 330); break;
      case 'lap': [784, 988, 1175, 1568].forEach((f, i) => T1(f, 0.12, 0.13, 'triangle', i * 0.07)); break;
      case 'drift': [988, 1319].forEach((f, i) => T1(f, 0.1, 0.1, 'triangle', i * 0.06)); break;
      case 'rewind': T1(1400, 0.5, 0.1, 'sawtooth', 0, this.sfx, 180); break;
      case 'coin': T1(1568, 0.05, 0.05, 'triangle'); break;
      case 'star': T1(1046 * p, 0.3, 0.14, 'triangle'); T1(1568 * p, 0.3, 0.09, 'triangle', 0.03); break;
      case 'win': [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.36], [784, 0.52], [1046, 0.64]].forEach(([f, w], i) => { T1(f, i === 5 ? 0.9 : 0.15, 0.15, 'square', w); T1(f * 1.5, i === 5 ? 0.9 : 0.15, 0.08, 'triangle', w); }); break;
      case 'lose': [[440, 0], [392, 0.2], [330, 0.4]].forEach(([f, w]) => T1(f, 0.3, 0.11, 'triangle', w)); break;
    }
  }
  // ── BGM:先読みシーケンサ
  setTrack(name) { this.want = name; if (!this.on) return; if (this.cur === name) return; this.cur = name; this.step = 0; this.next = this.ctx.currentTime + 0.12; clearInterval(this.iv); if (name) this.iv = setInterval(() => this.seq(), 40); }
  duck(v) { if (this.on) this.bgm.gain.setTargetAtTime(this.vol.bgm * 0.5 * v, this.ctx.currentTime, 0.15); }
  seq() {
    const S = SONGS[this.cur]; if (!S || this.ctx.state !== 'running') { this.next = this.ctx.currentTime + 0.1; return; } if (this.next < this.ctx.currentTime - 0.3) this.next = this.ctx.currentTime + 0.05;
    while (this.next < this.ctx.currentTime + 0.16) { this.note(S, this.step, this.next - this.ctx.currentTime); this.next += 60 / S.bpm / 4; this.step++; }
  }
  note(S, st, w) {
    w = Math.max(0, w); const bar = Math.floor(st / 16), i = st % 16, sec = Math.floor(bar / 8) % S.form.length, F = S.form[sec], ch = S.chords[(F.c || 0)][bar % 4], root = ch[0] + S.key, B = this.bgm, hz = m => 440 * Math.pow(2, (m - 69) / 12), c = this.ctx, d = 60 / S.bpm / 4;
    const saw = (m, len, v, cut, det = 9, type = 'sawtooth') => { const t = c.currentTime + w, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(cut, t); f.frequency.exponentialRampToValueAtTime(Math.max(180, cut * 0.35), t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.setValueAtTime(v * 0.8, t + len * 0.55); g.gain.exponentialRampToValueAtTime(0.0006, t + len); f.connect(g); g.connect(B); for (const q of det ? [-det, det] : [0]) { const o = c.createOscillator(); o.type = type; o.frequency.value = hz(m); o.detune.value = q; o.connect(f); o.start(t); o.stop(t + len + 0.02); } };
    if (S.calm) { // メニュー曲:ゆったりしたシティポップ風
      if (i === 0) ch.slice(1).forEach((n, k) => saw(root + n, d * 15, 0.035, 1100 + k * 160, 6)); if (S.bassP[i]) saw(root - 24 + (S.bassP[i] === 2 ? 12 : S.bassP[i] === 3 ? 7 : 0), d * 1.8, 0.16, 520, 0, 'triangle');
      if (i % 8 === 4) this.burst('highpass', 1500, 0.12, 0.08, w, B); if (i % 4 === 2) this.burst('highpass', 7000, 0.04, 0.05, w, B); if (i === 0 || i === 10) this.tone(130, 0.16, 0.36, 'sine', w, B, 45);
      const n = S.mel[F.m][(bar % 4) * 16 + i]; if (n) saw(n + S.key, d * 3.2, 0.05, 2400, 5, 'triangle'); return;
    }
    if (F.k !== 0 && i % 4 === 0) this.tone(165, 0.15, 0.62, 'sine', w, B, 42); if (F.k !== 0 && (i === 4 || i === 12)) { this.burst('bandpass', 1900, 0.14, 0.32, w, B); this.burst('highpass', 5000, 0.08, 0.12, w, B); }
    if (i % 4 === 2) this.burst('highpass', 8000, 0.09, 0.13, w, B); else if (F.h) this.burst('highpass', 9500, 0.03, 0.05, w, B); if (bar % 8 === 7 && i >= 8 && i % 2 === 0) this.burst('bandpass', 1500 + i * 60, 0.09, 0.2, w, B); if (bar % 8 === 0 && i === 0) this.burst('highpass', 4000, 1.1, 0.16, w, B);
    if (i % 2 === 0 || F.b16) saw(root - 24 + (i % 4 === 2 ? 12 : 0), d * 1.5, 0.17, 900, 5); // 裏打ちベース
    if (F.a) { const ar = [1, 2, 3, 2, 3, 1, 2, 3][i % 8], n = ch[ar] + (i % 16 >= 8 ? 12 : 0); saw(root + n, d * 1.2, 0.045, 3200, 7, 'square'); }
    if (F.p && (i === 0 || i === 3 || i === 6 || i === 10)) ch.slice(1).forEach(n => saw(root + n, d * 2, 0.032, 2600, 10));
    if (F.m != null) { const n = S.mel[F.m][(bar % 4) * 16 + i]; if (n) saw(n + S.key, d * 1.9, 0.092, 5200, 11); }
  }
}
const _ = 0, MEL = [
  [76, _, 76, 74, 76, _, 79, _, 76, _, 74, _, 72, _, 74, _, 72, _, 72, 69, 72, _, 77, _, 76, _, 74, _, 72, _, 69, _, 74, _, 74, 72, 74, _, 79, _, 77, _, 76, _, 74, _, 72, _, 71, _, _, 71, 74, _, 76, _, 79, _, 76, _, 74, _, 71, _],
  [81, _, _, 79, _, _, 76, _, 79, _, _, 76, _, 74, 76, _, 77, _, _, 76, _, _, 72, _, 76, _, _, 72, _, 71, 72, _, 79, _, _, 77, _, _, 74, _, 77, _, _, 76, _, 74, 71, _, 76, _, 76, _, 80, _, 80, _, 83, _, 80, _, 76, _, 80, _],
  [69, _, 72, _, 76, _, 74, 72, _, 74, _, 76, _, _, 72, _, 69, _, 72, _, 77, _, 76, 74, _, 76, _, 72, _, _, 69, _, 71, _, 74, _, 79, _, 77, 76, _, 77, _, 74, _, _, 71, _, 72, _, 71, _, 69, _, 71, _, 76, _, _, _, _, _, _, _],
  [76, _, _, _, 79, _, 76, _, _, _, 74, _, 72, _, _, _, 74, _, _, _, _, _, 71, _, _, _, 67, _, _, _, _, _, 72, _, _, _, 76, _, 74, _, _, _, 72, _, 69, _, _, _, 71, _, _, _, 74, _, _, _, 79, _, _, _, _, _, _, _],
], CH = [[[57, 0, 3, 7], [53, 0, 4, 7], [55, 0, 4, 7], [52, 0, 3, 7]], [[53, 0, 4, 7], [55, 0, 4, 7], [57, 0, 3, 7], [52, 0, 4, 7]], [[53, 0, 4, 7, 11], [52, 0, 3, 7, 10], [50, 0, 3, 7, 10], [55, 0, 4, 7, 10]]];
const FORM = [{ c: 0, a: 1, h: 1 }, { c: 0, m: 0, h: 1, a: 1 }, { c: 1, m: 1, p: 1, b16: 1, h: 1 }, { c: 0, m: 2, h: 1, p: 1 }, { c: 1, m: 1, p: 1, a: 1, b16: 1, h: 1 }];
const SONGS = {
  menu: { bpm: 98, key: 0, calm: 1, chords: [CH[2]], mel: [MEL[3], MEL[3]], form: [{ m: 0 }, { m: 1 }], bassP: [1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 3, 0, 0, 2, 0] },
  coast: { bpm: 148, key: 0, chords: CH, mel: MEL, form: FORM }, sakura: { bpm: 144, key: 3, chords: CH, mel: [MEL[2], MEL[1], MEL[0]], form: FORM }, maple: { bpm: 158, key: -2, chords: CH, mel: [MEL[1], MEL[0], MEL[2]], form: FORM },
  yuki: { bpm: 140, key: 5, chords: CH, mel: [MEL[2], MEL[0], MEL[1]], form: FORM }, wangan: { bpm: 154, key: -4, chords: CH, mel: [MEL[0], MEL[2], MEL[1]], form: FORM },
};
