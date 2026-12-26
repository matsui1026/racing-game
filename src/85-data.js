// ───────── 進行データとセーブ ─────────
const SAVE_KEY = 'touge-record-v1';
const DEFAULT_SAVE = () => ({ cr: 3000, cur: 'hayate', cars: { hayate: { up: {}, color: '#e9ebee' } }, stars: {}, best: {}, daily: {}, seen: {}, races: 0, wins: 0, drift: 0, rec: {}, medals: {}, cup: null, cups: 0, mig: 2, name: '', netw: 0,
  opt: { diff: 'easy', ctl: 'slide', accel: true, line: true, q: 'auto', bgm: 0.55, sfx: 0.9, cam: 0, swap: false, sens: 1, vib: true, gear: false, tsens: 1, tinv: false, level: true, vs: 'mix', rule: 'one' } });
const OLD_PRICE = { mizuki: 9000, kurogane: 16000, raiden: 30000, shiranui: 56000, amatsu: 98000 };
const Store = {
  load() { let s = DEFAULT_SAVE(); try { const r = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (r) { s = { ...s, ...r, opt: { ...s.opt, ...r.opt } }; if (!r.mig) { let v = 0; for (const k in OLD_PRICE) if (r.cars?.[k]) v += OLD_PRICE[k]; if (v) { s.cr += v; s.refund = v; } s.mig = 2; } } } catch {} if (!carById(s.cur)) s.cur = 'hayate'; myCar(s, s.cur); return s; }, // 全車が最初から使えるようになった版で、以前の購入代金を1度だけ返す
  save(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {} },
  ghost(k, v) { try { if (v) localStorage.setItem('touge-ghost-' + k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem('touge-ghost-' + k) || 'null'); } catch { return null; } },
};
const myCar = (s, id) => (s.cars[id] = s.cars[id] || { up: {}, color: carById(id).color });
const DIFFS = { easy: { name: 'ビギナー', note: '自動減速とハンドル補助あり', steer: 0.5, brake: 0.8, skill: -0.075, catchup: 0.1, bonus: 1 }, sport: { name: 'スポーツ', note: '補助は控えめ。報酬 1.25 倍', steer: 0.2, brake: 0.3, skill: -0.015, catchup: 0.06, bonus: 1.25 }, pro: { name: 'プロ', note: '補助なし。報酬 1.6 倍', steer: 0, brake: 0, skill: 0.03, catchup: 0.02, bonus: 1.6 } };
const MODE_NAME = { race: 'レース', duel: '一騎打ち', elim: '最下位脱落', time: 'タイムアタック', drift: 'ドリフト審査' };
const BOSS = {
  coast: { name: '三上', title: '潮風の', car: 'mizuki', car2: 'kagerou', color: '#e8762a', a: '観光なら帰りな。この海岸線は、俺の庭だ。', win: '……いい走りだ。桜坂に行け。もっと速い奴がいる。', lose: '潮の匂いを覚えて、また来な。' },
  sakura: { name: '早乙女', title: '花道の', car: 'hayate', car2: 'tsumuji', color: '#e88aa8', a: '縁石は飾りじゃない。教えてあげる。', win: 'ブレーキの奥に、まだ景色があったのね。', lose: '一周ごとに、丁寧にね。' },
  maple: { name: '鬼塚', title: '楓峠の', car: 'kurogane', car2: 'yamaneko', color: '#26352e', a: 'この峠で俺の前を走った奴は、いない。', win: '……テールランプを見たのは、十年ぶりだ。', lose: 'ヘアピンで恐れたな。出直せ。' },
  yuki: { name: '天野', title: '白狼', car: 'raiden', car2: 'fubuki', color: '#f4f4f0', a: '雪の上では、力まない者が勝つ。', win: '静かな走りだった。見事だ。', lose: '急がないことだ。雪は逃げない。' },
  wangan: { name: '黒瀬', title: '湾岸の', car: 'shiranui', car2: 'amatsu', color: '#17191c', a: '街の灯りが線になるまで、踏めるか?', win: '今夜からこの環状は、君のものだ。', lose: '夜は長い。何度でも来い。' },
};
const CH_REQ = { coast: [0, 0.905], sakura: [0.25, 0.92], maple: [0.7, 0.93], yuki: [1.6, 0.935], wangan: [2.5, 0.945] };
const CHAPTERS = [];
for (const rev of [false, true]) for (const t of TRACKS) {
  const lv = TRACKS.indexOf(t) + (rev ? 5 : 0), id = t.id + (rev ? '_r' : ''), mult = [1, 1.5, 2.2, 3, 4, 5, 6, 7, 8.5, 10][lv];
  const sp = { coast: 'time', sakura: 'drift', maple: 'elim', yuki: 'drift', wangan: 'elim' }[t.id], m2 = rev ? { time: 'elim', drift: 'time', elim: t.id === 'wangan' ? 'time' : 'drift' }[sp] : sp;
  const up = [0, 0, 1, 1, 1, 2, 2, 2, 2, 3][lv], sk = [0.855, 0.87, 0.885, 0.89, 0.9, 0.91, 0.92, 0.922, 0.94, 0.95][lv];
  CHAPTERS.push({ id, track: t.id, rev, lv, name: t.name + (rev ? ' 逆走' : ''), events: [
    { id: id + '-1', mode: 'race', laps: 2, n: 7, reward: 2600 * mult, sk, up },
    { id: id + '-2', mode: m2, laps: m2 === 'elim' ? 9 : 2, n: m2 === 'elim' ? 5 : 0, reward: 2200 * mult, sk: sk + 0.005, up, every: 22 },
    { id: id + '-3', mode: 'duel', laps: 2, n: 1, reward: 4600 * mult, sk: sk + 0.035, boss: BOSS[t.id], bcar: rev ? BOSS[t.id].car2 : BOSS[t.id].car, up: rev ? 1 + (lv > 6) + (lv > 8) : up },
  ].map((e, i) => ({ ...e, track: t.id, rev, lv, ch: id, i })) });
}
const evById = id => { for (const c of CHAPTERS) for (const e of c.events) if (e.id === id) return e; };
const chapterOpen = (s, k) => k === 0 || (s.stars[CHAPTERS[k - 1].events[2].id] || 0) > 0;
const eventOpen = (s, e) => { const k = CHAPTERS.findIndex(c => c.id === e.ch); return chapterOpen(s, k) && (e.i === 0 || (s.stars[CHAPTERS[k].events[e.i - 1].id] || 0) > 0); };
const nextEvent = s => { for (let k = 0; k < CHAPTERS.length; k++) for (const e of CHAPTERS[k].events) if (!(s.stars[e.id] > 0)) return eventOpen(s, e) ? e : null; return null; };
const totalStars = s => Object.values(s.stars).reduce((a, b) => a + b, 0);
const timeTargets = (T, spec) => { const t = lapEst(T, spec); return [t * 1.01, t * 1.07, t * 1.2]; }; // 金・銀・銅(1周)。改造前の性能が基準なので、改造すると届きやすくなる
const driftTargets = (T, spec) => { let a = 0; for (const c of T.corners) a += c.ang * (c.sev + 1); a *= clamp(spec?.drift || 1, 0.85, 1); return [a * 175, a * 105, a * 50].map(v => Math.round(v / 100) * 100); }; // 2周合計
function dailyEvent(d = new Date()) {
  const k = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), r = makeRng(k), t = TRACKS[r() * 5 | 0], car = CARS[r() * CARS.length | 0], mode = ['time', 'race', 'drift', 'elim'][r() * 4 | 0];
  return { id: 'daily', key: String(k), daily: true, track: t.id, rev: r() < 0.5, mode, laps: mode === 'elim' ? 9 : 2, n: mode === 'race' ? 7 : mode === 'elim' ? 5 : 0, every: 22, loan: car.id, rule: 'one', up: 1, sk: 0.92, reward: 6000, lv: 3 };
}
const carOf = (s, id = s.cur) => carSpec(carById(id), s.cars[id]?.up);
const LOAN_UP = { engine: 1, tire: 1, brake: 1, boost: 1 }, loanSpec = e => carSpec(carById(e.loan), e.loanUp || LOAN_UP), allUp = n => ({ engine: n, tire: n, brake: n, boost: n });
const pidOf = (s, e) => e.loan || e.car || s.cur, playSpec = (s, e) => (e.loan ? loanSpec(e) : carOf(s, pidOf(s, e))), refSpec = (s, e) => (e.loan ? loanSpec(e) : carSpec(carById(pidOf(s, e)), allUp(e.up || 0)));
const UP_K = { E: 0.5, D: 0.6, C: 0.95, B: 1.3, A: 1.75, S: 2.2 }, upCost = (id, p, l) => Math.round(p.cost[l] * UP_K[classOf(carById(id))] / 100) * 100;
const CAR_ORDER = CARS.map(c => ({ c, p: specPI(carSpec(c)) })).sort((a, b) => a.p - b.p).map(q => q.c.id); // 一覧と切り替えは性能順

