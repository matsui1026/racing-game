// ───────── ラリーと自由ドライブの進行 ─────────
/* 町を走る車を1台選ぶ。w ならバスやタクシーなど、はたらく車から */
function townCar(r, w, skill) { const L = w ? TOWN : (townCar.L = townCar.L || CARS_N.filter(c => ['E', 'D', 'C', 'B'].includes(classOf(c))).map(c => c.id)), c = carById(L[r() * L.length | 0]), col = PAINTS[r() * PAINTS.length | 0]; return { spec: carSpec(c), skill, name: c.name, boost: false, color: c.odd ? c.color : col }; }
Object.assign(Game.prototype, {
  // ── ラリー
  rallyInit() {
    const s = this.save, T = this.T, ev = this.ev; this.notes = paceNotes(T); this.ni = 0; this.said = -1; this.rt = rallyTimes(s, ev, T); const c = lapCum(T, carSpec(carById(ev.car))), top = Math.min(...this.rt), all = c[T.N];
    this.spl = SPLITS.map(f => { const u = c[Math.floor(f * T.N)] / all; return { p: f * T.len, u, best: top * u }; }); this.spT = [];
  },
  rallyPlace(t) { return 1 + this.rt.filter(v => v < t).length; },
  rallyStep(R) {
    const P = R.player, T = this.T; if (P.lap < 0 || P.done) { this.next = this.notes.slice(0, 2); if (P.lap < 0 && this.state === 'run' && this.said < 0) this.sayNote(0, P); return; }
    // 区間タイム。巻き戻したときは、通過していない区間を消す
    const k = this.spl.filter(q => P.prog >= q.p).length; if (k < this.spT.length) this.spT.length = k; while (this.spT.length < k) { const q = this.spl[this.spT.length], t = P.lapT, d = t - q.best, pl = 1 + this.rt.filter(v => v * q.u < t).length; this.spT.push(d); ui.msg(`${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}`, d < 0 ? 'good' : 'bad', `第${this.spT.length}計測 暫定 ${pl} 位`); this.audio.play(d < 0 ? 'up' : 'down'); }
    // 次に来るノート
    const L = this.notes, me = P.idx; let j = L.findIndex(q => q.i > me - 3); const a = j < 0 ? [] : L.slice(j, j + 2); this.next = a; if (a[0]) { const m = (a[0].i - me) * T.ds; if (m < 26 + P.vx * 2.7 && this.said !== j) this.sayNote(j, P); }
  },
  sayNote(j) { // 助手席の声。すぐ続く曲がりは、まとめて読む
    this.said = j; if (this.save.opt.note !== 'both' || !('speechSynthesis' in window)) return; const L = this.notes, q = L[j], n = L[j + 1], y = window.speechSynthesis, w = v => v.t.replace(/(\d)/, '、$1'); let t = w(q); if (n && q.gap < 42) { t += `、すぐ${w(n)}`; this.said = j + 1; } else if (n && q.gap > 90) t += `、${Math.min(300, Math.round(q.gap / 50) * 50)}`;
    try { if (y.speaking || y.pending) y.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'ja-JP'; u.rate = 1.35; u.pitch = 1.04; u.volume = Math.min(1, this.save.opt.sfx * 1.1); y.speak(u); this.lastSay = t; } catch {}
  },
  rallyFinish(P, place) {
    const s = this.save, c = s.rally, d = DIFFS[s.opt.diff], ev = this.ev, t = P.best, rows = [], b = [1800, 1100, 800][place - 1] || 400; let sum = b; rows.push([`SS${c.i + 1} ${place} 位`, b]); if (P.hits === 0) { rows.push(['無接触', 400]); sum += 400; }
    const st = [{ n: 'あなた', id: c.car, me: true, t }, ...c.rv.map((q, i) => ({ n: q.n, id: q.id, t: this.rt[i] }))].sort((a, b) => a.t - b.t); c.me.push(t); c.rv.forEach((q, i) => q.t.push(this.rt[i])); c.i++; const def = rallyOf(c), tb = rallyTable(c), rank = tb.findIndex(q => q.me) + 1, over = c.i >= def.ss.length;
    if (over) { const pay = Math.round(def.pay * RALLY_PAY[rank - 1] / 100) * 100; rows.push([`${def.n} ${rank} 位`, pay]); sum += pay; s.rwin[def.id] = Math.min(s.rwin[def.id] || 9, rank); s.rally = null; }
    if (d.bonus > 1) { const v = Math.round(sum * (d.bonus - 1)); rows.push([`${d.name} 倍率 ×${d.bonus}`, v]); sum += v; } s.cr += sum; s.races++; Store.save(s);
    return { ev, place, stars: 0, rows, sum, order: [], P, targets: null, rule: null, pid: this.pid, rally: { def, i: c.i, over, rank, tb, st, car: c.car } };
  },

  // ── 自由ドライブ
  traffic() { // 町の車。左側を、のんびり走る
    const r = makeRng(this.save.races * 17 + 3), L = this.q === 'low' ? 3 : 4; return Array.from({ length: L }, (_, i) => townCar(r, i % 2 === 0, 0.46 + r() * 0.1));
  },
  driveInit(R) {
    const s = this.save, T = this.T, D = (R.drive = T.free.drive), k = this.ev.track; D.rec = s.fr[k] = Object.assign(freshDrive(), s.fr[k]); D.run = null; D.cool = 0; D.km = 0; this.driveKm = 0; T.free.ev.length = 0; T.free.edT = 0; this.seaT = 0;
    R.cars.forEach(c => { if (c === R.player) return placeCar(c, T, mod(T.N - 20, T.N), -T.hw * 0.4); const n = R.cars.indexOf(c); c.ai.lane = -T.hw * 0.45; placeCar(c, T, Math.floor(T.N * (n + 0.35) / (R.cars.length + 0.4)), c.ai.lane); });
  },
  driveSave() { const D = this.R?.drive; if (!D) return; D.rec.km += D.km; D.km = 0; for (const k of ['jump', 'drift', 'top', 'km']) D.rec[k] = Math.round(D.rec[k] * 100) / 100; Store.save(this.save); },
  driveStep(R, dt) {
    const P = R.player, D = R.drive; this.driveKm = (this.driveKm || 0) + carSpeed(P) * dt / 1000; if (this.seaT > 0) { this.seaT -= dt; this.inp.thr = 0; P.vx *= 1 - dt * 4; if (this.seaT <= 0) { toRoad(R); this.snapCam = true; this.skids.last.clear(); } }
    // 案内:競走中は次の旗門、ふだんは近いスタンプ、集め終えたら競走の入口
    let best = null, bd = 1e9; const see = (q, k) => { const d = Math.hypot(q.x - P.x, q.z - P.z); if (d < bd) { bd = d; best = { q, k }; } }; if (D.run) see(D.run.d.g[Math.min(8, D.run.k)], 'gate'); else { D.stamps.forEach(q => D.rec.st.includes(q.n) || see(q, 'stamp')); if (!best) D.dash.forEach(d => (D.rec.dash[d.n] ?? 1e9) > d.t[0] && see(d.g[0], 'dash')); } this.nav = best && { ...best, d: bd };
  },
  driveEvent(e, R) {
    const A = this.audio, s = this.save, S = R.drive.rec, P = R.player; const pay = v => { s.cr += v; };
    if (e.t === 'stamp') { const n = S.st.length, all = n >= R.drive.stamps.length; pay(DRIVE_PAY.stamp); ui.msg(`${e.q.name} ${n}/${R.drive.stamps.length}`, 'good', `スタンプを押しました ¥${fmtNum(DRIVE_PAY.stamp)}`); A.play('star'); this.vib(30); if (all) { pay(DRIVE_PAY.all); ui.msg('全スタンプ達成', 'good', `¥${fmtNum(DRIVE_PAY.all)} を獲得`); A.play('win'); } Store.save(s); }
    else if (e.t === 'dash0') { ui.msg('荒野の競走', '', `旗門8つ、金は ${fmtTime(e.d.t[0])}`); A.play('go'); } else if (e.t === 'gate') A.play('coin'); else if (e.t === 'dashx') { ui.msg('競走を中断', 'bad'); A.play('down'); }
    else if (e.t === 'dash1') { if (e.pay) pay(e.pay); ui.msg(fmtTime(e.v), e.rk < 3 ? 'good' : '', ['金メダル', '銀メダル', '銅メダル', '完走'][e.rk] + (e.pay ? ` ¥${fmtNum(e.pay)}` : e.best ? ' 自己ベスト' : '')); A.play(e.rk < 3 ? 'win' : 'lap'); Store.save(s); }
    else if (e.t === 'jump') { if (e.d > 14) { const rec = e.d > S.jump; if (rec) S.jump = e.d; ui.msg(`${e.d.toFixed(0)} m ジャンプ`, rec ? 'good' : '', rec ? '最長記録' : ''); if (rec) Store.save(s); } }
    else if (e.t === 'sea') { this.seaT = 0.9; ui.msg('水に落ちました', 'bad', '道へ戻ります'); A.play('splash'); for (let i = 0; i < 40; i++) this.smoke.emit({ x: P.x, y: P.y + 0.3, z: P.z, vx: (Math.random() - 0.5) * 9, vy: 3 + Math.random() * 6, vz: (Math.random() - 0.5) * 9, l: 0.9, s: 0.5, gs: 2.4, gr: 9, r: 0.8, g: 0.86, b: 0.9, al: 0.5 }); }
    else if (e.t === 'edge') ui.msg('ここから先は地図の外', '', '内側へ戻ってください'); else return false; return true;
  },
});
