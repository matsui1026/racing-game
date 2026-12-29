// ───────── レース進行(描画に依存しない) ─────────
const RIVALS = ['佐伯', '楠木', '三上', '御子柴', '早乙女', '鬼塚', '黒瀬', '天野', '白鳥', '榊', '真壁', '篠宮'];
const DT = 1 / 120;

/* cfg:{track, reverse, laps, mode:'race'|'duel'|'elim'|'time'|'drift', playerSpec, rivals:[{spec,skill,name}], assist:{steer,brake}, gridPos, catchup} */
function makeRace(cfg) {
  const T = cfg.T, rng = makeRng(cfg.seed || 7);
  const player = makeCar(cfg.playerSpec);
  player.isPlayer = true; player.canRev = true; player.name = 'あなた';
  const others = (cfg.rivals || []).map(r => { const c = makeCar(r.spec); c.name = r.name; c.ai = makeDriver(r.skill, rng); c.ai.boostOK = r.boost !== false; c.color = r.color; c.look = r.look; c.boss = r.boss; c.slot = r.slot; c.net = !!r.net; c.human = !!r.human; return c; });
  const grid = others.slice(); grid.splice(clamp(cfg.gridPos ?? others.length, 0, others.length), 0, player);
  const profs = new Map();
  for (const c of grid) { const k = c.spec.id + c.spec.grip.toFixed(3) + c.spec.vmax.toFixed(1) + c.spec.brake.toFixed(2); if (!profs.has(k)) profs.set(k, speedProfile(T, c.spec)); c.prof = profs.get(k); }
  if (cfg.back) { others.forEach((c, i) => (c.hb = cfg.back[i + 1])); player.hb = cfg.back[0]; grid.sort((a, b) => a.hb - b.hb); } // ハンデ戦:遅い車ほど前
  grid.forEach((c, n) => {
    const back = cfg.mode === 'time' || cfg.mode === 'drift' || cfg.mode === 'rally' || cfg.mode === 'rush' ? 60 : 7 + n * 7.5 + (c.hb || 0);
    placeCar(c, T, mod(T.N - Math.round(back / T.ds), T.N), others.length ? (n % 2 ? 1 : -1) * Math.min(2.3, T.hw * 0.42) : 0);
    c.lap = -1; trackUpdate(c, T); c.lapT = 0; c.laps = []; c.best = null; c.done = false; c.out = false; c.ctrl = { steer: 0, thr: 0, brk: 0, boost: false, hand: false }; c.maxLap = 0; c.top = 0; c.hits = 0; c.driftBest = 0; c.driftTotal = 0; c.passes = 0; c.wrongT = 0;
  });
  return { cfg, T, cars: grid, player, time: 0, state: 'grid', order: grid.slice(), events: [], laps: cfg.laps, elimT: 0, finished: 0, ghostRec: [], pos: grid.indexOf(player) + 1, style: cfg.style ? makeStyle(cfg.style) : null };
}
function placeCar(c, T, i, d) {
  c.idx = i; c.d = d; c.x = T.x[i] + T.nx[i] * d; c.z = T.z[i] + T.nz[i] * d; c.psi = T.psi[i]; c.y = surfaceY(T, i, c.x, c.z);
  c.vx = c.vy = c.r = c.vyUp = 0; c.st = 0; c.drift = 0; c.beta = 0; c.air = false; c.gear = 0;
}

function assistSteer(c, T, input, level) {
  if (!level || c.drift) return input;
  const free = 1 - Math.min(1, Math.abs(input) * 1.15);
  const hold = level > 0.6 ? lerp(c.d, T.line[c.idx], 0.45) : clamp(c.d, -T.hw + 1.4, T.hw - 1.4);
  const auto = pursuit(c, T, hold, 9 + carSpeed(c) * 0.42);
  // 入力が曲がりたい方向と一致していれば補助を足し、逆なら退く
  const help = input * auto >= 0 ? Math.max(free, 0.35) : free;
  return clamp(input + auto * level * help, -1, 1);
}
function assistBrake(c, T, prof, brk, level) {
  if (!level || c.drift) return brk;
  const V = carSpeed(c), v = prof[(c.idx + Math.round(V * 0.16 / T.ds)) % T.N] * (level > 0.6 ? 0.985 : 1.09);
  return Math.max(brk, clamp((V - v) / 5, 0, 1) * (V > v + 0.4 ? 1 : 0));
}

