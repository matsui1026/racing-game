// ───────── 車両データと物理 ─────────
const PARTS = [
  { id: 'engine', name: 'エンジン', gain: '加速と最高速', cost: [2500, 6000, 13000] },
  { id: 'tire', name: 'タイヤ', gain: 'コーナリング', cost: [2500, 6000, 13000] },
  { id: 'brake', name: 'ブレーキ', gain: '制動力', cost: [1500, 4000, 9000] },
  { id: 'boost', name: 'ブースト', gain: '持続と溜まりやすさ', cost: [2000, 5000, 11000] },
];
function carSpec(base, up = {}) {
  const e = up.engine || 0, t = up.tire || 0, b = up.brake || 0, n = up.boost || 0;
  return { ...base, power: base.power * (1 + e * 0.07), vmax: base.vmax * (1 + e * 0.018), grip: base.grip * (1 + t * 0.032), brake: base.brake * (1 + b * 0.06), boost: 1 + n * 0.16, gr: GEARSET[base.gears] || GEARSET[6] };
}
const specPI = s => Math.round((s.power / s.mass) * 0.62 + s.grip * 260 + s.vmax * 2.2 + s.brake * 60 + (s.boost || 1) * 30 - 330);

// クラスは改造前の性能値で決まる
const CLASSES = [['E', '軽・小型', 0], ['D', 'ライト', 300], ['C', 'スポーツ', 352], ['B', '黄金期', 425], ['A', 'スーパー', 520], ['S', '頂点', 625]];
const classOf = c => { const p = c.pi0 ?? (c.pi0 = specPI(carSpec(carById(c.id)))); let k = 0; for (let i = 0; i < CLASSES.length; i++) if (p >= CLASSES[i][2]) k = i; return CLASSES[k][0]; };
const classIdx = c => CLASSES.findIndex(k => k[0] === classOf(c));

const G = 9.81, WB = 2.6;
// 各段で届く速さ(最高速に対する比)
const GEARSET = { 1: [1.03], 4: [0.29, 0.52, 0.76, 1.03], 5: [0.23, 0.4, 0.59, 0.8, 1.03], 6: [0.2, 0.335, 0.48, 0.64, 0.82, 1.03], 7: [0.18, 0.29, 0.41, 0.54, 0.68, 0.84, 1.03], 8: [0.165, 0.26, 0.36, 0.47, 0.59, 0.72, 0.86, 1.03] };
const DRIVE_TRACTION = { FR: 0.66, FF: 0.6, '4WD': 1.0, MR: 0.76, RR: 0.84 };
// 回転に対する出力の出方。b=回転の割合, sp=過給の溜まり
function powerCurve(q, b, sp) {
  if (q === 'na') return 0.56 + 0.48 * b;
  if (q === 'vt') return (0.58 + 0.34 * b) + 0.15 * sstep(0.68, 0.76, b);
  if (q === 'big') return 0.86 + 0.18 * Math.sin(b * 2.3);
  if (q === 'ev') return 1.05 - 0.22 * b;
  if (q === 'rot') return (0.60 + 0.44 * b) * (0.84 + 0.18 * sp);
  return (0.66 + 0.40 * Math.sin(b * 2.45)) * (0.74 + 0.30 * sp);
}

function makeCar(spec) {
  return {
    spec, x: 0, y: 0, z: 0, psi: 0, vx: 0, vy: 0, r: 0, vyUp: 0, air: false, idx: 0, d: 0, st: 0,
    gear: 0, rpm: 1000, shiftT: 0, thr: 0, brk: 0, boost: 0.35, boosting: false, drift: 0, beta: 0, driftHold: 0, driftScore: 0, driftTime: 0, driftLock: 0, spool: 0,
    ax: 0, ay: 0, roll: 0, pitch: 0, slip: 0, wheelspin: 0, draft: 0, hit: 0, hitX: 0, off: false, lap: -1, prog: 0, wheelA: 0, lastBrk: 0, brkT: 0, wall: 0,
    
  };
}
const carSpeed = c => Math.hypot(c.vx, c.vy);

