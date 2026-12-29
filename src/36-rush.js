// ───────── どこまでも:車の流れを縫い、関門を通るたびに時間を継ぎ足して走る(描画に依存しない) ─────────
const RUSH = { T0: 26, L: 520, NEAR: 0.5, HIT: 1.5, MEDAL: [16, 10, 5], ONEWAY: ['sakura', 'oval', 'wangan', 'kuko', 'koen', 'tsuki'] };
const rushLanes = T => (RUSH.ONEWAY.includes(T.def.theme) ? [[-0.56, 1], [0, 1], [0.56, 1]] : [[-0.5, 1], [0.5, -1]]); // [横位置, 向き]。日本の道なので左側通行
/* 時間の足しは、だんだん渋くなる。後半は、すれすれで稼がないと届かない */
const rushGain = k => Math.max(0.72, 1.24 - 0.03 * k);
function makeRush(R, seed) {
  const T = R.T, P = R.player, c = lapCum(T, P.spec), n = Math.max(3, Math.round(T.len / RUSH.L)); R.laps = 1e6;
  R.rush = { t: RUSH.T0, k: 0, n, L: T.len / n, cum: c, rng: makeRng(seed), dist: 0, p0: null, lanes: rushLanes(T), two: !RUSH.ONEWAY.includes(T.def.theme), near: 0, best: 0, over: false, add: 0 };
  R.cars.forEach(o => { if (o !== P) { o.tr = { tp: -1e9, v: 12, lane: 0, dir: 1, w: 0 }; o.gone = true; } }); R.cars.filter(o => o !== P).forEach((o, i) => rushSpawn(R, o, 150 + i * 55));
}
function rushSpawn(R, o, ahead) {
  const U = R.rush, P = R.player, r = U.rng, t = o.tr; for (let k = 0; k < 8; k++) {
    const q = U.lanes[r() * U.lanes.length | 0], tp = P.prog + (ahead ?? (q[1] < 0 ? 300 + r() * 170 : 210 + r() * 190)) + k * 14; if (R.cars.some(c => c !== P && c !== o && !c.gone && c.tr && Math.abs(c.tr.tp - tp) < (c.tr.lane === q[0] ? 34 : 13))) continue;
    t.tp = tp; t.lane = q[0]; t.dir = q[1]; t.j = (r() - 0.5) * 0.5; t.w = U.k > 5 && !U.two && r() < 0.35 ? 1 : 0; t.ph = r() * 9; t.v = (10.5 + r() * 5) * (1 + Math.min(0.3, U.k * 0.012)) * (U.two ? 1 : 1.35); o.free = 0; o.gone = false; return;
  }
  o.gone = true;
}
/* 流れの車は、道に沿って一定の速さで進む。力の計算はしない */
function trafficPose(R, o, dt) {
  const T = R.T, t = o.tr; t.ph += dt; const u = t.tp / T.ds, i0 = Math.floor(u), f = u - i0, i = mod(i0, T.N), j = (i + 1) % T.N, off = (t.lane + (t.w ? Math.sin(t.ph * 0.7) * 0.28 : 0)) * T.hw + t.j, lx = lerp(T.nx[i], T.nx[j], f), lz = lerp(T.nz[i], T.nz[j], f);
  o.idx = i; o.d = off; o.x = lerp(T.x[i], T.x[j], f) + lx * off; o.z = lerp(T.z[i], T.z[j], f) + lz * off; o.y = lerp(T.y[i], T.y[j], f) + lerp(T.bank[i], T.bank[j], f) * off; o.psi = wrapPi(T.psi[i] + wrapPi(T.psi[j] - T.psi[i]) * f + (t.dir < 0 ? Math.PI : 0));
  o.prog = t.tp; o.lap = Math.floor(t.tp / T.len); o.vx = t.v; o.vy = o.r = o.beta = 0; o.st = clamp(T.k[i] * 9 * t.dir, -0.5, 0.5); o.wheelA += t.v * dt / 0.33; o.rpm = o.spec.rl * 0.42; o.brk = 0; o.thr = 0.4; o.ay = t.v * t.v * T.k[i] * t.dir; o.roll = damp(o.roll, clamp(o.ay / G, -1, 1) * 0.04, 6, dt); o.draft = 0;
}
function rushTraffic(R, dt) {
  const T = R.T, U = R.rush, P = R.player; for (const o of R.cars) {
    if (o === P) continue; const t = o.tr, d = t.tp - P.prog; if (o.gone || d < -45 || d > 540) { rushSpawn(R, o); if (o.gone) continue; } o.free = Math.max(0, (o.free || 0) - dt);
    for (const c of R.cars) if (c !== o && c !== P && !c.gone && c.tr.dir === t.dir && Math.abs(c.tr.lane - t.lane) < 0.2 && (c.tr.tp - t.tp) * t.dir > 0 && (c.tr.tp - t.tp) * t.dir < 16) t.v = Math.min(t.v, c.tr.v);
    t.tp += t.v * t.dir * dt; trafficPose(R, o, dt);
  }
}
function stepRush(R, input, dt) {
  const T = R.T, P = R.player, U = R.rush, E = R.events; { let dr = 0; for (const o of R.cars) if (o !== P && !o.gone && o.tr.dir > 0) { const g = o.prog - P.prog; if (g > 3.5 && g < 26 && Math.abs(o.d - P.d) < 1.7) dr = Math.max(dr, 1 - (g - 3.5) / 26); } P.draft = damp(P.draft, carSpeed(P) > 22 ? dr : 0, 4, dt); }
  if (P.done) { P.ai = P.ai || makeDriver(0.6, () => 0.5); aiControl(P, P.ai, T, P.prof, R, dt, P.ctrl); P.ctrl.thr = 0; P.ctrl.brk = 0.35; P.ctrl.tap = 0; } else if (input.auto) { P.ai = P.ai || makeDriver(input.sk || 0.9, () => 0.5); P.ai.lane = U.two ? -T.hw * 0.42 : undefined; aiControl(P, P.ai, T, P.prof, R, dt, P.ctrl); P.ctrl.tap = 0; } else playerCtrl(R, P, input);
  const l0 = P.lap; stepCar(P, T, P.ctrl, dt); P.lapT += dt; P.top = Math.max(P.top, P.vx); if (P.lap > l0) { P.lapT = 0; P.maxLap = Math.max(P.maxLap, P.lap); } rushTraffic(R, dt); if (P.done) return; playerAfter(R, P, input, dt);
  for (const o of R.cars) if (o !== P && !o.gone && !(o.free > 0)) { const k = [o.x, o.z, o.psi, o.vx, o.vy], h = carsCollide(P, o);[o.x, o.z, o.psi, o.vx, o.vy] = k; if (h > 1.2) { o.free = 1.6; if (h > 3) { P.hits++; U.t -= RUSH.HIT; E.push({ t: 'rushhit', v: RUSH.HIT }); } E.push({ t: 'bump', v: h }); P.hit = Math.max(P.hit, Math.min(0.9, h / 9)); } } // 流れの車は止まらない。はね返るのは自分だけ
  const n0 = R.style ? R.style.cnt.near || 0 : 0; if (R.style) stepStyle(R, dt); const nn = (R.style?.cnt.near || 0) - n0; if (nn > 0) { U.t += RUSH.NEAR * nn; U.near += nn; U.add += RUSH.NEAR * nn; }
  if (P.prog >= 0) { U.dist = Math.max(U.dist, P.prog); U.t -= dt; while (P.prog >= (U.k + 1) * U.L) { U.k++; const a = Math.floor(mod(U.k, U.n) * U.L / T.ds), b = Math.min(T.N, Math.floor(a + U.L / T.ds)), est = U.cum[b] - U.cum[a], g = est * rushGain(U.k); U.t += g; E.push({ t: 'gate', k: U.k, v: g }); } }
  if (U.t <= 0) { U.t = 0; P.done = true; P.finishT = R.time; P.best = U.dist; if (P._ds > 60) driftEnd(R, P); if (R.style) styleEnd(R); R.state = 'done'; E.push({ t: 'finish', place: 1 }); }
}
const rushMedal = n => { const k = RUSH.MEDAL.findIndex(v => n >= v); return k < 0 ? 0 : 3 - k; };
