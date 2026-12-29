// ───────── 腕だめし:空港の滑走路を貸し切った、6つの力試し(描画に依存しない) ─────────
/* cd 合図つきで始める / lo 小さいほど良い / tg 金・銀・銅。sim があれば、その車で自動運転した結果に掛ける倍率 */
const TRICKS = [
  { id: 'drag', n: 'ゼロヨン', d: '400m先まで一直線。変速は自分でする。', how: '針が黄色の帯に入った瞬間に、ブーストのボタンで変速。早くても遅くても伸びません。', trick: 1, cd: 1, lo: 1, sim: [0.985, 1.02, 1.1], u: 's', no: 400 },
  { id: 'bowl', n: '車ボウリング', d: '車が玉。背の高いピン10本へ突っ込む。', how: '赤い線を越えると、ハンドルは利きません。手前でねらいを決めてください。3回勝負で、ストライクは20点、スペアは15点。', trick: 1, tg: [45, 32, 18], u: '点', no: 10 },
  { id: 'jump', n: 'バス跳び越し', d: '並んだバスを、何台越えられるか。', how: '助走は230m。台に乗る直前のブーストで、飛距離が伸びます。3回跳んで、いちばん遠い1回が記録です。', trick: 1, sim: [1.0, 0.9, 0.75], u: 'm', no: 48 },
  { id: 'pop', n: '風船割り', d: '45秒で、できるだけ多く割る。', how: '赤は1点、ふわふわ動く黄色は3点。青を割ると、時間が2秒のびます。', trick: 1, cd: 1, sim: [1.05, 0.8, 0.5], u: '点', no: 45 },
  { id: 'gym', n: '旗門めぐり', d: 'パイロンの間を順に抜けて、戻ってくる。', how: '光っている旗門を、順番に通ります。パイロンを倒すと、1本につき1秒の加算。', trick: 1, cd: 1, lo: 1, sim: [0.95, 1.08, 1.3], u: 's', no: 14 },
  { id: 'ball', n: '大玉ころがし', d: '背丈の3倍の玉を押して、3つの門を通す。', how: '玉の真後ろから、そっと押すのがこつ。門を外すと、手前からやり直しです。', trick: 1, cd: 1, lo: 1, sim: [0.9, 1.15, 1.6], u: 's', no: 3 },
];
const trickOf = id => TRICKS.find(q => q.id === id) || TRICKS[0];
const trickEv = (id, car) => ({ id: 'trick', trk: id, free: true, mode: 'trick', track: 'kuko', rev: false, laps: 1, n: 0, up: 0, sk: 0.93, reward: 0, lv: 1, ...(car ? { car } : {}) });
/* 滑走路の上の座標。u 前へ、v 右へ */
const arena = F => ({ x: (F.pave[0] + F.pave[1]) / 2, z: F.pave[2] + 330, w: 27 }), arU = (A, z) => z - A.z, arV = (A, x) => A.x - x;
const BUS = { P: 3.25, N: 48, H: 3.05, GAP: 5 }, RAMP = { u: 230, len: 15.6, w: 11, h: 4.4 }, PIN = { u: 210, foul: 138, H: 3.4, R: 0.5 }, POP = { T: 45, N: 64, U: 330 }, BALL = { r: 3, wide: [14, 12, 11], u: [125, 225, 325], v: [0, -13, 12] };
const GATES = (() => { const L = []; for (let i = 0; i < 6; i++) L.push([42 + i * 28, i % 2 ? 5 : -5, 0]); L.push([216, 3, 0], [216, -19, Math.PI]); for (let i = 0; i < 5; i++) L.push([184 - i * 31, i % 2 ? -21 : -12, Math.PI]); L.push([24, -18, Math.PI]); return L.map(([u, v, a], i) => ({ u, v, a, w: 3.7, n: i })); })();
const PIN_AT = [[0, 0], [1, -1], [1, 1], [2, -2], [2, 0], [2, 2], [3, -3], [3, -1], [3, 1], [3, 3]].map(([r, c]) => [PIN.u + r * 3.0, c * 1.42]);