function tireSat(x) { return Math.sin(1.42 * Math.atan(1.75 * x)); }

// 接地点の高さ(コース座標から)
function surfaceY(T, i, x, z) {
  const dx = x - T.x[i], dz = z - T.z[i];
  const along = dx * T.tx[i] + dz * T.tz[i], d = dx * T.nx[i] + dz * T.nz[i];
  const j = along >= 0 ? (i + 1) % T.N : mod(i - 1, T.N), f = Math.min(1, Math.abs(along) / T.ds);
  return lerp(T.y[i], T.y[j], f) + lerp(T.bank[i], T.bank[j], f) * clamp(d, -T.wallL[i], T.wallR[i]);
}

/* ctrl: {steer:-1..1(右+), thr:0..1, brk:0..1, boost:bool, hand:bool} */
function stepCar(c, T, ctrl, dt) {
  const sp = c.spec, i = c.idx;
  const V = Math.hypot(c.vx, c.vy), off = Math.abs(c.d) > T.hw + 0.4 && !(T.free?.pave && T.free.paved(c.x, c.z));
  c.off = off;
  const F = T.free, S = SURF[off ? (F ? F.surf : T.surf[i]) : T.surf[i]], loose = S.loose || (F && off ? 1 : 0);
  const surf = F && off ? F.mu * (sp.drive === '4WD' || sp.drive === 'FF' ? 1.05 : 1) * (c.water ? 0.7 : 1) : muAt(T, i, sp.drive) * (off ? (loose ? 0.9 : 0.8) : 1);
  const mu = sp.grip * surf, A = c.air ? 0.02 : mu * (G + sp.df * V * V);
  // ステア応答
  const rate = Math.abs(ctrl.steer) < Math.abs(c.st) || ctrl.steer * c.st < 0 ? 9 : 5.2 * (sp.ag || 1);
  c.st += clamp(ctrl.steer - c.st, -rate * dt, rate * dt);
  const st = c.st;
  let thr = ctrl.thr, brk = ctrl.brk;
  // ブースト
  c.boosting = !!ctrl.boost && c.boost > 0 && thr > 0.2 && V > 3;
  if (c.boosting) c.boost = Math.max(0, c.boost - dt / (2.6 * (sp.boost || 1)));
  // ギア
  const vm = sp.vmax, GEARS = sp.gr, top = GEARS.length - 1, sh = sp.sh ?? 0.13; if (c.gear > top) c.gear = top;
  if (c.shiftT > 0) c.shiftT -= dt;
  const gearV = g => GEARS[g] * vm;
  let rr = Math.abs(c.vx) / gearV(c.gear);
  if (c.shiftT <= 0) {
    if (c.man ? c.up && c.gear < top : rr > 0.97 && c.gear < top) { c.gear++; c.shiftT = sh; c.up = false; }
    else if (c.gear > 0 && Math.abs(c.vx) / gearV(c.gear - 1) < 0.72 - (thr > 0.5 ? 0 : 0.1)) { c.gear--; c.shiftT = sh * 0.6; }
    rr = Math.abs(c.vx) / gearV(c.gear);
  }
  const rpmT = clamp(Math.max(rr, 0.13 + 0.25 * thr * (V < 6 ? 1 : 0) + c.wheelspin * 0.4), 0.11, 1.03) * (sp.rl || 8000);
  c.rpm = damp(c.rpm, rpmT, 22, dt);
  const band = clamp(rr, 0.12, 1.1);
  if (sp.tl) { const w = thr > 0.4 ? clamp((band - 0.2) / 0.35, 0, 1) : 0.12; c.spool += (w - c.spool) * Math.min(1, dt * (w > c.spool ? sp.tl : 3.5)); } // 過給は遅れて立ち上がる
  const torque = band > 1.04 ? 0 : powerCurve(sp.tq, clamp(band, 0, 1), c.spool);
  let aEng = thr * Math.min((sp.power / sp.mass) * torque / Math.max(V, 5), 11);
  if (c.shiftT > 0) aEng *= 0.25;
  const tract = A * DRIVE_TRACTION[sp.drive] * 1.02;
  c.wheelspin = damp(c.wheelspin, clamp((aEng - tract) / 5, 0, 1), 10, dt);
  aEng = Math.min(aEng, tract);
  let vEff = vm;
  if (c.boosting) { aEng += 6.2 * Math.min(1, A / 9); vEff *= 1.13; }
  if (c.turbo > 0) { aEng += 9 * Math.min(1, A / 9); vEff *= 1.3; } if (c.zap > 0) { aEng *= 0.4; vEff *= 0.6; } if (c.kick > 0) { c.kick -= dt; aEng += 3.4; } // 道具と、変速の決まりぐあい
  if (c.draft > 0) vEff *= 1 + 0.05 * c.draft;
  const rough = sp.rough ?? 1, drag = (sp.power / sp.mass) * 1.0 / (vEff * vEff * vEff) * V * V * (1 - 0.35 * c.draft) + 0.25 + S.rr * rough * Math.min(1, V / 8) + (c.water ? 5 * Math.min(1, V / 10) : 0);
  const grade = F ? c.sf || 0 : T.grade[i] * (Math.sin(c.psi) * T.tx[i] + Math.cos(c.psi) * T.tz[i]);
  const engBrake = thr < 0.05 ? 1.1 : 0;
  // 後退:止まったままブレーキを踏み続けると、ゆっくり下がる
  if (ctrl.brk > 0.5 && c.canRev && c.vx < 0.6 && !c.air) c.revT = (c.revT || 0) + dt; else if (ctrl.brk <= 0.5) c.revT = 0;
  const back = c.revT > 0.3, sg = c.vx < -0.05 ? -1 : 1; c.reversing = back;
  let aBrk = back ? 0 : brk * A * 0.98 * sp.brake; if (back) { c.drift = 0; aEng = c.vx > -4.6 ? -Math.min(4.5, A * 0.6) : 0; }
  if (V < 0.4 && thr < 0.05 && !back) { c.vx *= 0.9; c.vy *= 0.8; }

  // ドリフト入口:曲げながらブレーキを短く踏む/サイドブレーキ
  const tb = ctrl.tap || 0; // 本人のブレーキ入力だけを見る(補助ブレーキでは滑らせない)
  if (tb > 0.3) c.brkT += dt;
  const tapped = tb <= 0.3 && c.lastBrk > 0.3 && c.brkT < (loose ? 0.6 : 0.34);
  if (tb <= 0.3) c.brkT = 0;
  c.lastBrk = tb;
  if (c.driftLock > 0) c.driftLock -= dt;
  if (!c.drift && !c.air && V > (loose ? 9 : 13) && c.driftLock <= 0 && Math.abs(ctrl.steer) > (loose ? 0.25 : 0.32) && (tapped || ctrl.hand)) {
    c.drift = Math.sign(ctrl.steer); c.driftHold = 0; c.driftTime = 0;
  }

  const px = c.vx, offD = (F ? 0.9 : loose ? 1.6 : 2.6) * rough;
  if (c.air) {
    c.vx -= drag * dt; // 空中:姿勢維持
  } else if (c.drift) {
    // ── ドリフト:進行方向と車体角を別々に制御する
    const dir = c.drift, into = st * dir;
    let beta = Math.atan2(c.vy, Math.max(c.vx, 0.1));
    let course = c.psi - beta;
    const want = into > -0.05 ? -dir * (0.27 + 0.36 * clamp(into, 0, 1)) * sp.drift * (loose ? 1.12 : 1) : -dir * 0.06;
    beta = damp(beta, want, into > -0.05 ? 4.6 : 3.2, dt);
    const om = dir * (A / Math.max(V, 8)) * clamp(0.62 + 0.42 * into, 0.12, 1.04);
    course -= om * dt;
    const scrub = (loose ? 0.72 : 1) * 1.9 * Math.abs(beta) + 0.9 * Math.abs(beta) * A / 10;
    const nv = Math.max(0, V + (aEng * 0.92 - drag - engBrake - G * grade - scrub - aBrk * 0.75 - (off ? offD : 0)) * dt);
    const np = course + beta;
    c.r = damp(c.r, -wrapPi(np - c.psi) / dt, 14, dt);
    c.psi = np; c.vx = nv * Math.cos(beta); c.vy = nv * Math.sin(beta); c.beta = beta;
    c.driftTime += dt;
    if (Math.abs(beta) > 0.13) {
      c.driftScore += Math.abs(beta) * nv * dt * 14;
      c.boost = Math.min(1, c.boost + Math.abs(beta) * dt * 0.42 * (sp.boost || 1));
    }
    c.driftHold = into < 0.12 ? c.driftHold + dt : 0;
    if (nv < (loose ? 6 : 9) || (c.driftHold > 0.16 && Math.abs(beta) < 0.1)) {
      // 逆に大きく切っていれば切り返し
      if (into < -0.45 && nv > 14) { c.drift = -dir; c.driftHold = 0; } else { c.drift = 0; c.driftLock = 0.2; c.r = om; }
    }
    c.ay = om * V;
  } else {
    c.driftTime = 0;
    // ── グリップ走行:前後輪スリップ角モデル
    const a = WB * 0.5, b = WB * 0.5;
    const tr = clamp(c.ax / G * 0.14, -0.12, 0.12), Wf = 0.5 - tr, Wr = 0.5 + tr;
    const peak = 0.105;
    const delta = st * Math.min(0.56, (WB * A * 0.95) / Math.max(V * V, 30) + peak);
    const slow = sstep(4, 9, Math.abs(c.vx));
    const vxs = Math.max(Math.abs(c.vx), 3);
    const af = Math.atan2(c.vy + a * c.r, vxs) - delta, ar = Math.atan2(c.vy - b * c.r, vxs);
    const fxR = sp.drive === 'FF' ? 0 : aEng * (sp.drive === '4WD' ? 0.5 : 1), fxF = aEng * (sp.drive === 'FF' ? 1 : sp.drive === '4WD' ? 0.5 : 0);
    const capF = Math.sqrt(Math.max(0.3, 1 - Math.min(0.62, (fxF * 0.55 + aBrk * 0.42) / A) ** 2));
    const capR = Math.sqrt(Math.max(0.3, 1 - Math.min(0.55, (fxR * 0.5 + aBrk * 0.3) / A) ** 2));
    const fyF = -Wf * A * capF * tireSat(af / peak), fyR = -Wr * A * capR * 1.15 * tireSat(ar / peak);
    const ayT = fyF * Math.cos(delta) + fyR;
    const kin = c.vx * Math.tan(delta) / WB;
    c.vy += (ayT - c.r * c.vx) * dt * slow;
    c.r += ((a * fyF * Math.cos(delta) - b * fyR) * (sp.ag || 1) / 1.75 - c.r * 1.1) * dt * slow;
    if (slow < 1) { c.r = damp(c.r, kin, 16 * (1 - slow), dt); c.vy = damp(c.vy, 0, 12 * (1 - slow), dt); }
    // 横滑り防止(スピンを避ける)
    const beta = Math.atan2(c.vy, vxs);
    if (Math.abs(beta) > 0.09) c.r += (beta - 0.09 * Math.sign(beta)) * 22 * dt;
    c.beta = beta;
    let dvx = aEng - (drag + engBrake * Math.min(1, V / 5) + (off ? offD * Math.min(1, V / 8) : 0)) * sg - G * grade - Math.abs(fyF * Math.sin(delta)) * 0.7 + c.r * c.vy;
    c.vx += dvx * dt;
    if (aBrk > 0) { const lat = Math.min(0.9, Math.abs(ayT) / A), dv = aBrk * Math.sqrt(1 - lat * lat * 0.75) * dt; c.vx = c.vx > 0 ? Math.max(0, c.vx - dv) : Math.min(0, c.vx + dv); }
    c.psi -= c.r * dt;
    c.ay = ayT;
  }
  c.psi = wrapPi(c.psi);
  c.ax = damp(c.ax, clamp((c.vx - px) / dt, -20, 14), 10, dt);
  c.slip = damp(c.slip, c.drift ? clamp(Math.abs(c.beta) * 2.4, 0, 1) : clamp(Math.abs(c.beta) * 3 - 0.18, 0, 1) + (brk > 0.75 && V > 12 ? 0.35 : 0) + c.wheelspin * 0.5, 14, dt);
  c.thr = thr; c.brk = brk;

  // 位置更新
  const fs = Math.sin(c.psi), fc = Math.cos(c.psi);
  c.x += (fs * c.vx - fc * c.vy) * dt; c.z += (fc * c.vx + fs * c.vy) * dt;
  c.wheelA += c.vx * dt / 0.33;
  trackUpdate(c, T);
  if (F) { F.step(c, T, dt); } else {
  // 上下動・ジャンプ
  const gy = surfaceY(T, c.idx, c.x, c.z);
  if (c.air) {
    c.vyUp -= G * 1.35 * (T.gv || 1) * dt; c.y += c.vyUp * dt;
    if (c.y <= gy) { c.land = -c.vyUp; c.y = gy; c.air = false; c.vyUp = 0; }
  } else {
    const vNeed = (gy - c.y) / dt;
    if (T.crest[c.idx] * V * V < -G * 1.05 * (T.gv || 1) && V > 18) { c.air = true; c.vyUp = clamp(V * T.grade[c.idx], -5, 6); c.y += c.vyUp * dt; }
    else { c.vyUp = damp(c.vyUp, vNeed, 30, dt); c.y = gy; }
  }
  // 壁
  wallCollide(c, T);
  }
  c.roll = damp(c.roll, clamp(c.ay / G, -1.6, 1.6) * 0.042, 7, dt);
  c.pitch = damp(c.pitch, clamp(-c.ax / G, -1.2, 1.2) * 0.026, 7, dt);
  c.hit = Math.max(0, c.hit - dt * 3); c.wall = Math.max(0, c.wall - dt * 4);
}