/* 自分の車:補助を足した操作と、走ったあとの記録(接触、ドリフト、逆走や立ち往生からの復帰) */
function playerCtrl(R, c, input) {
  const { T, cfg } = R; c.ctrl.thr = input.thr; c.ctrl.boost = input.boost; c.ctrl.hand = input.hand; c.ctrl.tap = input.brk;
  c.ctrl.steer = assistSteer(c, T, input.steer, cfg.assist.steer);
  c.ctrl.brk = assistBrake(c, T, c.prof, input.brk, cfg.assist.brake);
  if (c.ctrl.brk > input.brk + 0.05) c.ctrl.thr = 0;
}
function driftEnd(R, c, k = 1) { c._ds *= k; if (c._ds > 60) { R.events.push({ t: 'drift', v: c._ds }); if (k === 1) styleDrift(R, c._ds); c.driftTotal += c._ds; c.driftBest = Math.max(c.driftBest, c._ds); } c.driftScore = 0; c._ds = 0; }
function playerAfter(R, c, input, dt) {
  const { T } = R;
  if (c.hit > 0.95 && !c._h) { c.hits++; c._h = true; } if (c.hit < 0.3) c._h = false;
  if (c.drift) { c._ds = c.driftScore; c._dl = 0; }
  else if (c._ds) { c._dl += dt; if (c._dl > 0.7 || c.wall > 0.5) driftEnd(R, c, c.wall > 0.5 ? 0.5 : 1); }
  const rel = Math.abs(wrapPi(c.psi - T.psi[c.idx]));
  c.wrongT = rel > 2 && carSpeed(c) > 3 ? c.wrongT + dt : 0;
  c.stuckT = !c.done && R.time > 4 && carSpeed(c) < 3 && (input.thr > 0.5 || input.brk < 0.1) ? (c.stuckT || 0) + dt : 0;
  if (R.cfg.mode !== 'school' && (c.wrongT > 2.6 || c.stuckT > 2.2)) { const n = c.lap; placeCar(c, T, c.idx, clamp(T.line[c.idx], -T.hw + 1.6, T.hw - 1.6)); c.vx = 12; c.lap = n; c.wrongT = c.stuckT = 0; R.events.push({ t: 'reset' }); }
}

