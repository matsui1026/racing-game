// ───────── 地形の高さと、コース外の走行(描画に依存しない) ─────────
const HILL = { coast: 34, sakura: 22, maple: 66, yuki: 60, wangan: 0, mori: 50, tanada: 44, sakyu: 26, kazan: 34, oval: 14, minato: 48, kuko: 0, shima: 0, take: 34, koen: 5, keikoku: 10, tsuki: 16 };
const OFFROAD = { sakyu: { surf: 2, mu: 0.74 }, yuki: { surf: 1, mu: 0.64 }, kazan: { surf: 1, mu: 0.76 }, tsuki: { surf: 2, mu: 0.8 }, keikoku: { surf: 1, mu: 0.78 }, kuko: { surf: 0, mu: 0.9 }, koen: { surf: 0, mu: 0.9 } }; // コース外の路面と摩擦
const hasSea = d => d.theme === 'coast' || d.theme === 'minato' || d.theme === 'kuko';
const craterAt = (x, z) => { // 月のくぼみ。升目ごとに1つ置き、縁を盛り上げる
  let h = 0; const C = 105, a = Math.floor(x / C), b = Math.floor(z / C); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) { const r = 10 + 36 * Math.pow(hash2(i * 3 + 1, j * 5 + 2), 1.8), cx = (i + 0.2 + 0.6 * hash2(i, j)) * C, cz = (j + 0.2 + 0.6 * hash2(j + 9, i + 4)) * C, t = Math.hypot(x - cx, z - cz) / r; if (t > 1.9) continue; h += r * ((t < 1 ? -0.24 * (1 - t * t) : 0) + 0.10 * Math.exp(-(((t - 1.02) / 0.24) ** 2))); } return h;
};

