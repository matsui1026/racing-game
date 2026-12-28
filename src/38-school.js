// ───────── 教習所:短い課題で、走りの基本をひとつずつ身につける(描画に依存しない) ─────────
/* k: stop 狙った線で止まる / time 区間の時間 / drift 点 / launch 静止からの発進 / draft 風よけで抜く / near すれすれの回数 / exam 1周
   a,b: 始点と終点(m)。tg: 金・銀・銅。time は見込み時間に対する倍率。lo: 小さいほど良い */
const LESSONS = [
  { id: 'stop', n: '止まる', k: 'stop', track: 'coast', car: 'hayate', a: 30, b: 350, v: 0, tg: [1.5, 4, 9], lo: 1, u: 'm', d: '時速100kmを超えてから、白い停止線の手前で止まる。', tip: '速いほど、止まるまでの距離は一気に伸びます。早めに、強く。', key: 'ブレーキ' },
  { id: 'line', n: '曲がる', k: 'time', track: 'sakura', car: 'mizuki', a: 300, b: 700, tg: [1.02, 1.09, 1.25], lo: 1, d: '外から入り、内側をかすめて、外へ抜ける。', tip: '曲がる前に減速を終え、出口が見えたら踏み切る。', key: 'ライン' },
  { id: 'late', n: '我慢する', k: 'time', track: 'maple', car: 'hayate', a: 385, b: 740, tg: [1.02, 1.1, 1.28], lo: 1, d: 'ヘアピンへ、ぎりぎりまで踏んで飛び込む。', tip: '路面の矢印が赤に変わる直前が、踏み始めの目安です。', key: 'ブレーキ' },
  { id: 'chic', n: '切り返す', k: 'time', track: 'sakura', car: 'tsubame', a: 1290, b: 1790, tg: [0.93, 1.01, 1.16], lo: 1, d: '左右に続く曲がりを、流れを切らずに抜ける。', tip: 'ひとつ目を少し抑えると、最後の出口が速くなります。', key: 'ライン' },
  { id: 'drift', n: '滑らせる', k: 'drift', track: 'maple', car: 'kurogane', a: 90, b: 430, tg: [1300, 800, 350], u: '点', d: '長い右ヘアピンを、横を向いたまま抜ける。', tip: '曲げながらブレーキを短くトン。滑ったら、曲げる向きを保つ。', key: 'ドリフト' },
  { id: 'launch', n: '飛び出す', k: 'launch', track: 'oval', car: 'raiden', a: 0, b: 400, v: 0, tg: [0.95, 1.0, 1.1], lo: 1, d: '静止から400mを、いちばん速く。', tip: '最後の赤い灯が消える瞬間にブーストを押すと、ロケットスタート。', key: 'ブースト' },
  { id: 'draft', n: '風をよける', k: 'draft', track: 'oval', car: 'miyabi', a: 1040, b: 1880, v: 56, tg: [6, 3, 0], u: 'm', d: '前の車の真後ろで力をため、線までに抜き去る。', tip: '真後ろは空気の壁がなく、最高速が伸びます。並ぶ直前に横へ。', key: '風よけ' },
  { id: 'dirt', n: '砂利を走る', k: 'time', track: 'mori', car: 'yamaneko', a: 800, b: 1330, tg: [1.06, 1.15, 1.32], lo: 1, d: '止まらず、曲がらない砂利の道を手なずける。', tip: '早めに向きを変え、滑りながら踏んでいく。', key: '路面' },
  { id: 'near', n: 'すり抜ける', k: 'near', track: 'wangan', car: 'mizuki', a: 20, b: 1500, tg: [5, 3, 1], u: '回', d: '流れる車の横を、触れずに、すれすれで抜く。', tip: '車1台ぶんも空けずに抜くと「すれすれ」。ぶつかると1回分減ります。', key: 'すれすれ' },
  { id: 'exam', n: '卒業検定', k: 'exam', track: 'maple', car: 'hayate', a: -40, b: 0, tg: [1.05, 1.12, 1.24], lo: 1, d: '楓峠を1周。接触は1回につき2秒の加算。', tip: 'ここまでの全部を使ってください。', key: '総合' },
];
const lessonOf = id => LESSONS.find(l => l.id === id);
const schoolEv = l => ({ id: 'school', les: l.id, free: true, loan: l.car, loanUp: {}, mode: 'school', track: l.track, rev: false, laps: 1, n: l.k === 'draft' ? 1 : l.k === 'near' ? 8 : 0, up: 0, sk: 0.93, reward: 0, lv: 1 });
function makeSchool(R, l) {
  const T = R.T, P = R.player, c = lapCum(T, P.spec), i0 = mod(Math.round(l.a / T.ds), T.N), goal = l.k === 'exam' ? T.len : l.b, at = m => c[clamp(Math.round(m / T.ds), 0, T.N)], v0 = l.v ?? T.ds / Math.max(0.01, c[i0 + 1] - c[i0]);
  const est = l.k === 'exam' ? c[T.N] : at(l.b) - at(l.a), S = (R.school = { l, i0, goal, v0, t: 0, end: false, val: null, ok: null, tg: l.k === 'launch' ? l.tg.map(v => v * launchEst(T, P.spec, l.b)) : l.lo && l.k !== 'stop' ? l.tg.map(v => v * est) : l.tg.slice(), near: 0 }); R.laps = 1e6;
  R.cars.forEach((o, i) => { if (o !== P) o.tr = { tp: 0, v: 14, lane: 0, dir: 1, w: 0, j: 0, ph: 0 }; }); schoolReset(R); return S;
}
const launchEst = (T, spec, d) => { let v = 0.5, t = 0, s = 0; while (s < d) { const tr = DRIVE_TRACTION[spec.drive] * T.mu[0] * spec.grip * G, a = Math.min(spec.power / spec.mass * 0.94 / Math.max(5, v), tr, 11) - (spec.power / spec.mass) / spec.vmax ** 3 * v * v - 0.3; v += a * 0.02; s += v * 0.02; t += 0.02; } return t - 0.35; }; // ブーストとロケットスタートの分だけ、見込みを詰める
function schoolReset(R) {
  const S = R.school, { l } = S, P = R.player, T = R.T; placeCar(P, T, S.i0, l.k === 'draft' ? 0 : clamp(T.line[S.i0], -T.hw + 1.6, T.hw - 1.6)); P.lap = l.a < 0 ? -1 : 0; trackUpdate(P, T); P.lap = l.a < 0 ? -1 : 0; P.prog = P.lap * T.len + P.idx * T.ds; P.maxLap = 0; P.vx = S.v0; P.gear = 0; for (let k = 0; k < 8; k++) if (P.vx / (P.spec.gr[P.gear] * P.spec.vmax) > 0.95) P.gear++;
  Object.assign(P, { boost: l.k === 'launch' ? 0.7 : l.k === 'draft' || l.k === 'stop' ? 0 : 0.35, spool: S.v0 > 5 ? 0.8 : 0, driftScore: 0, driftTotal: 0, driftBest: 0, _ds: 0, hits: 0, hit: 0, wall: 0, top: 0, done: false, lapT: 0, laps: [], wrongT: 0, stuckT: 0, brkT: 0, lastBrk: 0, driftLock: 0, revT: 0, passes: 0, draft: 0 });
  Object.assign(S, { t: 0, end: false, val: null, near: 0 }); R.time = 0; R.events.length = 0; if (R.style) styleReset(R.style), (R.style.cnt = {}); R.rush = null;
  R.cars.filter(o => o !== P).forEach((o, i) => { const t = o.tr; o.gone = false; o.free = 0; if (l.k === 'draft') Object.assign(t, { tp: l.a + 32, v: o.spec.vmax * 0.925, lane: 0, j: 0 }); else Object.assign(t, { tp: l.a + 130 + i * 122, v: 15 + (i % 3) * 1.2, lane: [-0.3, 0.05, 0.36, 0.0, -0.34, 0.1, -0.2, 0.25][i % 8], j: 0 }); trafficPose(R, o, 0); });
}
function schoolEnd(R, val, why) {
  const S = R.school, P = R.player, l = S.l; S.end = true; S.val = val; S.why = why || ''; S.medal = val == null ? 0 : (k => (k < 0 ? 0 : 3 - k))(S.tg.findIndex(v => (l.lo ? val <= v : val >= v))); P.done = true; R.state = 'done'; R.events.push({ t: 'finish', place: 1 });
}
function stepSchool(R, input, dt) {
  const T = R.T, P = R.player, S = R.school, l = S.l; if (!S.end) S.t += dt;
  { let dr = 0; for (const o of R.cars) if (o !== P && !o.gone) { const g = o.prog - P.prog; if (g > 3.5 && g < 26 && Math.abs(o.d - P.d) < 1.7) dr = Math.max(dr, 1 - (g - 3.5) / 26); } P.draft = damp(P.draft, carSpeed(P) > 22 ? dr : 0, 4, dt); }
  if (S.end) { P.ai = P.ai || makeDriver(0.6, () => 0.5); aiControl(P, P.ai, T, P.prof, R, dt, P.ctrl); P.ctrl.thr = 0; P.ctrl.brk = 0.4; P.ctrl.tap = 0; P.canRev = false; } else if (input.auto) { P.ai = P.ai || makeDriver(input.sk || 0.95, () => 0.5); aiControl(P, P.ai, T, P.prof, R, dt, P.ctrl); P.ctrl.tap = 0; } else playerCtrl(R, P, input);
  const l0 = P.lap; stepCar(P, T, P.ctrl, dt); P.lapT += dt; P.top = Math.max(P.top, P.vx); if (P.lap > l0) P.maxLap = Math.max(P.maxLap, P.lap);
  for (const o of R.cars) if (o !== P) { o.tr.tp += o.tr.v * dt; o.free = Math.max(0, (o.free || 0) - dt); trafficPose(R, o, dt); } if (S.end) return; playerAfter(R, P, input, dt);
  for (const o of R.cars) if (o !== P && !(o.free > 0)) { const k = [o.x, o.z, o.psi, o.vx, o.vy], h = carsCollide(P, o);[o.x, o.z, o.psi, o.vx, o.vy] = k; if (h > 1.2) { o.free = 1.6; P.hits++; R.events.push({ t: 'bump', v: h }); P.hit = Math.max(P.hit, Math.min(0.9, h / 9)); } }
  if (R.style) { stepStyle(R, dt); S.near = Math.max(0, (R.style.cnt.near || 0) - (l.k === 'near' ? P.hits : 0)); } const g = S.goal - P.prog, V = carSpeed(P);
  if (P.wrongT > 1.5 || P.stuckT > 3 && l.k !== 'stop') return schoolEnd(R, null, '向きを見失いました'); const cap = l.lo && l.k !== 'stop' ? S.tg[2] * 1.7 : 90; if (S.t > cap) return schoolEnd(R, null, '時間切れです');
  if (l.k === 'stop') { const m = g - BODY[P.spec.id].L / 2; S.now = m; if (P.top > 8 && V < 0.25 || m < -25) return P.top < 27.7 ? schoolEnd(R, null, `最高 ${Math.round(P.top * 3.6)} km/h。100km/hに届いていません`) : schoolEnd(R, Math.abs(m), m < 0 ? '線を越えました' : ''); }
  else if (l.k === 'draft') { const o = R.cars.find(c => c !== P); S.now = P.prog - o.prog; if (Math.max(P.prog, o.prog) >= S.goal) return schoolEnd(R, S.now, S.now < 0 ? '届きませんでした' : ''); }
  else if (g <= 0) return schoolEnd(R, l.k === 'drift' ? P.driftTotal + (P._ds || 0) : l.k === 'near' ? S.near : S.t + (l.k === 'exam' ? P.hits * 2 : 0));
}
