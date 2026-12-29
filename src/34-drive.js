// ───────── 自由ドライブ:集めもの、ジャンプ台、荒野の競走(描画に依存しない) ─────────
const STAMP_NAMES = ['山頂', 'いちばん低い所', '見晴らし岩', 'はぐれ木', '道端の地蔵', '古井戸', '獣道の先', '石切り場', '風の通り道', '忘れられた丘'];
const DRIVE_PAY = { stamp: 500, all: 8000, dash: [3000, 1500, 700] };

/* 置き場所は、コースごとに決まった種から作る。誰が遊んでも同じ地図になる */
function makeDrive(T, F) {
  let tz = 0; const { near, W } = F.G2, r = makeRng(T.def.seed * 131 + 17), [bx0, bx1, bz0, bz1] = F.b, nar = ['shima', 'keikoku'].includes(T.def.theme), X = () => { if (!nar) return lerp(bx0 + 50, bx1 - 50, r()); const i = r() * T.N | 0, d = (W + 12 + r() * r() * 260) * (r() < 0.5 ? -1 : 1); tz = T.z[i] + T.nz[i] * d; return T.x[i] + T.nx[i] * d; }, Z = () => (nar ? tz : lerp(bz0 + 50, bz1 - 50, r())), H = (x, z) => F.grid.at(x, z);
  const slope = (x, z, q = 9) => Math.hypot(H(x + q, z) - H(x - q, z), H(x, z + q) - H(x, z - q)) / (2 * q), dry = (x, z, m = 1.6) => !F.sea || H(x, z) > m, out = (x, z) => x < bx0 + 25 || x > bx1 - 25 || z < bz0 + 25 || z > bz1 - 25;
  const D = { stamps: [], ramps: [], dash: [] }, gap = (L, x, z, d) => L.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > d * d);
  // ジャンプ台。助走と着地がなだらかで、できれば道を跳び越す向きに
  for (let n = 0; n < 5; n++) {
    let best = null, bs = -1e9; for (let k = 0; k < (nar ? 2600 : 260); k++) {
      const x = X(), z = Z(), psi = r() * TAU, s = Math.sin(psi), c = Math.cos(psi), d = near(x, z, 9).d; if (d < W + 12 || d > 210 || !gap(D.ramps, x, z, nar ? 110 : 170)) continue; const y = H(x, z); let ok = dry(x, z), v = 0;
      for (let u = nar ? -45 : -75; u <= (nar ? 65 : 95) && ok; u += 10) { const px = x + s * u, pz = z + c * u, h = H(px, pz); if (out(px, pz) || !dry(px, pz)) ok = false; if (u < 0) { v -= Math.abs(h - y) * 0.7; if (Math.abs(h - y) > 9 || slope(px, pz) > 0.28) ok = false; } else if (u > 15) { v += clamp(y - h, -4, 5) * 0.25; if (h > y + 2.5 || slope(px, pz) > 0.42) ok = false; if (u < 45 && near(px, pz, 2).d < W) v += 2.4; } } if (ok && v > bs) { bs = v; best = { x, z, psi, s, c }; }
    } if (!best) continue; const len = 11, w = 6.4, h = n === 0 ? 3.1 : 2.3; let y = 1e9; for (const v of [-w / 2, 0, w / 2]) y = Math.min(y, H(best.x - best.c * v, best.z + best.s * v)); const q = { ...best, y: y - 0.1, len, w, h, n }; D.ramps.push(q); F.ramps.push(q);
    for (let u = -60; u <= 80; u += 10) F.avoid.push([q.x + q.s * u, q.z + q.c * u, 6]); for (const v of [-2.2, 0, 2.2]) F.solid(q.x + q.s * (len - 0.4) - q.c * v, q.z + q.c * (len - 0.4) + q.s * v, 1.1, q.y - 3, 3 + h * 0.42); // 台の裏側の支え。上を通る車には当たらない高さにする
  }
  // 荒野の競走:旗門を順に通る
  for (let n = 0; n < 2; n++) {
    let best = null, bs = 1e9; for (let k = 0; k < (nar ? 1500 : 160); k++) {
      const i = r() * T.N | 0, s = r() < 0.5 ? -1 : 1, d = (W + 16) * s; let x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d, a = T.psi[i] + (r() < 0.5 ? 0 : Math.PI) - s * 0.6, g = [], bad = 0; if (!dry(x, z) || slope(x, z) > 0.2 || !gap(D.ramps, x, z, 40) || !gap(D.dash.map(q => q.g[0]), x, z, nar ? 120 : 220)) continue;
      for (let j = 0; j < 9; j++) { g.push({ x, z, a }); if (j === 8) break; let ok = false; for (let t = 0; t < 14 && !ok; t++) { const b = a + (r() - 0.5) * (1.1 + t * 0.12), l = nar ? 42 + r() * 40 : 80 + r() * 55, px = x + Math.sin(b) * l, pz = z + Math.cos(b) * l; if (out(px, pz) || !dry(px, pz, 2.2) || slope(px, pz) > 0.34 || near(px, pz, 6).d < W + 6 || g.some(q => (q.x - px) ** 2 + (q.z - pz) ** 2 < (nar ? 1300 : 2500))) continue; let m = 0; for (let u = 0.1; u < 1; u += 0.1) { const hx = lerp(x, px, u), hz = lerp(z, pz, u); m = Math.max(m, slope(hx, hz)); if (!dry(hx, hz, 1.8)) m = 9; } if (m > (nar ? 0.62 : 0.5)) continue; bad += m; x = px; z = pz; a = b; ok = true; } if (!ok) break; }
      if (g.length === 9 && bad < bs) { bs = bad; best = g; }
    } if (!best) continue; let len = 0; best.forEach((q, j) => { const p = best[Math.max(0, j - 1)], m = best[Math.min(8, j + 1)]; q.a = Math.atan2(m.x - p.x, m.z - p.z); if (j) len += Math.hypot(q.x - p.x, q.z - p.z); q.y = F.base(q.x, q.z, F.idx(q.x, q.z, near(q.x, q.z, 9).i)); });
    best.forEach((q, j) => { F.avoid.push([q.x, q.z, 9]); if (j) { const p = best[j - 1]; for (let u = 0.12; u < 1; u += 0.12) F.avoid.push([lerp(p.x, q.x, u), lerp(p.z, q.z, u), 2.5]); } }); D.dash.push({ g: best, len, t: [len / 23, len / 18.5, len / 14], n });
  }
  // 記念スタンプ。3つは道の近く、残りは道から離れた所に
  const cand = []; for (let k = 0; k < 900; k++) { const x = X(), z = Z(), d = near(x, z, 9).d; if (d < W + 7 || !dry(x, z, 1.4) || slope(x, z) > 0.3 || !F.clear(x, z, 4)) continue; cand.push({ x, z, y: H(x, z), d }); }
  const take = q => { if (q) D.stamps.push(q); }; cand.sort((a, b) => b.y - a.y); take(cand.find(q => q.d < 260)); take(cand.slice().reverse().find(q => gap(D.stamps, q.x, q.z, 120)));
  for (const [lo, hi, n] of [[0, 34, 3], [60, 340, 5]]) for (let j = 0; j < n; j++) { const L = cand.filter(q => q.d >= lo && q.d <= hi && gap(D.stamps, q.x, q.z, 150)); take(L[r() * L.length | 0] || cand.find(q => gap(D.stamps, q.x, q.z, 90))); }
  D.stamps = D.stamps.slice(0, 10); D.stamps.forEach((q, i) => { q.n = i; q.name = STAMP_NAMES[i]; F.avoid.push([q.x, q.z, 6]); });
  return D;
}
const freshDrive = () => ({ st: [], jump: 0, drift: 0, top: 0, dash: [null, null], km: 0 });

