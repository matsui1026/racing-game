// ───────── サウンド(すべてその場で合成) ─────────
/* 機関ごとの音色。n=2回転あたりの爆発数, amp=気筒ごとの強さ, off=爆発のずれ(不等間隔の鼓動), lo/hi=低回転と高回転の倍音 [倍率, 強さ],
   dec=余韻の短さ, ns=ざらつき, sat=歪み, form=排気管の共鳴 [Hz, Q, dB], tb=過給機の音, bov=吹き返し(1 プシュー 2 シュルル), pop=破裂音, vt=音が切り替わる回転 */
const ENG = {
  i3: { n: 3, amp: [1, 0.72, 0.9], lo: [[1, 0.9], [2, 0.3], [0.5, 0.5]], hi: [[1, 0.8], [2.02, 0.5], [3.1, 0.3]], dec: 1.9, ns: 0.3, sat: 1.7, form: [[420, 1.2, 5], [1500, 1, 2]] },
  i3t: { base: 'i3', tb: 0.7, bov: 1, sat: 2.0 },
  i3r: { base: 'i3', tb: 0.8, bov: 1, pop: 0.35, sat: 2.5, ns: 0.45, form: [[260, 1.1, 6], [1100, 1.2, 4]] },
  i4: { n: 4, amp: [1, 0.82, 0.94, 0.78], lo: [[1, 0.9], [2.02, 0.35], [0.5, 0.4]], hi: [[1, 0.9], [3.1, 0.5], [2, 0.25]], dec: 1.9, ns: 0.42, sat: 2.1, form: [[520, 1.2, 4], [2100, 1.2, 3]] },
  i4c: { base: 'i4', ns: 0.6, sat: 2.6, amp: [1, 0.6, 0.95, 0.7], form: [[330, 1.4, 6], [1300, 1, 3]], pop: 0.25 },
  i4vt: { base: 'i4', vt: 0.7, hi: [[1, 0.8], [2, 0.6], [4.05, 0.6], [6, 0.25]], sat: 2.6, form: [[700, 1.2, 3], [2900, 1.4, 6]] },
  i4race: { base: 'i4', hi: [[1, 0.9], [2, 0.6], [3.02, 0.6], [5, 0.25]], ns: 0.6, sat: 2.9, form: [[820, 1.4, 5], [2400, 1.2, 4]], pop: 0.2 },
  i4t: { base: 'i4', tb: 1, bov: 2, ns: 0.45, sat: 2.2, form: [[300, 1.1, 5], [1400, 1, 2]] },
  i4al: { base: 'i4', tb: 1, bov: 2, pop: 0.95, ns: 0.55, sat: 2.6, form: [[280, 1.2, 6], [1700, 1.2, 4]] },
  i5t: { n: 5, amp: [1, 0.62, 0.95, 0.55, 0.85], off: [0, 0.05, 0, 0.06, 0], lo: [[1, 0.9], [0.5, 0.65], [2, 0.3]], hi: [[1, 0.9], [0.5, 0.5], [2.02, 0.6], [3, 0.4]], dec: 1.6, ns: 0.5, sat: 2.8, form: [[460, 1.4, 6], [1650, 1.3, 5]], tb: 1.1, bov: 2, pop: 0.8 },
  i6: { n: 6, amp: [1, 0.92, 0.97, 0.9, 0.98, 0.93], lo: [[1, 0.9], [2, 0.3], [0.5, 0.25]], hi: [[1, 0.9], [2, 0.55], [3.02, 0.35]], dec: 1.5, ns: 0.28, sat: 1.9, form: [[480, 1.1, 4], [1800, 1.1, 3]] },
  i6c: { base: 'i6', ns: 0.42, sat: 2.3, amp: [1, 0.8, 0.95, 0.76, 0.98, 0.84], form: [[620, 1.4, 6], [2300, 1.3, 4]], pop: 0.2 },
  i6t: { base: 'i6', tb: 1.1, bov: 1, sat: 2.2, form: [[340, 1.1, 5], [1500, 1.1, 3]], pop: 0.15 },
  b4t: { n: 4, amp: [1, 0.5, 0.96, 0.46], off: [0, 0.24, 0, 0.26], lo: [[1, 0.9], [0.5, 0.8], [2, 0.3]], hi: [[1, 0.8], [0.5, 0.55], [2, 0.45], [3, 0.3]], dec: 1.9, ns: 0.4, sat: 2.3, form: [[210, 1.1, 6], [900, 1, 3]], tb: 0.9, bov: 2, pop: 0.3 },
  b6: { n: 6, amp: [1, 0.78, 1, 0.8, 0.98, 0.76], off: [0, 0.07, 0, 0.07, 0, 0.07], lo: [[1, 0.9], [0.5, 0.45], [2, 0.35]], hi: [[1, 0.9], [2, 0.75], [3.02, 0.65], [4.5, 0.3]], dec: 1.3, ns: 0.6, sat: 3.0, form: [[760, 1.5, 6], [2600, 1.6, 6]], pop: 0.3 },
  v6: { n: 6, amp: [1, 0.7, 0.98, 0.72, 0.96, 0.7], off: [0, 0.05, 0, 0.05, 0, 0.05], vt: 0.68, lo: [[1, 0.9], [0.5, 0.4], [2, 0.3]], hi: [[1, 0.9], [2.02, 0.7], [3, 0.55]], dec: 1.4, ns: 0.4, sat: 2.5, form: [[640, 1.3, 5], [2200, 1.4, 5]] },
  v6t: { base: 'v6', vt: 0, tb: 1, bov: 1, sat: 2.1, form: [[300, 1.1, 5], [1300, 1, 3]], pop: 0.25 },
  v8x: { n: 8, amp: [1, 0.55, 0.95, 1, 0.5, 0.97, 0.52, 0.56], off: [0, 0.3, 0, 0, 0.3, 0, 0.32, 0.3], lo: [[1, 0.8], [0.5, 0.9], [0.25, 0.5]], hi: [[1, 0.9], [0.5, 0.8], [2, 0.35]], dec: 1.3, ns: 0.42, sat: 2.4, form: [[130, 1.1, 7], [520, 1.1, 4]], pop: 0.35 },
  v8t: { n: 8, amp: [1, 0.85, 0.96, 0.9, 0.98, 0.84, 0.95, 0.88], lo: [[1, 0.9], [0.5, 0.5], [2, 0.3]], hi: [[1, 0.9], [2, 0.6], [0.5, 0.35]], dec: 1.2, ns: 0.5, sat: 2.4, form: [[260, 1.1, 5], [1400, 1.2, 4]], tb: 1, bov: 1, pop: 0.3 },
  v8f: { n: 8, amp: [1, 0.93, 0.97, 0.92, 0.99, 0.94, 0.96, 0.92], lo: [[1, 0.9], [2, 0.5], [0.5, 0.3]], hi: [[1, 1], [2, 0.8], [3.01, 0.55]], dec: 1.05, ns: 0.45, sat: 2.8, form: [[900, 1.4, 5], [2700, 1.6, 7]], pop: 0.25 },
  v8ft: { base: 'v8f', tb: 1.2, bov: 2, pop: 0.7, sat: 2.5, form: [[480, 1.2, 5], [1700, 1.3, 4]] },
  v10: { n: 10, amp: [1, 0.76, 0.98, 0.74, 0.96, 0.78, 1, 0.75, 0.97, 0.77], lo: [[1, 0.9], [0.5, 0.5], [2, 0.4]], hi: [[1, 1], [0.5, 0.35], [2, 0.7], [3, 0.3]], dec: 1.0, ns: 0.48, sat: 2.8, form: [[560, 1.3, 6], [2000, 1.4, 5]], pop: 0.4 },
  v10a: { base: 'v10', amp: [1, 0.94, 0.98, 0.93, 0.97, 0.95, 1, 0.94, 0.98, 0.95], ns: 0.22, sat: 2.2, hi: [[1, 1], [2, 0.85], [3, 0.55], [0.5, 0.15]], form: [[980, 1.8, 7], [3000, 2, 7]], pop: 0.2 },
  v12: { n: 12, amp: [1, 0.95, 0.98, 0.94, 0.99, 0.95, 0.97, 0.96, 1, 0.94, 0.98, 0.95], lo: [[1, 0.9], [0.5, 0.45], [2, 0.4]], hi: [[1, 1], [2, 0.75], [0.5, 0.25]], dec: 0.9, ns: 0.34, sat: 2.5, form: [[640, 1.4, 5], [2300, 1.5, 6]], pop: 0.3 },
  w16: { n: 16, amp: [1, 0.7, 0.9, 0.74, 0.96, 0.7, 0.92, 0.76], lo: [[1, 0.7], [0.5, 0.8], [0.25, 0.5]], hi: [[1, 0.8], [0.5, 0.7], [0.25, 0.3]], dec: 0.9, ns: 0.55, sat: 2.2, form: [[170, 1, 6], [800, 1, 3]], tb: 1.5, bov: 1 },
  rot2: { n: 4, amp: [1, 0.42, 0.88, 0.36], lo: [[1, 0.9], [2, 0.7], [0.5, 0.6]], hi: [[1, 1], [2, 0.85], [3, 0.7], [4, 0.5], [5, 0.35]], hiAmp: [1, 0.9, 0.97, 0.88], dec: 0.8, ns: 0.35, sat: 3.6, form: [[440, 1.3, 5], [1900, 1.5, 6]], tb: 1, bov: 2, pop: 0.8 },
  rot4: { n: 8, amp: [1, 0.7, 0.9, 0.66, 0.96, 0.7, 0.92, 0.68], lo: [[1, 1], [2, 0.7], [0.5, 0.5]], hi: [[1, 1], [2, 0.9], [3, 0.7], [4, 0.4]], hiAmp: [1, 0.95, 0.98, 0.94], dec: 0.6, ns: 0.4, sat: 4.2, form: [[820, 1.6, 7], [2500, 1.8, 7]], pop: 0.5 },
  dsl6: { n: 6, amp: [1, 0.7, 0.9, 0.72, 0.94, 0.68], lo: [[1, 1], [0.5, 0.6], [2, 0.5]], hi: [[1, 0.9], [0.5, 0.5], [2, 0.6], [4, 0.3]], dec: 2.3, ns: 0.85, sat: 2.2, form: [[150, 1.3, 6], [620, 1.1, 4], [2400, 1.6, 3]], tb: 0.8, bov: 1 },
  dsl8: { base: 'dsl6', n: 8, amp: [1, 0.6, 0.9, 0.95, 0.56, 0.9, 0.62, 0.7], off: [0, 0.2, 0, 0, 0.2, 0, 0.2, 0.2], form: [[110, 1.4, 7], [480, 1.1, 4], [2200, 1.5, 3]], pop: 0.3 },
  dsl3: { n: 3, amp: [1, 0.66, 0.86], lo: [[1, 1], [2, 0.6], [0.5, 0.5]], hi: [[1, 1], [2, 0.7], [4, 0.4]], dec: 3.2, ns: 0.9, sat: 2.4, form: [[190, 1.4, 7], [900, 1.2, 4]] },
  t2: { n: 2, amp: [1, 0.55], off: [0, 0.3], lo: [[1, 1], [2, 0.7], [3, 0.4]], hi: [[1, 1], [2, 0.8], [3, 0.5]], dec: 3.4, ns: 0.6, sat: 2.2, form: [[240, 1.4, 6], [980, 1.1, 3]] },
  kart: { n: 2, amp: [1, 0.96], lo: [[1, 0.8], [2, 0.8], [3, 0.5]], hi: [[1, 1], [2, 1], [3, 0.8], [4, 0.5]], dec: 1.1, ns: 0.5, sat: 3.6, form: [[900, 1.8, 7], [2800, 1.7, 6]] },
  b4a: { base: 'b4t', tb: 0, bov: 0, ns: 0.6, dec: 2.2, form: [[240, 1.3, 6], [1100, 1.2, 4]], pop: 0.4 },
  gp50: { base: 'i6', ns: 0.5, sat: 3.0, amp: [1, 0.7, 0.96, 0.66, 0.98, 0.72], hi: [[1, 1], [2, 0.7], [0.5, 0.5], [3, 0.5]], form: [[380, 1.6, 7], [1500, 1.5, 5]], pop: 0.6 },
  v10f: { base: 'v10', ns: 0.34, sat: 3.4, hi: [[1, 1], [2, 0.95], [3, 0.7], [0.5, 0.2], [4, 0.35]], form: [[1300, 2, 8], [3600, 2.1, 8]], pop: 0.55 },
  ev: { ev: 1, n: 8, amp: [1], sat: 1.1, form: [[900, 0.8, 2]] },
};
const engOf = id => { const k = carById(id)?.snd || 'i4', e = ENG[k]; return { key: k, ...(e.base ? ENG[e.base] : {}), ...e }; };
const DEMO_T = { def: { theme: 'coast' }, tunnel: [0] };
class GameAudio {
  constructor() { this.on = false; this.vol = { bgm: 0.6, sfx: 0.9 }; }
  init() {
    if (this.ctx) { this.ctx.resume?.(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    let c; try { c = this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
    const G2 = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18; comp.connect(c.destination);
    this.master = G2(0.85, comp); this.sfx = G2(this.vol.sfx, this.master); this.bgm = G2(this.vol.bgm * 0.8, this.master); this.world = G2(1, this.sfx);
    const L = c.sampleRate * 2, nb = (this.noise = c.createBuffer(1, L, c.sampleRate)), d = nb.getChannelData(0); for (let i = 0; i < L; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.3, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.6); }
    const cv = c.createConvolver(); cv.buffer = ir; this.rev = G2(0, cv); this.world.connect(this.rev); cv.connect(this.sfx);
    const loop = (type, f, q) => { const s = c.createBufferSource(); s.buffer = nb; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = G2(0, this.world); s.connect(b); b.connect(g); s.start(0, Math.random()); return { s, b, g }; };
    this.sq1 = loop('bandpass', 1150, 9); this.sq2 = loop('bandpass', 1780, 12); this.wind = loop('lowpass', 500, 0.4); this.road = loop('lowpass', 180, 0.6); this.scr = loop('bandpass', 2600, 1.2); this.bst = loop('bandpass', 700, 1.0);
    this.on = true; this.ctx.resume?.(); this.setTrack(this.want || 'menu');
  }
  setVol(k, v) { this.vol[k] = v; if (this.on) this[k].gain.setTargetAtTime(k === 'bgm' ? v * 0.8 : v, this.ctx.currentTime, 0.03); }
  engineBuf(e, bright) { // 爆発の列を1ループ分描く。3000回転で録った扱いにして、再生速度で回転を表す
    const kk = e.key + (bright ? 'h' : 'l'), C = (this.bufs = this.bufs || {}); if (C[kk]) return C[kk]; const c = this.ctx, sr = c.sampleRate;
    if (e.ev) { const len = Math.round(sr * 0.4), b = c.createBuffer(1, len, sr), d = b.getChannelData(0); for (let i = 0; i < len; i++) { const t = i / len, w = k => Math.sin(TAU * k * t); d[i] = bright ? 0.30 * w(160) + 0.22 * w(163) + 0.16 * w(320) + 0.10 * w(484) : 0.34 * w(48) + 0.24 * w(96) + 0.14 * w(144) + 0.08 * w(147); } return (C[kk] = b); }
    const n = e.n, cy = 6, f = 25 * n, len = Math.round(sr * cy / 25), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), r = makeRng(n * 7 + e.key.length + (bright ? 3 : 1)), amp = (bright && e.hiAmp) || e.amp, H = bright ? e.hi : e.lo, dec = e.dec * (bright ? 0.85 : 1.15), jit = bright ? 0.05 : 0.16, T1 = sr / f, L = Math.min(len, Math.round(T1 * 6 / dec));
    for (let k = 0; k < n * cy; k++) { const j = k % n, s0 = (k + (e.off ? e.off[j % e.off.length] : 0)) * T1, a = amp[j % amp.length] * (1 - jit / 2 + r() * jit), ph = r() * 0.12;
      for (let i = 0; i < L; i++) { const t = i / T1, p = Math.floor(s0 + i) % len, e1 = Math.exp(-t * dec); let v = (r() * 2 - 1) * Math.exp(-t * 4.5) * e.ns; for (const [m, q] of H) v += Math.sin(TAU * m * t + ph) * e1 * q; d[p] += a * v; } }
    let mean = 0, m = 0; for (let i = 0; i < len; i++) mean += d[i] / len; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(d[i] -= mean)); let q = 0; for (let i = 0; i < len; i++) { d[i] = Math.tanh(d[i] / m * e.sat); q += d[i] * d[i]; } q = 0.42 / Math.sqrt(q / len); for (let i = 0; i < len; i++) d[i] *= q; return (C[kk] = b);
  }
  startEngine(id) {
    if (!this.on) { this.pendingEngine = id; return; } this.stopEngine(); const c = this.ctx, E = engOf(id);
    const voice = (br) => { const s = c.createBufferSource(); s.buffer = this.engineBuf(E, br); s.loop = true; const g = c.createGain(); g.gain.value = 0; s.connect(g); s.start(); return { s, g }; };
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.7; const out = c.createGain(); out.gain.value = 0; let tail = lp; for (const [f, Q, g] of E.form) { const b = c.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = Q; b.gain.value = g; tail.connect(b); tail = b; } tail.connect(out); out.connect(this.world); const lo = voice(false), hi = voice(true); lo.g.connect(lp); hi.g.connect(lp);
    const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = 4000; og.gain.value = 0; o.connect(og); og.connect(this.world); o.start(); // 過給機
    const rg = c.createGain(), rf = c.createBiquadFilter(), pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); rg.gain.value = 0; rf.type = 'lowpass'; rf.frequency.value = 1500; rf.connect(rg); rg.connect(pan); pan.connect(this.world);
    this.eng = { lo, hi, lp, out, o, og, rs: null, rg, rf, pan, E, sp0: 0, th0: 0, bt: 0 };
  }
  rival(id) { // いちばん近い車の機関に音を合わせる
    const e = this.eng, c = this.ctx; if (e.rid === id) return; e.rid = id; e.rE = engOf(id); if (e.rs) { const o = e.rs; e.rd.gain.setTargetAtTime(0, c.currentTime, 0.05); o.stop(c.currentTime + 0.3); } const s = (e.rs = c.createBufferSource()), g = (e.rd = c.createGain()); g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, 0.08); s.buffer = this.engineBuf(e.rE, true); s.loop = true; s.connect(g); g.connect(e.rf); s.start();
  }
  warm(ids) { if (this.on) for (const id of new Set(ids)) this.engineBuf(engOf(id), true); } // 近くを走る車の音を先に作っておく
  blow(k, v) { if (k === 1) { this.burst('bandpass', 2400, 0.34, 0.2 * v, 0, this.world, 0.7); this.burst('highpass', 5200, 0.2, 0.08 * v, 0.02, this.world); } else for (let i = 0; i < 7; i++) this.burst('bandpass', 2300 - i * 170, 0.05, 0.24 * v * (1 - i * 0.11), i * 0.052, this.world, 1.6); }
  bang(v) { this.burst('lowpass', 420, 0.09, 0.9 * v, 0, this.world); this.burst('bandpass', 1500, 0.05, 0.6 * v, 0, this.world, 0.9); }
  // 車選びの試聴:空ぶかしの台本を約4秒走らせる
  demo(id) { this.init(); if (!this.on) return; this.startEngine(id); const sp = carSpec(carById(id)), c = makeCar(sp); c.rpm = sp.rl * 0.12; this.dm = { t: 0, c, sp }; this.duck(0.25); }
  demoStop() { if (!this.dm) return; this.dm = null; this.stopEngine(); this.duck(1); }
  demoStep(dt) {
    const d = this.dm; if (!d || !this.on) return; d.t += dt; const t = d.t, c = d.c, rl = d.sp.rl, up = (t > 0.35 && t < 0.6) || (t > 1.0 && t < 1.22) || (t > 1.7 && t < 3.15); c.thr = up ? 1 : 0; const w = up ? (t > 1.7 ? 1.0 : 0.62) : 0.12; c.rpm = damp(c.rpm, w * rl, up ? (t > 1.7 ? 2.6 : 9) : 2.4, dt); if (up && c.rpm > rl * 0.975) c.rpm = rl * (0.94 + 0.03 * Math.random()); c.spool = damp(c.spool, up ? 1 : 0.1, up ? 3 : 4, dt); this.update(c, DEMO_T, null); if (t > 4.6) this.demoStop();
  }
  stopEngine() { const e = this.eng; if (!e) return; const t = this.ctx.currentTime; for (const g of [e.out, e.og, e.rg]) g.gain.setTargetAtTime(0, t, 0.08); for (const s of [e.lo.s, e.hi.s, e.o, e.rs]) s?.stop(t + 0.6); this.eng = null; for (const k of ['sq1', 'sq2', 'wind', 'road', 'scr', 'bst']) this[k].g.gain.setTargetAtTime(0, t, 0.08); }
  update(c, T, near) {
    if (!this.on || !this.eng || !c) return; const e = this.eng, E = e.E, t = this.ctx.currentTime, q = 0.035, rl = c.spec.rl || 8000, u = c.rpm / rl, r = E.ev ? 0.25 + u * 1.9 : c.rpm / 3000, th = c.thr * (c.shiftT > 0 ? 0.3 : 1), V = carSpeed(c), S = (p, v, k = q) => p.setTargetAtTime(v, t, k);
    S(e.lo.s.playbackRate, r); S(e.hi.s.playbackRate, r); const x = E.vt ? sstep(E.vt - 0.05, E.vt + 0.03, u) * 0.8 + sstep(0.4, 0.9, u) * 0.2 : sstep(0.36, 0.82, u);
    S(e.lo.g.gain, (1 - x * 0.8) * 0.62); S(e.hi.g.gain, x * (0.35 + 0.65 * th) * 0.72); S(e.lp.frequency, (420 + 6400 * u * (0.22 + 0.78 * th)) * (E.vt && x > 0.5 ? 1.35 : 1)); S(e.out.gain, E.ev ? 0.03 + 0.10 * th + 0.08 * u : 0.15 + 0.15 * th + 0.07 * u);
    const sp = c.spec.tl ? c.spool : 0; S(e.o.frequency, E.ev ? 1400 + 6200 * u : 2400 + 6800 * sp); S(e.og.gain, E.ev ? 0.004 + 0.012 * th * u : (E.tb || 0) * sp * sp * (0.25 + 0.75 * th) * 0.016);
    e.bt -= 0.016; if (E.bov && e.th0 > 0.5 && th < 0.35 && sp > 0.55 && e.bt <= 0) { this.blow(E.bov, Math.min(1, 0.5 + sp * 0.5) * (c.shiftT > 0 ? 0.55 : 1)); e.bt = 0.5; }
    if (E.pop && (th < 0.12 || c.shiftT > 0) && u > 0.42 && Math.random() < E.pop * 0.13) { this.bang(0.35 + Math.random() * 0.4); c.pop = 0.07; } e.th0 = damp(e.th0, th, 14, 0.016);
    const ls = c.off ? (T.free ? T.free.surf > 0 : T.def.theme !== 'wangan') : T.surf[c.idx] > 0, sl = clamp(c.slip, 0, 1) * (V > 5 ? 1 : 0) * (T.def.theme === 'yuki' ? 0.12 : ls ? 0.07 : c.air ? 0 : 1); // 砂利の上では、タイヤは鳴かずに石がはぜる
    if (ls && !c.air && V > 6 && Math.random() < Math.min(0.5, V * 0.012 + c.slip * 0.3)) this.burst('bandpass', 900 + Math.random() * 3200, 0.018 + Math.random() * 0.03, 0.05 + Math.random() * 0.13, 0, this.sfx, 3); S(this.sq1.g.gain, sl * 0.55); S(this.sq2.g.gain, sl * sl * 0.4); S(this.sq1.b.frequency, 900 + V * 7 + sl * 200); S(this.sq2.b.frequency, 1500 + V * 9);
    S(this.wind.g.gain, Math.min(0.34, V * V * 0.00009)); S(this.wind.b.frequency, 300 + V * 16); S(this.road.g.gain, Math.min(0.5, V * 0.006) * (ls ? 2.5 : c.off ? 2.4 : 1) * (1 + (ls ? c.slip * 0.8 : 0)) * (c.air ? 0 : 1)); S(this.road.b.frequency, ls ? 620 + c.slip * 500 : c.off ? 420 : T.def.theme === 'yuki' ? 520 : 190);
    S(this.scr.g.gain, c.wall > 0.6 && V > 6 ? 0.3 : 0, 0.02); S(this.bst.g.gain, c.boosting ? 0.5 : 0, 0.05); S(this.bst.b.frequency, c.boosting ? 1500 : 500, 0.25); S(this.rev.gain, T.tunnel[c.idx] ? 0.5 : 0, 0.12);
    if (near) { const g = clamp(1 - near.dist / 34, 0, 1); if (g > 0.05) this.rival(near.id); S(e.rg.gain, g * g * (e.rE?.ev ? 0.12 : 0.34)); if (e.rs) S(e.rs.playbackRate, (e.rE.ev ? 0.25 + near.u * 1.9 : near.rpm / 3000) * (1 + near.rel * 0.0032)); if (e.pan.pan) S(e.pan.pan, clamp(near.side / 6, -0.9, 0.9)); } else S(e.rg.gain, 0);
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
      case 'splash': this.burst('bandpass', 1300, 0.42, 0.6 * p, 0, this.sfx, 0.5); this.burst('highpass', 3600, 0.3, 0.26 * p); this.burst('lowpass', 260, 0.16, 0.4 * p); break;
      case 'boost': this.burst('bandpass', 900, 0.5, 0.5); T1(180, 0.4, 0.14, 'sawtooth', 0, this.sfx, 620); break;
      case 'up': T1(784, 0.07, 0.13, 'triangle'); T1(1175, 0.12, 0.13, 'triangle', 0.07); break;
      case 'down': T1(440, 0.12, 0.1, 'triangle', 0, this.sfx, 330); break;
      case 'lap': [784, 988, 1175, 1568].forEach((f, i) => T1(f, 0.12, 0.13, 'triangle', i * 0.07)); break;
      case 'near': this.burst('bandpass', 700, 0.32, 0.55, 0, this.sfx, 0.9); this.burst('highpass', 2600, 0.2, 0.2, 0.03); T1(1319, 0.09, 0.1, 'triangle', 0.02); T1(1760, 0.12, 0.1, 'triangle', 0.08); break;
      case 'chain': { const q = [0, 2, 4, 7, 9][(p - 1) % 5] + 12 * Math.min(2, Math.floor((p - 1) / 5)), f = 587 * 2 ** (q / 12); T1(f, 0.07, 0.09, 'triangle'); T1(f * 1.5, 0.1, 0.05, 'triangle', 0.04); break; } // 続くほど音が上がる
      case 'gate': [659, 880, 1319].forEach((f, i) => { T1(f, i === 2 ? 0.3 : 0.09, 0.13, 'triangle', i * 0.07); T1(f / 2, i === 2 ? 0.3 : 0.09, 0.07, 'square', i * 0.07); }); break;
      case 'stamp': this.burst('lowpass', 190, 0.16, 0.9); this.burst('bandpass', 900, 0.05, 0.3); T1(82, 0.14, 0.3, 'sine', 0, this.sfx, 48); break;
      case 'rank': [[523, 0], [784, 0.1], [1046, 0.2], [1319, 0.34], [1568, 0.48]].forEach(([f, w], i) => { T1(f, i > 3 ? 0.9 : 0.16, 0.13, 'triangle', w); T1(f / 2, i > 3 ? 0.9 : 0.16, 0.06, 'square', w); }); break;
      case 'shutter': this.burst('highpass', 3200, 0.035, 0.5); this.burst('bandpass', 1500, 0.06, 0.45, 0.07); break;
      case 'drift': [988, 1319].forEach((f, i) => T1(f, 0.1, 0.1, 'triangle', i * 0.06)); break;
      case 'rewind': T1(1400, 0.5, 0.1, 'sawtooth', 0, this.sfx, 180); break;
      case 'siren': [[0, 640, 930], [0.75, 930, 640]].forEach(([w, a, b]) => T1(a, 0.8, 0.05 * p, 'sawtooth', w, this.sfx, b)); break;
      case 'beat': T1(62, 0.12, 0.5 * p, 'sine', 0, this.sfx, 40); T1(58, 0.12, 0.34 * p, 'sine', 0.17, this.sfx, 38); break;
      case 'thunder': this.burst('highpass', 2400, 0.09, 0.7); this.burst('lowpass', 420, 1.1, 0.9, 0.05); this.burst('lowpass', 120, 1.6, 0.8, 0.12); break;
      case 'spin': T1(900, 0.7, 0.1, 'sawtooth', 0, this.sfx, 260); this.burst('bandpass', 1700, 0.6, 0.4, 0, this.sfx, 2); break;
      case 'pin': this.burst('bandpass', 1150, 0.09, 0.9 * p, 0, this.sfx, 3); T1(430, 0.1, 0.25 * p, 'triangle', 0, this.sfx, 250); T1(1250, 0.05, 0.12 * p, 'sine'); break;
      case 'pop': this.burst('highpass', 900, 0.05, 0.8); T1([700, 1050, 1400][p], 0.09, 0.16, 'triangle', 0.02); if (p) T1([700, 1575, 2100][p], 0.12, 0.13, 'triangle', 0.09); break;
      case 'coin': T1(1568, 0.05, 0.05, 'triangle'); break;
      case 'star': T1(1046 * p, 0.3, 0.14, 'triangle'); T1(1568 * p, 0.3, 0.09, 'triangle', 0.03); break;
      case 'win': [[523, 0], [659, 0.12], [784, 0.24], [1046, 0.36], [784, 0.52], [1046, 0.64]].forEach(([f, w], i) => { T1(f, i === 5 ? 0.9 : 0.15, 0.15, 'square', w); T1(f * 1.5, i === 5 ? 0.9 : 0.15, 0.08, 'triangle', w); }); break;
      case 'lose': [[440, 0], [392, 0.2], [330, 0.4]].forEach(([f, w]) => T1(f, 0.3, 0.11, 'triangle', w)); break;
    }
  }
  // ── BGM:先読みシーケンサ
  setTrack(name) { this.want = name; this.rate = 1; if (!this.on) return; if (this.cur === name) return; this.cur = name; this.step = 0; this.next = this.ctx.currentTime + 0.12; clearInterval(this.iv); if (name) this.iv = setInterval(() => this.seq(), 40); }
  duck(v) { if (this.on) this.bgm.gain.setTargetAtTime(this.vol.bgm * 0.8 * v, this.ctx.currentTime, 0.15); }
  seq() {
    const S = SONGS[this.cur]; if (!S || this.ctx.state !== 'running') { this.next = this.ctx.currentTime + 0.1; return; } if (this.next < this.ctx.currentTime - 0.3) this.next = this.ctx.currentTime + 0.05;
    while (this.next < this.ctx.currentTime + 0.16) { this.note(S, this.step, this.next - this.ctx.currentTime); this.next += 60 / S.bpm / 4 / (this.rate || 1); this.step++; }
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
    if (F.m != null) { const n = S.mel[F.m][(bar % 4) * 16 + i]; if (n) S.pluck ? (saw(n + S.key, d * 3.4, 0.12, 6400, 4, 'triangle'), saw(n + S.key + 12, d * 1.1, 0.034, 7000, 0, 'square')) : saw(n + S.key, d * 1.9, 0.092, 5200, 11); }
  }
}
const _ = 0, MEL = [
  [76, _, 76, 74, 76, _, 79, _, 76, _, 74, _, 72, _, 74, _, 72, _, 72, 69, 72, _, 77, _, 76, _, 74, _, 72, _, 69, _, 74, _, 74, 72, 74, _, 79, _, 77, _, 76, _, 74, _, 72, _, 71, _, _, 71, 74, _, 76, _, 79, _, 76, _, 74, _, 71, _],
  [81, _, _, 79, _, _, 76, _, 79, _, _, 76, _, 74, 76, _, 77, _, _, 76, _, _, 72, _, 76, _, _, 72, _, 71, 72, _, 79, _, _, 77, _, _, 74, _, 77, _, _, 76, _, 74, 71, _, 76, _, 76, _, 80, _, 80, _, 83, _, 80, _, 76, _, 80, _],
  [69, _, 72, _, 76, _, 74, 72, _, 74, _, 76, _, _, 72, _, 69, _, 72, _, 77, _, 76, 74, _, 76, _, 72, _, _, 69, _, 71, _, 74, _, 79, _, 77, 76, _, 77, _, 74, _, _, 71, _, 72, _, 71, _, 69, _, 71, _, 76, _, _, _, _, _, _, _],
  [76, _, _, _, 79, _, 76, _, _, _, 74, _, 72, _, _, _, 74, _, _, _, _, _, 71, _, _, _, 67, _, _, _, _, _, 72, _, _, _, 76, _, 74, _, _, _, 72, _, 69, _, _, _, 71, _, _, _, 74, _, _, _, 79, _, _, _, _, _, _, _],
  // 竹林:日本の音階(陰旋法)
  [76, _, _, 77, 76, _, 72, _, 71, _, _, _, 69, _, 71, _, 72, _, _, 71, 69, _, 65, _, 64, _, _, _, _, _, 64, 65, 69, _, 71, _, 72, _, 76, _, 77, _, 76, _, 72, _, 71, _, 69, _, _, 71, 65, _, 64, _, 69, _, _, _, _, _, _, _],
  [81, _, 77, _, 76, _, 72, _, 76, _, _, 77, 76, _, 72, 71, 69, _, _, _, 72, _, 71, _, 76, _, _, _, _, _, _, _, 77, _, 76, 72, 71, _, 72, _, 69, _, _, 65, 64, _, 65, _, 69, _, 71, _, 72, _, 76, _, 69, _, _, _, _, _, _, _],
  // 遊園地:はずむ旋律
  [72, _, 76, _, 79, _, 76, _, 84, _, 83, _, 81, _, 79, _, 77, _, 81, _, 84, _, 81, _, 79, _, _, _, 76, _, _, _, 74, _, 77, _, 81, _, 77, _, 79, _, 77, _, 76, _, 74, _, 71, _, 74, _, 79, _, 77, _, 76, _, 79, _, 72, _, _, _],
  [79, _, 78, 79, 81, _, 79, _, 76, _, _, _, 72, _, _, _, 81, _, 80, 81, 84, _, 81, _, 79, _, _, _, 77, _, 76, _, 77, _, 76, 77, 81, _, 77, _, 74, _, _, _, 77, _, _, _, 76, _, 75, 76, 79, _, 74, _, 72, _, _, _, _, _, _, _],
  // 峡谷:荒野の口笛
  [69, _, _, _, _, _, 76, _, _, _, 74, _, 72, _, 74, _, 76, _, _, _, _, _, _, _, 69, _, _, _, 67, _, 69, _, 72, _, _, _, _, _, 74, _, _, _, 72, _, 69, _, 67, _, 64, _, _, _, _, _, 67, _, 69, _, _, _, _, _, _, _],
  // 月面:ゆっくり降りる分散和音
  [76, _, _, 83, _, _, 88, _, _, 83, _, _, 79, _, _, _, 77, _, _, 84, _, _, 88, _, _, 84, _, _, 81, _, _, _, 74, _, _, 81, _, _, 86, _, _, 81, _, _, 77, _, _, _, 79, _, _, 83, _, _, 86, _, _, 91, _, _, 83, _, _, _],
], CH = [[[57, 0, 3, 7], [53, 0, 4, 7], [55, 0, 4, 7], [52, 0, 3, 7]], [[53, 0, 4, 7], [55, 0, 4, 7], [57, 0, 3, 7], [52, 0, 4, 7]], [[53, 0, 4, 7, 11], [52, 0, 3, 7, 10], [50, 0, 3, 7, 10], [55, 0, 4, 7, 10]]];
const CHMAJ = [[60, 0, 4, 7], [53, 0, 4, 7], [50, 0, 3, 7], [55, 0, 4, 7]], CHIN = [[57, 0, 3, 7], [53, 0, 4, 7], [57, 0, 3, 7], [52, 0, 5, 7]];
const FORM = [{ c: 0, a: 1, h: 1 }, { c: 0, m: 0, h: 1, a: 1 }, { c: 1, m: 1, p: 1, b16: 1, h: 1 }, { c: 0, m: 2, h: 1, p: 1 }, { c: 1, m: 1, p: 1, a: 1, b16: 1, h: 1 }];
const FORM2 = [{ c: 1, p: 1, h: 1 }, { c: 0, m: 0, p: 1, h: 1 }, { c: 0, m: 2, a: 1, h: 1 }, { c: 1, m: 1, p: 1, b16: 1, h: 1 }, { c: 1, m: 1, p: 1, a: 1, b16: 1, h: 1 }], FORM3 = [{ c: 0, b16: 1, h: 1 }, { c: 0, a: 1, b16: 1, h: 1 }, { c: 0, m: 0, b16: 1, h: 1 }, { c: 1, m: 1, p: 1, a: 1, h: 1 }, { c: 0, m: 2, b16: 1, a: 1, h: 1 }];
const SONGS = {
  menu: { bpm: 98, key: 0, calm: 1, chords: [CH[2]], mel: [MEL[3], MEL[3]], form: [{ m: 0 }, { m: 1 }], bassP: [1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 3, 0, 0, 2, 0] },
  coast: { bpm: 148, key: 0, chords: CH, mel: MEL, form: FORM }, sakura: { bpm: 144, key: 3, chords: CH, mel: [MEL[2], MEL[1], MEL[0]], form: FORM }, maple: { bpm: 158, key: -2, chords: CH, mel: [MEL[1], MEL[0], MEL[2]], form: FORM },
  yuki: { bpm: 140, key: 5, chords: CH, mel: [MEL[2], MEL[0], MEL[1]], form: FORM }, wangan: { bpm: 154, key: -4, chords: CH, mel: [MEL[0], MEL[2], MEL[1]], form: FORM },
  mori: { bpm: 164, key: -5, chords: [CH[0], CH[0]], mel: [MEL[2], MEL[0], MEL[1]], form: FORM3 }, tanada: { bpm: 136, key: 7, chords: [CH[1], CH[2]], mel: [MEL[0], MEL[1], MEL[2]], form: FORM2 }, sakyu: { bpm: 150, key: 2, chords: [CH[0], CH[1]], mel: [MEL[2], MEL[1], MEL[0]], form: FORM3 },
  kazan: { bpm: 166, key: -7, chords: [CH[0], CH[1]], mel: [MEL[1], MEL[2], MEL[0]], form: FORM2 }, oval: { bpm: 170, key: 0, chords: [CH[1], CH[0]], mel: [MEL[1], MEL[0], MEL[2]], form: FORM3 }, minato: { bpm: 142, key: 1, chords: CH, mel: [MEL[2], MEL[1], MEL[0]], form: FORM2 },
  kuko: { bpm: 152, key: 5, chords: [CH[1], CH[1]], mel: [MEL[1], MEL[0], MEL[2]], form: FORM2 }, shima: { bpm: 128, key: 0, chords: [CHMAJ, CH[1]], mel: [MEL[7], MEL[0], MEL[6]], form: FORM2 }, take: { bpm: 134, key: 0, chords: [CHIN, CHIN], mel: [MEL[4], MEL[5], MEL[4]], form: FORM2, pluck: 1 },
  koen: { bpm: 156, key: 0, chords: [CHMAJ, CHMAJ], mel: [MEL[6], MEL[7], MEL[6]], form: FORM }, keikoku: { bpm: 138, key: -3, chords: [CH[0], CH[1]], mel: [MEL[8], MEL[2], MEL[8]], form: FORM3 }, tsuki: { bpm: 112, key: -2, chords: [CH[2], CH[2]], mel: [MEL[9], MEL[9], MEL[3]], form: FORM },
  drive: { bpm: 90, key: 5, calm: 1, chords: [CH[2]], mel: [MEL[3], MEL[2]], form: [{ m: 0 }, { m: 0 }, { m: 1 }], bassP: [1, 0, 0, 0, 0, 0, 1, 0, 2, 0, 0, 0, 3, 0, 0, 0] },
};
