// 使い方: node tools/test/smoke.mjs [ui|tilt|time]  (引数なしは3つを同時に実行)
import { spawn } from 'child_process'; import { fileURLToPath } from 'url'; import { open } from './open.mjs';
const mode = process.argv[2]; let bad = 0; const ck = (n, v) => { if (!v) bad++; console.log(v ? 'OK' : 'NG', mode, n); };
if (!mode) { const r = await Promise.all(['ui', 'tilt', 'time'].map(m => new Promise(q => spawn(process.execPath, [fileURLToPath(import.meta.url), m], { stdio: 'inherit' }).on('exit', c => q(c))))); process.exit(r.some(Boolean) ? 1 : 0); }
const L = mode === 'ui', { b, p, errs, shot } = await open(L ? 844 : 390, L ? 390 : 844);
if (mode === 'ui') { // 横画面で各画面を開く
  for (const s of ['home', 'career', 'free', 'garage', 'settings']) { await p.evaluate(s => (s === 'home' ? T_.ui.home() : T_.ui.show(s)), s); await p.waitForTimeout(500); ck(s, await p.isVisible('#' + s)); await shot('ui_' + s); }
}
if (mode === 'tilt') { // 縦画面で傾きの向き・自動の中央合わせを確認(姿勢は模擬)
  const tilt = deg => p.evaluate(d => { const s = Math.sin(d / 57.2958), k = Math.sqrt(1 - s * s), u = [-s, 0.764 * k, 0.645 * k]; window.o_ = [Math.asin(u[1]) * 57.2958, Math.atan2(-u[0], u[2]) * 57.2958]; window.i_ ||= setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: o_[0], gamma: o_[1] })), 16); }, deg);
  await tilt(6); ck('センサー開始', (await p.evaluate(() => T_.game.input.tilt.enable())) === 'ok'); await p.evaluate(() => { T_.save.opt.ctl = 'tilt'; return T_.ui.start(T_.evById('coast-1')); }); await p.evaluate(() => T_.game.beginCountdown()); await p.waitForFunction(() => T_.game.state === 'run', null, { timeout: 30000 });
  ck('開始時の持ち方が中央', Math.abs((await p.evaluate(() => T_.game.input.tilt.zero * 57.3)) - 6) < 1.5); await tilt(24); await p.waitForTimeout(700); ck('右へ傾けて右', (await p.evaluate(() => T_.game.inp.steer)) > 0.4); await tilt(-12); await p.waitForTimeout(700); ck('左へ傾けて左', (await p.evaluate(() => T_.game.inp.steer)) < -0.4); await shot('tilt');
}
if (mode === 'time') { // 自動運転で完走し、挑戦状とリプレイを確認
  await p.evaluate(() => T_.ui.start({ id: 'free', free: true, track: 'coast', rev: false, mode: 'time', laps: 2, n: 0, tier: ['hayate'], up: 1, sk: 0.93, reward: 0, lv: 2 }));
  await p.evaluate(() => { const g = T_.game, d = T_.makeDriver(0.97, () => 0.5); g.beginCountdown(); g.input.read = (dt, o, inp) => { const q = g.R.player; T_.aiControl(q, d, g.T, q.prof, g.R, dt, inp); inp.boost = false; }; g.paused = true; const t = performance.now(); while (g.state !== 'fin' && performance.now() - t < 30000) { g.time += 1 / 60; g.tickRace(1 / 60); } g.paused = false; });
  await p.waitForFunction(() => T_.ui.cur === 'res', null, { timeout: 20000 }); const t = await p.evaluate(() => T_.game.R.player.best); ck('完走 ' + t?.toFixed(3), t > 50 && t < 110); await shot('result');
  const c = await p.evaluate(() => { T_.ui.shareCard(); return T_.Challenge.parse(T_.ui.shareUrl.split('#c=')[1] || ''); }); ck('挑戦状の往復', c && c.track === 'coast' && Math.abs(c.t - t) < 0.002); await p.evaluate(() => { T_.ui.act.cardx.call(T_.ui); T_.ui.act.replay.call(T_.ui); }); await p.waitForTimeout(1200); ck('リプレイ', (await p.evaluate(() => T_.game.state)) === 'replay'); await shot('replay');
}
ck('エラーなし ' + errs.join(' | '), !errs.length); await b.close(); process.exit(bad ? 1 : 0);
