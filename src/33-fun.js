// ───────── 変わり種レースと、道具(描画に依存しない) ─────────
/* lk 周回数の倍率 / cars: 使う車(自分も相手も、この中から)。無ければ自分の車で走る
   gv 重力の倍率 / mu 路面のすべりやすさ / inf ブースト使い放題 / sz 自分の大きさ / szr 相手の大きさ / all どの車も、大きさもばらばら / pon ぶつかると弾む / items 道具 */
const FUNS = [
  { id: 'item', n: '道具レース', d: '黄色い標識をくぐると道具が手に入る。だるま、油、雷、何でもあり。', h: '道具のボタンを押して使う', track: 'sakura', num: 7, items: 1, hot: 1 },
  { id: 'kart', n: 'カート大会', d: '全員カート。地面すれすれを、団子になって走る。', cars: ['hachi'], track: 'koen', num: 7, lk: 0.5 },
  { id: 'bus', n: '大型車まつり', d: 'バスに消防車、電飾トラック。揺れる巨体で峠を攻める。', cars: ['yamabiko', 'akatsuki', 'amanogawa'], track: 'coast', num: 5 },
  { id: 'mon', n: '怪獣タイヤ', d: '背丈を超えるタイヤで、砂利も岩も踏み越える。', cars: ['gantetsu'], track: 'mori', num: 6, lk: 0.5 },
  { id: 'tra', n: '田んぼの耕運機杯', d: '時速はほどほど。棚田の道を、泥だらけで競う。', cars: ['minori'], track: 'tanada', num: 6, lk: 0.5 },
  { id: 'fm', n: '頂上決戦', d: 'いちばん速い、羽根つきの一人乗り。一瞬で景色が流れる。', cars: ['hayabusa'], track: 'kuko', num: 7 },
  { id: 'moon', n: 'ふわふわ重力', d: '重力は三分の一。丘を越えるたびに、長く宙を舞う。', track: 'sakyu', num: 6, gv: 0.34 },
  { id: 'ice', n: 'つるつる路面', d: 'どの曲がりも滑る。早めに向きを変えて、こらえる。', track: 'oval', num: 6, mu: 0.5, lk: 0.5 },
  { id: 'inf', n: 'ブースト使い放題', d: '押しっぱなしで減らない。曲がれるかどうかは腕しだい。', track: 'wangan', num: 7, inf: 1 },
  { id: 'mini', n: '豆つぶ大作戦', d: '車が三分の一に縮む。いつもの道が、大平原に見える。', track: 'take', num: 7, sz: 0.36, szr: 0.36 },
  { id: 'mix', n: '大小ごちゃまぜ', d: '巨大なカートに、手のひらのバス。何が来るかは走るまで不明。', track: 'koen', num: 7, szr: 1, all: 1, lk: 0.67 },
  { id: 'pon', n: 'ぽよんぽよん', d: '車がゴムまりになる。触れれば、おたがい弾け飛ぶ。', track: 'shima', num: 7, pon: 1 },
];
const funOf = id => FUNS.find(f => f.id === id) || null;
/* 路面と重力は、発走のたびに元の値へ戻してから掛け直す */
function applyFun(T, f) {
  if (!T || !f && !T._mu0) return; const mu = (T._mu0 = T._mu0 || T.mu.slice()), gv = (T._gv0 = T._gv0 ?? T.gv), m = f?.mu || 1; for (let i = 0; i < T.N; i++) T.mu[i] = mu[i] * m; T.gv = gv * (f?.gv || 1); if (T.free) T.free.gv = T.gv;
}
/* 車の大きさを変える。当たり判定と重さも、いっしょに変わる */
function sizeCar(c, z) { c.sz = z; const k = c.spec.b?.cl || CL0; c.cl = [k[0] * z, k[1] * z]; c.ms = c.spec.mass * z * z; }
function makeFun(R, f, seed = 1) {
  R.fun = f; const r = makeRng(seed * 31 + 5); for (let i = 0; i < 3; i++) r();
  for (const c of R.cars) { const z = c === R.player ? f.sz || 1 : f.szr ? (f.all ? (r() < 0.5 ? lerp(1.5, 2.6, r()) : lerp(6.2, 8.4, r())) / (c.spec.b?.L || 4.4) : f.szr) : 1; // ごちゃまぜは、車の全長が手のひらからバスまでになるように選ぶ
     if (z !== 1) sizeCar(c, z); if (f.inf) { c.boost = 1; c.prof = speedProfile(R.T, { ...c.spec, vmax: c.spec.vmax * 1.12 }); } }
  if (f.items) makeItems(R, seed);
}
/* 1刻みぶん。車を動かす前に呼ぶ */
function funCar(R, c, dt) {
  const f = R.fun; if (f.inf) { c.boost = 1; if (c.ai && (c !== R.player || R.autoP)) c.ctrl.boost = c.ctrl.brk < 0.05 && c.prof[(c.idx + Math.round(c.vx * 0.6 / R.T.ds)) % R.T.N] > c.vx + 2; }
  c.sq = Math.max(0, (c.sq || 0) - dt * 1.6); if (R.it) itemCar(R, c, dt);
}
/* 弾む:ぶつかった2台を、離れる向きと上へはじく */
function funBump(R, a, b, h) {
  if (!R.fun.pon || h < 0.5) return; const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, nx = dx / L, nz = dz / L, k = Math.min(9, 3 + h * 0.7);
  for (const [c, s] of [[a, -1], [b, 1]]) { const fs = Math.sin(c.psi), fc = Math.cos(c.psi); c.vx += (nx * fs + nz * fc) * s * k * 0.55; c.vy += (-nx * fc + nz * fs) * s * k; funHop(c, 2.6 + Math.min(4, h * 0.3)); }
}
function funHop(c, v) { if (c.air) return; c.air = true; c.vyUp = v; c.y += 0.02; c.sq = 1; c.drift = 0; }