function stepRace(R, input, dt = DT) {
  const { T, cfg, player: P } = R, E = R.events;
  if (R.state === 'grid') return;
  R.time += dt; if (cfg.mode === 'drive') return stepRoam(R, input, dt); if (cfg.mode === 'rush') return stepRush(R, input, dt); if (cfg.mode === 'school') return stepSchool(R, input, dt); if (cfg.mode === 'trick') return stepTrick(R, input, dt); if (cfg.mode === 'flee') return stepFlee(R, input, dt);
  R.autoP = !!input.auto;
  // スリップストリーム
  for (const c of R.cars) {
    let dr = 0;
    for (const o of R.cars) if (o !== c && !o.out) { const g = o.prog - c.prog; if (g > 3.5 && g < 26 && Math.abs(o.d - c.d) < 1.7) dr = Math.max(dr, 1 - (g - 3.5) / 26); }
    c.draft = damp(c.draft, carSpeed(c) > 22 ? dr : 0, 4, dt);
    if (c.draft > 0.3) c.boost = Math.min(1, c.boost + dt * 0.05 * c.draft);
  }
  for (const c of R.cars) {
    if (c.net && !c.out) { netStep(c, T, R, dt); continue; } // 通信相手の車は、届いた走りをなぞるだけ
    if (c.out) { c.vx *= 1 - dt; c.vy = 0; if (!c.gone) { aiControl(c, c.ai || (c.ai = makeDriver(0.6, Math.random)), T, c.prof, R, dt, c.ctrl); c.ctrl.thr = 0; c.ctrl.brk = 0.5; stepCar(c, T, c.ctrl, dt); if (carSpeed(c) < 1 && c !== P) c.gone = true; } continue; }
    if (c === P && !c.done && !input.auto) playerCtrl(R, c, input);
    else {
      c.ai = c.ai || makeDriver(0.86, Math.random);
      const s = c.ai.skill; if (c.done) c.ai.skill = Math.min(s, 0.8);
      if (!c.done && !c.isPlayer && cfg.catchup) { const gap = c.prog - P.prog; c.ai.band = 1 - clamp(gap / 260, -0.55, 0.8) * cfg.catchup; }
      c.ctrl.tap = 0; aiControl(c, c.ai, T, c.prof, R, dt, c.ctrl); c.ai.skill = s;
    }
    if (c !== P) { c.free = Math.max(0, (c.free || 0) - dt); c.jam = R.time > 3 && carSpeed(c) < 5 ? (c.jam || 0) + dt : 0; if (c.jam > 0.9) { c.free = 2.4; c.jam = 0; } } // 絡んで止まった相手は、少しの間すり抜けさせて流れに戻す
    const lap0 = c.lap; if (R.fun) funCar(R, c, dt);
    stepCar(c, T, c.ctrl, dt); if (R.fun?.pon && c.wall === 1 && c.hit > 0.2) { funHop(c, 2.4 + c.hit * 3); c.vy -= c.wallSide * 3; }
    c.lapT += dt; c.top = Math.max(c.top, c.vx);
    if (c === P) playerAfter(R, c, input, dt);
    if (c.lap > lap0 && c.lap > c.maxLap - 1 && !c.done) {
      if (c.lap === 0) { c.lapT = 0; c.maxLap = Math.max(c.maxLap, 0); if (c === P) { R.ghostRec = []; E.push({ t: 'go0' }); } }
      if (c.lap > c.maxLap) {
        c.maxLap = c.lap; c.laps.push(c.lapT);
        const best = c.best == null || c.lapT < c.best; if (best) c.best = c.lapT;
        if (c === P) { E.push({ t: 'lap', v: c.lapT, best, n: c.lap, rec: R.ghostRec }); R.ghostRec = []; }
        c.lapT = 0;
        if (c.lap >= R.laps && cfg.mode !== 'elim' && cfg.mode !== 'chase') finishCar(R, c);
      }
    }
  }
  for (let i = 0; i < R.cars.length; i++) for (let j = i + 1; j < R.cars.length; j++) {
    const a = R.cars[i], b = R.cars[j];
    if (a.gone || b.gone || a.free > 0 || b.free > 0) continue;
    if (cfg.net && (a.net && b.net || (a.human || b.human) && !cfg.hit || a.lag || b.lag)) continue; const q = a.net ? a : b.net ? b : null, k = q && [q.x, q.z, q.psi, q.vx, q.vy];
    const h = carsCollide(a, b); if (q) [q.x, q.z, q.psi, q.vx, q.vy] = k; if (h && R.fun) funBump(R, a, b, h); // 相手の車の動きは、相手の端末が決める
    if (h > 1.2 && (a === P || b === P)) { E.push({ t: 'bump', v: h }); P.hit = Math.max(P.hit, Math.min(0.7, h / 12)); }
  }
  if (R.it) stepItems(R, input, dt);
  // 順位
  R.order.sort((a, b) => (a.done && b.done ? a.place - b.place : a.done ? -1 : b.done ? 1 : (a.out - b.out) || b.prog - a.prog));
  const pos = R.order.indexOf(P) + 1;
  if (pos !== R.pos && !P.done) { if (R.time > 2.5) { E.push({ t: 'pos', v: pos, up: pos < R.pos }); if (pos < R.pos) { P.passes++; P.boost = Math.min(1, P.boost + 0.06); } } R.pos = pos; }
  if (R.style) stepStyle(R, dt); if (R.chase) stepChase(R, dt);
  if (cfg.mode === 'elim' && !P.done) {
    R.elimT += dt;
    if (R.elimT > cfg.elimEvery) {
      R.elimT = 0; const alive = R.order.filter(c => !c.out), last = alive[alive.length - 1];
      last.out = true; last.place = alive.length; E.push({ t: 'elim', c: last });
      if (last === P) { P.done = true; P.finishT = R.time; E.push({ t: 'finish', place: alive.length }); R.state = 'done'; }
      else if (alive.length === 2) { P.place = 1; P.done = true; P.finishT = R.time; E.push({ t: 'finish', place: 1 }); R.state = 'done'; }
    }
  }
}
/* 自由ドライブ:順位も周回もない。町の車は道をのんびり流す */
function stepRoam(R, input, dt) {
  const { T, player: P } = R, E = R.events;
  for (const c of R.cars) {
    if (c === P) { Object.assign(c.ctrl, { thr: input.thr, brk: input.brk, boost: input.boost, hand: input.hand, tap: input.brk, steer: input.steer }); if (input.auto) aiControl(c, c.ai || (c.ai = makeDriver(0.8, () => 0.5)), T, c.prof, R, dt, c.ctrl); c.boost = Math.min(1, c.boost + dt * 0.02); }
    else { if (c.net) { netStep(c, T, R, dt); continue; } c.free = Math.max(0, (c.free || 0) - dt); c.jam = carSpeed(c) < 3 ? (c.jam || 0) + dt : 0; if (c.jam > 2.5) { const p = Math.hypot(c.x - P.x, c.z - P.z) > 90; if (p) placeCar(c, T, c.idx, 0); c.free = 2.4; c.jam = 0; } aiControl(c, c.ai, T, c.prof, R, dt, c.ctrl); c.ctrl.boost = false; c.ctrl.tap = 0; }
    stepCar(c, T, c.ctrl, dt);
  }
  if (P.drift) { P._ds = P.driftScore; P._dl = 0; } else if (P._ds) { P._dl += dt; if (P._dl > 0.7) { if (P._ds > 60) { E.push({ t: 'drift', v: P._ds }); styleDrift(R, P._ds); } P.driftBest = Math.max(P.driftBest, P._ds); R.drive.rec.drift = Math.max(R.drive.rec.drift, P._ds); P.driftScore = 0; P._ds = 0; } }
  for (let i = 0; i < R.cars.length; i++) for (let j = i + 1; j < R.cars.length; j++) { const a = R.cars[i], b = R.cars[j]; if (a.free > 0 || b.free > 0 || a.net || b.net) continue; const h = carsCollide(a, b); if (h > 1.2 && (a === P || b === P)) { E.push({ t: 'bump', v: h }); P.hit = Math.max(P.hit, Math.min(0.7, h / 12)); } }
  stepDrive(R, dt); if (R.style) stepStyle(R, dt);
}
/* いちばん近い道へ戻す */
function toRoad(R) { const P = R.player, T = R.T; let i = P.idx; for (let k = 0; k < 40 && Math.abs(T.k[i]) > 0.012; k++) i = (i + 1) % T.N; const f = Math.cos(P.psi - T.psi[i]) < 0; placeCar(P, T, i, 0); if (f) P.psi = wrapPi(P.psi + Math.PI); P.sunk = P.off = false; P.sf = P.sr = 0; P.gy0 = P.y; P.airT = 0; }
function finishCar(R, c) {
  c.done = true; c.place = ++R.finished; c.finishT = R.time; if (R.cfg.net) c.place = 1 + R.cars.filter(o => o !== c && !o.out && (o.done ? o.finishT <= c.finishT : o.net && o.prog >= R.laps * R.T.len)).length;
  if (c.isPlayer) { R.pos = c.place; if (c._ds > 60) driftEnd(R, c); if (R.style) styleEnd(R); R.state = 'done'; R.events.push({ t: 'finish', place: c.place }); }
}

