// ───────── 追走:先行と後追いを入れ替えて2本走り、差で決める(描画に依存しない) ─────────
/* 1本目は相手が先行、2本目は自分が先行。
   ・合図の線(PACE m)までは間隔を保って走る。発進の速さだけで決まらないようにするため
   ・後追いが抜いて、前に出たまま2.5秒たつと、その時点で後追いの勝ち。その前に抜き返せば続く
   ・先行が5秒ちぎると、その時点で先行の勝ち
   ・どちらも起きなければ、2本の差を比べる */
const CHASE = { AWAY: 5, PASS: 2.5, BACK: 9, PACE: 260 };
function makeChase(R, round) { R.laps = 1e6; R.chase = { round, lead: round === 1 ? R.cars.find(c => c !== R.player) : R.player, tail: round === 1 ? R.player : R.cars.find(c => c !== R.player), gap: 0.5, over: 0, end: null, pace: CHASE.PACE, hist: [] }; const C = R.chase; for (const [c, m] of [[C.lead, 8], [C.tail, 8 + CHASE.BACK]]) { placeCar(c, R.T, mod(R.T.N - Math.round(m / R.T.ds), R.T.N), 0); c.lap = -1; trackUpdate(c, R.T); } }
function stepChase(R, dt) {
  const C = R.chase, P = R.player, T = R.T; if (C.end) return; const d = C.lead.prog - C.tail.prog; C.d = d;
  if (C.pace > 0) { C.pace = CHASE.PACE - C.lead.prog; if (d < 9) C.tail.vx = Math.min(C.tail.vx, Math.max(0, C.lead.vx + (d - 8) * 0.6)); if (d > 15) C.lead.vx = Math.min(C.lead.vx, C.tail.vx + Math.max(0, 22 - d) * 0.5); for (const c of [C.lead, C.tail]) c.boost = Math.max(c.boost, c.boost0 ?? (c.boost0 = c.boost)); if (C.pace <= 0) { C.pace = 0; R.events.push({ t: 'chasego' }); } } C.gap = damp(C.gap, d / Math.max(12, carSpeed(C.tail) * 0.5 + carSpeed(C.lead) * 0.5), 5, dt); C.over = d < -3 ? C.over + dt : 0;
  const done = k => { C.end = k; const win = k === 'pass' ? C.tail === P : k === 'away' ? C.lead === P : null; P.done = true; P.finishT = R.time; P.hold = true; if (P._ds > 60) driftEnd(R, P); if (R.style) styleEnd(R); R.state = 'done'; C.win = win; R.events.push({ t: 'finish', place: win === false ? 2 : 1, chase: k }); };
  if (!C.pace && C.over > CHASE.PASS) return done('pass'); if (!C.pace && C.gap > CHASE.AWAY) return done('away'); if (C.lead.prog >= T.len) done('line');
}
/* 2本の合計。正の値なら自分の勝ち */
const chaseTotal = r => (r.length < 2 ? null : r[1] - r[0]);