function trackUpdate(c, T) {
  const old = c.idx; c.idx = T.free ? T.free.idx(c.x, c.z, old) : locate(T, c.x, c.z, old);
  const di = c.idx - old;
  if (di < -T.N / 2) c.lap++; else if (di > T.N / 2) c.lap--;
  const i = c.idx, dx = c.x - T.x[i], dz = c.z - T.z[i];
  c.d = dx * T.nx[i] + dz * T.nz[i];
  c.prog = c.lap * T.len + i * T.ds + dx * T.tx[i] + dz * T.tz[i];
}

function wallCollide(c, T) {
  const i = c.idx, rel = wrapPi(c.psi - T.psi[i]);
  const cl = c.cl || c.spec.b?.cl, ext = cl ? cl[1] - 0.055 + Math.abs(Math.sin(rel)) * cl[0] : 0.92 + Math.abs(Math.sin(rel)) * 1.25;
  const over = c.d > 0 ? c.d + ext - T.wallR[i] : -c.d + ext - T.wallL[i];
  if (over <= 0) return;
  const s = Math.sign(c.d);
  c.x -= T.nx[i] * s * over; c.z -= T.nz[i] * s * over; c.d -= s * over;
  const fs = Math.sin(c.psi), fc = Math.cos(c.psi);
  let wx = fs * c.vx - fc * c.vy, wz = fc * c.vx + fs * c.vy;
  const vn = (wx * T.nx[i] + wz * T.nz[i]) * s, vt = wx * T.tx[i] + wz * T.tz[i];
  if (vn > 0) {
    const keep = clamp(1 - vn * 0.028 - 0.0035, 0.45, 1);
    const nvt = vt * keep, nvn = -vn * 0.22;
    wx = T.tx[i] * nvt + T.nx[i] * s * nvn; wz = T.tz[i] * nvt + T.nz[i] * s * nvn;
    // 壁に沿う向きへ車体を戻す
    const al = vt >= 0 ? rel : wrapPi(rel - Math.PI);
    c.psi -= al * clamp(0.05 + vn * 0.035, 0, 0.45); c.r *= 0.6;
    const f2 = Math.sin(c.psi), g2 = Math.cos(c.psi);
    c.vx = f2 * wx + g2 * wz; c.vy = -g2 * wx + f2 * wz;
    if (vn > 2.2) { c.hit = Math.min(1, vn / 11); c.hitX = s; if (vn > 4) { c.drift = 0; c.driftLock = 0.4; } }
    c.wall = 1; c.wallSide = s;
  }
}

