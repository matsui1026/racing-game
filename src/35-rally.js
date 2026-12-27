// ───────── ラリーの計算:ペースノートと区間タイム(描画に依存しない) ─────────
/* 曲がりの番号は、小さいほどきつい。1=ほぼ折り返し、6=ほとんど全開 */
const noteGrade = r => (r < 15 ? 1 : r < 25 ? 2 : r < 40 ? 3 : r < 62 ? 4 : r < 95 ? 5 : 6);
function paceNotes(T) {
  const N = T.N, L = [], cs = T.corners;
  cs.forEach(c => {
    const n = noteGrade(c.r), len = mod(c.i1 - c.i0, N) * T.ds, hair = c.ang > 2.2 && n <= 2, long = !hair && c.ang > 1.75 && len > 60, d = c.dir > 0 ? '右' : '左';
    L.push({ i: c.i0, e: c.i1, k: 'c', dir: c.dir, n, sev: n <= 2 ? 3 : n <= 4 ? 2 : 1, t: d + (hair ? 'ヘアピン' : n) + (long ? ' ロング' : ''), sub: hair ? 'ヘアピン' : long ? 'ロング' : '' });
  });
  const f0 = T.def.start || 0, at = f => Math.floor(mod((T.reverse ? 1 - f : f) - f0, 1) * N);
  for (const [f, h] of T.def.bumps || []) L.push({ i: at(f), e: at(f) + 2, k: 'j', big: h > 1.6, t: h > 1.6 ? 'ジャンプ' : '段差', sub: h > 1.6 ? 'ジャンプ' : '段差' });
  for (const q of T.puddles) L.push({ i: q.i, e: q.i + 2, k: 'w', t: '水たまり', sub: '水たまり' });
  for (let i = 0; i < N; i++) { const a = T.surf[i], b = T.surf[(i + 1) % N]; if (a !== b) L.push({ i, e: i + 1, k: 's', t: `ここから${SURF[b].n}`, sub: SURF[b].n }); }
  L.sort((a, b) => a.i - b.i); L.forEach((q, j) => { const o = L[(j + 1) % L.length]; q.gap = mod(o.i - q.e, N) * T.ds; }); return L;
}
/* 各地点までの予想通過時刻(1周ぶん)。最後の要素が1周のタイム */
function lapCum(T, spec) { const o = new Float32Array(T.N + 1); o[T.N] = lapEst(T, spec, undefined, o); return o; }
