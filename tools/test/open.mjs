// 手元の index.html をヘッドレス Chromium で開く。three.js とフォントは CDN から読む
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
let pw; for (const base of [import.meta.url, '/opt/node22/lib/node_modules/']) { try { pw = createRequire(base)('playwright'); break; } catch {} } if (!pw) throw new Error('playwright が見つかりません');
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = process.env.OUT || '/tmp';
const HOOK = '\nwindow.T_ = { game, ui, save, evById, aiControl, makeDriver, stepRace, DT, Challenge };\n';
export async function open(w = 390, h = 844, { hash = '', q = 'low' } = {}) {
  const b = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e.stack || e).slice(0, 400))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)); });
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'); const i = html.lastIndexOf('</script>'); html = html.slice(0, i) + HOOK + html.slice(i);
  await p.route('https://game.test/**', r => { const f = path.join(ROOT, new URL(r.request().url()).pathname); return f === path.join(ROOT, '/') ? r.fulfill({ body: html, contentType: 'text/html' }) : fs.existsSync(f) ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' }); });
  await p.goto('https://game.test/' + hash); await p.waitForFunction(() => window.T_ && document.querySelector('#boot').classList.contains('off'), null, { timeout: 60000 });
  await p.evaluate(q => { T_.save.opt.q = q; T_.save.seen.ctl = T_.save.seen.tut = 1; T_.game.pickQuality(); T_.game.resize(); }, q);
  return { b, c, p, errs, shot: n => p.screenshot({ path: path.join(OUT, n + '.png') }) };
}
