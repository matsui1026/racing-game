// ───────── 走りの評価(描画に依存しない) ─────────
/* うまい走りを点にする。続けて決めるほど倍率が上がり、ぶつかると連鎖は切れる。
   near すれすれで抜く / draft 風よけ / pass 追い抜き / slip 風よけからの抜き去り / clean きれいな通過 / drift / jump / start */
const STYLE = { WIN: 5.5, STEP: 0.25, MAX: 4, LOSS: 0.4 };
const STYLE_NAME = { near: 'すれすれ', draft: '風よけ', pass: '追い抜き', slip: '抜き去り', clean: 'きれいな通過', perfect: '完璧な通過', drift: 'ドリフト', jump: 'ジャンプ', start: '好スタート' };
const makeStyle = o => ({ pts: 0, n: 0, base: 0, t: 0, best: 0, bestN: 0, cnt: {}, al: new Map(), dr: 0, since: 99, slipT: 9, cor: null, air: 0, passes: 0, boost: o.boost !== false });
const styleMult = S => Math.min(STYLE.MAX, 1 + STYLE.STEP * Math.max(0, S.n - 1));
const styleReset = S => { S.n = S.base = S.t = S.dr = 0; S.cor = null; S.al.clear(); };
function styleAdd(R, k, v, boost = 0) {
  const S = R.style, P = R.player; S.n++; S.base += v; S.t = STYLE.WIN; S.cnt[k] = (S.cnt[k] || 0) + 1; S.bestN = Math.max(S.bestN, S.n); if (boost && S.boost) P.boost = Math.min(1, P.boost + boost * (P.spec.boost || 1));
  R.events.push({ t: 'style', k, v: Math.round(v), n: S.n, m: styleMult(S) });
}
function styleEnd(R, broken) { // 連鎖の清算。ぶつかったときは一部だけ残る
  const S = R.style; if (!S.n) return; const v = Math.round(S.base * styleMult(S) * (broken ? STYLE.LOSS : 1)); S.pts += v; if (!broken) S.best = Math.max(S.best, v); R.events.push({ t: 'chain', v, n: S.n, x: !!broken }); S.n = S.base = S.t = 0;
}
function stepStyle(R, dt) {
  const S = R.style, P = R.player, T = R.T, V = carSpeed(P); if (P.done) return styleEnd(R); S.since += dt; S.slipT += dt; if (S.n && !P.drift) { S.t -= dt; if (S.t <= 0) styleEnd(R); }
  if ((P.wall > 0.97 && P.hit > 0.25 || P.hit > 0.42) && S.since > 0.6) { S.since = 0; styleEnd(R, true); if (S.cor) S.cor.bad = true; }
  // すれすれ:勢いの差をつけて、車1台ぶんも空けずに横を抜ける
  const fs = Math.sin(P.psi), fc = Math.cos(P.psi); for (const o of R.cars) {
    if (o === P || o.gone || o.out) continue; const dx = o.x - P.x, dz = o.z - P.z; if (dx * dx + dz * dz > 900) { S.al.delete(o); continue; } const al = dx * fs + dz * fc, la = -dx * fc + dz * fs, was = S.al.get(o); S.al.set(o, al);
    const wide = Math.abs(la) - (((o.cl || o.spec.b?.cl || CL0)[1] + (P.cl || P.spec.b?.cl || CL0)[1]) - 1.95); // 幅の広い車は、そのぶん離れていても、すれすれになる
    if (was > 0 && al <= 0 && wide > 1.7 && wide < 3.4 && V > 14 && S.since > 0.5 && Math.abs(o.y - P.y) < 2) { const cl = V - carSpeed(o) * Math.cos(wrapPi(o.psi - P.psi)); if (cl > 5) styleAdd(R, 'near', 90 + cl * 6 + (3.4 - wide) * 50, 0.09); }
  }
  // 風よけと追い抜き
  if (P.draft > 0.4 && !P.air) { S.dr += dt; S.slipT = 0; if (S.dr > 1.8) { S.dr = 0; styleAdd(R, 'draft', 70, 0.03); } } else S.dr = Math.max(0, S.dr - dt);
  if (P.passes > S.passes) { if (S.since > 0.5) styleAdd(R, S.slipT < 2.2 ? 'slip' : 'pass', S.slipT < 2.2 ? 220 : 130, 0.03); } S.passes = P.passes;
  // 曲がり:外れず、ぶつからず、見込みに近い時間で抜けたか
  if (!T.free) {
    const C = S.cor; if (!C) { const q = T.corners.find(q => P.idx >= q.i0 && P.idx < q.i0 + 6); if (q && V > 8) S.cor = { q, t: 0, e: 0, i: P.idx, bad: false }; }
    else { C.t += dt; if (P.off || P.wall > 0.6) C.bad = true; const d = mod(P.idx - C.i, T.N); if (d > 0 && d < 60) { for (let k = 0; k < d; k++) C.e += T.ds / Math.max(6, P.prof[(C.i + k) % T.N]); C.i = P.idx; } else if (d >= 60) S.cor = null;
      if (S.cor && P.idx >= C.q.i1) { const r = C.t / Math.max(0.1, C.e); S.cor = null; if (!C.bad && r < 1.16) { const p = r < 1.055; styleAdd(R, p ? 'perfect' : 'clean', (50 + 45 * C.q.sev) * (p ? 1.8 : 1), p ? 0.08 : 0.045); } } }
  }
  if (P.air) S.air += dt; else { if (S.air > 0.42) styleAdd(R, 'jump', 60 + S.air * 120, 0.05); S.air = 0; }
}
/* ドリフトは、終わったときの点から換算する(events で呼ぶ) */
const styleDrift = (R, v) => { if (R.style && v > 250 && R.style.since > 0.4) styleAdd(R, 'drift', Math.min(520, 60 + v * 0.16)); };
/* 1分あたりの点で、秀・優・良・可を決める */
const GRADES = [['秀', 2400], ['優', 1400], ['良', 600], ['可', 0]];
const gradeOf = (S, sec, mode) => { const v = S.pts / Math.max(0.5, sec / 60) * ({ duel: 3, chase: 1.2, rush: 0.7 }[mode] || 1); return GRADES.findIndex(g => v >= g[1]); };