// ───────── 対戦の決まり ─────────
const RULES = {
  one: { n: 'ワンメイク', d: '全員があなたと同じ車、同じ性能。腕だけの勝負です。' },
  bop: { n: '性能調整', d: '車種はばらばら。相手の速さを、あなたの車にそろえます。' },
  class: { n: '同クラス', d: '同じクラスの車が、それぞれの持ち味のまま競います。' },
  handi: { n: 'ハンデ戦', d: '性能はそのまま。速い車ほど後ろからスタートします。' },
};
const ruleOf = (s, e) => (e.net ? e.rule : !e.n ? null : e.boss ? 'bop' : e.rule || (s.opt.vs === 'one' ? 'one' : 'bop'));
const PAINT_SEQ = [7, 2, 4, 3, 5, 8, 1, 6, 10, 11, 0, 9];
/* 出走表。レース前の画面と本番で同じ顔ぶれになるよう、種だけから決める */
function makeField(s, e) {
  if (!e.n) return []; if (e.boss) return [{ name: e.boss.name, id: e.bcar, color: e.boss.color, boss: true, ds: 0 }]; if (e.drivers) return e.drivers;
  const r = makeRng((e.lv + 1) * 97 + s.races * 31 + TRACKS.findIndex(t => t.id === e.track) * 7 + (e.rev ? 3 : 0)); for (let i = 0; i < 4; i++) r(); const sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rule = ruleOf(s, e), pid = pidOf(s, e), k = classIdx(carById(pid)), names = sh(RIVALS.slice()), all = CARS.filter(c => c.id !== pid), near = d => sh(all.filter(c => Math.abs(classIdx(c) - k) <= d)); let pool;
  if (rule === 'one') pool = [carById(pid)]; else if (rule === 'class') { pool = near(0); if (pool.length < e.n) pool = pool.concat(near(0)); } else if (rule === 'handi') pool = near(1); else pool = near(e.free || e.daily ? 2 : 1); // 離れすぎた車どうしは、速さをそろえても走りがかみ合わない
  const my = s.cars[pid]?.color || carById(pid).color, ps = PAINT_SEQ.map(i => PAINTS[i]).filter(c => c !== my), used = {};
  return Array.from({ length: e.n }, (_, i) => { const c = pool[i % pool.length], n = (used[c.id] = (used[c.id] || 0) + 1); return { name: names[i], id: c.id, color: rule === 'one' ? ps[i % ps.length] : n > 1 ? ps[(i * 5) % ps.length] : c.color, ds: 0.022 - 0.044 * i / Math.max(1, e.n - 1) }; });
}
/* 出走表を、走れる性能に変える */
function fieldSpecs(s, e, T, field, me) {
  const rule = ruleOf(s, e), base = refSpec(s, e), up = s.cars[pidOf(s, e)]?.up || {}, avg = Math.round(PARTS.reduce((a, p) => a + (up[p.id] || 0), 0) / PARTS.length), career = !e.free && !e.daily, ref = career ? base : me; let target;
  return field.map(f => {
    if (rule === 'one' && f.id === ref.id) return { ...ref }; const c = carSpec(carById(f.id), allUp(rule === 'class' || rule === 'handi' ? avg : career ? e.up || 0 : 0));
    if (rule === 'class' || rule === 'handi') return c; target = target || lapEst(T, ref); const b = balanceTo(T, c, target); b.boost = Math.max(1, ref.boost || 1); return b;
  });
}
/* ハンデ戦:推定タイムの差を、後ろへ下がる距離に直す */
function handicaps(T, laps, specs) { const t = specs.map(q => lapEst(T, q)), m = Math.max(...t); return t.map(v => Math.min(0.8 * T.len, laps * T.len * (m / v - 1) * 0.92)); }