/* コースのまわりの地形。景色の生成と、自由ドライブの接地の両方がこれを使う */
function makeTerrain(T) {
  const def = T.def, N = T.N, W = def.hw + def.runoff, kind = def.theme, hill = HILL[kind] || 0, CELL = 40, hash = new Map();
  for (let i = 0; i < N; i++) { const k = Math.floor(T.x[i] / CELL) + ',' + Math.floor(T.z[i] / CELL); (hash.get(k) || hash.set(k, []).get(k)).push(i); }
  function near(x, z, rings = 4) { // いちばん近い道の点
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); let b = 1e9, bi = -1;
    for (let r = 0; r <= rings; r++) {
      if (bi >= 0 && b < (r - 1) * CELL * ((r - 1) * CELL)) break;
      for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const L = hash.get((cx + a) + ',' + (cz + c)); if (L) for (const i of L) { const d = (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2; if (d < b) { b = d; bi = i; } } }
    }
    return { d: Math.sqrt(b), i: bi };
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, mx = 0, mz = 0; for (let i = 0; i < N; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); mx += T.x[i] / N; mz += T.z[i] / N; }
  const shoreAt = z => { let m = 1e9; for (let i = 0; i < N; i += 6) { const q = Math.abs(T.z[i] - z); if (q < 110) m = Math.min(m, T.x[i] + q * q * 0.004); } return kind === 'kuko' ? x0 - 185 : Math.min(m, x0 + 120) - W - 17; }; // 空港は、海との間に滑走路をはさむ
  const LUT = hasSea(def) ? Array.from({ length: 121 }, (_, i) => shoreAt(z0 - 500 + (z1 - z0 + 1000) * i / 120)) : null;
  const shore = LUT && (z => { const u = clamp((z - z0 + 500) / (z1 - z0 + 1000), 0, 0.9999) * 120, i = Math.floor(u); return lerp(LUT[i], LUT[i + 1], u - i); });
  const bridge = kind === 'shima' ? Uint8Array.from(T.y, y => +(y > 8.2)) : null; // 橋の区間。下は海
  function height(x, z, nr) {
    const n = nr || near(x, z); let num = 0, den = 0; for (let i = 0; i < N; i += 5) { const q = (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2 + 1, w = 1 / (q * q); num += w * T.y[i]; den += w; }
    let h = num / den; if (n.d < 30 && n.i >= 0) h = lerp(T.y[n.i], h, sstep(8, 30, n.d));
    const f = fbm(x * 0.0052 + def.seed, z * 0.0052, 4) - 0.36, far = sstep(W + 10, 190, n.d), mid = sstep(W + 6, W + 40, n.d);
    h += f * hill * 2.1 * far + (vnoise(x * 0.05, z * 0.05) - 0.5) * (kind === 'kuko' ? 0 : 2.4) * mid;
    if (kind === 'maple' || kind === 'yuki' || kind === 'mori') h += sstep(120, 480, n.d) * 60 * (0.4 + f * 2);
    else if (kind === 'sakyu') { const a = 1 - Math.abs(2 * vnoise(x * 0.0072 + z * 0.002, z * 0.0105 + 5) - 1), b = 1 - Math.abs(2 * vnoise(x * 0.019 + 3, z * 0.023) - 1); h += (Math.pow(a, 1.7) * 30 + Math.pow(b, 1.5) * 6 - 6) * sstep(W + 6, 120, n.d); }
    else if (kind === 'kazan') { const r = Math.hypot(x - mx, z - mz), R = 215; h += far * (110 * Math.pow(clamp(1 - r / R, 0, 1), 1.25) - (r < 46 ? 46 * (1 - (r / 46) ** 2) : 0)); if (r > 300) h -= sstep(40, 420, n.d) * 34; }
    else if (kind === 'tanada') { const q = 1.7, b = h / q, k = Math.floor(b); h = lerp(h, (k + sstep(0.62, 0.98, b - k)) * q, sstep(W + 8, W + 34, n.d) * 0.85); h += sstep(150, 420, n.d) * 60 * (0.5 + f * 1.8); }
    else if (kind === 'minato' && !(shore && shore(z) > x - 60)) h += sstep(110, 420, n.d) * 70 * (0.5 + f * 1.8);
    else if (kind === 'shima') { const l = fbm(x * 0.0052 + 3, z * 0.0052 + 8, 3) + 0.05 * vnoise(x * 0.04, z * 0.04), br = n.i >= 0 ? sstep(6.4, 8.2, T.y[n.i]) : 0; let q = -7 + 10.2 * sstep(0.505, 0.575, l) + 40 * sstep(0.575, 0.86, l); if (br && n.d < 70) q = Math.min(q, lerp(q, -7, br * sstep(60, 34, n.d))); h = lerp(h, q, Math.max(br, sstep(W + 2, W + 26, n.d))); }
    else if (kind === 'take') h += sstep(110, 420, n.d) * 58 * (0.45 + f * 1.9);
    else if (kind === 'keikoku') { const g = sstep(0.24, 0.42, vnoise(x * 0.0048 + 3, z * 0.0048 + def.seed * 0.1)), c = sstep(W + 12, W + 36, n.d) * (30 + 44 * fbm(x * 0.007 + 7, z * 0.007 + 2, 3)) * (0.22 + 0.78 * g) + sstep(90, 300, n.d) * 34 * f * 3, q = 9, b = c / q, k = Math.floor(b); h += lerp(c, (k + sstep(0.52, 0.95, b - k)) * q, 0.82); }
    else if (kind === 'tsuki') h += craterAt(x, z) * sstep(W + 7, W + 36, n.d) + sstep(200, 520, n.d) * 55 * Math.max(0, 0.3 + f * 2);
    h -= 0.45 + 1.5 * (1 - sstep(W + 1, W + 13, n.d));
    if (n.i >= 0 && T.tunnel[n.i]) h += 12.5 * (1 - sstep(30, 110, n.d));
    if (shore) { const s = shore(z) - x; if (s > -10) h = lerp(h, -9, sstep(-4, 46, s)); }
    return h;
  }
  const plane = (i, d) => T.y[i] + T.bank[i] * clamp(d, -T.wallL[i], T.wallR[i]);
  const lim = (i, s, d) => { const kk = T.k[i] * s; return kk > 0 ? Math.min(d, 0.9 / kk) : d; };
  // 路肩の外側の端(道から W+11 m)の高さ
  const outer = {}; for (const s of [-1, 1]) { const o = (outer[s] = Array.from({ length: N }, (_, i) => { const d = lim(i, s, W + 11) * s; return Math.min(plane(i, d) - 0.2, i % 3 ? 1e9 : height(T.x[i] + T.nx[i] * d, T.z[i] + T.nz[i] * d)); })); for (let i = 0; i < N; i++) if (i % 3) o[i] = Math.min(plane(i, W), lerp(o[i - i % 3], o[(i - i % 3 + 3) % N] ?? o[0], (i % 3) / 3)); }
  return { T, N, W, near, height, plane, lim, outer, shore, bridge, x0, x1, z0, z1, mx, mz };
}

