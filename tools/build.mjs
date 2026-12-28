// src/ を1つの index.html にまとめる(圧縮なし)
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import os from 'os'; import { spawnSync } from 'child_process';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), rd = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const js = fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js')).sort().map(f => `// ═════ ${f} ═════\n${rd(f)}`).join('\n');
const load = `// three.js は CDN から読み込み、失敗時は別の CDN を試す
const THREE = await (async () => {
  for (const u of ['https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.min.js', 'https://unpkg.com/three@0.180.0/build/three.module.min.js']) { try { return await import(u); } catch (e) { console.warn('three.js', e); } }
  document.querySelector('#boot').innerHTML = '<div class="sub fatal"><b style="font-size:20px">通信が切れています</b><p>電波の良い場所で、ページを読み込み直してください。</p></div>'; throw new Error('three.js を読み込めません');
})();`;
{ const f = path.join(os.tmpdir(), `tr-syntax-${process.pid}.mjs`); fs.writeFileSync(f, load + '\n' + js); const r = spawnSync(process.execPath, ['--check', f], { encoding: 'utf8' }); fs.unlinkSync(f); if (r.status) { console.error(r.stderr.split('\n').slice(0, 6).map(l => l.slice(0, 400)).join('\n')); process.exit(1); } } // 書き間違いを、書き出す前に見つける
const html = rd('shell.html').replace('/*CSS*/', () => rd('style.css')).replace('/*JS*/', () => load + '\n' + js);
fs.writeFileSync(path.join(root, 'index.html'), html); const alt = process.argv[2]; if (alt) fs.writeFileSync(alt, html.replace(/<!--PAGES-->[\s\S]*?<!--\/PAGES-->\n?/, '')); // 引数があれば、外部ファイルを参照しない単体版も書き出す
 console.log('index.html', (html.length / 1024).toFixed(0) + ' KB');
