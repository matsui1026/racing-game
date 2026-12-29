// ───────── 変わり種レース・腕だめし・逃げ切りの進行 ─────────
const _tgC = {}, trickTg = (T, id, d) => (d.sim ? (_tgC[d.id + id] = _tgC[d.id + id] || (q => q[0].map((_, i) => q.reduce((a, b) => a + b[i], 0) / q.length).map(v => (d.u === 's' ? v : Math.round(v))))((d.id === 'pop' ? [3, 11, 29] : [3]).map(s => trickTargets(T, carSpec(carById(id)), d, s)))) : d.tg.slice());
const FLEE_PAY = [600, 1600, 3200, 6000], TRK_PAY = [0, 700, 1600, 3200], trickVal = (d, v) => (v == null ? '記録なし' : d.u === 's' ? `${v.toFixed(2)} 秒` : d.u === 'm' ? `${v.toFixed(1)} m` : `${Math.round(v)} 点`), trickTgT = (d, v) => (d.u === 's' ? `${v.toFixed(2)} 秒以内` : `${Math.round(v)} ${d.u === 'm' ? 'm' : '点'}以上`);
const fleeEv = (track, rev, cond) => fleeEvent(track, rev, cond);
Object.assign(Game.prototype, {
  funInit(R, ev) {
    const s = this.save, T = this.T, put = p => { this.scene.add(p.root); this.props.push(p); }, dq = s.opt.diff; this.sirT = 0;
    if (ev.fun) { makeFun(R, funOf(ev.fun), s.races * 3 + 7); if (R.it) put(itemProps(R, T, this.th)); }
    if (ev.mode === 'flee') { makeFlee(R, ev.turn ? 5 : s.races + 5); R.flee.sk = { easy: -0.05, sport: 0, pro: 0.05 }[dq]; put(fleeProps(R, T, this.th)); }
    if (ev.mode === 'trick') { const d = (this.les = trickOf(ev.trk)); makeTrick(R, d, ev.turn ? 3 : +dayKey() % 97 + 3, trickTg(T, this.pid, d)); R.trick.dr = { easy: { re: 0.45, q: 0.2 }, sport: { re: 0.3, q: 0.5 }, pro: { re: 0.18, q: 0.85 } }[dq]; put(trickProps(R, T, this.th)); }
  },
  /* 逃走中の追跡の音と、囲まれた気配 */
  fleeFx(R, dt) {
    const F = R.flee; if (this.state !== 'run') return; this.sirT -= dt; if (F.n && this.sirT <= 0) { this.sirT = 1.7; this.audio.play('siren', clamp(1.15 - (F.near || 99) / 90, 0.12, 1)); }
    if (F.heat > 0.55) { this.hbT = (this.hbT || 0) - dt; if (this.hbT <= 0) { this.hbT = lerp(0.95, 0.42, (F.heat - 0.55) / 0.45); this.audio.play('beat', F.heat); this.vib(18); } }
  },
  confetti(x, y, z, L, n = 26, v = 6) { for (let i = 0; i < n; i++) { const c = L[i % L.length], a = Math.random() * TAU, q = Math.random(); this.smoke.emit({ x, y, z, vx: Math.cos(a) * v * q, vy: 1 + Math.random() * v * 0.7, vz: Math.sin(a) * v * q, l: 0.6 + Math.random() * 0.5, s: 0.09 + Math.random() * 0.1, gr: 8, drag: 1.4, r: c.r, g: c.g, b: c.b, al: 1, st: 0.02 }); } },
  funEvent(e, R) {
    const A = this.audio, P = R.player;
    if (e.t === 'item') {
      const me = e.c === P; if (e.k === 'get') { if (me) { A.play('coin'); A.play('up'); this.vib(12); ui.itemGot(e.w); } }
      else if (e.k === 'use') { if (e.w === 'bolt') { ui.flash(); A.play('thunder'); this.shake = Math.max(this.shake, 0.5); if (!me && P.zap > 0) { ui.msg('雷で縮みました', 'bad'); this.vib(60); } } else if (me) A.play({ turbo: 'boost', ball: 'land', oil: 'splash', guard: 'chain' }[e.w], 3); if (me) this.vib(25); else if (e.w === 'ball') { const q = R.it.ball.at(-1); if (q?.to === P) { ui.msg('後ろからだるま', 'bad'); A.play('no'); } } }
      else if (e.k === 'spun') { if (me) { ui.msg({ oil: '油を踏みました', ball: 'だるまに当たりました' }[e.why] || '回ってしまいました', 'bad'); A.play('spin'); this.vib(70); this.shake = Math.max(this.shake, 0.4); } else if (e.by === P) { ui.msg(`${e.c.name}に命中`, 'good'); A.play('gate'); } }
      else if (e.k === 'saved' && me) { ui.msg('お守りが守りました', 'good'); A.play('chain', 5); } return true;
    }
    if (e.t === 'flee') {
      if (e.k === 'join') { ui.msg(e.n === 1 ? '巡回車が追ってきます' : `応援が到着、${e.n}台に`, 'bad'); A.play('siren', 1); this.sirT = 1.7; } else if (e.k === 'block') { ui.msg('この先、検問', '', e.s < 0 ? '左が空いています' : e.s > 0 ? '右が空いています' : '真ん中が空いています'); A.play('no'); }
      else if (e.k === 'crash') { A.play('hit', 0.6); this.shake = Math.max(this.shake, 0.3); this.vib(30); } else if (e.k === 'through') { A.play('gate'); ui.msg('検問を突破', 'good', 'ブースト回復'); } return true;
    }
    if (e.t !== 'trk') return false; const S = R.trick, w = (u, v, y) => [S.A.x - v, y, S.A.z + u];
    if (e.k === 'shift') { ui.shiftFx(e.q, e.late); A.play(e.q === 2 ? 'chain' : e.q ? 'coin' : 'down', S.shifts.length + 2); if (e.q === 2) { this.kick = 1; this.vib(22); } }
    else if (e.k === 'pin') { A.play('pin', clamp(e.v / 26, 0.4, 1)); this.vib(14); this.shake = Math.max(this.shake, 0.2); } else if (e.k === 'strike') { ui.msg('ストライク', 'good', '20点'); A.play('win'); this.confetti(...w(PIN.u + 4, 0, S.A.y + 4), ['#ffc400', '#d7261b', '#ffffff', '#1668e0'].map(COL), 70, 13); } else if (e.k === 'spare') { ui.msg('スペア', 'good', '15点'); A.play('gate'); } else if (e.k === 'pins') { ui.msg(e.n ? `${e.n} 本` : '倒れませんでした', e.n > 6 ? 'good' : e.n ? '' : 'bad'); A.play(e.n ? 'lap' : 'down'); }
    else if (e.k === 'set') { this.snapCam = true; this.skids.last.clear(); this.acc = 0; ui.el.fade.classList.add('on'); setTimeout(() => ui.el.fade.classList.remove('on'), 160); } else if (e.k === 'fly') { A.play('near'); this.kick = 1; } else if (e.k === 'land') { if (e.v < 1) { ui.msg('台を外しました', 'bad'); A.play('down'); } else { ui.msg(`${e.v.toFixed(1)} m`, e.rec || e.n >= 20 ? 'good' : '', `バス ${e.n} 台${e.rec ? '。この組の最長' : ''}`); A.play(e.rec ? 'gate' : 'lap'); } }
    else if (e.k === 'pop') { A.play('pop', e.c); this.confetti(...w(e.u, e.v, S.A.y + e.y), [COL(['#d7261b', '#ffc400', '#1668e0'][e.c])], 14, 5); ui.timeFx(e.c === 2 ? '+2 秒' : `+${e.c ? 3 : 1}`, e.c ? 'g' : ''); this.vib(10); } else if (e.k === 'gate') { A.play(e.n % 5 ? 'coin' : 'gate'); A.play('chain', e.n % 10); this.vib(10); } else if (e.k === 'cone') { A.play('hit', 0.3); ui.timeFx('+1 秒', 'b'); this.vib(25); }
    else if (e.k === 'push') { A.play('land', clamp(e.v / 14, 0.3, 1)); this.vib(16); } else if (e.k === 'goal') { ui.msg(`${'一二三'[e.n - 1]}の門を通過`, 'good', `${S.t.toFixed(1)} 秒`); A.play('gate'); this.vib(30); } else if (e.k === 'miss') { ui.msg('門を外しました', 'bad', '手前から、もう一度'); A.play('down'); this.snapCam = true; this.skids.last.clear(); }
    return true;
  },
  /* 結果。x の中身を画面が使う。順番に遊ぶときは、記録に残さない */
  funFinish(ev, R, add) {
    const s = this.save, turn = !!ev.turn; if (ev.mode === 'trick') {
      const S = R.trick, d = S.d, o = s.trk[d.id], m = S.medal || 0, up = m > (o?.m || 0), better = S.val != null && (o?.v == null || (d.lo ? S.val < o.v : S.val > o.v)), D = { trick: 1 }; if (up) D.trkm = 1; if (S.k === 'bowl') { const n = S.fr.filter(f => f[0] === 10).length; if (n) D.strike = n; } if (S.k === 'jump' && S.nb) D.bus = S.nb; if (S.k === 'pop') D.balloon = S.got.reduce((a, b) => a + b, 0);
      if (!turn && (up || better)) s.trk[d.id] = { m: Math.max(m, o?.m || 0), v: better ? S.val : o?.v ?? null, c: better ? this.pid : o?.c }; if (!turn) { if (up) add(`${MED_N[m]}メダル`, TRK_PAY[m] - TRK_PAY[o?.m || 0]); else add('挑戦', 100 + m * 100); } return { stars: m, place: m ? 1 : 2, x: { trick: { d, v: S.val, m, up, better, tg: S.tg, why: S.why, n: S.nb, fr: S.fr, D } } };
    }
    const F = R.flee, k = ev.track + (ev.rev ? '_r' : ''), o = s.flee[k], m = fleeMedal(F.t), rec = !o || F.t > o.t + 0.05 || (F.t >= FLEE.T && F.dist > o.d), D = { fleeT: F.t }; if (F.end === 'away') D.away = 1; if (F.broke) D.broke = F.broke;
    if (!turn) { if (rec) s.flee[k] = { t: Math.round(F.t * 10) / 10, d: Math.round(F.dist), car: this.pid }; add(F.end === 'away' ? '逃げ切り' : `${Math.floor(F.t)} 秒逃走`, FLEE_PAY[m]); if (F.broke) add(`検問の突破 ${F.broke} 回`, F.broke * 220); }
    return { stars: m, place: F.end === 'away' ? 1 : 2, x: { flee: { t: F.t, d: F.dist, end: F.end, n: F.n, broke: F.broke, hits: F.hits, rec: rec && !!o, best: turn ? F.t : s.flee[k].t, D } } };
  },
});
{ // 変わり種レースの星を残す。順番に遊ぶときは、記録も報酬も動かさない
  const f0 = Game.prototype.finish; Game.prototype.finish = function () {
    const ev = this.ev, R = this.R, s = this.save; if (ev.turn) { const P = R.player, q = ['trick', 'flee'].includes(ev.mode) ? this.funFinish(ev, R, () => {}) : null, x = q?.x || {}, v = x.trick ? x.trick.v : x.flee ? x.flee.t + x.flee.d * 1e-5 : R.rush ? R.rush.dist : ev.mode === 'drift' ? P.driftTotal : P.best ?? null; return { ev, turn: 1, v, x, rows: [], sum: 0, P }; }
    if (ev.fun) { const st = this.finPlace <= 3 ? 4 - this.finPlace : 0, o = s.fun[ev.fun] || 0; s.fun[ev.fun] = Math.max(o, st); const r = f0.call(this); r.funUp = st > o; return r; } return f0.call(this);
  };
}
TIPS.push('道具レースでは、後ろを走るほど追い上げる道具が出ます。', '油は、曲がりの出口に置くと避けられにくくなります。', '車ボウリングは、真ん中より少しだけ横をねらうのがこつです。', 'ゼロヨンの変速は、針が黄色に入った瞬間がいちばん伸びます。', '逃げ切りでは、検問をきれいに抜けるとブーストが戻ります。', '「順番に遊ぶ」なら、1台の端末で4人まで競えます。', '大きな車ほど、ピンも玉もよく動きます。');
