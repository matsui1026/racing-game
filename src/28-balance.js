// ───────── 性能調整:推定ラップタイムがそろうように、車ごとの出力とグリップを変える ─────────
// 減速の限界(speedProfile)に、加速の限界を重ねて1周の時間を見積もる
function lapEst(T, spec, prof = speedProfile(T, spec), out) { // out を渡すと、各地点の通過時刻も書き込む
  const N = T.N, pw = spec.power / spec.mass, tr = DRIVE_TRACTION[spec.drive], cv = pw / spec.vmax ** 3, k0 = spec.tq === 'big' || spec.tq === 'ev' ? 1.0 : spec.tq === 'tb' ? 0.94 : spec.tq === 'vt' ? 0.97 : 0.96, lag = 1 - (spec.sh ?? 0.13) * 0.12;
  let v = prof[0], t = 0;
  for (let r = 0; r < 2; r++) { t = 0; for (let i = 0; i < N; i++) {
    if (out) out[i] = t; const mu = spec.grip * muAt(T, i, spec.drive), a = Math.min(pw * k0 * lag / Math.max(v, 5), 11, mu * (G + spec.df * v * v) * tr) - cv * v * v - 0.25 - SURF[T.surf[i]].rr - G * T.grade[i];
    const nv = Math.min(prof[(i + 1) % N], Math.sqrt(Math.max(9, v * v + 2 * a * T.ds))); t += T.ds / Math.max(3, (v + nv) / 2); v = nv; } }
  return t;
}
// 倍率 s で性能を上下させる。長所と短所の比は保つ
const scaleSpec = (sp, s) => ({ ...sp, power: sp.power * s ** 2.3, vmax: sp.vmax * s ** 0.72, grip: sp.grip * s ** 0.72, brake: sp.brake * s ** 0.2 });
function balanceTo(T, sp, target) {
  let a = 0.34, b = 2.2, m = 1; for (let i = 0; i < 12; i++) { m = Math.sqrt(a * b); if (lapEst(T, scaleSpec(sp, m)) > target) a = m; else b = m; }
  const r = scaleSpec(sp, m); r.bop = m; return r;
}
