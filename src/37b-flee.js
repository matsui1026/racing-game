// ───────── 逃げ切り:巡回車の追跡を、2分間かわし続ける(描画に依存しない) ─────────
/* JOIN 応援が加わる時刻(秒) / NEAR この距離に入られると、囲まれ具合がたまる / GAP 検問どうしの間隔(m) */
const FLEE = { T: 120, JOIN: [0, 20, 48, 82], NEAR: 8, CALM: 17, GAP: 430, MEDAL: [120, 75, 40], PIECE: 1.7 };
const fleeMedal = t => (k => (k < 0 ? 0 : 3 - k))(FLEE.MEDAL.findIndex(v => t >= v - 0.01));
const fleeSpec = (T, me) => { const c = carSpec(carById('miharu')), b = balanceTo(T, c, lapEst(T, me)); return { ...b, power: b.power * 1.2, vmax: b.vmax * 1.12, grip: b.grip * 1.05 }; };
function makeFlee(R, seed) {
  R.laps = 1e6; const F = (R.flee = { t: 0, heat: 0, n: 0, end: null, rng: makeRng(seed * 17 + 3), bl: [], next: 260, dist: 0, broke: 0, hits: 0 }); for (let i = 0; i < 3; i++) F.rng(); placeCar(R.player, R.T, mod(R.T.N - Math.round(8 / R.T.ds), R.T.N), 0); R.player.lap = -1; trackUpdate(R.player, R.T); R.cars.forEach(c => { if (c !== R.player) { c.gone = true; c.lap = -1; c.free = 0; } });
}
function fleeSpawn(R, c, back) {
  const T = R.T, P = R.player, pr = P.prog - back, i = mod(Math.round(pr / T.ds), T.N); placeCar(c, T, i, clamp((R.flee.n % 2 ? 1 : -1) * 1.6, -T.hw + 1.4, T.hw - 1.4)); c.lap = Math.floor(pr / T.len); trackUpdate(c, T); c.lap = Math.round((pr - c.idx * T.ds) / T.len); trackUpdate(c, T); c.vx = Math.max(12, P.vx * 1.02); for (let k = 0; k < 8; k++) if (c.vx / (c.spec.gr[c.gear] * c.spec.vmax) > 0.95) c.gear++; c.gone = false; c.free = 1; c.jam = 0; c.boost = 0; c.spool = 0.8;
}
/* 検問:柵を横に並べ、一か所だけ空けておく */
function fleeBlock(R) {
  const F = R.flee, T = R.T, r = F.rng; let i = mod(Math.round(F.next / T.ds), T.N), b = i, bv = 1e9; for (let o = 0; o < 34; o += 2) { const j = mod(i + o, T.N), v = Math.abs(T.k[j]) + Math.abs(T.k[mod(j - 20, T.N)]) * 0.6 + (T.tunnel[j] ? 1 : 0); if (v < bv) { bv = v; b = j; } } const pr = F.next + mod(b - i, T.N) * T.ds, w = T.hw, gap = Math.min(5.2, w * 0.95), side = [-1, 0, 1][r() * 3 | 0], c = side * (w - gap / 2), P = []; for (let d = -w + FLEE.PIECE / 2; d <= w - FLEE.PIECE / 2 + 0.01; d += FLEE.PIECE + 0.12) if (Math.abs(d - c) > gap / 2 + FLEE.PIECE * 0.32) P.push({ d, down: false, u: 0, v: 0, vu: 0, vv: 0, y: 0, vy: 0, t: 0, a: 0, w: 0 });
  F.bl.push({ i: b, pr, c, side, P, done: false, said: false }); if (F.bl.length > 3) F.bl.shift(); F.next = pr + FLEE.GAP * (0.85 + r() * 0.5) * (F.t > 60 ? 0.8 : 1);
}
function fleeAI(R, c, dt) {
  const T = R.T, P = R.player, F = R.flee, g = P.prog - c.prog, C = c.ctrl; c.ai.skill = clamp(0.89 + (F.sk || 0) + F.t * 0.0021 + (g > 40 ? Math.min(0.2, (g - 40) * 0.004) : 0), 0.85, 1.2); c.ai.band = 1; aiControl(c, c.ai, T, c.prof, R, dt, C); C.tap = 0; C.boost = false;
  const V = carSpeed(c), slot = c.slot ? (c.slot % 2 ? 1 : -1) * 2.2 : 0; if (g > -3 && g < 26) { const near = g < 7, want = clamp(P.d + (near && F.t > 12 ? 0 : slot), -T.hw + 1, T.hw - 1); C.steer = pursuit(c, T, want, 6 + V * 0.36); const vt = P.vx + clamp((g - 3) * 0.6, -3, 7), lim = c.prof[(c.idx + Math.round(V * 0.1 / T.ds)) % T.N] * 1.04; const e = Math.min(vt, lim) - V; C.thr = e > 0.2 ? 1 : 0; C.brk = e < -1.2 ? clamp(-e / 6, 0.1, 1) : 0; } else if (g <= -3) { C.thr = 0; C.brk = V > P.vx * 0.7 ? 0.6 : 0; }
  for (const b of F.bl) { const m = b.pr - c.prog; if (m > 0 && m < 45 && b.P.some(p => !p.down)) C.steer = pursuit(c, T, b.c, 6 + V * 0.36); }
}
function stepFlee(R, input, dt) {
  const T = R.T, P = R.player, F = R.flee, E = R.events, end = (k, place) => { F.end = k; P.done = true; P.finishT = R.time; if (P._ds > 60) driftEnd(R, P); if (R.style) styleEnd(R); R.state = 'done'; E.push({ t: 'finish', place }); };
  if (P.done) { P.ai = P.ai || makeDriver(0.6, () => 0.5); aiControl(P, P.ai, T, P.prof, R, dt, P.ctrl); P.ctrl.tap = 0; P.ctrl.boost = false; if (F.end === 'caught') { P.ctrl.thr = 0; P.ctrl.brk = 0.8; } } else if (input.auto) { P.ai = P.ai || makeDriver(input.sk || 0.95, () => 0.5); aiControl(P, P.ai, T, P.prof, R, dt, P.ctrl); P.ctrl.tap = 0; for (const b of F.bl) { const m = b.pr - P.prog; if (m > 0 && m < 60) P.ctrl.steer = pursuit(P, T, b.c, 6 + P.vx * 0.36); } } else playerCtrl(R, P, input);
  const l0 = P.lap; stepCar(P, T, P.ctrl, dt); P.lapT += dt; P.top = Math.max(P.top, P.vx); if (P.lap > l0) P.maxLap = Math.max(P.maxLap, P.lap); let near = 1e9, cnt = 0;
  for (const c of R.cars) { if (c === P || c.gone) continue; c.free = Math.max(0, (c.free || 0) - dt); if (P.done) { aiControl(c, c.ai, T, c.prof, R, dt, c.ctrl); c.ctrl.thr = 0; c.ctrl.brk = F.end === 'caught' ? 0.8 : 0.35; c.ctrl.boost = false; c.ctrl.tap = 0; } else fleeAI(R, c, dt); stepCar(c, T, c.ctrl, dt); const d = Math.hypot(c.x - P.x, c.z - P.z); near = Math.min(near, d); if (d < FLEE.NEAR) cnt++; c.jam = carSpeed(c) < 4 ? (c.jam || 0) + dt : 0; if (!P.done && (P.prog - c.prog > 230 || P.prog - c.prog < -60 || c.jam > 1.6)) fleeSpawn(R, c, 75); }
  for (let i = 0; i < R.cars.length; i++) for (let j = i + 1; j < R.cars.length; j++) { const a = R.cars[i], b = R.cars[j]; if (a.gone || b.gone || a.free > 0 || b.free > 0) continue; const h = carsCollide(a, b); if (h > 1.2 && (a === P || b === P)) { E.push({ t: 'bump', v: h }); P.hit = Math.max(P.hit, Math.min(0.7, h / 12)); if (!P.done && F.cool <= 0) { F.heat += 0.03; F.cool = 0.5; } } }
  for (const b of F.bl) for (const p of b.P) if (p.down) tumble(p, dt, 0.3); if (P.done) return; playerAfter(R, P, input, dt); if (R.style) stepStyle(R, dt); F.cool = Math.max(0, (F.cool || 0) - dt); if (P.prog < 0 && F.t === 0) return;
  F.t += dt; F.dist = Math.max(F.dist, P.prog); while (F.n < 4 && F.t >= FLEE.JOIN[F.n]) { const c = R.cars.filter(o => o !== P)[F.n]; if (!c) break; F.n++; fleeSpawn(R, c, F.n === 1 ? 42 : 62); E.push({ t: 'flee', k: 'join', n: F.n }); }
  // 囲まれ具合
  const slow = carSpeed(P) < 8 && F.t > 5; F.near = near; F.heat += dt * (cnt ? 0.06 + 0.048 * cnt : near > FLEE.CALM ? -0.075 : -0.01) + (slow && near < 25 ? dt * 0.3 : 0); F.heat = clamp(F.heat, 0, 1);
  // 検問
  while (F.next < P.prog + 330) fleeBlock(R); for (const b of F.bl) { const m = b.pr - P.prog; if (!b.said && m < 40 + P.vx * 3.2) { b.said = true; E.push({ t: 'flee', k: 'block', s: b.side }); } for (const c of R.cars) { if (c.gone) continue; const q = b.pr - c.prog, B = c.spec.b?.cl || CL0; if (Math.abs(q) > B[0] + B[1] + 1) continue; for (const p of b.P) { if (p.down || Math.abs(q) > B[0] + B[1] || Math.abs(p.d - c.d) > B[1] + FLEE.PIECE / 2 - 0.1) continue; p.down = true; const a = c.psi - T.psi[b.i]; p.vu = c.vx * Math.cos(a) * 0.8; p.vv = (p.d - c.d) * 3 - c.vx * Math.sin(a) * 0.8; p.vy = 2.5 + c.vx * 0.09; p.a = Math.atan2(p.vv, p.vu); c.vx *= c === P ? 0.86 : 0.7; if (c === P) { P.hit = Math.max(P.hit, 0.5); b.hit = true; if (F.bc !== b) { F.bc = b; P.hits++; F.hits++; F.heat = Math.min(1, F.heat + 0.05); } E.push({ t: 'flee', k: 'crash' }); } } }
    if (!b.done && m < -3) { b.done = true; if (!b.hit) { F.broke++; F.heat = Math.max(0, F.heat - 0.12); P.boost = Math.min(1, P.boost + 0.18); E.push({ t: 'flee', k: 'through' }); } } }
  if (F.heat >= 1) return end('caught', 2); if (F.t >= FLEE.T) { F.t = FLEE.T; end('away', 1); }
}
const fleeEvent = (track, rev, cond) => ({ id: 'flee', free: true, mode: 'flee', track, rev, cond, laps: 1, n: 0, up: 0, sk: 0.93, reward: 0, lv: 2 });