// ── 道具
const ITEMS = {
  turbo: { n: '急加速', d: '一気に飛び出す' }, ball: { n: 'だるま', d: '前の車を追って転がる' }, oil: { n: '油', d: '後ろへまく。踏むと回る' },
  bolt: { n: '雷', d: '前の車を、まとめて縮める' }, guard: { n: 'お守り', d: '一度だけ災難をよける' },
};
const ITEM = { TURBO: 1.7, GUARD: 9, SPIN: 1.05, ZAP: 2.8, OIL: 24, BOX: 5, BALL: 7 };
function makeItems(R, seed) {
  const T = R.T, rows = clamp(Math.round(T.len / 270), 4, 10), box = [], w = T.hw, n = w > 6.5 ? 4 : 3; for (let k = 0; k < rows; k++) { let i = Math.round((k + 0.42) / rows * T.N), b = i, bv = 1e9; for (let o = -14; o <= 14; o += 2) { const j = mod(i + o, T.N), v = Math.abs(T.k[j]); if (v < bv) { bv = v; b = j; } } for (let q = 0; q < n; q++) { const d = ((q + 0.5) / n * 2 - 1) * w * 0.82; box.push({ i: b, d, x: T.x[b] + T.nx[b] * d, z: T.z[b] + T.nz[b] * d, y: T.y[b] + T.bank[b] * d, t: 0, on: true }); } }
  R.it = { box, oil: [], ball: [], rng: makeRng(seed * 7 + 11), used: 0, hit: 0 }; for (const c of R.cars) { c.item = null; c.itT = 0; c.turbo = c.guard = c.spin = c.zap = 0; }
}
/* 後ろの車ほど、追い上げる道具が出やすい */
function rollItem(R, c) {
  const L = R.order.filter(o => !o.out), f = L.length > 1 ? L.indexOf(c) / (L.length - 1) : 0.5, W = [['turbo', 0.18 + 0.34 * f], ['ball', 0.1 + 0.3 * Math.min(1, f * 2)], ['oil', 0.42 - 0.36 * f], ['guard', 0.36 - 0.26 * f], ['bolt', f > 0.4 ? 0.05 + 0.24 * f : 0]]; let v = R.it.rng() * W.reduce((a, q) => a + q[1], 0); for (const [k, w] of W) if ((v -= w) <= 0) return k; return 'turbo';
}
function spinCar(R, c, by, why) {
  if (c.spin > 0 || c.safe > 0 || c.done) return false; if (c.guard > 0) { c.guard = 0; c.safe = 1; R.events.push({ t: 'item', k: 'saved', c }); return false; }
  c.spin = ITEM.SPIN; c.safe = 2.6; c.drift = 0; c.boosting = false; c.turbo = 0; if (by === R.player && c !== by) R.it.hit++; R.events.push({ t: 'item', k: 'spun', c, by, why }); return true;
}
function useItem(R, c) {
  const k = c.item, I = R.it, T = R.T; if (!k || c.done || c.out || c.spin > 0) return false; c.item = null; if (c === R.player) I.used++;
  if (k === 'turbo') c.turbo = ITEM.TURBO; else if (k === 'guard') c.guard = ITEM.GUARD;
  else if (k === 'oil') { const s = Math.sin(c.psi), q = Math.cos(c.psi), b = 4.2; I.oil.push({ x: c.x - s * b, z: c.z - q * b, y: c.y, i: c.idx, t: ITEM.OIL, by: c, arm: 0.5 }); if (I.oil.length > 14) I.oil.shift(); }
  else if (k === 'ball') { const L = R.cars.filter(o => o !== c && !o.out && !o.done && o.prog > c.prog).sort((a, b) => a.prog - b.prog)[0] || null; I.ball.push({ tp: c.prog + 4, d: c.d, v: Math.max(38, carSpeed(c) + 16), t: ITEM.BALL, by: c, to: L, a: 0 }); }
  else if (k === 'bolt') for (const o of R.cars) if (o !== c && !o.out && !o.done && o.prog > c.prog) { if (o.guard > 0) { o.guard = 0; o.safe = 1; R.events.push({ t: 'item', k: 'saved', c: o }); } else { o.zap = ITEM.ZAP; o.turbo = 0; if (c === R.player) I.hit++; } }
  R.events.push({ t: 'item', k: 'use', w: k, c }); return true;
}
/* 相手の車が道具を使う頃合い */
function aiItem(R, c, dt) {
  c.itT -= dt; if (c.itT > 0 || !c.item) return; const gap = s => { let g = 1e9; for (const o of R.cars) if (o !== c && !o.out && !o.done) { const d = (o.prog - c.prog) * s; if (d > 0 && d < g) g = d; } return g; }, k = c.item;
  if (k === 'oil' ? gap(-1) < 26 : k === 'ball' ? gap(1) < 90 : k === 'turbo' ? Math.abs(R.T.k[c.idx]) < 0.006 : k === 'guard' ? true : gap(1) < 200) useItem(R, c); else c.itT = 0.4;
}
function itemCar(R, c, dt) {
  for (const k of ['turbo', 'guard', 'spin', 'zap', 'safe']) if (c[k] > 0) c[k] = Math.max(0, c[k] - dt);
  if (c.spin > 0) { c.ctrl.thr = 0; c.ctrl.boost = false; c.ctrl.steer *= 0.2; c.ctrl.brk = 0; c.ctrl.tap = 0; const m = 1 - 1.5 * dt; if (c.vx > 7) { c.vx *= m; c.vy *= m; } }
  if (c.turbo > 0) { c.ctrl.thr = 1; if (c !== R.player) c.ctrl.brk *= 0.5; }
  if (c === R.player && !R.autoP) return; if (!c.done && !c.out && R.time > 3) aiItem(R, c, dt);
}
function stepItems(R, input, dt) {
  const I = R.it, T = R.T, P = R.player, E = R.events; if (input.item) { input.item = false; if (P.item) useItem(R, P); }
  for (const b of I.box) if (!b.on && (b.t -= dt) <= 0) b.on = true;
  for (const c of R.cars) { if (c.done || c.out || c.gone) continue; const r = 1.5 + (c.spec.b?.cl || CL0)[1]; for (const b of I.box) if (b.on) { const di = mod(c.idx - b.i + 8, T.N); if (di > 16) continue; const s = Math.abs((c.x - b.x) * T.tx[b.i] + (c.z - b.z) * T.tz[b.i]), l = Math.abs((c.x - b.x) * T.nx[b.i] + (c.z - b.z) * T.nz[b.i]); if (s < 1.9 && l < r) { b.on = false; b.t = ITEM.BOX; if (!c.item) { c.item = rollItem(R, c); c.itT = 0.8 + I.rng() * 2.6; E.push({ t: 'item', k: 'get', w: c.item, c }); } else if (c === P) E.push({ t: 'item', k: 'full', c }); } } }
  for (const o of I.oil) { o.t -= dt; o.arm -= dt; for (const c of R.cars) if (!(c === o.by && o.arm > 0) && !c.gone && !c.air && (c.x - o.x) ** 2 + (c.z - o.z) ** 2 < 3.4) { if (!c.done && !c.out && !(c.safe > 0)) { o.t = 0; spinCar(R, c, o.by, 'oil'); break; } } } if (I.oil.some(o => o.t <= 0)) I.oil = I.oil.filter(o => o.t > 0);
  for (const b of I.ball) {
    b.t -= dt; b.tp += b.v * dt; b.a += b.v * dt / 0.9; const i = mod(Math.floor(b.tp / T.ds), T.N), q = b.to; let want = T.line[i]; if (q && !q.done && !q.out) { const g = q.prog - b.tp; if (g < 45) want = q.d; if (g < -6) b.to = null; b.v = Math.max(b.v, carSpeed(q) + 11); } b.d += clamp(want - b.d, -7 * dt, 7 * dt); b.d = clamp(b.d, -T.hw + 0.8, T.hw - 0.8);
    const f = b.tp / T.ds - Math.floor(b.tp / T.ds), j = (i + 1) % T.N; b.i = i; b.x = lerp(T.x[i] + T.nx[i] * b.d, T.x[j] + T.nx[j] * b.d, f); b.z = lerp(T.z[i] + T.nz[i] * b.d, T.z[j] + T.nz[j] * b.d, f); b.y = lerp(T.y[i] + T.bank[i] * b.d, T.y[j] + T.bank[j] * b.d, f);
    for (const c of R.cars) if (c !== b.by && !c.gone && !c.out && !c.done && Math.abs(c.prog - b.tp) < 2.6 && Math.abs(c.d - b.d) < 1.9) { b.t = 0; spinCar(R, c, b.by, 'ball'); break; }
  } if (I.ball.some(b => b.t <= 0)) I.ball = I.ball.filter(b => b.t > 0);
}
/* 出走表に並ぶ車。縛りのある種目はその車だけ、ごちゃまぜは何でも出る */
const funPool = (f, r) => { const L = f.cars ? f.cars.map(carById) : CARS.slice(); if (f.cars) return L; for (let i = L.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } return L; };
const funEvent = (id, track, car, rev, cond) => { const f = funOf(id), t = trackOf(track || f.track); return { id: 'fun', fun: id, free: true, mode: 'race', track: t.id, rev: !!rev, cond, laps: Math.max(1, Math.round(t.laps * (f.lk || 1))), n: f.num, rule: f.cars && f.cars.length === 1 ? 'one' : 'bop', ...(f.cars ? { loan: f.cars.includes(car) ? car : f.cars[0], loanUp: {} } : {}), up: 0, sk: 0.93, reward: 0, lv: 2 }; };
