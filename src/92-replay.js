// ───────── リプレイ(中継カメラ) ─────────
const RK = ['x', 'y', 'z', 'psi', 'vx', 'vy', 'r', 'st', 'roll', 'pitch', 'beta', 'rpm', 'slip', 'wheelA', 'brk', 'thr', 'wall', 'wallSide', 'gear', 'drift', 'boosting', 'air', 'off', 'gone', 'idx', 'hit', 'ay', 'spin', 'zap', 'turbo', 'sq'], RN = 14, RHZ = 15; // 先頭から RN 個は補間、残りは直前の値
const RBOOL = new Set(['drift', 'boosting', 'air', 'off', 'gone']);
Object.assign(Game.prototype, {
  recReset() { this.rec = []; this.recN = 0; },
  recStep(R) { // 物理の刻みに合わせて記録する
    if (++this.recN % Math.round(120 / RHZ) || !this.rec || this.rec.length > RHZ * 420) return; const a = new Float32Array(R.cars.length * RK.length); let k = 0; for (const c of R.cars) for (const f of RK) a[k++] = +c[f] || 0; this.rec.push(a);
  },
  recCut(sec) { if (this.rec) this.rec.length = Math.max(0, this.rec.length - Math.round(sec * RHZ)); },
  replayStart() {
    if (!this.R || !this.rec || this.rec.length < 20 || this.state !== 'fin') return false; this.rs = { keep: this.R.cars.map(c => RK.map(f => c[f])), t: 0, end: (this.rec.length - 2) / RHZ, cam: -1, ct: 0, spd: 1, hold: false };
    this.state = 'replay'; this.skids.clear(); this.smoke.clear(); this.spark.clear(); this.lineA.mesh.visible = false; for (const g of this.props || []) g.root.visible = false; if (this.ghostV) this.ghostV.root.visible = false; this.shake = 0; this.audio.duck(0.55); this.replayCut(); return true;
  },
  replayStop() { const R = this.R; if (this.state !== 'replay') return; R.cars.forEach((c, i) => RK.forEach((f, j) => (c[f] = this.rs.keep[i][j]))); this.rs = null; this.state = 'fin'; this.skids.last.clear(); this.finT = 3; for (const g of this.props || []) g.root.visible = true; },
  replayCut(k) { const s = this.rs; s.cam = k ?? (s.cam + 1) % 5; s.ct = 0; s.pos = null; this.skids.last.clear(); },
  tickReplay(dt) {
    const s = this.rs, R = this.R, T = this.T, P = R.player, D = dt * s.spd * (s.hold ? 0 : 1); s.t += D; if (s.t >= s.end) { ui.replayEnd(); return; }
    const u = s.t * RHZ, i = Math.floor(u), f = u - i, A = this.rec[i], B = this.rec[i + 1], n = RK.length;
    R.cars.forEach((c, k) => {
      const o = k * n, far = Math.hypot(B[o] - A[o], B[o + 2] - A[o + 2]) > 14; for (let j = 0; j < n; j++) { const a = A[o + j], b = B[o + j]; c[RK[j]] = j >= RN ? (RBOOL.has(RK[j]) ? !!a : a) : far ? a : j === 3 ? a + wrapPi(b - a) * f : lerp(a, b, f); }
      c.idx = locate(T, c.x, c.z, c.idx | 0);
    });
    for (const v of this.cars) { const c = v.c; v.root.visible = !c.gone; if (c.gone) continue; v.sync(c, T, dt); if (D) this.carFx(c, D); } this.replayCam(dt, P); this.audio.update(P, T, null);
  },
  replayCam(dt, P) { // 路肩の望遠 → 低い追走 → 路肩 → 前方からの引き → 上空、の順に切り替える
    const s = this.rs, T = this.T, port = this.port, fs = Math.sin(P.psi), fc = Math.cos(P.psi), side = (this.cutN = (this.cutN || 0)) % 2 ? 1 : -1, V = Math.max(6, P.vx), z = camFit(P.spec.b, P.sz).s, zy = Math.max(0.36, z); s.ct += dt * s.spd; let fov = 40, m = s.cam;
    if (m === 0 || m === 2) {
      if (!s.pos) { this.cutN++; const lead = clamp(V * 2.1, 26, 95), i = mod(P.idx + Math.round(lead / T.ds), T.N), k = T.k[i], sd = Math.abs(k) > 0.004 ? (k > 0 ? -1 : 1) : side, w = (sd > 0 ? T.wallR[i] : T.wallL[i]) - 0.7, h = T.tunnel[i] ? 1.6 : m === 0 ? 0.9 : 3.1; s.pos = new V3(T.x[i] + T.nx[i] * w * sd, surfaceY(T, i, T.x[i] + T.nx[i] * w * sd, T.z[i] + T.nz[i] * w * sd) + h, T.z[i] + T.nz[i] * w * sd); s.pi = i; }
      this.cp.copy(s.pos); this.cl.set(P.x + fs * 0.6, P.y + 0.7, P.z + fc * 0.6); const d = this.cp.distanceTo(this.cl); fov = clamp(2 * Math.atan((port ? 5.2 : 3.4) * zy / Math.max(4, d)) * 57.3, 7, port ? 70 : 52); const past = mod(P.idx - s.pi + T.N / 2, T.N) - T.N / 2; if (past * T.ds > 42 || s.ct > 9) return this.replayNext(dt, P);
    } else if (m === 1) { const a = P.psi + Math.PI + side * (0.5 - s.ct * 0.09), d = (port ? 6.4 : 5.2) * z; this.cp.set(P.x + Math.sin(a) * d, P.y + 0.75 * zy + s.ct * 0.07 * z, P.z + Math.cos(a) * d); this.cl.set(P.x + fs * 0.3, P.y + 0.75 * zy, P.z + fc * 0.3); fov = port ? 66 : 46; if (s.ct > 6.5) return this.replayNext(dt, P); }
    else if (m === 3) { const a = P.psi + side * 0.42, d = (7.5 + s.ct * 0.5) * z; this.cp.set(P.x + Math.sin(a) * d, P.y + zy, P.z + Math.cos(a) * d); this.cl.set(P.x, P.y + 0.65 * zy, P.z); fov = port ? 60 : 42; if (s.ct > 5.5) return this.replayNext(dt, P); }
    else { const i = P.idx; if (T.tunnel[i]) return this.replayNext(dt, P); const a = P.psi + Math.PI + s.ct * 0.16 * side; this.cp.set(P.x + Math.sin(a) * 15 * zy, P.y + 10.5 * zy, P.z + Math.cos(a) * 15 * zy); this.cl.set(P.x + fs * 5, P.y, P.z + fc * 5); fov = port ? 62 : 44; if (s.ct > 6) return this.replayNext(dt, P); }
    { const i = locate(T, this.cp.x, this.cp.z, P.idx), dd = (this.cp.x - T.x[i]) * T.nx[i] + (this.cp.z - T.z[i]) * T.nz[i], w = dd > 0 ? T.wallR[i] - 0.45 : T.wallL[i] - 0.45; if (m !== 4 && !s.pos && Math.abs(dd) > w) { const o = (Math.abs(dd) - w) * Math.sign(dd); this.cp.x -= T.nx[i] * o; this.cp.z -= T.nz[i] * o; } if (m !== 4 && !s.pos) this.cp.y = Math.max(this.cp.y, surfaceY(T, i, this.cp.x, this.cp.z) + 0.5 * Math.min(1, zy)); }
    { let y = 0; for (const c of this.R.cars) if (c !== P && !c.gone) { const d = Math.hypot(c.x - this.cp.x, c.z - this.cp.z); if (d < 5) y = Math.max(y, c.y + 1.75 * clamp((5 - d) / 2, 0, 1) - this.cp.y); } this.cp.y += y; } // 他車の車内に入り込まないよう、近い車の上へ逃がす
    this.apply(dt, fov, 0, port ? 0.02 : 0);
  },
  replayNext(dt, P) { this.cutN = (this.cutN || 0) + 1; this.replayCut(); if (!this._rn) { this._rn = true; this.replayCam(dt, P); this._rn = false; } },
});
