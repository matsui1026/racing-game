// ───────── 起動 ─────────
async function boot() {
  save = Store.load(); opt = save.opt; const prog = (p, t) => { const i = $('#boot-i'), s = $('#boot-t'); if (i) i.style.transform = `scaleX(${1 - p})`; if (s) s.textContent = t; };
  try { game = new Game($('#gl'), save); } catch (e) { console.error(e); return ui.fatal('3D表示を開始できません', 'このブラウザではWebGL 2が使えないようです。SafariかChromeの最新版で開いてください。'); }
  ui.init(); prog(0.12, '標識を立てています');
  const words = TRACKS.map(t => t.name).join('') + '国道潮見岬灯台入口港町次信号右城下第一コーナーこの先頂上標高九十折り急カーブ連続高原路面凍結注意スキー場有明臨海副都心大井羽田方面出口トンネル楓隧道シェルター湾岸峠コーラーメン八タイヤホテル夜景カラオケ整備二十四時桜坂鳥居' + CARS.map(c => c.name).join('');
  await Promise.race([Promise.all([document.fonts.load('800 40px "M PLUS 1p"', words), document.fonts.load('900 40px Overpass', '0123456789')]).catch(() => {}), new Promise(r => setTimeout(r, 2600))]);
  const nx = nextEvent(save); await game.loadTrack(nx ? nx.track : 'maple', nx ? nx.rev : false, (p, t) => prog(0.15 + p * 0.85, t)); game.snapCam = true; game.showcase(save.cur, save.cars[save.cur].color); await game.warm(); ui.layout(); game.input.tilt.prep(); ui.home(); const chal = () => { const c = Challenge.parse((location.hash.match(/^#c=([\w-]+)$/) || [])[1] || ''); if (c && !game.R) { try { history.replaceState(null, '', location.pathname + location.search); } catch {} ui.openEvent(Challenge.event(c)); } }; chal(); addEventListener('hashchange', chal); prog(1, '開通しました'); if (save.refund) { const v = save.refund; delete save.refund; Store.save(save); setTimeout(() => ui.toast(`全${CARS.length}台に乗れるようになりました。購入代金 ¥${fmtNum(v)} をお返しします`, 5200), 900); } setTimeout(() => $('#boot').classList.add('off'), 180);
}
boot().catch(e => { console.error(e); ui.fatal('起動できませんでした', 'ページを読み込み直してください。'); });
if (document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {})), document.readyState === 'complete' && navigator.serviceWorker.register('sw.js').catch(() => {});