// 巻き戻し用スナップショット
const SNAP_KEYS = ['x', 'y', 'z', 'psi', 'vx', 'vy', 'r', 'vyUp', 'air', 'idx', 'd', 'st', 'gear', 'rpm', 'boost', 'drift', 'beta', 'lap', 'prog', 'wheelA', 'lapT', 'maxLap', 'best', 'done', 'out', 'gone', 'place', 'driftScore', 'driftTotal'];
function snapRace(R) { return { time: R.time, elimT: R.elimT, finished: R.finished, pos: R.pos, g: R.ghostRec.length, rec: R.ghostRec, sty: R.style ? R.style.pts : 0, cars: R.cars.map(c => { const o = SNAP_KEYS.map(k => c[k]); o.push(c.laps.length); return o; }) }; }
function restoreRace(R, s) {
  R.time = s.time; R.elimT = s.elimT; R.finished = s.finished; R.pos = s.pos; R.ghostRec = s.rec; R.ghostRec.length = s.g; if (R.style) { styleReset(R.style); R.style.pts = s.sty; }
  R.cars.forEach((c, i) => { SNAP_KEYS.forEach((k, j) => (c[k] = s.cars[i][j])); c.laps.length = s.cars[i][SNAP_KEYS.length]; c.hit = c.wall = 0; c._ds = 0; });
}
