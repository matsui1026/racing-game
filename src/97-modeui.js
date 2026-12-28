// ───────── ラリーと自由ドライブの画面 ─────────
const dia = g => `<svg viewBox="0 0 100 100" width="100%" height="100%"><g transform="rotate(45 50 50)"><rect x="16" y="16" width="68" height="68" rx="7" fill="#ffc400"/><rect x="19" y="19" width="62" height="62" rx="5" fill="none" stroke="#17181a" stroke-width="2.6"/></g>${g}</svg>`;
const NOTE_ICON = { j: dia('<path d="M20 62h14c9 0 9-20 17-20s7 20 15 20h14" fill="none" stroke="#17181a" stroke-width="8" stroke-linejoin="round"/>'), w: dia('<path d="M26 46q6-7 12 0t12 0 12 0 12 0M26 60q6-7 12 0t12 0 12 0 12 0" fill="none" stroke="#17181a" stroke-width="6" stroke-linecap="round"/>'), s: dia('<path d="M50 24v34" stroke="#17181a" stroke-width="10"/><path d="M50 66v9" stroke="#17181a" stroke-width="10"/>') };
const noteIcon = q => (q.k === 'c' ? cornerSVG(q.dir, q.sev) : NOTE_ICON[q.k]), condName = c => (c && c !== 'std' ? COND[c].n : ''), fmtGap = v => (v < 60 ? v.toFixed(2) : fmtTime(v)), DRIVE_COURSES = () => TRACKS.filter(t => t.id !== 'wangan'), MEDAL_C = ['#ffc400', '#c9d1da', '#d08a4c'];
Object.assign(ui, {
  condSeg(to) { return `<div class="seg" role="group" aria-label="時刻と天気">${Object.entries(COND).map(([k, c]) => `<button class="${this.cond === k ? 'on' : ''}" data-a="cond:${k}:${to}">${c.n}</button>`).join('')}</div>`; },
  diffSeg() { return `<div class="set1"><div class="seg">${Object.entries(DIFFS).map(([k, d]) => `<button class="${opt.diff === k ? 'on' : ''}" data-a="mdiff:${k}">${d.name}</button>`).join('')}</div></div>`; },
  voicePrep(e) { // 読み上げは、画面に触れた瞬間に一度呼んでおかないと、あとで声が出ない端末がある
    if (e?.mode !== 'rally' || opt.note !== 'both' || !('speechSynthesis' in window) || this.vp) return; try { const u = new SpeechSynthesisUtterance('　'); u.lang = 'ja-JP'; u.volume = 0; speechSynthesis.speak(u); this.vp = true; } catch {}
  },
  // ── ラリー
  r_rally() {
    const c = save.rally, L = $('#rally-l'), ssRow = (q, i, cls, r) => { const t = TRACKS.find(v => v.id === q[0]); return `<div class="${cls}">${shield(t.no, 34)}<span>${esc(t.name)}<small>${[q[1] ? '逆走' : '', condName(q[2]), surfName(trackDef(q[0], q[2]))].filter(Boolean).join('、')}</small></span><b class="n">${r}</b></div>`; };
    if (!c) { L.innerHTML = `<div class="setup">${carStrip(save.cur)}${this.diffSeg()}<p class="lead">1台ずつ走り、区間(SS)のタイムを積み上げて順位を決めます。助手席の声と標識が、次の曲がりを教えます。数字は1がいちばんきつい曲がりです。</p></div>` + RALLIES.map(r => `<button class="chap rly" data-a="rl:${r.id}"><header style="background:${THEME_BG[r.ss[0][0]]}"><div><h3>${esc(r.n)}</h3><p>${esc(r.d)}</p></div><b class="n">${r.ss.length}<small>SS</small></b></header><div class="recs"><span class="shs">${r.ss.map(q => shield(TRACKS.find(t => t.id === q[0]).no, 26)).join('')}</span><span>${save.rwin[r.id] ? `最高 <b class="n">${save.rwin[r.id]}</b> 位` : `優勝 ¥${fmtNum(r.pay)}`}</span></div></button>`).join(''); return; }
    const r = rallyOf(c), tb = c.i ? rallyTable(c) : null;
    L.innerHTML = `<div class="setup">${carStrip(c.car, null, '')}<p class="lead"><b>${esc(r.n)}</b>、全${r.ss.length}区間。1区間ごとに保存されます。車は最後まで固定です。</p>${this.diffSeg()}<div class="rds">${r.ss.map((q, i) => ssRow(q, i, i === c.i ? 'now' : i < c.i ? 'dn' : '', i < c.i ? fmtTime(c.me[i]) : i === c.i ? '次' : '')).join('')}</div><button class="go" data-a="rlrun">SS${c.i + 1} を走る</button></div><div class="cupt">${tb ? this.rlTb(tb) : ''}<button class="tx" data-a="rlquit">${this.rq ? 'もう一度押すと、途中経過を破棄します' : 'このラリーをやめる'}</button></div>`;
  },
  rlTb(tb) { return `<table class="ord cup rlt">${tb.map((q, i) => `<tr class="${q.me ? 'me' : ''}"><td class="n">${i + 1}</td><td class="cv">${carSVG(q.id, q.me ? carCol(q.id) : carById(q.id).color)}</td><td>${esc(q.n)}</td><td class="n">${i ? '+' + fmtGap(q.t - tb[0].t) : fmtTime(q.t)}</td></tr>`).join('')}</table>`; },
  resRally(r) {
    this.lastRes = r; const el = $('#res'), q = r.rally; $$('.scr').forEach(s => s.classList.remove('on')); this.cur = 'res';
    el.innerHTML = `<div class="rk sign"><b class="n">${q.over ? q.rank : r.place}</b><span>位<br>${q.over ? '総合' : `SS${q.i}`}</span></div><div class="low">${q.over && q.rank === 1 ? `<div class="sign unl med"><i></i><div><b>${esc(q.def.n)} 優勝</b><span>${esc(carById(q.car).name)}</span></div></div>` : ''}
    <h3 class="cph">${q.over ? '最終順位' : `総合 ${q.rank} 位(SS${q.i} まで)`}</h3>${this.rlTb(q.tb)}${q.i > 1 ? `<h3 class="cph">SS${q.i} の結果</h3>${this.rlTb(q.st)}` : ''}
    ${this.gainHTML(r)}<div class="rows">${r.rows.concat(r.pg?.rows || []).map(v => `<div><span>${esc(v[0])}</span><span class="n">¥${fmtNum(v[1])}</span></div>`).join('')}<div class="tt"><span>獲得賞金</span><span class="n">¥${fmtNum(r.sum + (r.pg?.pay || 0))}</span></div></div>
    <div class="acts"><button class="go" data-a="${q.over ? 'rlend' : 'rlnext'}">${q.over ? 'ラリーを終える' : '次の区間へ'}</button><button class="sub" data-a="replay">リプレイ</button><button class="sub" data-a="quit">ホームへ</button></div></div>`; el.classList.add('on'); this.gainRun(r, el);
  },
  // ── 自由ドライブ
  r_drive() {
    const L = $('#drive-l'), A = DRIVE_COURSES(), n = A.reduce((a, t) => a + (save.fr[t.id]?.st?.length || 0), 0); $('#drive-n').innerHTML = `印 <span class="n">${n} / ${A.length * 10}</span>`;
    L.innerHTML = `<div class="setup">${carStrip(save.cur)}${this.condSeg('drive')}<p class="lead">道を外れて、野も山も好きに走れます。スタンプ集め、ジャンプ台、荒野の競走をどうぞ。迷ったら「道へ戻る」。</p></div>` + A.map(t => { const f = { ...freshDrive(), ...save.fr[t.id] }; return `<button class="chap" style="display:block;width:100%;text-align:left" data-a="dr:${t.id}"><header style="background:${THEME_BG[t.id]}"><div>${shield(t.no, 44)}<h3>${esc(t.name)}</h3><p>${esc(t.place)}</p></div>${mapSVG(t.id)}</header><div class="recs"><span>スタンプ <span class="n">${f.st.length} / 10</span></span><span>${f.jump ? `最長ジャンプ <span class="n">${f.jump.toFixed(0)} m</span>` : f.km ? `走行 <span class="n">${f.km.toFixed(1)} km</span>` : 'まだ走っていません'}</span></div></button>`; }).join('');
  },

  // ── 走行中の表示
  hudRally(R, P, T, dt) {
    const E = this.el, c = save.rally, i = c ? c.i + 1 : 1, k = game.spT.length, d = k ? game.spT[k - 1] : null, left = clamp(T.len - Math.max(0, P.prog), 0, T.len);
    this.set('pos', `r${i}`, () => (E.pos.innerHTML = `<b class="n" style="font-size:44px">SS${i}</b><small>${esc(TRACKS.find(t => t.id === game.ev.track).name)}</small>`));
    const a = fmtTime(P.lap < 0 ? 0 : P.done ? P.best : P.lapT).slice(0, -1), b = `残り ${(left / 1000).toFixed(1)} km`, g = d == null ? '' : `<small class="${d < 0 ? 'g' : 'b'}">先頭と ${d < 0 ? '−' : '+'}${Math.abs(d).toFixed(2)}</small>`; this.set('tm', a + b + g, () => (E.tm.innerHTML = `<b>${a}</b><small>${b}</small>${g}`));
    this.set('rw', game.rewinds, v => { $('.n', E.rw).textContent = v; E.rw.classList.toggle('no', !v); }); this.set('wrong', P.wrongT > 1.2, v => E.wrong.classList.toggle('on', v)); this.set('cn', -1, () => E.corner.classList.remove('on'));
    const N = game.state === 'fin' ? [] : game.next || [], q = N[0]; this.set('nt', q ? q.i : -1, v => { E.note.classList.toggle('on', v >= 0); if (!q) return; const nx = N[1]; E.note.firstElementChild.innerHTML = `<span class="ic">${noteIcon(q)}</span><span class="tx2"><b class="n">${q.k === 'c' ? q.n : ''}</b><em>${q.sub || (q.dir > 0 ? '右' : '左')}</em><i class="n"></i></span>`; E.note.lastElementChild.innerHTML = nx ? `<span class="ic">${noteIcon(nx)}</span><b class="n">${nx.k === 'c' ? nx.n : ''}</b>` : ''; });
    if (q) this.set('nm', Math.max(0, Math.round(mod(q.i - P.idx + 4, T.N) * T.ds / 10) * 10), v => { const e = $('#note i'); if (e) e.textContent = v < 20 ? 'いま' : v + ' m'; });
    this.hudDrift(P, dt); this.hudMap(R, P);
  },
  hudDrive(R, P, T) {
    const E = this.el, D = R.drive, S = D.rec, A = D.run, n = D.stamps.length;
    this.set('pos', 'd' + S.st.length, () => (E.pos.innerHTML = `<b class="n">${S.st.length}</b><span class="n">/ ${n}</span><small>スタンプ</small>`));
    const a = A ? fmtTime(A.t).slice(0, -1) : S.jump ? `${S.jump.toFixed(0)} m` : '', k = A ? A.d.t.findIndex(v => A.t <= v) : -1, b = A ? `旗門 ${A.k} / 8` : S.jump ? '最長ジャンプ' : '', c = A ? `<small>${k < 0 ? 'メダル圏外' : `${'金銀銅'[k]} ${fmtTime(A.d.t[k]).slice(0, -1)}`}</small>` : ''; this.set('tm', a + b + c, () => (E.tm.innerHTML = `<b>${a}</b><small>${b}</small>${c}`));
    this.set('rw', 'road', () => E.rw.classList.remove('no')); this.set('wrong', false, () => E.wrong.classList.remove('on')); this.set('cn', -1, () => E.corner.classList.remove('on')); this.set('nt', -1, () => E.note.classList.remove('on'));
    const v = game.nav, on = v && game.state === 'run', yaw = opt.cam === 2 ? P.psi : game.cy, rt = -Math.cos(yaw), rz = Math.sin(yaw); this.set('nv', on ? v.k : '', q => { E.nav.classList.toggle('on', !!q); if (q) E.nav.lastElementChild.dataset.k = { stamp: '印', gate: '旗門', dash: '競走の入口' }[q]; });
    if (on) { const dx = v.q.x - P.x, dz = v.q.z - P.z, an = Math.atan2(dx * rt + dz * rz, dx * Math.sin(yaw) + dz * Math.cos(yaw)); E.nav.firstElementChild.style.transform = `rotate(${(an * 57.3).toFixed(0)}deg)`; this.set('nd', Math.round(v.d / 10) * 10, d => (E.nav.lastElementChild.innerHTML = `${E.nav.lastElementChild.dataset.k} <b class="n">${d}</b> m`)); }
    this.hudDrift(P, 0.045); if (this.dmT !== T) { const p = new Path2D(); for (let i = 0; i < T.N; i += 3) p[i ? 'lineTo' : 'moveTo'](T.x[i], T.z[i]); p.closePath(); this.dmP = p; this.dmT = T; }
    const g = E.map.getContext('2d'), s = 96 / 250, sn = Math.sin(yaw), cs = Math.cos(yaw), put = (x, z) => { const dx = x - P.x, dz = z - P.z; let u = (dx * rt + dz * rz) * s, w = -(dx * sn + dz * cs) * s; const l = Math.hypot(u, w), f = l > 84; if (f) { u *= 84 / l; w *= 84 / l; } return [96 + u, 96 + w, f]; };
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 192, 192); g.save(); g.beginPath(); g.arc(96, 96, 93, 0, 7); g.fillStyle = 'rgba(10,18,32,.5)'; g.fill(); g.clip(); g.setTransform(-cs * s, -sn * s, sn * s, -cs * s, 96 + (P.x * cs - P.z * sn) * s, 96 + (P.x * sn + P.z * cs) * s); g.lineJoin = 'round'; g.lineWidth = 15; g.strokeStyle = '#fff'; g.stroke(this.dmP); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
    const dot = (x, z, r, col, keep) => { const [u, w, f] = put(x, z); if (f && !keep) return; g.beginPath(); g.arc(u, w, f ? r * 0.62 : r, 0, 7); g.fillStyle = col; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(10,18,32,.8)'; g.stroke(); };
    for (const q of D.ramps) { const [u, w, f] = put(q.x, q.z); if (f) continue; g.beginPath(); g.moveTo(u, w - 8); g.lineTo(u + 7, w + 5); g.lineTo(u - 7, w + 5); g.fillStyle = '#ffc400'; g.fill(); } for (const d of D.dash) dot(d.g[0].x, d.g[0].z, 7, '#58a6ff'); for (const q of D.stamps) if (!S.st.includes(q.n)) dot(q.x, q.z, 7.5, '#ff4a3a', true); if (A) { const q = A.d.g[Math.min(8, A.k)]; dot(q.x, q.z, 9, '#ffc400', true); }
    for (const c of R.cars) if (c !== P) dot(c.x, c.z, 5, '#9fb4cc'); g.save(); g.translate(96, 96); g.rotate(-wrapPi(P.psi - yaw)); g.beginPath(); g.moveTo(0, -13); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.fillStyle = '#d7261b'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke(); g.restore();
  },
});
Object.assign(ui.act, {
  cond(k, to) { this.cond = k; this['r_' + to](); }, mdiff(k) { opt.diff = k; Store.save(save); const L = $('#rally-l'), t = L.scrollTop; this.r_rally(); L.scrollTop = t; },
  rl(id) { save.rally = makeRally(save, id); Store.save(save); this.r_rally(); $('#rally-l').scrollTop = 0; }, rlrun() { const e = rallyEvent(save); this.voicePrep(e); this.start(e); },
  rlquit() { if (!this.rq) { this.rq = true; return this.r_rally(); } this.rq = false; save.rally = null; Store.save(save); this.r_rally(); },
  rlnext() { const e = rallyEvent(save); if (!e) return this.act.rlend.call(this); this.start(e); }, rlend() { this.act.quit.call(this); this.show('rally'); },
  dr(id) { this.start({ id: 'drive', free: true, mode: 'drive', track: id, rev: false, cond: this.cond, laps: 1, n: 0, up: 0, sk: 0.93, reward: 0, lv: 2 }); },
});