function carAt(R, c, u, v, psi = 0, vx = 0) {
  const A = R.trick.A, F = R.T.free; placeCar(c, R.T, c.idx, 0); c.x = A.x - v; c.z = A.z + u; c.idx = F.idx(c.x, c.z, 0); c.psi = psi; trackUpdate(c, R.T); c.y = F.y(c.x, c.z, c.idx, 0); c.vx = vx; c.sf = c.sr = 0; c.fx = null; c.gy0 = c.y; c.airT = 0; c.land = 0; c.boosting = false; c.spool = vx > 5 ? 0.8 : 0; for (let k = 0; k < 8; k++) if (vx / (c.spec.gr[c.gear] * c.spec.vmax) > 0.95) c.gear++;
}
/* 台、バスの屋根、障害物を、種目に合わせて置き直す */
function arenaSet(R) {
  const S = R.trick, F = R.T.free, A = S.A, cp = m => new Map([...m].map(([k, v]) => [k, v.slice()])); F.sol0 = F.sol0 || cp(F.sol); F.pat0 = F.pat0 || cp(F.pat); F.sol = cp(F.sol0); F.pat = cp(F.pat0); F.ramps.length = 0; F.ev.length = 0; const y = F.y(A.x, A.z, F.idx(A.x, A.z, 0), 0); A.y = y;
  if (S.k === 'jump') { const u0 = RAMP.u + RAMP.len + BUS.GAP, u1 = u0 + BUS.N * BUS.P, w = 5.4; S.b0 = u0; S.b1 = u1; F.ramps.push({ x: A.x, z: A.z + RAMP.u, psi: 0, s: 0, c: 1, y: y - 0.05, len: RAMP.len, w: RAMP.w, h: RAMP.h, n: 0 }); for (let u = u0; u < u1; u += 12) F.patch([[A.x - w, A.z + u], [A.x + w, A.z + u], [A.x + w, A.z + Math.min(u1, u + 12)], [A.x - w, A.z + Math.min(u1, u + 12)]], y + BUS.H, false); for (let v = -w; v <= w; v += 1.8) { F.solid(A.x - v, A.z + u0 + 0.9, 1, y, 2.5); F.solid(A.x - v, A.z + RAMP.u + RAMP.len - 0.8, 0.9, y, 2.4); } for (let u = u0; u < u1; u += 2) for (const s of [-1, 1]) F.solid(A.x + s * (w - 0.8), A.z + u, 0.8, y, 2.5); }
}
const freshPins = () => PIN_AT.map(([u, v]) => ({ u, v, vu: 0, vv: 0, y: 0, vy: 0, t: 0, a: 0, down: false, gone: false, w: 0 }));
function makeTrick(R, d, seed, tg) {
  const S = (R.trick = { d, k: d.id, A: arena(R.T.free), seed, tg: tg || d.tg, rng: makeRng(seed * 13 + 7) }); R.laps = 1e6; arenaSet(R); trickReset(R); return S;
}
function trickReset(R) {
  const S = R.trick, P = R.player, k = S.k; S.rng = makeRng(S.seed * 13 + 7); for (let i = 0; i < 3; i++) S.rng(); Object.assign(S, { t: 0, end: false, val: null, best: null, try: 0, tries: [], ph: 'go', w: 0, msg: '', pt: 0, hit: 0, was: false }); R.time = 0; R.events.length = 0; R.autoP = false;
  Object.assign(P, { boost: k === 'jump' ? 1 : 0.6, done: false, hits: 0, hit: 0, wall: 0, top: 0, man: false, up: false, kick: 0, driftScore: 0, driftTotal: 0, driftBest: 0, _ds: 0, lap: 0, maxLap: 0, laps: [], wrongT: 0, stuckT: 0, brkT: 0, lastBrk: 0, driftLock: 0, revT: 0, passes: 0, draft: 0, shiftT: 0, rpm: P.spec.rl * 0.3 });
  if (k === 'drag') { carAt(R, P, 0, 5); P.man = P.spec.gr.length > 1; const o = R.cars.find(c => c !== P); if (o) { carAt(R, o, 0, -5); Object.assign(o, { kick: 0, done: false, finishT: null, shiftT: 0, top: 0, boost: 0 }); } S.shifts = []; S.gear0 = 0; }
  else if (k === 'bowl') { S.fr = []; S.pins = freshPins(); S.in = 0; bowlSet(R); }
  else if (k === 'jump') jumpSet(R);
  else if (k === 'pop') { carAt(R, P, 0, 0); S.left = POP.T; S.b = Array.from({ length: POP.N }, (_, i) => popPut(S, { on: true, id: i }, 30)); S.got = [0, 0, 0]; }
  else if (k === 'gym') { carAt(R, P, 0, 0); S.g = 0; S.pen = 0; S.cones = GATES.flatMap(g => [-1, 1].map(s => { const c = Math.cos(g.a), q = Math.sin(g.a); return { u: g.u - q * g.w * s, v: g.v + c * g.w * s, s, g: g.n, down: false, vu: 0, vv: 0, y: 0, vy: 0, t: 0, a: 0 }; })); }
  else if (k === 'ball') { carAt(R, P, 0, 0); S.b = { u: 26, v: 0, vu: 0, vv: 0, ru: 0, rv: 0 }; S.g = 0; S.miss = 0; }
}
function popPut(S, b, min = 0, near) { const r = S.rng; for (let k = 0; k < 12; k++) { b.u = lerp(min || 6, POP.U, r()); b.v = lerp(-23, 23, r()); if (near && Math.hypot(b.u - near[0], b.v - near[1]) < 60) continue; if (!S.b || S.b.every(o => o === b || !o.on || Math.hypot(o.u - b.u, o.v - b.v) > 4)) break; } const q = r(); b.c = q < 0.7 ? 0 : q < 0.87 ? 1 : 2; b.ph = r() * 9; b.y = 1.05 + r() * 0.35; b.on = true; b.t = 0; b.pv = b.v; return b; }
const bowlSet = R => { const P = R.player, S = R.trick; carAt(R, P, 0, 0, 0, 9); P.boost = 0.6; S.ph = 'go'; S.w = 0; S.lock = false; };
const jumpSet = R => { const P = R.player, S = R.trick; carAt(R, P, 0, 0, 0, 6); P.boost = 1; S.ph = 'go'; S.w = 0; S.up = false; S.far = null; };
function trickEnd(R, val, why) {
  const S = R.trick, P = R.player, d = S.d; if (S.end) return; S.end = true; S.val = val; S.why = why || ''; S.medal = val == null ? 0 : (k => (k < 0 ? 0 : 3 - k))(S.tg.findIndex(v => (d.lo ? val <= v : val >= v))); if (S.k === 'drag' && S.medal === 3 && S.win === false) S.medal = 2; P.done = true; P.finishT = R.time; R.state = 'done'; R.events.push({ t: 'finish', place: 1 });
}
/* 目標の点(u, v)へ向かう操作。自動運転と、課題の見積もりに使う */
function steerTo(R, u, v, vmax, out) {
  const P = R.player, A = R.trick.A, x = A.x - v - P.x, z = A.z + u - P.z, e = -wrapPi(Math.atan2(x, z) - (P.psi - (P.beta || 0) * 0.6)), V = carSpeed(P); out.steer = clamp(e * 2.6 - P.r * 0.05, -1, 1); const lim = Math.min(vmax, Math.abs(e) > 0.3 ? 6 + 5 / Math.abs(e) : 99); out.thr = V < lim ? 1 : 0; out.brk = V > lim + 1.5 ? clamp((V - lim) / 7, 0.2, 1) : 0; out.boost = false; out.hand = false; return e;
}
function trickAuto(R, out) {
  const S = R.trick, P = R.player, A = S.A, u = arU(A, P.z), v = arV(A, P.x), k = S.k;
  if (k === 'drag') steerTo(R, u + 60, 5, 999, out); else if (k === 'bowl') { steerTo(R, Math.max(u + 25, 150), S.aim ?? 0.9, 999, out); } else if (k === 'jump') { steerTo(R, u + 50, 0, 999, out); out.boost = u > RAMP.u - 90; }
  else if (k === 'pop') { const fs = Math.cos(P.psi), fr = -Math.sin(P.psi); let b = null, bs = 1e9; for (const q of S.b) if (q.on) { const du = q.u - u, dv = q.v - v, L = Math.hypot(du, dv), a = Math.acos(clamp((du * fs + dv * fr) / Math.max(0.1, L), -1, 1)), s = L * (1 + a * 1.6) + (a > 0.5 && L < 14 ? 60 : 0) - (q.c ? 6 : 0); if (s < bs) { bs = s; b = q; } } if (b) steerTo(R, b.u, b.v, 24, out); }
  else if (k === 'gym') { const g = GATES[S.g], n = GATES[S.g + 1]; if (!g) return; const c = Math.cos(g.a), s = Math.sin(g.a), al = (u - g.u) * c + (v - g.v) * s, sd = n ? Math.sign(-(n.u - g.u) * s + (n.v - g.v) * c) : 0, off = 1.1 * sd, t = al > -1 ? -14 : al < -13 ? -5 : 6; steerTo(R, g.u + c * t - s * off, g.v + s * t + c * off, Math.sqrt(P.spec.grip * 9.8 * (S.g > 5 && S.g < 9 ? 12 : 22) * Math.min(1, 5 / (P.spec.b?.L || 4.4))), out); }
  else if (k === 'ball') {
    const b = S.b, gu = (BALL.u[S.g] ?? 400) + 4, gv = BALL.v[S.g] ?? 0, L = Math.hypot(gu - b.u, gv - b.v) || 1, nu = (gu - b.u) / L, nv = (gv - b.v) / L, cu = u - b.u, cv = v - b.v, M = Math.hypot(cu, cv) || 1, al = -(cu * nu + cv * nv) / M, la = -cu * nv + cv * nu, bs = b.vu * nu + b.vv * nv, bp = -b.vu * nv + b.vv * nu; // al 真後ろにいるほど1、la 横のずれ、bp 玉の横流れ
    if (al > 0.84) { const o = clamp(bp * 0.4, -1.6, 1.6); steerTo(R, b.u - nu * 1.5 - nv * o, b.v - nv * 1.5 + nu * o, Math.max(9, bs + 6), out); } else { const w = al < 0.25 ? 9 * (Math.sign(la) || 1) : 0; steerTo(R, b.u - nu * (al < 0.25 ? 5 : 15) - nv * w, b.v - nv * (al < 0.25 ? 5 : 15) + nu * w, 14, out); }
  }
}
function stepTrick(R, input, dt) {
  const S = R.trick, P = R.player, T = R.T, F = T.free, A = S.A, E = R.events, C = P.ctrl; if (!S.end) S.t += dt; if (S.end) { Object.assign(C, { thr: 0, brk: 0.5, tap: 0, boost: false, hand: false, steer: 0 }); P.canRev = false; } else if (input.auto) { trickAuto(R, C); C.tap = 0; P.canRev = false; } else { Object.assign(C, { thr: input.thr, brk: input.brk, boost: input.boost, hand: input.hand, tap: input.brk, steer: input.steer }); P.canRev = true; }
  P.boost = Math.min(1, P.boost + dt * 0.03); const u0 = arU(A, P.z), v0 = arV(A, P.x);
  if (S.k === 'drag') dragCtrl(R, input, dt); else if (S.k === 'bowl') { if (u0 > PIN.foul || S.ph === 'wait') { C.steer = 0; C.tap = 0; C.hand = false; if (!S.lock) { S.lock = true; P.drift = 0; E.push({ t: 'trk', k: 'lock' }); } } if (u0 > PIN.u + 26) { C.thr = 0; C.brk = 0.8; C.boost = false; } }
  else if (S.k === 'jump' && (S.up || S.ph === 'wait')) { if (!P.air) { C.thr = 0; C.brk = 0.7; C.boost = false; } C.steer *= 0.3; C.tap = 0; }
  stepCar(P, T, C, dt); P.top = Math.max(P.top, P.vx); const land = F.ev.splice(0); for (const e of land) if (e.t === 'edge') E.push(e);
  if (S.k === 'drag') { const o = R.cars.find(c => c !== P); if (o) { stepCar(o, T, o.ctrl, dt); carsCollide(P, o); } } if (S.end) return pinsMove(S, dt);
  const u = arU(A, P.z), v = arV(A, P.x); trickStep[S.k](R, dt, u, v, u0, v0); if (P.hit > 0.9 && !P._h) { P.hits++; P._h = true; E.push({ t: 'bump', v: 6 }); } if (P.hit < 0.3) P._h = false;
}
// ── ゼロヨン:変速の合図は、エンジンの回り具合で見る
const DRAG = { L: 400, A: 0.885, B: 0.985 };
function dragCtrl(R, input, dt) {
  const S = R.trick, P = R.player, o = R.cars.find(c => c !== P), C = P.ctrl; S.r = Math.abs(P.vx) / (P.spec.gr[P.gear] * P.spec.vmax);
  if (P.man) { C.boost = false; const pr = input.auto ? S.r > (S.shifts.length % 3 === 1 ? 0.86 : 0.93) : input.boost; if (pr && !S.was && P.gear < P.spec.gr.length - 1 && P.shiftT <= 0 && P.vx > 3 && S.t > 0.35) { const q = S.r >= DRAG.A && S.r <= DRAG.B ? 2 : S.r > 0.8 && S.r < 1.02 ? 1 : 0; P.up = true; if (q) P.kick = q === 2 ? 0.75 : 0.3; S.shifts.push(q); R.events.push({ t: 'trk', k: 'shift', q, late: S.r > DRAG.B }); } S.was = !!pr && !input.auto; } if (!input.auto) C.steer = clamp(C.steer * 0.5 + clamp((5 - arV(S.A, P.x)) * 0.05 + wrapPi(P.psi) * 1.2, -0.35, 0.35), -1, 1);
  if (o) { const D = S.dr || { re: 0.24, q: 0.5 }; Object.assign(o.ctrl, { thr: S.t > D.re ? 1 : 0, brk: 0, boost: false, hand: false, tap: 0, steer: clamp((-5 - arV(S.A, o.x)) * 0.05 + wrapPi(o.psi) * 1.2, -0.4, 0.4) }); if (o.gear !== S.og) { if (o.gear > (S.og ?? 0) && S.rng() < D.q) o.kick = 0.75; S.og = o.gear; } if (S.end && o.done) { o.ctrl.thr = 0; o.ctrl.brk = 0.5; } if (!o.done && arU(S.A, o.z) >= DRAG.L) { o.done = true; o.finishT = S.t; } }
}
const trickStep = {
  drag(R, dt, u) { const S = R.trick; if (u >= DRAG.L) { const o = R.cars.find(c => c !== R.player); S.win = o ? !o.done : null; trickEnd(R, S.t, S.win === false ? '相手が先に着きました' : ''); } else if (S.t > 60) trickEnd(R, null, '時間切れです'); },
  bowl(R, dt, u, v) {
    const S = R.trick, P = R.player, E = R.events; if (S.ph === 'go') {
      const pts = clPts(P.spec.b?.cl || CL0), r = (P.spec.b?.cl || CL0)[1], c = Math.cos(P.psi), s = -Math.sin(P.psi); if (u > PIN.u - 12) for (const p of S.pins) if (!p.gone) for (const q of pts) { const du = p.u - (u + c * q), dv = p.v - (v + s * q), L = Math.hypot(du, dv), M = r + PIN.R; if (L >= M || L < 1e-3 || p.y > 2.2 + (P.spec.b?.H || 1.4) * 0.2) continue; const nu = du / L, nv = dv / L, cu = c * P.vx, cv = s * P.vx, rel = (cu - p.vu) * nu + (cv - p.vv) * nv; p.u += nu * (M - L); p.v += nv * (M - L); if (rel <= 0.3) continue; p.vu += nu * rel * 1.18 + cu * 0.06; p.vv += nv * rel * 1.18 + (S.rng() - 0.5) * rel * 0.34; p.vy = Math.max(p.vy, Math.min(5, rel * 0.09)); p.tw = (S.rng() - 0.5) * 7; if (!p.down) { p.down = true; p.a = Math.atan2(p.vv, p.vu); S.hit++; E.push({ t: 'trk', k: 'pin', v: rel }); } P.vx *= 1 - Math.min(0.06, 0.05 / P.spec.mass); }
      S.w = u > PIN.u + 4 || S.pins.some(p => p.down && !p.gone) || carSpeed(P) < 0.5 && S.t > 6 && u > 20 ? S.w + dt : 0; if (Math.abs(v) > 34 || S.w > 3.6) { S.ph = 'wait'; S.w = 0; bowlTally(R); }
    } else if ((S.w += dt) > 1.5) { if (S.fin) return trickEnd(R, S.sum); if (S.clear) S.pins = freshPins(); else S.pins.forEach(p => p.down && (p.gone = true)); bowlSet(R); E.push({ t: 'trk', k: 'set' }); }
    pinsMove(S, dt);
  },
  jump(R, dt, u, v) {
    const S = R.trick, P = R.player, E = R.events; if (S.ph === 'go') {
      if (!S.up && P.air && u > RAMP.u + RAMP.len - 3 && P.y > S.A.y + 2) { S.up = true; S.u0 = RAMP.u + RAMP.len; S.vj = P.vx; E.push({ t: 'trk', k: 'fly' }); }
      if (S.up) { S.d1 = Math.max(0, u - S.u0); S.n = clamp(Math.floor((u - S.b0 + 0.6) / BUS.P), 0, BUS.N); }
      if (S.up && !P.air) { const far = S.d1; S.tries.push(far); S.best = Math.max(S.best || 0, far); S.nb = Math.max(S.nb || 0, S.n); S.ph = 'wait'; S.w = 0; E.push({ t: 'trk', k: 'land', v: far, n: S.n, rec: S.best === far && S.tries.length > 1, roof: P.y > S.A.y + 2 }); }
      else if (!S.up && (u > RAMP.u + RAMP.len + 4 || Math.abs(v) > 60 || S.stop > 2.5)) { S.tries.push(0); S.ph = 'wait'; S.w = 0; S.best = S.best || 0; E.push({ t: 'trk', k: 'land', v: 0, n: 0 }); } S.stop = carSpeed(P) < 1 ? (S.stop || 0) + dt : 0;
    } else if ((S.w += dt) > 2.4) { S.stop = 0; if (S.tries.length >= 3) return trickEnd(R, S.best > 1 ? S.best : null, S.best > 1 ? '' : '台から飛び出せませんでした'); jumpSet(R); E.push({ t: 'trk', k: 'set' }); }
  },
  pop(R, dt, u, v) {
    const S = R.trick, P = R.player, E = R.events, B = P.spec.b, hl = (B?.L || 4.4) / 2 - 0.4, r = (B?.W || 1.8) / 2 + 0.75, c = Math.cos(P.psi), s = -Math.sin(P.psi); S.left -= dt;
    for (const b of S.b) { if (!b.on) { if ((b.t -= dt) <= 0) popPut(S, b, 0, [u, v]); continue; } if (b.c === 1) { b.ph += dt; b.v = clamp(b.pv + Math.sin(b.ph * 0.9) * 5, -25, 25); } const du = b.u - u, dv = b.v - v; if (du * du + dv * dv > 80) continue; const a = clamp(du * c + dv * s, -hl, hl); if (Math.hypot(du - c * a, dv - s * a) < r && P.y < S.A.y + 3) { b.on = false; b.t = 4; S.got[b.c]++; const w = b.c === 1 ? 3 : 1; S.pt += b.c === 2 ? 1 : w; if (b.c === 2) S.left += 2; E.push({ t: 'trk', k: 'pop', c: b.c, u: b.u, v: b.v, y: b.y }); } }
    if (S.left <= 0) { S.left = 0; trickEnd(R, S.pt); }
  },
  gym(R, dt, u, v, u0, v0) {
    const S = R.trick, P = R.player, E = R.events, g = GATES[S.g], c = Math.cos(g.a), s = Math.sin(g.a), at = (a, b) => [(a - g.u) * c + (b - g.v) * s, -(a - g.u) * s + (b - g.v) * c], p = at(u0, v0), q = at(u, v); if (p[0] <= 0 && q[0] > 0 && Math.abs(q[1]) < g.w + 0.6) { S.g++; E.push({ t: 'trk', k: 'gate', n: S.g, all: GATES.length }); if (S.g >= GATES.length) return trickEnd(R, S.t + S.pen); }
    const B = P.spec.b?.cl || CL0, cc = Math.cos(P.psi), cs = -Math.sin(P.psi); for (const o of S.cones) { if (o.down) continue; for (const l of clPts(B)) if (Math.hypot(o.u - u - cc * l, o.v - v - cs * l) < B[1] + 0.2) { o.down = true; const V = P.vx; o.vu = cc * V * 0.9; o.vv = cs * V * 0.9 + (o.v - v) * 2; o.vy = 2 + Math.abs(V) * 0.12; o.a = Math.atan2(o.vv, o.vu); S.pen += 1; E.push({ t: 'trk', k: 'cone' }); break; } } for (const o of S.cones) if (o.down) tumble(o, dt, 0.3); if (S.t > 150) trickEnd(R, null, '時間切れです');
  },
  ball(R, dt, u, v) {
    const S = R.trick, P = R.player, E = R.events, b = S.b, B = P.spec.b?.cl || CL0, c = Math.cos(P.psi), s = -Math.sin(P.psi), pu = b.u, gu = BALL.u[S.g], gv = BALL.v[S.g], gw = BALL.wide[S.g] / 2;
    for (const l of clPts(B)) { const du = b.u - u - c * l, dv = b.v - v - s * l, L = Math.hypot(du, dv), M = B[1] + BALL.r * 0.94; if (L >= M || L < 1e-3) continue; const nu = du / L, nv = dv / L, cu = c * P.vx - s * -P.vy * 0, cv = s * P.vx, rel = (cu - b.vu) * nu + (cv - b.vv) * nv; b.u += nu * (M - L); b.v += nv * (M - L); if (rel > 0) { const m = Math.min(0.92, P.spec.mass / (P.spec.mass + 0.35)); b.vu += nu * rel * 1.35 * m; b.vv += nv * rel * 1.35 * m; P.vx -= rel * (c * nu + s * nv) * 0.22; if (rel > 2) E.push({ t: 'trk', k: 'push', v: rel }); } }
    const V = Math.hypot(b.vu, b.vv), f = Math.max(0, V - (1.2 + V * 0.3) * dt) / (V || 1); b.vu *= f; b.vv *= f; b.u += b.vu * dt; b.v += b.vv * dt; b.ru += b.vu * dt / BALL.r; b.rv += b.vv * dt / BALL.r; if (Math.abs(b.v) > 23) { b.v = 23 * Math.sign(b.v); b.vv *= -0.5; } if (b.u < 4) { b.u = 4; b.vu = Math.abs(b.vu) * 0.5; }
    if (pu < gu && b.u >= gu) { if (Math.abs(b.v - gv) < gw - BALL.r * 0.3) { S.g++; E.push({ t: 'trk', k: 'goal', n: S.g, all: 3 }); if (S.g >= 3) return trickEnd(R, S.t); } else { S.miss++; Object.assign(b, { u: gu - 34, v: (S.g ? BALL.v[S.g - 1] : 0), vu: 0, vv: 0 }); carAt(R, P, gu - 58, b.v); E.push({ t: 'trk', k: 'miss' }); } } if (S.t > 180) trickEnd(R, null, '時間切れです');
  },
};
function bowlTally(R) {
  const S = R.trick, dn = S.pins.filter(p => p.down).length, got = dn - S.in, first = S.try === 0; if (first) { S.fr.push([got]); if (got === 10) { S.clear = true; R.events.push({ t: 'trk', k: 'strike' }); } else { S.clear = false; S.in = dn; S.try = 1; R.events.push({ t: 'trk', k: 'pins', n: got }); } } else { S.fr[S.fr.length - 1].push(got); S.clear = true; R.events.push({ t: 'trk', k: dn === 10 ? 'spare' : 'pins', n: got }); }
  if (S.clear) { S.in = 0; S.try = 0; } S.sum = S.fr.reduce((a, f) => a + frameP(f), 0); S.fin = S.clear && S.fr.length >= 3;
}
const frameP = f => (f[0] === 10 ? 20 : f[0] + (f[1] || 0) === 10 ? 15 : f[0] + (f[1] || 0));
/* 倒れながら転がるもの(ピン、パイロン) */
function tumble(o, dt, h) { o.u += o.vu * dt; o.v += o.vv * dt; o.y += o.vy * dt; o.vy -= 14 * dt; if (o.y <= 0) { o.y = 0; o.vy = o.vy < -2 ? -o.vy * 0.35 : 0; } const V = Math.hypot(o.vu, o.vv), f = Math.max(0, V - (o.y > 0 ? 0.5 : 9) * dt) / (V || 1); o.vu *= f; o.vv *= f; o.t = Math.min(Math.PI / 2, o.t + (1.6 + V * 0.4) * dt); o.w = (o.w || 0) + V * dt * h; if (o.tw) { o.a += o.tw * dt; o.tw *= 1 - dt * 1.2; } }
function pinsMove(S, dt) {
  const L = S.pins; if (!L) return; for (const p of L) if (p.down && !p.gone) tumble(p, dt, 0.5);
  for (let i = 0; i < L.length; i++) { const a = L[i]; if (!a.down || a.gone) continue; const V = Math.hypot(a.vu, a.vv); if (V < 0.6 || a.y > 2.6) continue; const c = Math.cos(a.a), s = Math.sin(a.a), reach = Math.sin(a.t) * PIN.H; for (const b of L) { if (b === a || b.gone) continue; let hit = null; for (const k of [0, 0.5, 0.95]) { const du = b.u - a.u - c * reach * k, dv = b.v - a.v - s * reach * k, D = Math.hypot(du, dv); if (D < PIN.R * 2.1 && D > 1e-3) { hit = [du / D, dv / D, PIN.R * 2.1 - D]; break; } } if (!hit) continue; const rel = (a.vu - b.vu) * hit[0] + (a.vv - b.vv) * hit[1]; if (rel <= 0) continue; const j = rel * 0.8; a.vu -= hit[0] * j; a.vv -= hit[1] * j; b.vu += hit[0] * j; b.vv += hit[1] * j; if (!b.down && j > 0.9) { b.down = true; b.a = Math.atan2(b.vv, b.vu); b.vy = Math.min(4, j * 0.1); b.tw = (S.rng() - 0.5) * 6; S.hit++; } else if (!b.down) b.vu = b.vv = 0; } }
}
/* その車で自動運転した結果。課題の目標は、これを基準に決める */
function trickTargets(T, spec, d, seed = 3) {
  if (!d.sim) return d.tg.slice(); const R = makeRace({ T, mode: 'trick', laps: 1, playerSpec: spec, rivals: [], assist: { steer: 0, brake: 0 }, seed: 1 }); makeTrick(R, d, seed, [0, 0, 0]); R.state = 'run'; let n = 0; const I = { auto: true }; while (!R.trick.end && n++ < 120 * 170) { stepTrick(R, I, DT); R.events.length = 0; }
  const v = R.trick.val == null ? null : R.trick.val - (R.trick.pen || 0); return v == null ? (d.lo ? [40, 60, 90] : [60, 40, 20]) : d.sim.map(k => (d.u === '点' || d.u === 'm' ? Math.round(v * k) : v * k));
}
/* ゼロヨンの相手。同じくらいのクラスから選び、400mの見込みがそろうように力を合わせる */
function dragRival(T, spec, r) { const k = classIdx(carById(spec.id)), L = CARS_N.filter(c => c.id !== spec.id && c.gears > 1 && Math.abs(classIdx(c) - k) <= 1), c = L[r() * L.length | 0], sp = carSpec(c), t = launchEst(T, spec, DRAG.L); let a = 0.4, b = 2.4, m = 1; for (let i = 0; i < 12; i++) { m = Math.sqrt(a * b); if (launchEst(T, scaleSpec(sp, m), DRAG.L) > t) a = m; else b = m; } return { spec: scaleSpec(sp, m), color: c.color }; }