const CL0 = [1.15, 0.975], clPts = c => (c[0] > c[1] * 1.25 ? [c[0], 0, -c[0]] : [c[0], -c[0]]); // 当たり判定は、前後に並べた円。長い車は3つ
function carsCollide(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const ca = a.cl || a.spec.b?.cl || CL0, cb = b.cl || b.spec.b?.cl || CL0, far = ca[0] + ca[1] + cb[0] + cb[1]; if (dx * dx + dz * dz > far * far || Math.abs(a.y - b.y) > 2) return 0;
  let hit = 0;
  const A = [Math.sin(a.psi), Math.cos(a.psi)], B = [Math.sin(b.psi), Math.cos(b.psi)];
  for (const p of clPts(ca)) for (const q of clPts(cb)) {
    const ex = b.x + B[0] * q - a.x - A[0] * p, ez = b.z + B[1] * q - a.z - A[1] * p, dd = Math.hypot(ex, ez), R = ca[1] + cb[1];
    if (dd >= R || dd < 1e-3) continue;
    const nx = ex / dd, nz = ez / dd, pen = (R - dd) / 2, ma = a.ms || a.spec.mass, mb = b.ms || b.spec.mass, wa = mb / (ma + mb), wb = 1 - wa;
    a.x -= nx * pen * wa * 1.2; a.z -= nz * pen * wa * 1.2; b.x += nx * pen * wb * 1.2; b.z += nz * pen * wb * 1.2;
    const av = [A[0] * a.vx - A[1] * a.vy, A[1] * a.vx + A[0] * a.vy], bv = [B[0] * b.vx - B[1] * b.vy, B[1] * b.vx + B[0] * b.vy];
    const rv = (av[0] - bv[0]) * nx + (av[1] - bv[1]) * nz;
    // 横どうしの接触は向きを平行へ戻し、前へ進む勢いを残す(押し合って止まるのを防ぐ)
    const sa = -A[1] * nx + A[0] * nz, sb = B[1] * nx - B[0] * nz, side = Math.abs(sa) > 0.7 && Math.abs(sb) > 0.7, va = a.vx, vb = b.vx;
    if (side) { const w = clamp(((A[0] - B[0]) * nx + (A[1] - B[1]) * nz) * 0.05, 0, 0.007); a.psi += w * sa * wa * 2; b.psi += w * sb * wb * 2; }
    if (rv > 0) {
      const j = rv * 1.15;
      av[0] -= nx * j * wa; av[1] -= nz * j * wa; bv[0] += nx * j * wb; bv[1] += nz * j * wb;
      a.vx = A[0] * av[0] + A[1] * av[1]; a.vy = (-A[1] * av[0] + A[0] * av[1]) * 0.7;
      b.vx = B[0] * bv[0] + B[1] * bv[1]; b.vy = (-B[1] * bv[0] + B[0] * bv[1]) * 0.7;
      if (side) { const m = Math.max(va, vb, 0); if (va > 0) a.vx = clamp(a.vx, va * 0.9985, m); if (vb > 0) b.vx = clamp(b.vx, vb * 0.9985, m); } // 押し合いが続いても、速いほうの車より速くはならない
      hit = Math.max(hit, rv);
    }
  }
  return hit;
}

