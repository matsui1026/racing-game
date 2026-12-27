// 指の操作の検査:離した知らせが届かなくてもブレーキが残らないこと、向き変更で全部離れること、後退できること
import { open } from './open.mjs';
const { b, p, errs } = await open(390, 844); const bad = [], ok = (n, v, x = '') => { console.log(v ? 'OK' : 'NG', n, x); if (!v) bad.push(n); };
await p.evaluate(() => { T_.save.opt.diff = 'pro'; T_.game.lock = true; T_.ui.start({ id: 'free', free: true, track: 'coast', rev: false, mode: 'time', laps: 5, n: 0, up: 0, sk: 0.9, reward: 0, lv: 2 }); });
await p.waitForFunction(() => T_.game.state === 'intro', null, { timeout: 50000 }); await p.evaluate(() => { T_.game.beginCountdown(); T_.game.cdT = 3.3; }); await p.waitForFunction(() => T_.game.state === 'run', null, { timeout: 20000 });
await p.evaluate(() => { // 指を好きに作る。lost=true なら、離した知らせを送らずに消す
  const F = new Map(), mid = id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const send = (t, el, ch) => el.dispatchEvent(new TouchEvent(t, { bubbles: true, cancelable: true, touches: [...F.values()], targetTouches: [...F.values()], changedTouches: ch }));
  window.fg = { down(n, id) { const [x, y] = mid(id), el = document.getElementById('padR'), t = new Touch({ identifier: n, target: el, clientX: x, clientY: y }); F.set(n, t); send('touchstart', el, [t]); }, up(n, lost) { const t = F.get(n); F.delete(n); if (!lost) send('touchend', t.target, [t]); }, st: () => { const I = T_.game.input; return [I.brkT, I.bstT].map(Number).join(''); } };
  window.sim = s => { const g = T_.game, R = g.R, a = []; for (let i = 0; i < s * 120; i++) { g.input.read(1 / 120, T_.save.opt, g.inp, R.player.vx); T_.stepRace(R, g.inp); } R.events.length = 0; return +R.player.vx.toFixed(1); };
});
const st = () => p.evaluate(() => fg.st());
await p.evaluate(() => fg.down(1, 'brk')); ok('ブレーキが効く', await st() === '10', await st());
await p.evaluate(() => fg.up(1, true)); await p.evaluate(() => fg.down(2, 'bst')); ok('離した知らせが消えても、ブーストだけになる', await st() === '01', await st());
const v = await p.evaluate(() => { T_.placeCar(T_.game.R.player, T_.game.T, 100, 0); return sim(3); }); ok('ブーストで進む', v > 15, v + ' m/s');
await p.evaluate(() => fg.down(3, 'brk')); ok('同時押しは、あとから押したほう', await st() === '10', await st()); await p.evaluate(() => fg.up(3)); ok('ブレーキを離すとブーストに戻る', await st() === '01', await st());
await p.evaluate(() => fg.down(4, 'brk')); await p.evaluate(() => window.dispatchEvent(new Event('orientationchange'))); ok('向きを変えると全部離れる', await st() === '00', await st()); await p.waitForTimeout(450);
await p.evaluate(() => { fg.up(2, true); fg.up(4, true); }); const w = await p.evaluate(() => { T_.placeCar(T_.game.R.player, T_.game.T, 100, 0); return sim(3); }); ok('そのあと普通に進む', w > 12, w + ' m/s');
await p.evaluate(() => { T_.game.input.reset(); T_.game.R.player.vx = 0; fg.down(5, 'brk'); }); const r = await p.evaluate(() => sim(2)); ok('止まって踏み続けると後退する', r < -1, r + ' m/s'); await p.evaluate(() => fg.up(5)); const f = await p.evaluate(() => sim(3)); ok('離すと前へ進む', f > 8, f + ' m/s');
for (const q of ['tilt', 'button']) { await p.evaluate(q => { T_.save.opt.ctl = q; T_.ui.layout(); T_.game.input.reset(); fg.down(6, 'brk'); fg.up(6, true); fg.down(7, 'bst'); }, q); const s = await p.evaluate(q => { const I = T_.game.input; return [I.brkT, I.bstT].map(Number).join(''); }, q); ok(`${q} でも残らない`, q === 'tilt' ? s !== '11' : s === '01', s); await p.evaluate(() => fg.up(7)); ok(`${q} 離すと解除`, await st() === '00'); }
if (errs.length) { bad.push('エラー'); console.log(errs.slice(0, 4).join('\n')); } await b.close(); console.log(bad.length ? `NG ${bad.join('、')}` : '操作 OK'); process.exit(bad.length ? 1 : 0);
