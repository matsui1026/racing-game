// ───────── 進行データとセーブ ─────────
const SAVE_KEY = 'touge-record-v1';
const DEFAULT_SAVE = () => ({ cr: 3000, cur: 'hayate', cars: { hayate: { up: {}, color: '#e9ebee' } }, stars: {}, best: {}, daily: {}, seen: {}, races: 0, wins: 0, drift: 0, rec: {}, medals: {}, cup: null, cups: 0, mig: 2, name: '', netw: 0, rally: null, rwin: {}, fr: {}, xp: 0, cnt: {}, today: null, seal: {}, lic: {}, rush: {}, chw: {}, own: {}, roads: [], fun: {}, trk: {}, flee: {}, turn: null,
  opt: { diff: 'easy', ctl: 'slide', accel: true, line: true, q: 'auto', bgm: 0.55, sfx: 0.9, cam: 0, swap: false, sens: 1, vib: true, gear: false, tsens: 1, tinv: false, level: true, vs: 'mix', rule: 'one', note: 'both' } });
const OLD_PRICE = { mizuki: 9000, kurogane: 16000, raiden: 30000, shiranui: 56000, amatsu: 98000 };
const Store = {
  load() { let s = DEFAULT_SAVE(); try { const r = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (r) { s = { ...s, ...r, opt: { ...s.opt, ...r.opt } }; if (!r.mig) { let v = 0; for (const k in OLD_PRICE) if (r.cars?.[k]) v += OLD_PRICE[k]; if (v) { s.cr += v; s.refund = v; } s.mig = 2; } } } catch {} if (!carById(s.cur)) s.cur = 'hayate'; s.roads = (Array.isArray(s.roads) ? s.roads : []).filter(r => r && typeof r.c === 'string' && roadParse(r.c)).slice(0, ROAD.MAX); myCar(s, s.cur); return s; }, // 全車が最初から使えるようになった版で、以前の購入代金を1度だけ返す
  save(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {} },
  ghost(k, v) { try { if (v) localStorage.setItem('touge-ghost-' + k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem('touge-ghost-' + k) || 'null'); } catch { return null; } },
};
const myCar = (s, id) => (s.cars[id] = s.cars[id] || { up: {}, color: carById(id).color });
const DIFFS = { easy: { name: 'ビギナー', note: '自動減速とハンドル補助あり', steer: 0.5, brake: 0.8, skill: -0.075, catchup: 0.1, bonus: 1 }, sport: { name: 'スポーツ', note: '補助は控えめ。報酬 1.25 倍', steer: 0.2, brake: 0.3, skill: -0.015, catchup: 0.06, bonus: 1.25 }, pro: { name: 'プロ', note: '補助なし。報酬 1.6 倍', steer: 0, brake: 0, skill: 0.03, catchup: 0.02, bonus: 1.6 } };
const MODE_NAME = { race: 'レース', duel: '一騎打ち', elim: '最下位脱落', time: 'タイムアタック', drift: 'ドリフト審査', rally: 'ラリー', drive: '自由ドライブ', rush: 'どこまでも', chase: '追走', school: '教習', trick: '腕だめし', flee: '逃げ切り', fun: '変わり種レース' }, evName = e => funOf(e.fun)?.n || (e.mode === 'trick' ? trickOf(e.trk).n : MODE_NAME[e.mode]);
const bossOf = id => BOSS[trackOf(id)?.theme] || BOSS.coast, trackBG = id => THEME_BG[trackOf(id)?.theme] || '#0b50b0';
const BOSS = {
  coast: { name: '三上', title: '潮風の', car: 'mizuki', car2: 'kagerou', color: '#e8762a', a: '観光なら帰りな。この海岸線は、俺の庭だ。', win: '……いい走りだ。桜坂に行け。もっと速い奴がいる。', lose: '潮の匂いを覚えて、また来な。' },
  sakura: { name: '早乙女', title: '花道の', car: 'hayate', car2: 'tsumuji', color: '#e88aa8', a: '縁石は飾りじゃない。教えてあげる。', win: 'ブレーキの奥に、まだ景色があったのね。', lose: '一周ごとに、丁寧にね。' },
  maple: { name: '鬼塚', title: '楓峠の', car: 'kurogane', car2: 'yamaneko', color: '#26352e', a: 'この峠で俺の前を走った奴は、いない。', win: '……テールランプを見たのは、十年ぶりだ。', lose: 'ヘアピンで恐れたな。出直せ。' },
  yuki: { name: '天野', title: '白狼', car: 'raiden', car2: 'fubuki', color: '#f4f4f0', a: '雪の上では、力まない者が勝つ。', win: '静かな走りだった。見事だ。', lose: '急がないことだ。雪は逃げない。' },
  mori: { name: '楠木', title: '霧の', car: 'raiden', car2: 'yamaneko', color: '#2f6b46', a: '砂利は逃げる。追いかけるな、導け。', win: '……森が道を空けたな。見事だ。', lose: '霧が晴れるまで、何度でも走れ。' },
  tanada: { name: '佐伯', title: '里の', car: 'hayate', car2: 'mizuki', color: '#f0c03c', a: '畔に落ちたら、田んぼの神様に怒られるよ。', win: 'たいしたもんだ。新米、持って帰りな。', lose: 'ゆっくりでいい。稲も一日じゃ育たん。' },
  sakyu: { name: '真壁', title: '砂走りの', car: 'yamaneko', car2: 'raiden', color: '#c8743a', a: '砂丘では、止まった者から埋もれていく。', win: '風より速い轍だった。', lose: '砂に足を取られたな。踏み続けろ。' },
  kazan: { name: '榊', title: '火口の', car: 'kurogane', car2: 'shiranui', color: '#7a1e1a', a: 'ここから先は、熱を恐れる者の来る場所じゃない。', win: '火ノ岳が鎮まった。お前の勝ちだ。', lose: '山はまだ怒っている。出直してこい。' },
  oval: { name: '白鳥', title: '風よけの', car: 'kurogane', car2: 'amatsu', color: '#f4f6f8', a: '私の後ろにいるうちは、楽ができるわよ。', win: '最後の直線、完璧だったわ。', lose: '風は味方にも、壁にもなるの。' },
  minato: { name: '御子柴', title: '祭り囃子の', car: 'mizuki', car2: 'kagerou', color: '#b0303c', a: '花火が上がりきるまでに、決着をつけようか。', win: '今夜いちばんの大輪は、あんただ。', lose: '祭りは明日もある。また来な。' },
  kuko: { name: '滝沢', title: '滑走路の', car: 'mizuki', car2: 'amatsu', color: '#dfe6ee', a: '離陸決心速度まで、アクセルは戻すな。', win: '見事な離陸だ。管制塔も拍手してるよ。', lose: '滑走路はまだ長い。もう一度、加速からだ。' },
  shima: { name: '比嘉', title: '潮まねきの', car: 'tsumuji', car2: 'mizuki', color: '#25b5b0', a: '橋のてっぺんで見とれた人から、負けていくのさ。', win: 'あっぱれ。今夜は浜で乾杯だね。', lose: '急がなくていいさ。海は逃げないよ。' },
  take: { name: '桂', title: '竹影の', car: 'hayate', car2: 'kagerou', color: '#3f6b3a', a: '竹は、風に逆らわぬ。あなたの運転は、どうかな。', win: '一節、伸びましたな。', lose: '力みが音に出ております。' },
  koen: { name: '星野', title: '木馬の', car: 'tsumuji', car2: 'kurogane', color: '#d64a98', a: 'ようこそ、夜の部へ。いちばん怖い乗り物は、わたし。', win: '大当たり! 景品は、この道の最速記録よ。', lose: '残念賞。もう一回並んでね。' },
  keikoku: { name: '荒木', title: '赤岩の', car: 'yamaneko', car2: 'shiranui', color: '#a8432a', a: 'ここじゃ、落ちてくる石のほうが、お前より速いぜ。', win: '……砂ぼこりしか見えなかった。やるな。', lose: '日が暮れるぜ。明日また来な。' },
  tsuki: { name: '月岡', title: '静寂の', car: 'raiden', car2: 'amatsu', color: '#e8ecf4', a: '音のない場所で、君の鼓動だけが聞こえる。', win: '地球から見えたかもしれないね、今の走り。', lose: '着地を急いだね。ここでは、時間もゆっくり落ちる。' },
  wangan: { name: '黒瀬', title: '湾岸の', car: 'shiranui', car2: 'amatsu', color: '#17191c', a: '街の灯りが線になるまで、踏めるか?', win: '今夜からこの環状は、君のものだ。', lose: '夜は長い。何度でも来い。' },
};
const CH_REQ = { coast: [0, 0.905], sakura: [0.25, 0.92], maple: [0.7, 0.93], yuki: [1.6, 0.935], wangan: [2.5, 0.945] };
const CHAPTERS = [];
for (const rev of [false, true]) for (const t of TRACKS.slice(0, BASE_N)) {
  const lv = TRACKS.indexOf(t) + (rev ? 5 : 0), id = t.id + (rev ? '_r' : ''), mult = [1, 1.5, 2.2, 3, 4, 5, 6, 7, 8.5, 10][lv];
  const sp = { coast: 'time', sakura: 'drift', maple: 'elim', yuki: 'drift', wangan: 'elim' }[t.id], m2 = rev ? { time: 'elim', drift: 'time', elim: t.id === 'wangan' ? 'time' : 'drift' }[sp] : sp, m3 = rev && (t.id === 'coast' || t.id === 'wangan') ? 'rush' : m2, cond = rev ? { coast: 'eve', sakura: 'night', maple: 'rain', yuki: 'night', wangan: 'rain' }[t.id] : undefined;
  const up = [0, 0, 1, 1, 1, 2, 2, 2, 2, 3][lv], sk = [0.855, 0.87, 0.885, 0.89, 0.9, 0.91, 0.92, 0.922, 0.94, 0.95][lv];
  CHAPTERS.push({ id, track: t.id, rev, lv, name: t.name + (rev ? ' 逆走' : ''), events: [
    { id: id + '-1', mode: 'race', laps: 2, n: 7, reward: 2600 * mult, sk, up },
    { id: id + '-2', mode: m3, laps: m3 === 'elim' ? 9 : 2, n: m3 === 'elim' ? 5 : 0, reward: 2200 * mult, sk: sk + 0.005, up, every: 22 },
    { id: id + '-3', mode: 'duel', laps: 2, n: 1, reward: 4600 * mult, sk: sk + 0.035, boss: BOSS[t.id], bcar: rev ? BOSS[t.id].car2 : BOSS[t.id].car, up: rev ? 1 + (lv > 6) + (lv > 8) : up },
  ].map((e, i) => ({ ...e, track: t.id, rev, cond, lv, ch: id, i })) });
}
// 新しい道:挑戦の道とは別に、最初から走れる章。2組に分けて並べる
[['oval', 'mori', 'tanada', 'sakyu', 'minato', 'kazan'], ['kuko', 'shima', 'koen', 'take', 'keikoku', 'tsuki']].forEach((ids, g) => ids.forEach((id, k) => {
  const t = trackOf(id), lv = k + 1, mult = [1.4, 2, 2.6, 3.4, 4.4, 5.6][k], sk = [0.875, 0.88, 0.89, 0.9, 0.91, 0.92][k], up = [0, 0, 1, 1, 1, 2][k], sp = { oval: 'elim', mori: 'time', tanada: 'time', sakyu: 'drift', minato: 'drift', kazan: 'elim', kuko: 'elim', shima: 'time', koen: 'drift', take: 'time', keikoku: 'elim', tsuki: 'time' }[id], L = t.laps;
  CHAPTERS.push({ id, track: id, rev: false, lv, ext: true, first: k === 0, grp: g, name: t.name, events: [
    { id: id + '-1', mode: 'race', laps: L, n: 7, reward: 2600 * mult, sk, up },
    { id: id + '-2', mode: sp, laps: sp === 'elim' ? 9 : L, n: sp === 'elim' ? 5 : 0, reward: 2200 * mult, sk: sk + 0.005, up, every: 22 },
    { id: id + '-3', mode: 'duel', laps: L, n: 1, reward: 4600 * mult, sk: sk + 0.035, boss: BOSS[id], bcar: BOSS[id].car, up },
  ].map((e, i) => ({ ...e, track: id, rev: false, lv, ch: id, i })) });
}));
const evById = id => { for (const c of CHAPTERS) for (const e of c.events) if (e.id === id) return e; };
const chapterOpen = (s, k) => k === 0 || CHAPTERS[k].first || (s.stars[CHAPTERS[k - 1].events[2].id] || 0) > 0;
const eventOpen = (s, e) => { const k = CHAPTERS.findIndex(c => c.id === e.ch); return chapterOpen(s, k) && (e.i === 0 || (s.stars[CHAPTERS[k].events[e.i - 1].id] || 0) > 0); };
const nextEvent = s => { for (let k = 0; k < CHAPTERS.length; k++) for (const e of CHAPTERS[k].events) if (!(s.stars[e.id] > 0) && eventOpen(s, e)) return e; return null; };
const totalStars = s => Object.values(s.stars).reduce((a, b) => a + b, 0);
const timeTargets = (T, spec) => { const t = lapEst(T, spec); return [t * 1.01, t * 1.07, t * 1.2]; }; // 金・銀・銅(1周)。改造前の性能が基準なので、改造すると届きやすくなる
const driftTargets = (T, spec) => { let a = 0; for (const c of T.corners) a += c.ang * (c.sev + 1); a *= clamp(spec?.drift || 1, 0.85, 1); return [a * 175, a * 105, a * 50].map(v => Math.round(v / 100) * 100); }; // 2周合計
function dailyEvent(d = new Date()) {
  const k = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), r = makeRng(k), t = TRACKS[r() * TRACKS.length | 0], car = CARS_N[r() * CARS_N.length | 0], mode = ['time', 'race', 'drift', 'elim'][r() * 4 | 0];
  return { id: 'daily', key: String(k), daily: true, track: t.id, rev: r() < 0.5, mode, laps: mode === 'elim' ? 9 : t.laps, n: mode === 'race' ? 7 : mode === 'elim' ? 5 : 0, every: 22, loan: car.id, rule: 'one', up: 1, sk: 0.92, reward: 6000, lv: 3 };
}
const carOf = (s, id = s.cur) => carSpec(carById(id), s.cars[id]?.up);
const LOAN_UP = { engine: 1, tire: 1, brake: 1, boost: 1 }, loanSpec = e => carSpec(carById(e.loan), e.loanUp || LOAN_UP), allUp = n => ({ engine: n, tire: n, brake: n, boost: n });
const pidOf = (s, e) => e.loan || e.car || s.cur, playSpec = (s, e) => (e.loan ? loanSpec(e) : carOf(s, pidOf(s, e))), refSpec = (s, e) => (e.loan ? loanSpec(e) : carSpec(carById(pidOf(s, e)), allUp(e.up || 0)));
const UP_K = { E: 0.5, D: 0.6, C: 0.95, B: 1.3, A: 1.75, S: 2.2 }, upCost = (id, p, l) => Math.round(p.cost[l] * UP_K[classOf(carById(id))] / 100) * 100;
const CAR_ORDER = [CARS_N, CARS_ODD].flatMap(L => L.map(c => ({ c, p: specPI(carSpec(c)) })).sort((a, b) => a.p - b.p).map(q => q.c.id)); // 一覧と切り替えは性能順。変わり種は最後にまとめる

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
  const rule = ruleOf(s, e), pid = pidOf(s, e), k = classIdx(carById(pid)), names = sh(RIVALS.slice()), all = CARS_N.filter(c => c.id !== pid), near = d => sh(all.filter(c => Math.abs(classIdx(c) - k) <= d)); let pool;
  if (e.fun) pool = funPool(funOf(e.fun), r); else if (rule === 'one') pool = [carById(pid)]; else if (rule === 'class') { pool = near(0); if (pool.length < e.n) pool = pool.concat(near(0)); } else if (rule === 'handi') pool = near(1); else pool = near(e.free || e.daily ? 2 : 1); // 離れすぎた車どうしは、速さをそろえても走りがかみ合わない
  const my = s.cars[pid]?.color || carById(pid).color, ps = PAINT_SEQ.map(i => PAINTS[i]).filter(c => c !== my), used = {};
  return Array.from({ length: e.n }, (_, i) => { const c = pool[i % pool.length], n = (used[c.id] = (used[c.id] || 0) + 1); const col = rule === 'one' ? ps[i % ps.length] : n > 1 ? ps[(i * 5) % ps.length] : c.color; return { name: names[i], id: c.id, color: col, look: typeof rivalLook === 'function' ? rivalLook(names[i], col) : null, ds: 0.022 - 0.044 * i / Math.max(1, e.n - 1) }; });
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
const cupEvent = s => { const c = s.cup, q = c && c.rounds[c.i]; return q ? { id: 'cup', cup: true, free: true, mode: 'race', track: q.track, rev: q.rev, laps: trackOf(q.track).laps, n: 7, rule: c.rule, car: c.car, drivers: c.drivers, up: 0, sk: 0.93, reward: 0, lv: 2 } : null; };
const cupTable = c => [{ name: 'あなた', id: c.car, me: true, p: c.me }, ...c.drivers.map(d => ({ name: d.name, id: d.id, p: c.pts[d.name] || 0 }))].sort((a, b) => b.p - a.p || (b.me ? 1 : 0) - (a.me ? 1 : 0));