// ───────── 選手権 ─────────
const CUP_PT = [10, 8, 6, 5, 4, 3, 2, 1], CUP_PAY = { 3: [14000, 8000, 5000], 5: [26000, 15000, 9000] };
function makeCup(s, rule, len) {
  const r = makeRng(s.races * 53 + len * 7 + CARS.findIndex(c => c.id === s.cur) + 11); for (let i = 0; i < 5; i++) r(); const tr = TRACKS.map(t => ({ t: t.id, k: r() })).sort((a, b) => a.k - b.k).slice(0, len).map(q => ({ track: q.t, rev: r() < 0.4 }));
  const e = { n: 7, free: true, rule, lv: 2, track: tr[0].track, rev: len === 5 }; return { car: s.cur, rule, len, i: 0, rounds: tr, drivers: makeField(s, e), pts: {}, me: 0, res: [] };
}
const cupEvent = s => { const c = s.cup, q = c && c.rounds[c.i]; return q ? { id: 'cup', cup: true, free: true, mode: 'race', track: q.track, rev: q.rev, laps: 2, n: 7, rule: c.rule, car: c.car, drivers: c.drivers, up: 0, sk: 0.93, reward: 0, lv: 2 } : null; };
const cupTable = c => [{ name: 'あなた', id: c.car, me: true, p: c.me }, ...c.drivers.map(d => ({ name: d.name, id: d.id, p: c.pts[d.name] || 0 }))].sort((a, b) => b.p - a.p || (b.me ? 1 : 0) - (a.me ? 1 : 0));

// ───────── 車ごとのメダルと、クラス別の記録 ─────────
const MEDALS = { o: ['ワンメイク', 'ワンメイクで1位'], b: ['性能調整', '性能調整戦で1位'], t: ['タイム', 'タイムアタックで金'] };
const medalN = (s, id) => Object.keys(MEDALS).filter(k => s.medals[id]?.[k]).length, conquered = s => CARS.filter(c => medalN(s, c.id) === 3).length;
const recKey = (track, rev, id) => track + (rev ? '_r' : '') + '-' + classOf(carById(id));
const ghostOf = (gk, id) => { const g = Store.ghost(recKey(...gk, id)); if (g) return g; const o = Store.ghost(gk[0] + (gk[1] ? '_r' : '')); return o && carById(o.car) && classOf(carById(o.car)) === classOf(carById(id)) ? o : null; };
