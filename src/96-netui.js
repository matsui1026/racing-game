// ───────── 通信対戦の画面 ─────────
const netCar = (p, me) => `${carSVG(p.car, p.col)}<span><b>${esc(p.name)}${me ? '<i class="you">あなた</i>' : ''}</b><small>${badge(p.car)}${esc(carById(p.car).name)}</small></span>`;
Object.assign(ui, {
  // ── 入口
  r_net() {
    if (!NET_OK) { $('#net-l').innerHTML = `<div class="setup"><p class="lead">この画面では通信対戦を使えません。SafariやChromeで次のページを開いてください。<br><b>${esc(PLAY_URL)}</b></p><button class="go" data-a="copy">リンクをコピー</button></div>`; this.shareText = PLAY_URL; return; }
    if (net.role && net.st !== 'lobby') { // 接続中
      const w = net.note, t = net.host ? '部屋をつくっています' : `部屋 ${net.code} につないでいます`, d = net.host ? '' : { away: '部屋をつくった人がゲームの画面を開くと、つながります。', path: 'つながりにくいようです。別の経路を試しています。', nosig: '電波の状態を確かめてください。', lost: 'つなぎ直しています。' }[w] || '数秒かかることがあります。';
      $('#net-l').innerHTML = `<div class="nwait"><div class="lane run"></div><h3>${t}</h3><p>${d}</p><button class="sub" data-a="ncancel">やめる</button></div>`; return;
    }
    const v = $('#n-code')?.value || this.ncode || '', mk = `<div class="set1 nb"><h4>友達をよぶ</h4><button class="go" data-a="ncreate">部屋をつくる</button><p>できたリンクを送るだけで、友達が入れます。</p></div>`,
      inn = `<div class="set1 nb"><h4><label for="n-code">番号で入る</label></h4><div class="jn"><input class="tin n" id="n-code" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="off" enterkeyhint="go" placeholder="6けた" value="${esc(v)}"><button class="go" data-a="njoin">入る</button></div><p>部屋をつくった人の画面に出ている番号です。</p></div>`;
    $('#net-l').innerHTML = `<div class="setup nset"><p class="lead">友達と同時に走れます。最大8人。</p>${net.err ? `<p class="nerr" role="alert">${esc(net.err)}</p>` : ''}
    <div class="set1"><h4><label for="n-name">名前(相手に表示されます)</label></h4><input class="tin" id="n-name" maxlength="10" autocomplete="off" enterkeyhint="done" placeholder="ゲスト" value="${esc(save.name)}"></div>
    ${this.ncode ? inn + mk : mk + inn}
    <p class="fine">走行データは参加者の端末どうしで直接やり取りします。接続のため、参加者の端末と接続の仲介サービスにIPアドレスが伝わります。知っている人と遊ぶ使い方をおすすめします。${save.netw ? `<br>通信対戦の優勝 ${save.netw} 回` : ''}</p></div>`;
    $('#n-name').onchange = e => { save.name = e.target.value.trim() ? cleanName(e.target.value) : ''; e.target.value = save.name; Store.save(save); }; for (const id of ['#n-name', '#n-code']) $(id).onkeydown = e => { if (e.key === 'Enter') { e.target.blur(); if (id === '#n-code') this.act.njoin.call(this); } };
  },
  // ── 部屋
  r_room() {
    if (!net.role) return; const h = net.host, c = net.cfg, t = trackOf(c.track), L = $('#room-l'), top = L.scrollTop, seg = (k, V, cur) => `<div class="seg">${V.map(([v, n]) => `<button class="${cur === v ? 'on' : ''}" data-a="ncfg:${k}:${v}">${n}</button>`).join('')}</div>`, P = net.players, rdy = P.filter(p => p.s && p.on && p.rdy).length, oth = P.filter(p => p.s && p.on).length, busy = net.race && !net.race.end || net.hostRace && !h, one = c.rule === 'one', hc = P.find(p => p.s === 0)?.car || save.cur, tot = P.some(p => p.pts);
    $('#room-n').innerHTML = `${P.filter(p => p.on).length}<small>/ ${NET.MAX} 人</small>`;
    L.innerHTML = `<div class="rcols"><div><button class="sign rcode" data-a="nshare"><span><small>部屋番号</small><b class="n">${net.code}</b></span><em>${ico('share')}友達をよぶ</em></button>
    <ul class="pl">${P.map(p => { const me = p.s === net.me; return `<li class="${me ? 'me' : ''}${p.on ? '' : ' off'}">${netCar(one ? { ...p, car: hc } : p, me)}<span class="ps">${tot ? `<b class="n">${p.pts}<small>点</small></b>` : ''}<small class="${p.on && (p.rdy || !p.s) ? 'ok' : ''}">${!p.on ? '通信待ち' : !p.s ? '部屋主' : p.rdy ? '準備完了' : '準備中'}</small></span>${h && p.s ? `<button class="kx" data-a="nkick:${p.s}" aria-label="${esc(p.name)} を部屋から外す"><svg class="ico" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>` : ''}</li>`; }).join('')}${P.length === 1 && h ? '<li class="em">友達が入ると、ここに表示されます。CPUを入れて一人で走ることもできます。</li>' : ''}</ul>
    <div class="stm">${STAMPS.map((s, i) => `<button data-a="nsay:${i}">${s}</button>`).join('')}</div></div>
    <div class="setup">${one && !h ? '' : `<div class="set1"><h4>${one ? '全員が乗る車' : 'あなたの車'}</h4>${carStrip(save.cur)}</div>`}
    ${h ? `<div class="set1"><h4>コース</h4><div class="trk">${allRoads().map(q => `<button class="${q.id === c.track ? 'on' : ''}" style="background:${trackBG(q.id)}" data-a="ncfg:track:${q.id}">${mapSVG(q.id)}<span>${esc(q.name)}</span></button>`).join('')}</div></div>
    <div class="set1">${seg('rev', [[0, '順走'], [1, '逆走']], +c.rev)}</div><div class="set1"><h4>周回</h4>${seg('laps', [[1, '1周'], [2, '2周'], [3, '3周'], [5, '5周']], c.laps)}</div>
    <div class="set1"><h4>車の決まり</h4>${seg('rule', Object.entries(NET_RULES).map(([k, r]) => [k, r.n]), c.rule)}<p>${NET_RULES[c.rule].d}</p></div>
    <div class="set1"><h4>CPUの車</h4>${seg('cpu', [[0, 'なし'], [2, '2台'], [4, '4台'], [7, '満員まで']], c.cpu)}</div><div class="set1"><h4>接触</h4>${seg('hit', [[1, 'あり'], [0, 'すり抜け']], +c.hit)}<p>${c.hit ? '車どうしがぶつかります。' : '相手の車をすり抜けます。通信が不安定なときに向いています。'}</p></div>`
    : `<div class="rsum"><header style="background:${trackBG(c.track)}"><div>${shield(t.no, 40)}<h3>${esc(t.name)}</h3></div>${mapSVG(c.track)}</header><p>${c.rev ? '逆走' : '順走'}、${c.laps}周。${NET_RULES[c.rule].n}、CPU ${c.cpu ? (c.cpu === 7 ? '満員まで' : c.cpu + '台') : 'なし'}、接触${c.hit ? 'あり' : 'なし'}</p></div>${t.mine && !save.roads.some(r => '~' + r.c === t.id) ? `<button class="sub" style="width:100%" data-a="mkkeep:${t.id}">この道をとっておく</button>` : ''}<p class="fine lt">コースや決まりは、部屋主が選びます。</p>`}</div></div>`; L.scrollTop = top;
    const can = 1 + rdy + Math.min(c.cpu, 7 - rdy) > 1; $('#room-a').innerHTML = busy ? `<p>${h ? '次のレースまでお待ちください' : 'レース中です。終わるまでお待ちください'}</p>` : h ? `<button class="go${oth > rdy ? ' wait' : ''}" data-a="ngo" ${can ? '' : 'disabled'}>${!can ? (oth ? '友達の準備を待っています' : '友達を待っています') : oth > rdy ? '準備中の人を待たずに始める' : 'レースを始める'}</button>` : `<button class="go${net.rdy ? ' wait' : ''}" data-a="nready">${net.rdy ? '準備完了。開始を待っています' : '準備完了にする'}</button>`;
  },
  netChange() { if (this.cur === 'net') this.r_net(); else if (this.cur === 'room') { if (!net.role) return; this.r_room(); } else if (this.cur === 'res' && game.ev?.net) this.netTable(); if (net.host && net.st === 'lobby' && this.cur === 'net') this.netEnter(); },
  netEnter() { this.ncode = ''; if (this.cur !== 'net' && this.cur !== 'home') return; $('#ctl').classList.remove('on'); this.stack = ['home']; this.show('room', false); $('#room-l').scrollTop = 0; game.audio.play('ok'); },
  netFail(msg) { this.reopen = null; if (game.R && !game.ev?.net) return this.toast(msg); if (game.R) { this.netQuitRace(); } this.closeSheet(); $$('.modal').forEach(m => m.classList.remove('on')); this.stack = ['home']; this.show('net', false); $('#net-l').scrollTop = 0; },
  netLink(code) { if (!NET_OK || game.racing || net.role) return this.toast(net.role ? 'いまの部屋を出てから、リンクを開いてください' : 'ホームに戻ってから、リンクを開いてください'); this.ncode = code; this.stack = ['home']; if (save.name) net.join(code); this.show('net', false); if (!save.name) this.toast('名前を決めて「入る」を押してください', 3200); },
  netSay(n, i) { this.toast(`${n}「${STAMPS[i]}」`, 1700); game.audio.play('tap'); },
  // ── レースの開始と終了
  async netStart(ev) {
    this.reopen = null; if (game.R) this.netQuitRace(); this.stack = []; clearTimeout(this.pt); await this.start(ev); if (net.race !== ev.race || game.ev !== ev) return; if (!net.role) { this.netQuitRace(); return this.show('net', false); } net.loaded();
  },
  netQuitRace() { if (game.state === 'replay') game.replayStop(); game.paused = false; $$('.modal').forEach(m => m.classList.remove('on')); this.wl?.release?.(); game.endRace(); game.showcase(save.cur, carCol(save.cur)); game.snapCam = true; game.audio.setTrack('menu'); $('#tags').innerHTML = ''; this.tg = null; },
  netPause() { $('#pause').innerHTML = `<div class="box sign"><h2>メニュー</h2><p>通信対戦では、レースは止まりません。</p><button class="go" data-a="resume">走行に戻る</button><button class="sub" data-a="cam">視点:${['追従', '遠め', 'ボンネット'][opt.cam]}</button>${opt.ctl === 'tilt' ? '<button class="sub" data-a="tcen">いまの傾きを中央にする</button>' : ''}<button class="sub" data-a="nleave">${net.host ? '部屋を閉じる' : '部屋を出る'}</button></div>`; $('#pause').classList.add('on'); },
  netRes() {
    if (net.race?.solo) net.localEnd(); $$('.scr').forEach(s => s.classList.remove('on')); $('#pause').classList.remove('on'); this.cur = 'res'; const el = $('#res'); el.innerHTML = '<div class="rk sign" id="n-pl"></div><div class="low"><div id="n-tb"></div></div>'; el.classList.add('on'); this.netTable();
  },
  netTable() {
    const r = game.ev?.race, R = game.R, box = $('#n-tb'); if (!r || !R || !box) return; const e = r.end, L = e ? e.rows.map(q => ({ ...q, c: net.car(q.s) })).filter(q => q.c) : net.rank().map((c, i) => ({ s: net.slot(c), p: i + 1, t: c.done ? c.finishT : null, d: c.out, c })), my = L.find(q => q.c === R.player), left = L.filter(q => !q.t && !q.d && q.c.human).length;
    $('#n-pl').innerHTML = `<b class="n">${my?.p || R.pos}</b><span>位<br>${!e ? '暫定' : my?.p === 1 ? '優勝' : my?.t ? '完走' : '時間切れ'}</span>`; const tot = new Map(net.players.map(p => [p.s, p.pts]));
    box.innerHTML = `<h3 class="cph">${e ? 'レース結果' : `ゴールを待っています(残り ${left} 人)`}</h3>${e ? '' : `<p class="fine lt">最初のゴールから${NET.LIMIT}秒で締め切ります。</p>`}<table class="ord cup net">${L.map(q => `<tr class="${q.c === R.player ? 'me' : ''}"><td class="n">${q.p}</td><td class="cv">${carSVG(q.c.spec.id, q.c.color || r.grid.find(g => g.s === q.s)?.col)}</td><td>${esc(q.c === R.player ? cleanName(save.name) : q.c.name)}<small>${q.c.human || q.c === R.player ? '' : 'CPU '}${esc(q.c.spec.name)}</small></td><td class="n"><span>${q.d ? '離脱' : q.t ? fmtTime(q.t) : e ? '時間切れ' : '走行中'}</span>${e && !r.solo ? `<small>+${q.g}${tot.has(q.s) ? ` 合計 ${tot.get(q.s)}` : ''}</small>` : ''}</td></tr>`).join('')}</table>
    ${r.pay ? `<div class="rows"><div class="tt"><span>獲得賞金</span><span class="n">¥${fmtNum(r.pay)}</span></div></div>` : ''}<div class="acts">${r.solo ? '<button class="go" data-a="quit">ホームへ</button>' : `<button class="go" data-a="nroom" ${e ? '' : 'disabled'}>部屋に戻る</button>`}${e ? `<button class="sub" data-a="replay">リプレイ</button>` : ''}${r.solo ? '' : `<button class="sub" data-a="nleave">${net.host ? '部屋を閉じる' : '部屋を出る'}</button>`}</div>${e && !r.solo ? `<div class="stm lt">${STAMPS.map((s, i) => `<button data-a="nsay:${i}">${s}</button>`).join('')}</div>` : ''}`;
  },
  // ── 走行中に、相手の頭上へ名前を出す
  tags() {
    const R = game.R, P = R.player, box = $('#tags'), v = (this.tv = this.tv || new V3()); if (!this.tg || this.tg.R !== R) { box.innerHTML = ''; this.tg = { R, L: R.cars.filter(c => c !== P && c.human).map(c => { const e = document.createElement('div'), i = document.createElement('i'); e.textContent = c.name; i.style.background = c.color; e.prepend(i); box.append(e); return { c, e }; }) }; }
    for (const { c, e } of this.tg.L) { const d = Math.hypot(c.x - P.x, c.z - P.z); v.set(c.x, c.y + 1.9, c.z).project(game.cam); const on = !c.gone && d < 140 && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1 && ['run', 'grid', 'intro'].includes(game.state); e.style.opacity = on ? clamp(1.25 - d / 140, 0.25, 1) : 0; if (on) e.style.transform = `translate(${((v.x + 1) / 2 * game.w).toFixed(1)}px,${((1 - v.y) / 2 * game.h).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(1.15 - d / 160, 0.72, 1).toFixed(2)})`; e.classList.toggle('lag', !!c.lag); }
  },
});
Object.assign(ui.act, {
  ncreate() { this.netName(); net.create(); }, njoin() { this.netName(); const c = ($('#n-code')?.value || '').normalize('NFKC').replace(/\D/g, ''); if (c.length !== 6) return this.toast('6けたの番号を入れてください'); this.ncode = c; net.join(c); }, ncancel() { net.leave(true); this.r_net(); },
  ncfg(k, v) { net.setCfg(k, k === 'track' || k === 'rule' ? v : k === 'hit' || k === 'rev' ? v === '1' : +v); }, nkick(s) { net.kick(+s); }, nsay(i) { net.say(+i); },
  nready() { // iPhone では、傾きと音の許可に「押す操作」が必要なので、ここで済ませる
    if (net.rdy) return net.ready(false); const go = () => { if (net.role === 'guest') net.ready(true); if (this.cur === 'room') this.r_room(); }; this.netCtl(go);
  },
  ngo() { this.netCtl(() => { if (net.host && !net.hostStart()) this.toast('走る人がいません'); }); },
  nshare() { const url = `${PLAY_URL}#r=${net.code}`; this.shareUrl = url; this.shareMsg = `峠レコードで一緒に走ろう。部屋番号は ${net.code}`; this.shareText = `${this.shareMsg}\n${url}`; if (navigator.share) this.send(); else this.copy(); },
  nroom() { if (!net.role) return this.act.quit.call(this); this.netQuitRace(); this.stack = ['home']; this.show('room', false); $('#room-l').scrollTop = 0; },
  nleave() { if (!this.nq) { this.nq = true; setTimeout(() => (this.nq = false), 2600); return this.toast(net.host && net.players.length > 1 ? 'もう一度押すと、部屋を閉じて全員が抜けます' : 'もう一度押すと、部屋を出ます', 2400); } this.nq = false; net.leave(true); if (game.R) this.netQuitRace(); this.home(); },
});
Object.assign(ui, {
  netName() { const e = $('#n-name'); if (e) { save.name = e.value.trim() ? cleanName(e.value) : ''; Store.save(save); } net.err = ''; },
  netCtl(f) { if (!save.seen.ctl && matchMedia('(pointer:coarse)').matches) { this.after = f; return this.pickCtl(); } if (opt.ctl === 'tilt' && !game.input.tilt.has) { game.input.tilt.enable().then(r => { if (r === 'ok') f(); else { this.after = f; this.tiltFail(r); } }); return; } f(); },
});
