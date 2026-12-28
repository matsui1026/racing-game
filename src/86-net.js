// ───────── 通信対戦 ─────────
/* 端末どうしを WebRTC で直接つなぐ。外部のサーバー(PeerServer の公開版)は、最初に互いを見つけるためだけに使う。
   ・部屋主が中継役。各端末は自分の車だけを計算し、1秒に20回、位置と速度を送る。CPUの車は部屋主が計算する
   ・相手の車は netStep が「届いた位置 + 経過時間ぶんの予測」で動かす
   ・時計は部屋主に合わせ、全員が同じ瞬間にスタートする
   外から届く値は必ず検査してから使う */
const NET = { V: 3, MAX: 8, CD: 0.85 * 3.65, HZ: 20, REC: 34, HOST: 'wss://0.peerjs.com/peerjs', PRE: 'touge-record-1-', WAIT: 40, LIMIT: 60,
  ICE: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };
const NET_OK = !window.claude && !/claude/.test(location.hostname) && 'RTCPeerConnection' in window;
const NET_RULES = {
  bop: { n: '性能調整', d: '好きな車で参加。全員の1周の速さをそろえます(改造なし)。' },
  one: { n: 'ワンメイク', d: '全員が部屋主と同じ車、同じ性能で走ります。' },
  raw: { n: 'そのまま', d: '自分の車を、改造した性能のまま持ち込みます。' },
};
const STAMPS = ['よろしく', 'ナイス', 'もう一回', '少し待って'], NET_PAY = [3200, 2300, 1700, 1300, 1000, 800, 700, 600];
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), b => (b % 36).toString(36)).join('');
const cleanName = s => [...String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').trim()].slice(0, 10).join('') || 'ゲスト';
const upBits = up => PARTS.reduce((v, p, i) => v | ((up?.[p.id] || 0) & 3) << (i * 2), 0), upObj = b => Object.fromEntries(PARTS.map((p, i) => [p.id, b >> (i * 2) & 3]));
const cleanCar = o => ({ name: cleanName(o.name), car: typeof o.car === 'string' && carById(o.car) ? o.car : 'hayate', col: /^#[0-9a-f]{6}$/i.test(o.col) ? o.col : '#e9ebee', up: (o.up | 0) & 255, look: cleanLook(o.look) });
const cleanCfg = o => ({ track: TRACKS.some(t => t.id === o?.track) ? o.track : 'coast', rev: !!o?.rev, laps: clamp(o?.laps | 0, 1, 9) || 3, rule: Object.hasOwn(NET_RULES, o?.rule) ? o.rule : 'bop', cpu: clamp(o?.cpu | 0, 0, 7), hit: o?.hit !== false });

/* 仲介サーバーとの接続。切れても部屋が開いている間はつなぎ直す */
class Signal {
  constructor(id, on) { this.id = id; this.on = on; this.tok = rid(); this.n = 0; this.open(); }
  open(force) {
    if (this.dead || !force && this.w && this.w.readyState < 2) return; clearTimeout(this.rt); let w; const o = this.w; try { w = this.w = new WebSocket(`${NET.HOST}?key=peerjs&id=${this.id}&token=${this.tok}&version=1.5.5`); } catch { return this.on.down?.(); }
    if (o) try { o.close(); } catch {}
    w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (w !== this.w || !m) return; if (m.type === 'OPEN') { this.n = 0; this.up = true; this.on.open?.(); } else if (m.type === 'ID-TAKEN') { this.close(); this.on.taken?.(); } else if (m.src && m.type !== 'ERROR') this.on.msg?.(m.type, String(m.src), m.payload || {}); };
    w.onclose = () => { if (w !== this.w) return; this.up = false; clearInterval(this.hb); if (this.dead) return; if (this.n++ > 1) this.on.down?.(); this.rt = setTimeout(() => this.open(), Math.min(8000, 600 * 2 ** this.n)); };
    clearInterval(this.hb); this.hb = setInterval(() => w.readyState === 1 && w.send('{"type":"HEARTBEAT"}'), 5000);
  }
  send(type, dst, payload) { if (this.w?.readyState === 1) this.w.send(JSON.stringify({ type, dst, payload })); }
  close() { this.dead = true; clearTimeout(this.rt); clearInterval(this.hb); try { this.w?.close(); } catch {} }
}
/* 1台ぶんの接続。c=確実に届く連絡用、s=遅れるくらいなら捨てる走行データ用 */
class Link {
  constructor(sig, dst, cid, offer, on) {
    this.sig = sig; this.dst = dst; this.cid = cid; this.on = on; this.q = Promise.resolve(); this.ice = []; this.t0 = performance.now(); const pc = (this.pc = new RTCPeerConnection({ iceServers: NET.ICE }));
    this.c = pc.createDataChannel('c', { negotiated: true, id: 0 }); this.s = pc.createDataChannel('s', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }); this.s.binaryType = 'arraybuffer';
    this.c.onopen = () => { this.ok = true; on.open?.(this); }; this.c.onclose = () => this.close(); this.c.onmessage = e => { if (typeof e.data !== 'string' || e.data.length > 9000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') on.msg(this, m); }; this.s.onmessage = e => e.data instanceof ArrayBuffer && on.state(this, e.data);
    pc.onicecandidate = e => e.candidate && sig.send('CANDIDATE', dst, { type: 'data', connectionId: cid, candidate: e.candidate }); pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') this.close(); };
    if (!offer) this.run(async () => { await pc.setLocalDescription(await pc.createOffer()); sig.send('OFFER', dst, { type: 'data', connectionId: cid, label: cid, reliable: true, serialization: 'json', sdp: pc.localDescription }); });
    else this.run(async () => { await pc.setRemoteDescription(offer); await pc.setLocalDescription(await pc.createAnswer()); sig.send('ANSWER', dst, { type: 'data', connectionId: cid, sdp: pc.localDescription }); await this.flush(); });
  }
  run(f) { this.q = this.q.then(() => !this.dead && f()).catch(e => { console.warn('通信', e?.message || e); }); }
  async flush() { this.rem = true; for (const c of this.ice.splice(0)) await this.pc.addIceCandidate(c).catch(() => {}); }
  signal(type, p) { if (type === 'ANSWER' && p.sdp) this.run(async () => { if (this.pc.signalingState !== 'have-local-offer') return; await this.pc.setRemoteDescription(p.sdp); await this.flush(); }); else if (type === 'CANDIDATE' && p.candidate) this.run(async () => { if (this.rem) await this.pc.addIceCandidate(p.candidate).catch(() => {}); else if (this.ice.length < 60) this.ice.push(p.candidate); }); }
  send(m) { if (this.c.readyState === 'open') try { this.c.send(JSON.stringify(m)); } catch {} }
  bin(b) { if (this.s.readyState === 'open' && this.s.bufferedAmount < 6000) try { this.s.send(b); } catch {} }
  close() { if (this.dead) return; this.dead = true; this.ok = false; try { this.pc.close(); } catch {} this.on.close?.(this); }
}

const net = {
  role: null, code: '', me: 0, st: '', players: [], cfg: null, race: null, off: 0, smp: [], links: new Set(), names: [],
  get host() { return this.role === 'host'; },
  change() { ui.netChange?.(); },
  now() { return performance.now() + this.off; }, raceT() { return this.race?.go == null ? -1e6 : (this.now() - this.race.go) / 1000; }, canGo() { return this.raceT() >= -NET.CD; },
  mine() { return { name: cleanName(save.name), car: save.cur, col: save.cars[save.cur]?.color || carById(save.cur).color, up: upBits(save.cars[save.cur]?.up), look: cleanLook(save.cars[save.cur]?.look) }; },
  begin(role) { this.role = role; this.st = 'lobby'; this.err = ''; this.race = null; this.off = 0; this.smp = []; this.tk = performance.now(); clearInterval(this.iv); this.iv = setInterval(() => this.tick(), 500); },

  // ── 部屋をつくる
  create(retry = 0) {
    this.leave(true); this.begin('host'); this.st = 'open'; this.me = 0; this.cfg = cleanCfg(save.netc || { track: 'coast', laps: 3, cpu: 0 }); this.players = [{ s: 0, uid: '', ...this.mine(), rdy: true, pts: 0, on: true }]; this.ban = new Set(); this.nrace = 0;
    const b = crypto.getRandomValues(new Uint32Array(1))[0]; this.code = String(100000 + b % 900000);
    this.sig = new Signal(NET.PRE + this.code, {
      open: () => { if (this.st === 'open') this.st = 'lobby'; this.err = ''; this.change(); }, taken: () => (retry < 4 && this.st === 'open' ? this.create(retry + 1) : this.fail('部屋をつくれませんでした。もう一度お試しください。')),
      down: () => { if (this.st === 'open') this.fail('接続できませんでした。電波の状態を確かめて、もう一度お試しください。'); },
      msg: (type, src, p) => { if (type === 'OFFER' && p.sdp && typeof p.connectionId === 'string') { if (this.links.size > 20) return; for (const l of this.links) if (l.dst === src) l.close(); const L = new Link(this.sig, src, p.connectionId, p.sdp, { msg: (l, m) => this.fromGuest(l, m), state: (l, b) => this.guestState(l, b), close: l => { this.links.delete(l); const q = this.players.find(x => x.link === l); if (q) { q.link = null; q.on = false; q.gone = performance.now(); this.cast(); } } }); this.links.add(L); } else for (const l of this.links) if (l.dst === src && l.cid === p.connectionId) l.signal(type, p); },
    }); this.change();
  },
  fromGuest(l, m) {
    const q = this.players.find(x => x.link === l); if (q) q.seen = performance.now();
    if (m.k === 'hello') {
      if (m.v !== NET.V) return this.refuse(l, 'ver'); const uid = String(m.uid || '').slice(0, 24); if (!uid || this.ban.has(uid)) return this.refuse(l, 'kick'); let p = this.players.find(x => x.uid === uid);
      if (!p) { if (this.players.length >= NET.MAX) return this.refuse(l, 'full'); let s = 1; while (this.players.some(x => x.s === s)) s++; p = { s, uid, pts: 0, rdy: false }; this.players.push(p); } if (p.link && p.link !== l) { const o = p.link; p.link = null; o.close(); }
      Object.assign(p, cleanCar(m), { link: l, on: true, seen: performance.now() }); p.name = this.uniq(p); this.cast(); if (this.race && !this.race.end && this.race.grid.some(g => g.s === p.s) && this.race.go != null) l.send({ k: 'go', id: this.race.id, at: this.race.go }); return;
    }
    if (!q) return; if (m.k === 'p') l.send({ k: 'q', t: +m.t || 0, h: performance.now() });
    else if (m.k === 'me') { Object.assign(q, cleanCar(m)); q.name = this.uniq(q); q.rdy = !!m.rdy; this.cast(); }
    else if (m.k === 'say') { const i = m.i | 0; if (STAMPS[i] && performance.now() - (q.sayT || -1e4) > 900) { q.sayT = performance.now(); this.send({ k: 'say', s: q.s, i }); ui.netSay(q.name, i); } }
    else if (m.k === 'loaded') { if (this.race && m.id === this.race.id) this.race.ok.add(q.s); }
    else if (m.k === 'fin') this.gotFin(q.s, m);
    else if (m.k === 'bye') { this.players = this.players.filter(x => x !== q); q.link = null; this.drop(q.s); l.close(); this.cast(); ui.toast(`${q.name} が退出しました`); }
  },
  refuse(l, why) { l.send({ k: 'no', why }); setTimeout(() => l.close(), 800); },
  uniq(p) { let n = p.name, i = 2; while (this.players.some(x => x !== p && x.name === n)) n = [...p.name].slice(0, 9).join('') + i++; return n; },
  send(m) { for (const p of this.players) p.link?.send(m); },
  cast() { const ps = this.players.map(p => ({ s: p.s, name: p.name, car: p.car, col: p.col, up: p.up, look: p.look, rdy: !!p.rdy, pts: p.pts, on: !!p.on })); for (const p of this.players) p.link?.send({ k: 'room', st: this.race && !this.race.end ? 'race' : 'lobby', cfg: this.cfg, ps, you: p.s, n: this.nrace }); this.change(); },
  setCfg(k, v) { if (!this.host) return; this.cfg = cleanCfg({ ...this.cfg, [k]: v }); save.netc = this.cfg; Store.save(save); this.cast(); },
  kick(s) { const p = this.host && this.players.find(x => x.s === s && s); if (!p) return; this.ban.add(p.uid); this.players = this.players.filter(x => x !== p); const l = p.link; p.link = null; if (l) this.refuse(l, 'kick'); this.drop(s); this.cast(); },

  // ── 部屋に入る
  join(code) { this.leave(true); this.begin('guest'); this.st = 'join'; this.code = code; this.uid = rid(); this.players = []; this.cfg = cleanCfg({}); this.rdy = false; this.dial(); this.change(); },
  dial() { // 部屋主が席を外していることがあるので、しばらく呼び続ける
    clearTimeout(this.dt); this.sig?.close(); const old = this.link; this.link = null; old?.close(); const t0 = performance.now(), mine = (this.dn = (this.dn || 0) + 1); let fails = 0; this.dialing = true;
    const dst = NET.PRE + this.code, sig = (this.sig = new Signal('g' + rid(), { open: () => call(), down: () => { if (this.dn === mine && this.st === 'join') this.note = 'nosig'; this.change(); },
      msg: (type, src, p) => { if (this.dn !== mine) return; if (type === 'EXPIRE') { this.note = 'away'; this.change(); if (!this.link?.ok) again(1500); } else if (this.link && p.connectionId === this.link.cid) this.link.signal(type, p); } }));
    const over = () => performance.now() - t0 > NET.WAIT * (this.st === 'join' ? 3000 : 1000), again = ms => { clearTimeout(this.dt); this.dt = setTimeout(call, ms); };
    const call = () => {
      if (this.dn !== mine || this.role !== 'guest' || this.link?.ok) return; if (over()) return this.giveUp(); const o = this.link; this.link = null; o?.close(); if (o?.rem) { this.note = 'path'; if (++fails > 2) return this.giveUp(); this.change(); } // 返事は来たのに、直接つながらなかった
      this.link = new Link(sig, dst, 'c' + rid(), null, { open: l => { if (this.dn !== mine) return; clearTimeout(this.dt); this.dialing = false; this.note = ''; this.pong = performance.now(); this.smp = []; l.send({ k: 'hello', v: NET.V, uid: this.uid, ...this.mine() }); for (let i = 0; i < 5; i++) setTimeout(() => this.ping(), i * 120); setTimeout(() => l.ok && sig.close(), 4000); },
        msg: (l, m) => l === this.link && this.fromHost(m), state: (l, b) => l === this.link && this.readState(b, -1), close: l => { if (l !== this.link || this.dn !== mine || this.role !== 'guest') return; if (this.dialing) { if (l.rem) { this.link = l; } again(1200); } else { this.note = 'lost'; this.change(); this.dial(); } } });
      if (sig.up) again(15000);
    };
    again(9000);
  },
  giveUp() { const w = this.note; if (this.race && !this.race.end) return this.lost('部屋との接続が切れました'); this.fail(w === 'away' || !w ? '部屋が見つかりませんでした。番号と、部屋をつくった人がゲームの画面を開いているかを確かめてください。' : w === 'nosig' ? '接続できませんでした。電波の状態を確かめて、もう一度お試しください。' : w === 'lost' ? '部屋との接続が切れました。' : '相手の端末と直接つながりませんでした。同じWi-Fiに入るか、別の回線で試すと、つながることがあります。'); },
  ping() { this.link?.send({ k: 'p', t: performance.now() }); },
  fromHost(m) {
    this.pong = performance.now();
    if (m.k === 'q') { const n = performance.now(), rtt = n - (+m.t || n); if (rtt < 0 || rtt > 4000 || !isFinite(m.h)) return; this.rtt = rtt; this.smp.push([rtt, m.h + rtt / 2 - n]); if (this.smp.length > 12) this.smp.shift(); const b = this.smp.reduce((a, c) => (c[0] < a[0] ? c : a))[1], d = b - this.off; this.off += Math.abs(d) > 120 || !this.race || this.race.end || this.race.go == null ? d : clamp(d, -5, 5); }
    else if (m.k === 'room') {
      if (!Array.isArray(m.ps)) return; this.cfg = cleanCfg(m.cfg); this.me = clamp(m.you | 0, 1, 99); this.nrace = m.n | 0; this.hostRace = m.st === 'race'; this.players = m.ps.slice(0, NET.MAX).map(p => ({ s: clamp(p.s | 0, 0, 99), ...cleanCar(p), rdy: !!p.rdy, pts: p.pts | 0, on: !!p.on })); const q = this.players.find(p => p.s === this.me); if (q) this.rdy = q.rdy;
      if (this.st === 'join') { this.st = 'lobby'; ui.netEnter(); } this.change();
    } else if (m.k === 'race') this.startRace(m);
    else if (m.k === 'go') { if (this.race?.id === m.id && isFinite(m.at)) this.race.go = +m.at; }
    else if (m.k === 'fin') this.setFin(m.s | 0, +m.t); else if (m.k === 'drop') this.setDrop(m.s | 0);
    else if (m.k === 'end') this.setEnd(m); else if (m.k === 'say') { const p = this.players.find(x => x.s === m.s); if (p && m.s !== this.me && STAMPS[m.i | 0]) ui.netSay(p.name, m.i | 0); }
    else if (m.k === 'no') this.fail({ ver: 'ゲームの版が違います。二人ともページを読み込み直してください。', full: '部屋が満員です(8人まで)。', kick: 'この部屋には入れません。' }[m.why] || '部屋に入れませんでした。');
    else if (m.k === 'bye') { if (this.race && !this.race.end) this.lost('部屋主が退出しました'); else this.fail('部屋主が部屋を閉じました。'); }
  },
  sync() { if (this.host) { const p = this.players[0]; if (p) Object.assign(p, this.mine()), (p.name = this.uniq(p)); this.cast(); } else if (this.role) this.link?.send({ k: 'me', ...this.mine(), rdy: this.rdy }); },
  ready(v) { this.rdy = v; const q = this.players.find(p => p.s === this.me); if (q) q.rdy = v; this.sync(); this.change(); },
  say(i) { if (performance.now() - (this.sayT || -1e4) < 1000) return; this.sayT = performance.now(); if (this.host) this.send({ k: 'say', s: 0, i }); else this.link?.send({ k: 'say', i }); ui.netSay(cleanName(save.name), i); },
  leave(quiet) { if (!this.role) return; if (this.host) this.send({ k: 'bye' }); else this.link?.send({ k: 'bye' }); const L = [...this.links, this.link], s = this.sig; this.stop(); setTimeout(() => { for (const l of L) l?.close(); s?.close(); }, 250); if (!quiet) this.change(); },
  stop() { this.role = null; this.dn = (this.dn || 0) + 1; clearTimeout(this.dt); clearInterval(this.iv); this.links = new Set(); this.link = null; this.sig = null; this.players = []; this.st = ''; this.note = ''; },
  fail(msg) { const L = [...this.links, this.link], s = this.sig; this.stop(); for (const l of L) l?.close(); s?.close(); this.err = msg; ui.netFail(msg); },
  lost(msg) { const r = this.race, L = this.link, s = this.sig; this.stop(); L?.close(); s?.close(); ui.toast(msg + '。このまま最後まで走れます', 4200); r.solo = true; if (r.go == null) return ui.netFail(msg + '。'); for (const c of game.R?.cars || []) if (c.net && !c.done) c.out = c.gone = true; if (game.R?.player.done) this.localEnd(); },
  localEnd() { if (this.race && !this.race.end) { this.race.end = { rows: this.rank().map((c, i) => ({ s: this.slot(c), p: i + 1, t: c.done ? c.finishT : null, d: !!c.out, g: 0 })) }; this.change(); } },

  // ── レース
  slot(c) { return c === game.R.player ? this.me : c.slot; }, car(s) { return game.R?.cars.find(c => this.slot(c) === s); },
  hostStart() {
    if (this.race && !this.race.end) return false;
    const P = this.players.filter(p => p.on && (p.s === 0 || p.rdy)), c = this.cfg, n = Math.min(c.cpu, NET.MAX - P.length); if (P.length + n < 2) return false; Object.assign(P[0], this.mine()); P[0].name = this.uniq(P[0]);
    const T = buildTrack(TRACKS.find(t => t.id === c.track), c.rev), hc = carById(P[0].car), sh = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]), k = classIdx(hc), names = sh(RIVALS.filter(q => !P.some(p => p.name === q))), pool = sh(CARS.filter(q => Math.abs(classIdx(q) - k) <= (c.rule === 'raw' ? 0 : 1)));
    const grid = Array.from({ length: n }, (_, i) => { const q = pool[i % pool.length]; return { s: 100 + i, name: names[i], car: q.id, col: q.color, up: 0, bot: true, ds: 0.02 - 0.04 * i / Math.max(1, n - 1) }; }); // CPUを前に置き、参加者は累計点の低い順に続く
    for (const p of sh(P).sort((a, b) => a.pts - b.pts)) grid.push({ s: p.s, name: p.name, car: p.car, col: p.col, up: c.rule === 'raw' ? p.up : 0, look: p.look }); const used = new Set(); if (c.rule === 'one') for (const g of grid) g.car = hc.id;
    for (const g of grid.slice().sort((a, b) => !!a.bot - !!b.bot)) { let key = g.car + g.col; if (used.has(key)) { g.col = PAINT_SEQ.map(i => PAINTS[i]).find(q => !used.has(g.car + q)) || g.col; key = g.car + g.col; } used.add(key); }
    if (c.rule === 'bop') { const L = grid.map(g => lapEst(T, carSpec(carById(g.car)))), H = L.filter((_, i) => !grid[i].bot), tg = Math.exp(H.reduce((a, v) => a + Math.log(v), 0) / H.length); grid.forEach(g => (g.m = +balanceTo(T, carSpec(carById(g.car)), tg).bop.toFixed(5))); }
    const m = { k: 'race', id: (this.nrace = this.nrace + 1), cfg: c, sk: 0.93 + DIFFS[save.opt.diff].skill, grid }; this.startRace(m); this.race.t0 = performance.now(); for (const p of P) p.link?.send(m); this.cast(); return true;
  },
  startRace(m) {
    const G = Array.isArray(m.grid) ? m.grid.slice(0, NET.MAX).map(g => ({ s: clamp(g.s | 0, 0, 120), ...cleanCar(g), bot: !!g.bot, ds: clamp(+g.ds || 0, -0.1, 0.1), m: clamp(+g.m || 1, 0.3, 2.4) })) : [], c = cleanCfg(m.cfg); if (G.length < 2 || !G.some(g => g.s === this.me)) return;
    this.race = { id: m.id | 0, grid: G, go: null, ok: new Set(), fin: new Map(), drop: new Set(), raw: new Map(), last: new Map(), sent: new Set(), end: null, st: 0 }; if (game.state === 'replay') game.replayStop();
    ui.netStart({ id: 'net', net: true, free: true, mode: 'race', track: c.track, rev: c.rev, laps: c.laps, n: G.length - 1, rule: c.rule, hit: c.hit, sk: clamp(+m.sk || 0.9, 0.6, 1.02), up: 0, lv: 2, reward: 0, car: G.find(g => g.s === this.me).car, grid: G, race: this.race });
  },
  loaded() { if (!this.race) return; if (this.host) this.race.ok.add(0); else this.link?.send({ k: 'loaded', id: this.race.id }); },
  gotFin(s, m) { const r = this.race, t = +m.t; if (!r || r.end || m.id !== r.id || r.fin.has(s) || !(t > 5) || t > this.raceT() + 1.5) return; this.setFin(s, t); this.send({ k: 'fin', s, t }); },
  setFin(s, t) { const r = this.race, c = this.car(s); if (!r || r.fin.has(s) || !isFinite(t)) return; r.fin.set(s, t); if (this.host && !r.first && s < 100) { r.first = performance.now(); } if (c && c !== game.R.player) { c.done = true; c.finishT = t; } const R = game.R; if (R && r === game.ev?.race) { const D = R.cars.filter(q => q.done && !q.out).sort((a, b) => a.finishT - b.finishT); D.forEach((q, i) => (q.place = i + 1)); R.finished = D.length; if (R.player.done) R.pos = game.finPlace = R.player.place; if (s < 100 && c && c !== R.player && !R.player.done) ui.msg(`${c.name} がゴール`); } this.change(); },
  drop(s) { const r = this.race; if (!r || r.end || r.drop.has(s) || r.fin.has(s) || !r.grid.some(g => g.s === s)) return; this.send({ k: 'drop', s }); this.setDrop(s); },
  setDrop(s) { const r = this.race; if (!r) return; r.drop.add(s); const c = this.car(s); if (c && c !== game.R.player) { c.out = c.gone = true; if (game.racing) ui.msg(`${c.name} が離脱`); } this.change(); },
  rank() { const R = game.R; return R ? R.cars.slice().sort((a, b) => (a.done && b.done ? a.finishT - b.finishT : a.done ? -1 : b.done ? 1 : !!a.out - !!b.out || b.prog - a.prog)) : []; },
  hostEnd() { const r = this.race; if (r.end) return; const rows = this.rank().map((c, i) => ({ s: this.slot(c), p: i + 1, t: c.done ? c.finishT : null, d: !!c.out, g: c.out ? 0 : CUP_PT[i] || 0 })); for (const q of rows) { const p = this.players.find(x => x.s === q.s); if (p) p.pts += q.g; } for (const p of this.players) if (p.s) p.rdy = false; const m = { k: 'end', id: r.id, rows }; this.send(m); this.setEnd(m); this.cast(); },
  setEnd(m) {
    const r = this.race; if (!r || r.end || m.id !== r.id || !Array.isArray(m.rows)) return; r.end = { rows: m.rows.slice(0, NET.MAX).map((q, i) => ({ s: q.s | 0, p: i + 1, t: isFinite(q.t) && q.t ? +q.t : null, d: !!q.d, g: clamp(q.g | 0, 0, 10) })) }; const R = game.R; this.rdy = false;
    if (R && game.ev?.race === r) { const me = r.end.rows.find(q => q.s === this.me), hum = r.grid.filter(g => !g.bot).length; if (me) game.finPlace = me.p; if (!R.player.done && game.racing) { R.player.done = true; R.state = 'done'; game.state = 'fin'; game.finT = 1.5; game.shown = false; $('#pause').classList.remove('on'); ui.finish(me?.p || R.pos, false); }
      if (me && !me.d) { r.pay = me.t ? (NET_PAY[me.p - 1] || 500) + hum * 300 : 400; save.cr += r.pay; save.races++; if (me.p === 1 && hum > 1) save.netw = (save.netw || 0) + 1; Store.save(save); } } this.change();
  },

  // ── 定期処理(0.5秒ごと)
  tick() {
    const n = performance.now(), gap = n - this.tk, tol = this.race && !this.race.end && this.race.go == null ? 45000 : 9000; this.tk = n; if (gap > 2200) { for (const p of this.players) p.seen = n; this.pong = n; const r = this.race; if (r) for (const k of r.last.keys()) r.last.set(k, n); if (this.sig && !this.sig.up) this.sig.open(); return; } // 画面を離れていた、または読み込み中だった
    if (this.role === 'guest') { if (this.link?.ok && !this.dialing) { this.ping(); if (n - this.pong > tol) { this.note = 'lost'; this.link.close(); } } if (this.race?.go != null && !this.race.end && this.raceT() > 1) { const q = n - this.pong > 2600; if (q && !this.wq) ui.msg('通信を待っています', 'bad'); this.wq = q; } return; }
    if (!this.host) return; let ch = false; for (const p of this.players.slice(1)) { if (p.link?.ok && n - p.seen > tol) p.link.close(); if (!p.on && n - (p.gone || n) > 45000) { this.players = this.players.filter(x => x !== p); ch = true; } } for (const l of this.links) if (!l.ok && n - l.t0 > 25000) l.close(); if (ch) this.cast();
    const r = this.race; if (!r || r.end) return; const H = r.grid.filter(g => !g.bot && !r.drop.has(g.s)), on = s => this.players.find(p => p.s === s)?.on;
    if (r.go == null) { if (r.ok.has(0) && (H.every(g => r.ok.has(g.s) || !on(g.s)) || n - r.t0 > 30000)) { r.go = n + (NET.CD + 0.9) * 1000; this.send({ k: 'go', id: r.id, at: r.go }); } return; }
    for (const g of H) if (g.s && !r.fin.has(g.s) && n - Math.max(r.last.get(g.s) || 0, r.go + 9000) > 12000) this.drop(g.s);
    const left = r.grid.filter(g => !g.bot && !r.drop.has(g.s) && !r.fin.has(g.s)).length; if (!left && r.fin.size + r.drop.size > 0) { if (!r.fz) r.fz = n; if (n - r.fz > 1200) this.hostEnd(); } else if (r.first) { const s = NET.LIMIT - (n - r.first) / 1000; if (s <= 0) this.hostEnd(); }
  },

  // ── 走行データ
  sendState(dt) {
    const r = this.race, R = game.R, P = R.player; if (!r || !this.role || game.ev.race !== r) return; for (const c of R.cars) if (c.done && !c.net && !r.sent.has(this.slot(c))) { const s = this.slot(c); r.sent.add(s); if (this.host) this.gotFin(s, { id: r.id, t: c.finishT }); else { this.link?.send({ k: 'fin', id: r.id, t: c.finishT }); this.setFin(s, c.finishT); } }
    r.st += dt; if (r.st < 1 / NET.HZ || r.go == null) return; r.st = Math.min(r.st - 1 / NET.HZ, 1 / NET.HZ); const own = R.cars.filter(c => !c.net && !c.gone).map(c => [this.slot(c), this.pack(c, this.slot(c), R.time)]);
    if (!this.host) return this.link?.bin(this.frame(own.map(q => q[1]))); for (const p of this.players) if (p.link?.ok) this.sendTo(p, own, r);
  },
  sendTo(p, own, r) { const A = own.map(q => q[1]); for (const [s, b] of r.raw) if (s !== p.s && !r.drop.has(s)) A.push(b); p.link.bin(this.frame(A)); },
  frame(A) { const u = new Uint8Array(3 + A.length * NET.REC); u[0] = 1; u[1] = this.race.id & 255; u[2] = A.length; A.forEach((b, i) => u.set(b, 3 + i * NET.REC)); return u; },
  pack(c, s, t) {
    const b = new DataView(new ArrayBuffer(NET.REC)), i8 = (o, v) => b.setInt8(o, clamp(Math.round(v), -127, 127)), u8 = (o, v) => b.setUint8(o, clamp(Math.round(v), 0, 255)), i16 = (o, v) => b.setInt16(o, clamp(Math.round(v), -32767, 32767));
    u8(0, s); b.setUint8(1, (c.boosting ? 1 : 0) | (c.brk > 0.1 ? 2 : 0) | (c.air ? 4 : 0) | (c.off ? 8 : 0) | (c.drift > 0 ? 16 : c.drift < 0 ? 32 : 0) | (c.wall > 0.55 ? 64 : 0) | (c.pop > 0 ? 128 : 0)); b.setUint32(2, Math.round(t * 1000)); b.setFloat32(6, c.x); b.setFloat32(10, c.z); b.setFloat32(14, c.prog); i16(18, wrapPi(c.psi) * 10000); i16(20, c.vx * 100); i16(22, c.vy * 100); i16(24, (c.r || 0) * 1000);
    i8(26, c.ax * 5); i8(27, c.ay * 5); i8(28, c.st * 100); i8(29, (c.beta || 0) * 80); u8(30, c.slip * 200); u8(31, c.rpm / c.spec.rl * 220); u8(32, c.gear); u8(33, c.air ? (c.y - surfaceY(game.T, c.idx, c.x, c.z)) * 20 : 0); return new Uint8Array(b.buffer);
  },
  guestState(l, buf) { const p = this.players.find(x => x.link === l); if (p) { p.seen = performance.now(); this.readState(buf, p.s); } },
  readState(buf, only) { // only: 部屋主が、送り主本人の車だけを受け付けるための番号
    const u = new Uint8Array(buf), r = this.race, R = game.R; if (only < 0) this.pong = performance.now(); if (!r || u[0] !== 1 || u[1] !== (r.id & 255) || u.length !== 3 + u[2] * NET.REC || u[2] > NET.MAX) return;
    for (let i = 0; i < u[2]; i++) { const b = u.slice(3 + i * NET.REC, 3 + (i + 1) * NET.REC), s = b[0]; if (only >= 0 && s !== only) continue; const v = new DataView(b.buffer), k = { f: b[1], t: v.getUint32(2) / 1000, x: v.getFloat32(6), z: v.getFloat32(10), g: v.getFloat32(14), psi: v.getInt16(18) / 10000, vx: v.getInt16(20) / 100, vy: v.getInt16(22) / 100, r: v.getInt16(24) / 1000, ax: v.getInt8(26) / 5, ay: v.getInt8(27) / 5, st: v.getInt8(28) / 100, be: v.getInt8(29) / 80, sl: b[30] / 200, rp: b[31] / 220, ge: b[32], h: b[33] / 20 };
      if (![k.x, k.z, k.g].every(q => isFinite(q) && Math.abs(q) < 1e5) || Math.abs(k.t - this.raceT()) > 5) continue; if (only >= 0) { r.raw.set(s, b); r.last.set(s, performance.now()); } if (R && game.ev?.race === r) { const c = this.car(s); if (c?.net) netRecv(c, k, R, game.T); } }
  },
};
addEventListener('visibilitychange', () => { if (!document.hidden && net.role) { net.tk = 0; if (net.sig && !net.sig.dead) (net.host || net.dialing) && net.sig.open(true); } }); addEventListener('pagehide', e => { if (!e.persisted && net.role) net.leave(true); });

// ───────── 相手の車を動かす ─────────
function netPose(k, t) { const d = clamp(t - k.t, -0.3, 0.6), a = k.psi - k.r * d / 2, s = Math.sin(a), c = Math.cos(a), f = Math.max(0, k.vx * d + (k.vx > 3 ? 0.5 * k.ax * d * Math.abs(d) : 0)) * (d < 0 ? 0 : 1) + (d < 0 ? k.vx * d : 0), l = k.vy * d; return { x: k.x + s * f - c * l, z: k.z + c * f + s * l, psi: k.psi - k.r * d, f }; }
function netRecv(c, k, R, T) { // 新しい位置が届いたら、今の見た目とのずれを覚え、少しずつ解消する
  if (c.pk && k.t <= c.pk.t) return; const had = c.pk; c.pk = k; const p = netPose(k, R.time); c.ex = c.x - p.x; c.ez = c.z - p.z; c.ep = wrapPi(c.psi - p.psi); if (!had || Math.hypot(c.ex, c.ez) > 14) { c.ex = c.ez = c.ep = 0; c.idx = locateGlobal(T, p.x, p.z); } c.pop = k.f & 128 ? 0.08 : c.pop;
}
function netStep(c, T, R, dt) {
  const k = c.pk; if (!k) { c.vx = 0; return; } const late = R.time - k.t, p = netPose(k, R.time), q = Math.exp(-7 * dt); c.lag = late > 1.5; c.ex *= q; c.ez *= q; c.ep *= q; const st = late > 1 ? 0 : 1;
  c.x = p.x + c.ex; c.z = p.z + c.ez; c.psi = wrapPi(p.psi + c.ep); c.vx = st * clamp(k.vx + k.ax * clamp(late, 0, 0.6), Math.min(0, k.vx), 130); c.vy = st * k.vy; c.r = st * k.r; c.ax = k.ax; c.ay = k.ay; c.st = damp(c.st, k.st, 18, dt); c.beta = k.be; c.drift = k.f & 16 ? 1 : k.f & 32 ? -1 : 0; c.slip = damp(c.slip, st * k.sl, 14, dt); c.rpm = damp(c.rpm, k.rp * c.spec.rl, 20, dt); c.gear = k.ge; c.thr = k.ax > 0 ? 1 : 0; c.brk = k.f & 2 ? 0.6 : 0; c.boosting = !!(k.f & 1); c.air = !!(k.f & 4); c.off = !!(k.f & 8); c.wall = k.f & 64 ? 1 : 0;
  c.wheelA += c.vx * dt / 0.33; c.top = Math.max(c.top, c.vx); trackUpdate(c, T); if (c.wall) c.wallSide = Math.sign(c.d); const loc = c.prog - c.lap * T.len; c.lap = Math.round((k.g + p.f - loc) / T.len); c.prog = loc + c.lap * T.len; const w = 0.92; if (c.d > T.wallR[c.idx] - w || -c.d > T.wallL[c.idx] - w) { const o = c.d > 0 ? T.wallR[c.idx] - w : w - T.wallL[c.idx]; c.x += T.nx[c.idx] * (o - c.d); c.z += T.nz[c.idx] * (o - c.d); c.d = o; }
  c.y = surfaceY(T, c.idx, c.x, c.z) + (c.air ? k.h : 0); c.roll = damp(c.roll, clamp(c.ay / G, -1.6, 1.6) * 0.042, 7, dt); c.pitch = damp(c.pitch, clamp(-c.ax / G, -1.2, 1.2) * 0.026, 7, dt); c.hit = 0;
}
// 出走表から、自分と相手の車を用意する
function netField(ev) {
  const mk = g => { const s = carSpec(carById(g.car), ev.rule === 'raw' ? upObj(g.up) : {}); if (ev.rule !== 'bop') return s; const b = scaleSpec(s, g.m); b.bop = g.m; return b; }, i = ev.grid.findIndex(g => g.s === net.me), me = ev.grid[i];
  return { spec: mk(me), color: me.col, look: me.look, pos: i, rivals: ev.grid.filter(g => g !== me).map(g => ({ spec: mk(g), skill: ev.sk + g.ds, name: g.name, color: g.col, look: g.bot ? rivalLook(g.name, g.col) : g.look, slot: g.s, human: !g.bot, net: !(g.bot && net.host) })) };
}
