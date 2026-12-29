// ───────── どこまでも・追走・教習の進行 ─────────
Object.assign(Game.prototype, {
  addGate(label, o) { const g = makeGate(this.T, this.th, label, o); this.scene.add(g.root); (this.props = this.props || []).push(g); return g; },
  clearProps() { for (const g of this.props || []) { this.scene.remove(g.root); g.dispose(); } this.props = []; },
  /* 種目ごとの相手。流れる車は、教習では課目で決めた車を使う */
  extraRivals(ev, me) {
    if (ev.mode === 'trick') { if (ev.trk !== 'drag') return []; const q = dragRival(this.T, me, makeRng(this.save.races * 19 + Math.floor(this.time * 7) + 5)); return [{ ...q, skill: 1, name: carById(q.spec.id).name, boost: false }]; }
    if (ev.mode === 'flee') { const sp = fleeSpec(this.T, me); return [0, 1, 2, 3].map(i => ({ spec: sp, skill: 0.9, name: `巡回車 ${i + 1}`, boost: false, color: carById('miharu').color, slot: i })); }
    if (ev.mode === 'rush') { const r = makeRng(this.save.races * 23 + 11), n = { low: 5, mid: 6, high: 7 }[this.q] || 6; return Array.from({ length: n }, (_, i) => townCar(r, i % 2 === 0, 0.5)); }
    if (ev.mode === 'school') { const l = lessonOf(ev.les), L = l.k === 'draft' ? [l.car] : ['mizuki', 'hakobiya', 'tsubame', 'kohaku', 'mizuki', 'hayate', 'komadori', 'tsubame']; return Array.from({ length: ev.n }, (_, i) => ({ spec: carSpec(carById(L[i % L.length])), skill: 0.5, name: l.k === 'draft' ? '先行車' : carById(L[i % L.length]).name, boost: false, color: l.k === 'draft' ? '#ffc400' : PAINTS[(i * 5 + 1) % PAINTS.length] })); }
    return null;
  },
  extraInit(R, ev) {
    this.clearProps(); this.les = null; if (ev.mode === 'rush') { makeRush(R, this.save.races * 7 + 5); this.rushG = [this.addGate('関門', { line: '#ffc400' }), this.addGate('関門', { line: '#ffffff' })]; this.rushK = -1; this.rushStep(R); }
    if (ev.mode === 'chase') makeChase(R, ev.round || 1); this.funInit(R, ev);
    if (ev.mode === 'school') { const l = (this.les = lessonOf(ev.les)), T = this.T; makeSchool(R, l); if (l.k === 'stop') this.addGate('止まれ', { bg: '#d7261b', line: '#ffffff' }).at(R.school.goal / T.ds, 1.1); else this.addGate('ここまで').at(l.k === 'exam' ? 0 : R.school.goal / T.ds); }
  },
  rushStep(R) { const U = R.rush, k = U.k; if (k === this.rushK) return; this.rushK = k; this.rushG.forEach((g, j) => g.at(mod(k + 1 + j, U.n) * U.L / this.T.ds)); },
  extraEvent(e, R) {
    const A = this.audio; if (this.funEvent(e, R)) return true; if (e.t === 'style') { ui.style(e); A.play(e.k === 'near' || e.k === 'slip' ? 'near' : 'chain', e.n); if (e.k === 'near') { this.shake = Math.max(this.shake, 0.12); this.kick = 1; this.vib(18); } return true; }
    if (e.t === 'chain') { ui.chain(e); if (e.x) A.play('down'); else if (e.n > 3) A.play('coin'); return true; }
    if (e.t === 'gate' && R.rush) { ui.msg(`関門 ${e.k}`, 'good', `+${e.v.toFixed(1)} 秒`); A.play('gate'); this.vib(30); return true; } if (e.t === 'rushhit') { ui.timeFx('−' + e.v.toFixed(1), 'b'); return true; }
    if (e.t === 'chasego') { ui.msg('勝負', 'good', R.chase.lead === R.player ? '逃げ切れ' : '離されるな'); A.play('gate'); this.vib(30); return true; }
    return false;
  },
  /* 教習のやり直し。読み込みを挟まず、その場で始点に戻す */
  schoolRetry() { const R = this.R; if (R?.trick) trickReset(R); else if (R?.school) schoolReset(R); else return; this.finT = 0; this.shown = false; this.acc = 0; this.ts = 1; this.paused = false; this.snapCam = true; this.skids.clear(); this.smoke.clear(); this.input.reset(); this.audio.duck(0.8); this.rocket = null; this.rkt = false; ui.schoolStart(); this.state = 'intro'; this.introT = 9; this.beginCountdown(); },
  schoolGo(R) { this.state = R.state = 'run'; this.goT = this.time - 9; this.snapCam = true; this.input.tilt.center(); this.audio.duck(1); ui.introEnd(true); },
  extraFinish(ev, R, place) { // 結果と報酬。r.x に種目ごとの中身を入れる
    const s = this.save, P = R.player, d = DIFFS[s.opt.diff], rows = []; let sum = 0, stars = 0, x = null; const add = (n, v) => { v = Math.round(v / 10) * 10; if (v > 0) { rows.push([n, v]); sum += v; } };
    if (ev.mode === 'rush') {
      const U = R.rush, k = ev.track + (ev.rev ? '_r' : ''), old = s.rush[k], rec = !old || U.dist > old.d; stars = rushMedal(U.k); if (rec) s.rush[k] = { d: Math.round(U.dist), k: U.k, car: this.pid }; add(`関門 ${U.k}`, U.k * 380); add('走った距離', U.dist * 0.12); if (U.near) add(`すれすれ ${U.near} 回`, U.near * 60); x = { rush: { d: U.dist, k: U.k, near: U.near, hits: P.hits, rec: rec && !!old, best: s.rush[k].d, t: R.time } };
    } else if (ev.mode === 'chase') {
      const C = R.chase, res = ev.res || [], r1 = ev.round || 1; res[r1 - 1] = C.end === 'line' ? Math.max(-9, C.gap) : null; const ko = C.end !== 'line', next = !ko && r1 === 1, tot = ko ? null : chaseTotal(res), win = ko ? C.win : next ? null : tot > 0; x = { chase: { round: r1, end: C.end, res, next, win, tot, gap: C.gap } }; place = win === false ? 2 : 1; stars = win ? 3 : 0;
      if (!next) { const lv = classIdx(carById(this.pid)); add(win ? '勝利' : '挑戦', win ? 5200 + lv * 500 : 900); if (win) { const f = !s.chw[ev.track]; s.chw[ev.track] = (s.chw[ev.track] || 0) + 1; if (f) add(`${trackOf(ev.track).name}の主に初勝利`, 4000); } }
    } else if (ev.mode === 'trick' || ev.mode === 'flee') { const q = this.funFinish(ev, R, add); stars = q.stars; x = q.x; place = q.place;
    } else {
      const S = R.school, l = S.l, o = s.lic[l.id], m = S.medal || 0, up = m > (o?.m || 0), better = S.val != null && (o?.v == null || (l.lo ? S.val < o.v : S.val > o.v)); if (up || better) s.lic[l.id] = { m: Math.max(m, o?.m || 0), v: better ? S.val : o?.v ?? null }; if (up) add(`${['', '銅', '銀', '金'][m]}メダル`, [0, 500, 1200, 2500][m] - [0, 500, 1200, 2500][o?.m || 0]); stars = m; x = { school: { l, v: S.val, m, up, better, tg: S.tg, why: S.why } };
    }
    if (d.bonus > 1 && sum && ev.mode !== 'school' && ev.mode !== 'trick') add(`${d.name} 倍率 ×${d.bonus}`, sum * (d.bonus - 1)); return { stars, rows, sum, x, place };
  },
});
/* 追走の種目。相手はその道の主 */
const chaseEvent = (track, rev, cond) => ({ id: 'chase', free: true, mode: 'chase', track, rev, cond, laps: 1, n: 1, boss: bossOf(track), bcar: rev ? bossOf(track).car2 : bossOf(track).car, up: 0, sk: 0.94, reward: 0, lv: 2, round: 1, res: [] });
const rushEvent = (track, rev, cond) => ({ id: 'rush', free: true, mode: 'rush', track, rev, cond, laps: 1, n: 0, up: 0, sk: 0.93, reward: 0, lv: 2 });
const TIPS = ['最後の赤い灯が消える瞬間にブーストを押すと、ロケットスタート。', '前の車の真後ろは、風の壁がありません。並ぶ直前に横へ出ると一気に抜けます。', '曲げながらブレーキを短くトン。後輪が滑って、ドリフトになります。', '勢いをつけて、すれすれで抜くとブーストが溜まります。', 'うまい走りを続けるほど倍率が上がります。ぶつかると、途切れます。', '路面の矢印が青なら全開、黄は注意、赤は減速の合図です。', '曲がりは、外から入って内側をかすめ、外へ抜けるのが基本です。', '速く走りたいときほど、曲がる前に減速を終えておきます。', '砂利や雪では四駆が有利です。早めに向きを変えるのがこつです。', '走りの評価「秀」は、途切れない連鎖から生まれます。', '教習所の金メダルは、そのまま速さになります。', '今日の課題は3つ。すべて終えると、まとめて賞金が出ます。', 'ガレージの「装い」は、一度手に入れると全部の車で使えます。', '一時停止やリプレイから、写真を撮れます。', '追走では、離されずについていくだけでも勝機があります。'];