/* 1刻みぶんの判定。できごとは R.events に積む */
function stepDrive(R, dt) {
  const P = R.player, D = R.drive, S = D.rec, E = R.events, F = R.T.free, V = carSpeed(P); for (const e of F.ev.splice(0)) E.push(e);
  D.km += V * dt / 1000; S.top = Math.max(S.top, V);
  for (const q of D.stamps) if (!S.st.includes(q.n) && (q.x - P.x) ** 2 + (q.z - P.z) ** 2 < 30 && Math.abs(P.y - q.y) < 6) { S.st.push(q.n); E.push({ t: 'stamp', q }); }
  const A = D.run; if (!A) { for (const d of D.dash) { const g = d.g[0]; if ((g.x - P.x) ** 2 + (g.z - P.z) ** 2 < 30 && V > 3 && !(D.cool > 0)) { D.run = { d, k: 1, t: 0 }; E.push({ t: 'dash0', d }); } } D.cool = Math.max(0, (D.cool || 0) - dt); }
  else { A.t += dt; const g = A.d.g[A.k]; if ((g.x - P.x) ** 2 + (g.z - P.z) ** 2 < 46) { A.k++; if (A.k > 8) { const old = S.dash[A.d.n], k = A.d.t.findIndex(v => A.t <= v), rk = k < 0 ? 3 : k, or = old == null ? 3 : (q => (q < 0 ? 3 : q))(A.d.t.findIndex(v => old <= v)); E.push({ t: 'dash1', d: A.d, v: A.t, rk, up: rk < or, pay: rk < or ? DRIVE_PAY.dash[rk] - (or < 3 ? DRIVE_PAY.dash[or] : 0) : 0, best: old == null || A.t < old }); if (old == null || A.t < old) S.dash[A.d.n] = A.t; D.run = null; D.cool = 5; } else E.push({ t: 'gate', k: A.k - 1 }); } else if (A.t > A.d.t[2] * 2 || Math.hypot(g.x - P.x, g.z - P.z) > 330) { E.push({ t: 'dashx' }); D.run = null; D.cool = 6; } }
}