// ───────── ラリー ─────────
/* 1台ずつ走り、区間(SS)のタイムを積み上げて競う。ライバルの想定タイムは、車の性能から見積もった1周のタイムを基準に決める */
const RALLIES = [
  { id: 'sato', n: '森と里のラリー', d: '砂利の森から棚田の細道へ。はじめの一戦に。', pay: 16000, ss: [['mori', 0], ['tanada', 0], ['mori', 1], ['maple', 0]] },
  { id: 'hino', n: '砂と火のラリー', d: '砂丘の跳躍と、灰の積もる火口の縁。', pay: 24000, ss: [['sakyu', 0], ['kazan', 0], ['sakyu', 1], ['kazan', 1]] },
  { id: 'yuki', n: '白銀ラリー', d: '雪、雨の森、夕暮れの峠。路面が毎回変わる。', pay: 28000, ss: [['yuki', 0], ['mori', 0, 'rain'], ['yuki', 1], ['maple', 1]] },
  { id: 'jpn', n: '日本縦断ラリー', d: '八つの区間を通しで走る長丁場。', pay: 60000, ss: [['coast', 0], ['mori', 1], ['maple', 0, 'rain'], ['sakyu', 0], ['tanada', 1, 'eve'], ['yuki', 0], ['minato', 0], ['kazan', 1]] },
];
const RALLY_K = { easy: 1.13, sport: 1.065, pro: 1.02 }, RALLY_PAY = [1, 0.6, 0.4, 0.25, 0.18, 0.14, 0.12, 0.1], SPLITS = [0.25, 0.5, 0.75];
function makeRally(s, id) {
  const r = makeRng(s.races * 41 + RALLIES.findIndex(q => q.id === id) * 13 + 5); for (let i = 0; i < 4; i++) r(); const nm = RIVALS.slice(); for (let i = nm.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [nm[i], nm[j]] = [nm[j], nm[i]]; }
  const k = classIdx(carById(s.cur)), near = CARS_N.filter(c => c.id !== s.cur && Math.abs(classIdx(c) - k) <= 1); return { id, i: 0, car: s.cur, me: [], rv: nm.slice(0, 7).map((n, i) => ({ n, id: near[r() * near.length | 0].id, f: 1 + i * 0.021 + r() * 0.012, t: [] })), seed: r() * 1e6 | 0 };
}
const rallyOf = c => RALLIES.find(r => r.id === c.id);
const rallyEvent = s => { const c = s.rally, R = c && rallyOf(c), q = R && R.ss[c.i]; return q ? { id: 'rally', rally: true, free: true, mode: 'rally', track: q[0], rev: !!q[1], cond: q[2] || 'std', laps: 1, n: 0, car: c.car, up: 0, sk: 0.93, reward: 0, lv: 2 } : null; };
/* この区間での、ライバル7人の想定タイム */
function rallyTimes(s, e, T) { const c = s.rally, base = lapEst(T, carSpec(carById(e.car || s.cur))) * RALLY_K[s.opt.diff], r = makeRng((c?.seed || 9) + (c?.i || 0) * 977); return (c?.rv || []).map(q => base * q.f * (1 + (r() - 0.5) * 0.026)); }
const rallyTable = c => { const sum = a => a.reduce((x, y) => x + y, 0); return [{ n: 'あなた', id: c.car, me: true, t: sum(c.me) }, ...c.rv.map(q => ({ n: q.n, id: q.id, t: sum(q.t) }))].sort((a, b) => a.t - b.t); };

// ───────── 車ごとのメダルと、クラス別の記録 ─────────
const MEDALS = { o: ['ワンメイク', 'ワンメイクで1位'], b: ['性能調整', '性能調整戦で1位'], t: ['タイム', 'タイムアタックで金'] };
const medalN = (s, id) => Object.keys(MEDALS).filter(k => s.medals[id]?.[k]).length, conquered = s => CARS.filter(c => medalN(s, c.id) === 3).length;
const recKey = (track, rev, id, cond) => track + (rev ? '_r' : '') + (cond === 'rain' ? '_w' : '') + '-' + classOf(carById(id));
const ghostOf = (gk, id, cond) => { const g = Store.ghost(recKey(...gk, id, cond)); if (cond === 'rain') return g; if (g) return g; const o = Store.ghost(gk[0] + (gk[1] ? '_r' : '')); return o && carById(o.car) && classOf(carById(o.car)) === classOf(carById(id)) ? o : null; };
