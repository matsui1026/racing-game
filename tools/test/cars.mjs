// 全車が8台レースを完走し、立ち往生しないことを確かめる(描画なし)。使い方: node tools/test/cars.mjs [コース=maple]
import fs from 'fs'; import { Worker, isMainThread, workerData, parentPort } from 'worker_threads'; import { fileURLToPath } from 'url';
const N = 4, track = process.argv[2] || 'maple';
if (isMainThread) {
  const jobs = Array.from({ length: N }, (_, i) => new Promise((res, rej) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { i, track } }); w.on('message', res); w.on('error', rej); }));
  const rows = (await Promise.all(jobs)).flat(), bad = rows.filter(r => !r.ok);
  for (const r of rows) console.log(r.ok ? 'OK' : 'NG', r.rule, r.id, `差 ${r.gap}秒`, r.stall > 0 ? `停滞 ${r.stall}秒` : '');
  console.log(bad.length ? `NG ${bad.length}件` : `全${rows.length}件 OK`); process.exit(bad.length ? 1 : 0);
} else {
  const dir = new URL('../../src/', import.meta.url), src = ['00-core', '10-tracks', '12-terrain', '15-cars', '20-physics', '28-balance', '30-race', '32-style', '34-drive', '35-rally', '36-rush', '37-chase', '38-school', '39-maker', '85-data'].map(f => fs.readFileSync(new URL(f + '.js', dir), 'utf8')).join('\n');
  const M = new Function('PAINTS', src + ';return {TRACKS,roadDef,buildTrack,CAR_ORDER,makeRace,stepRace,makeDriver,makeField,fieldSpecs,DEFAULT_SAVE,myCar,playSpec,carSpeed}')(Array.from({ length: 12 }, (_, i) => '#' + i));
  const { i, track } = workerData, T = M.buildTrack((M.TRACKS.find(t => t.id === track) || M.roadDef(track)), false), out = [];
  M.CAR_ORDER.forEach((id, n) => {
    if (n % N !== i) return;
    const rule = n >> 2 & 1 ? 'one' : 'bop', s = M.DEFAULT_SAVE(); s.cur = id; s.races = n; M.myCar(s, id);
    const ev = { free: true, mode: 'race', track, rev: false, laps: 2, n: 7, rule, up: 0, sk: 0.93, lv: 2 }, me = M.playSpec(s, ev), f = M.makeField(s, ev), sp = M.fieldSpecs(s, ev, T, f, me);
    const R = M.makeRace({ T, mode: 'race', laps: 2, playerSpec: me, rivals: f.map((q, k) => ({ spec: sp[k], skill: 0.93 + q.ds, name: q.name })), assist: {}, gridPos: 7, catchup: 0 }); R.player.ai = M.makeDriver(0.93, () => 0.5); R.state = 'run';
    const slow = new Map(); while (R.time < 400 && R.cars.some(c => !c.done)) { M.stepRace(R, { auto: true }); R.events.length = 0; if (R.time > 8) for (const c of R.cars) if (!c.done && M.carSpeed(c) < 4) slow.set(c, (slow.get(c) || 0) + 1 / 120); }
    const t = R.cars.map(c => c.finishT || 999), gap = Math.max(...t) - Math.min(...t), stall = Math.max(0, ...slow.values());
    out.push({ id, rule, gap: gap.toFixed(1), stall: +stall.toFixed(1), ok: gap < 40 && stall < 2 });
  });
  parentPort.postMessage(out);
}