/* 地形の格子。見た目の三角形と接地の計算で、同じ高さを使う */
function terrainGrid(G2, pad, step) {
  const { x0, x1, z0, z1, near, height } = G2, nx = Math.ceil((x1 - x0 + pad * 2) / step), nz = Math.ceil((z1 - z0 + pad * 2) / step), n = (nx + 1) * (nz + 1), H = new Float32Array(n), I = new Int32Array(n), D = new Float32Array(n);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const k = j * (nx + 1) + i, x = x0 - pad + i * step, z = z0 - pad + j * step, q = near(x, z, 12); H[k] = height(x, z, q); I[k] = q.i; D[k] = q.d; }
  const ox = x0 - pad, oz = z0 - pad;
  const at = (x, z) => { const u = clamp((x - ox) / step, 0, nx - 0.0001), v = clamp((z - oz) / step, 0, nz - 0.0001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = j * (nx + 1) + i, A = H[a], B = H[a + 1], C = H[a + nx + 1], E = H[a + nx + 2]; return f + g <= 1 ? A + (B - A) * f + (C - A) * g : E + (C - E) * (1 - f) + (B - E) * (1 - g); };
  return { nx, nz, step, ox, oz, H, I, D, at };
}

/* 自由ドライブの接地・障害物・水面 */
class FreeGround {
  constructor(T, G2, grid) {
    const o = OFFROAD[T.def.theme] || { surf: 1, mu: 0.78 }, wet = T.def.cond === 'rain' ? 0.88 : 1; Object.assign(this, { T, G2, grid, surf: o.surf, mu: o.mu * wet, sol: new Map(), pat: new Map(), ramps: [], avoid: [], ev: [], sea: !!G2.shore || T.def.theme === 'shima', gv: T.gv || 1, cliff: T.def.theme === 'keikoku' }); if (T.def.theme === 'kuko') this.pave = [G2.x0 - 123, G2.x0 - 69, G2.z0 - 320, G2.z1 + 320];
    this.b = [grid.ox + 40, grid.ox + grid.nx * grid.step - 40, grid.oz + 40, grid.oz + grid.nz * grid.step - 40];
  }
  static key(x, z) { return Math.floor(x / 12) * 4096 + Math.floor(z / 12); }
  put(m, x, z, r, v) { for (let a = Math.floor((x - r) / 12); a <= Math.floor((x + r) / 12); a++) for (let b = Math.floor((z - r) / 12); b <= Math.floor((z + r) / 12); b++) { const k = a * 4096 + b; (m.get(k) || m.set(k, []).get(k)).push(v); } }
  solid(x, z, r, y, h = 5) { this.put(this.sol, x, z, r + 1.2, { x, z, r, y, h }); }
  patch(p, y, wet) { let cx = 0, cz = 0; let a2 = 0; for (let k = 0; k < 4; k++) { const a = p[k], b = p[(k + 1) % 4]; a2 += a[0] * b[1] - b[0] * a[1]; } if (a2 < 0) p = p.slice().reverse(); for (const q of p) { cx += q[0] / 4; cz += q[1] / 4; } this.put(this.pat, cx, cz, Math.max(...p.map(q => Math.hypot(q[0] - cx, q[1] - cz))), { p, y, wet }); }
  paved(x, z) { const p = this.pave; return x > p[0] && x < p[1] && z > p[2] && z < p[3]; } // 道の外にある舗装(滑走路)
  clear(x, z, r) { return this.avoid.every(a => (a[0] - x) ** 2 + (a[1] - z) ** 2 > (a[2] + r) ** 2); }
  idx(x, z, old) { const g = this.grid, T = this.T, i = clamp(Math.round((x - g.ox) / g.step), 0, g.nx), j = clamp(Math.round((z - g.oz) / g.step), 0, g.nz), k = g.I[j * (g.nx + 1) + i], a = locate(T, x, z, old), b = k >= 0 ? locate(T, x, z, k) : a, q = n => (x - T.x[n]) ** 2 + (z - T.z[n]) ** 2; return q(b) < q(a) ? b : a; }
  side(i, d) { const { plane, lim, outer, W } = this.G2, T = this.T, s = d < 0 ? -1 : 1, a = Math.abs(d), w = s > 0 ? T.wallR[i] : T.wallL[i]; if (a <= T.hw) return plane(i, d); if (a <= w) return plane(i, d) - 0.03; if (this.G2.bridge?.[i]) return a <= w + 0.6 ? plane(i, d) - 0.03 : -30; const p = plane(i, w * s), e = lim(i, s, w + 1.6); if (a <= e) return p - 0.03 - 0.07 * (a - w) / 1.6; const o = Math.max(e + 0.1, lim(i, s, W + 11)); return lerp(p - 0.1, outer[s][i] - 0.5, clamp((a - e) / (o - e), 0, 1)); }
  road(x, z, i) { const T = this.T, dx = x - T.x[i], dz = z - T.z[i], along = dx * T.tx[i] + dz * T.tz[i], d = dx * T.nx[i] + dz * T.nz[i], a = Math.abs(d); if (a > this.G2.W + 11) return null; const j = along >= 0 ? (i + 1) % T.N : mod(i - 1, T.N), f = Math.min(1, Math.abs(along) / T.ds); if (Math.abs(along) > 6) return null; return { d: a, w: d > 0 ? T.wallR[i] : T.wallL[i], y: lerp(this.side(i, d), this.side(j, d), f) }; }
  base(x, z, i) { const r = this.road(x, z, i); if (r && r.d <= r.w) return r.y; const g = this.grid.at(x, z); return r ? Math.max(r.y, g) : g; }
  y(x, z, i, cy = 1e9) { // cy:いまの車の高さ。高い台には、低い側からしか乗れない
    let y = this.base(x, z, i); this.wet = false; const L = this.pat.get(FreeGround.key(x, z)); if (L) for (const q of L) { let ok = true; for (let k = 0; k < 4 && ok; k++) { const a = q.p[k], b = q.p[(k + 1) % 4]; ok = (b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; } if (ok && q.y > y) { y = q.y; this.wet = q.wet; } }
    for (const r of this.ramps) { const dx = x - r.x, dz = z - r.z; if (dx * dx + dz * dz > 260) continue; const u = dx * r.s + dz * r.c, v = dx * -r.c + dz * r.s; if (u < 0 || u > r.len || Math.abs(v) > r.w / 2) continue; const h = r.y + r.h * Math.pow(u / r.len, 1.25); if (h > y && cy > h - 0.9) { y = h; this.wet = false; } }
    return y;
  }
  step(c, T, dt) {
    // 地図の端
    const b = this.b, x = clamp(c.x, b[0], b[1]), z = clamp(c.z, b[2], b[3]); if (x !== c.x || z !== c.z) { c.x = x; c.z = z; c.vx *= 0.9; if (c.isPlayer && !(this.edT > 0)) { this.ev.push({ t: 'edge' }); this.edT = 4; } } this.edT = (this.edT || 0) - (c.isPlayer ? dt : 0);
    if (this.cliff && c.fx != null && !c.air) { const h = this.y(c.x, c.z, c.idx, c.y) - c.y, m = Math.hypot(c.x - c.fx, c.z - c.fz); if (h > 0.03 + m * 1.05) { const v = Math.hypot(c.vx, c.vy); c.x = c.fx; c.z = c.fz; c.vx *= -0.18; c.vy *= -0.18; if (v > 3) { c.hit = Math.max(c.hit || 0, Math.min(1, v / 26)); c.drift = 0; if (c.isPlayer) c.bang = v * 0.6; } } } c.fx = c.x; c.fz = c.z; // 崖は登れない
    const gy = this.y(c.x, c.z, c.idx, c.y), V = Math.hypot(c.vx, c.vy); c.water = this.wet && c.y - gy < 0.3;
    if (c.air) {
      c.airT = (c.airT || 0) + dt; c.vyUp -= G * 1.35 * this.gv * dt; c.y += c.vyUp * dt;
      if (c.y <= gy) { const v = (gy - (c.gy0 ?? gy)) / dt; c.land = Math.max(0, clamp(v, -30, 30) - c.vyUp); c.vyUp = clamp(v, -8, 8); c.y = gy; c.air = false; if (c.isPlayer && c.airT > 0.45) this.ev.push({ t: 'jump', d: Math.hypot(c.x - c.jx, c.z - c.jz), s: c.airT }); }
    } else {
      const vn = clamp((gy - c.y) / dt, -60, 40); // 地面が落ちていく速さが、落下より速ければ宙に浮く
      if ((c.vyUp || 0) - G * 1.35 * this.gv * dt > vn + 1.5 && V > 9) { c.air = true; c.airT = 0; c.jx = c.x; c.jz = c.z; c.vyUp = clamp(c.vyUp, -6, 13); c.y += c.vyUp * dt; }
      else { c.vyUp = damp(c.vyUp || 0, clamp(vn, -14, 14), 16, dt); c.y = gy; }
    }
    c.gy0 = gy;
    // 傾き
    const fs = Math.sin(c.psi), fc = Math.cos(c.psi), q = 1.35, h = (u, v) => this.y(c.x + fs * u - fc * v, c.z + fc * u + fs * v, c.idx, c.y + 0.3), sf = clamp((h(q, 0) - h(-q, 0)) / (2 * q), -0.9, 0.9), sr = clamp((h(0, 0.8) - h(0, -0.8)) / 1.6, -0.7, 0.7); c.sf = damp(c.sf || 0, c.air ? 0 : sf, 16, dt); c.sr = damp(c.sr || 0, c.air ? 0 : sr, 12, dt);
    if (!c.air && Math.abs(c.sr) > 0.25) c.vy -= c.sr * G * 0.35 * dt; // 急な斜面では、ずり落ちる
    // 障害物
    const L = this.sol.get(FreeGround.key(c.x, c.z)); if (L) for (const s of L) { if (c.y > s.y + s.h) continue; for (const o of [1.15, -1.15]) { const px = c.x + fs * o, pz = c.z + fc * o, dx = px - s.x, dz = pz - s.z, d = Math.hypot(dx, dz), R = s.r + 0.92; if (d >= R || d < 1e-4) continue; const nx = dx / d, nz = dz / d, pen = R - d; c.x += nx * pen; c.z += nz * pen; let wx = fs * c.vx - fc * c.vy, wz = fc * c.vx + fs * c.vy; const vn = wx * nx + wz * nz; if (vn < 0) { wx -= nx * vn * 1.25; wz -= nz * vn * 1.25; const keep = clamp(1 + vn * 0.012, 0.7, 1); c.vx = (fs * wx + fc * wz) * keep; c.vy = (-fc * wx + fs * wz) * keep * 0.6; const tw = (fc * nx - fs * nz) * o; c.psi += clamp(tw * -vn * 0.012, -0.12, 0.12); if (vn < -2) { c.hit = Math.max(c.hit, Math.min(1, -vn / 13)); c.drift = 0; if (c.isPlayer) c.bang = -vn; } } } }
    if (this.sea && c.y < 0.35 && c.isPlayer && !c.sunk) { c.sunk = true; this.ev.push({ t: 'sea' }); }
  }
}