// ───────── 運転アシストとAI ─────────
// 目標横位置 off へ向かうのに必要なステア量
function pursuit(c, T, off, look) {
  const V = carSpeed(c), Ld = look ?? 7 + V * 0.42, j = (c.idx + Math.round(Ld / T.ds)) % T.N;
  const tx = T.x[j] + T.nx[j] * off - c.x, tz = T.z[j] + T.nz[j] * off - c.z;
  const ang = -wrapPi(Math.atan2(tx, tz) - (c.psi - c.beta * 0.7));
  const k = 2 * Math.sin(ang) / Math.hypot(tx, tz);
  const A = c.spec.grip * T.mu[c.idx] * (G + c.spec.df * V * V), f = clamp(k * V * V / A, -1.3, 1.3);
  const geo = (WB * A * 0.95) / Math.max(V * V, 30) + 0.105;
  const need = k * WB + 0.105 * Math.sign(f) * (Math.abs(f) < 0.98 ? Math.tan(Math.asin(Math.min(0.98, Math.abs(f))) / 1.42) / 1.75 : 1);
  return clamp(need / Math.min(0.56, geo), -1, 1);
}

function makeDriver(skill, rng) {
  return { skill, off: 0, bias: (rng() - 0.5) * 1.1, react: rng() * 0.25, wob: rng() * 100, side: 0, sideT: 0, useBoost: 3 + rng() * 9 };
}
function aiControl(c, ai, T, prof, race, dt, out) {
  const V = carSpeed(c);
  // 前方の車を避ける
  let block = null, bd = 1e9;
  for (const o of race.cars) {
    if (o === c) continue;
    const g = o.prog - c.prog;
    if (g > -4 && g < 26 && g < bd && Math.abs(o.d - c.d) < 2.7) { const vr = V - carSpeed(o); if (g < 7 + Math.max(0, vr) * 1.6) { bd = g; block = o; } }
  }
  ai.sideT -= dt;
  if (block) {
    if (ai.sideT <= 0) {
      const lim = T.hw - 1.2, room = [lim + block.d, lim - block.d];
      ai.side = Math.abs(bd) < 5 && room[c.d < block.d ? 0 : 1] > 2.3 ? (c.d < block.d ? -1 : 1) : Math.abs(room[0] - room[1]) < 1.5 ? (c.d < block.d ? -1 : 1) : room[0] > room[1] ? -1 : 1; ai.sideT = 1.1;
    }
    ai.want = clamp(block.d + ai.side * 2.7, -T.hw + 1.2, T.hw - 1.2);
  } else if (ai.sideT <= 0) ai.want = null;
  const look = 7 + V * 0.42, j = (c.idx + Math.round(look / T.ds)) % T.N;
  ai.wob += dt * 0.35;
  const base = clamp((ai.lane ?? T.line[j]) + ai.bias * (1.15 - ai.skill) * 2 + (vnoise(ai.wob, 3.3) - 0.5) * 1.2 * (1.05 - ai.skill) * 3, -T.hw + 1.2, T.hw - 1.2);
  ai.off = damp(ai.off, (ai.want ?? base) - base, 2.2, dt);
  out.steer = pursuit(c, T, base + ai.off, look);
  let vt = prof[(c.idx + Math.round(V * 0.1 / T.ds)) % T.N] * ai.skill * (ai.band || 1);
  if (block && bd < 6.5 && Math.abs(block.d - c.d) < 1.9 && block.prog > c.prog) vt = Math.min(vt, carSpeed(block) + (bd - 4.4) * 1.2);
  const e = vt - V;
  out.thr = e > 0.3 ? 1 : e > -0.6 ? 0.5 : 0; out.brk = e < -0.9 ? clamp(-e / 4.5, 0.12, 1) : 0;
  if (V < 6) { out.thr = 1; out.brk = 0; }
  out.hand = false;
  out.boost = c.boost > 0.3 && e > 6 && Math.abs(T.lineK[c.idx]) < 0.004 && ai.boostOK && race.time > ai.useBoost;
}
