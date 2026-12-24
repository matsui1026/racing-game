// ───────── 進行データとセーブ ─────────
const SAVE_KEY = 'touge-record-v1';
const DEFAULT_SAVE = () => ({ cr: 3000, cur: 'hayate', cars: { hayate: { up: {}, color: '#e9ebee' } }, stars: {}, best: {}, daily: {}, seen: {}, races: 0, wins: 0, drift: 0,
  opt: { diff: 'easy', ctl: 'slide', accel: true, line: true, q: 'auto', bgm: 0.55, sfx: 0.9, cam: 0, swap: false, sens: 1, vib: true, gear: false, tsens: 1, tinv: false, level: true } });
const Store = {
  load() { let s = DEFAULT_SAVE(); try { const r = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); if (r) s = { ...s, ...r, opt: { ...s.opt, ...r.opt } }; } catch {} if (!s.cars[s.cur]) s.cur = Object.keys(s.cars)[0] || 'hayate'; return s; },
  save(s) { try { localStorage.setItem(SAVE_KEY, JSON.stringify(s)); } catch {} },
  ghost(k, v) { try { if (v) localStorage.setItem('touge-ghost-' + k, JSON.stringify(v)); else return JSON.parse(localStorage.getItem('touge-ghost-' + k) || 'null'); } catch { return null; } },
};
const DIFFS = { easy: { name: 'ビギナー', note: '自動減速とハンドル補助あり', steer: 0.5, brake: 0.8, skill: -0.075, catchup: 0.1, bonus: 1 }, sport: { name: 'スポーツ', note: '補助は控えめ。報酬 1.25 倍', steer: 0.2, brake: 0.3, skill: -0.015, catchup: 0.06, bonus: 1.25 }, pro: { name: 'プロ', note: '補助なし。報酬 1.6 倍', steer: 0, brake: 0, skill: 0.03, catchup: 0.02, bonus: 1.6 } };
const MODE_NAME = { race: 'レース', duel: '一騎打ち', elim: '最下位脱落', time: 'タイムアタック', drift: 'ドリフト審査' };
const BOSS = {
  coast: { name: '三上', title: '潮風の', car: 'mizuki', color: '#e8762a', a: '観光なら帰りな。この海岸線は、俺の庭だ。', win: '……いい走りだ。桜坂に行け。もっと速い奴がいる。', lose: '潮の匂いを覚えて、また来な。' },
  sakura: { name: '早乙女', title: '花道の', car: 'hayate', color: '#e88aa8', a: '縁石は飾りじゃない。教えてあげる。', win: 'ブレーキの奥に、まだ景色があったのね。', lose: '一周ごとに、丁寧にね。' },
  maple: { name: '鬼塚', title: '楓峠の', car: 'kurogane', color: '#26352e', a: 'この峠で俺の前を走った奴は、いない。', win: '……テールランプを見たのは、十年ぶりだ。', lose: 'ヘアピンで恐れたな。出直せ。' },
  yuki: { name: '天野', title: '白狼', car: 'raiden', color: '#f4f4f0', a: '雪の上では、力まない者が勝つ。', win: '静かな走りだった。見事だ。', lose: '急がないことだ。雪は逃げない。' },
  wangan: { name: '黒瀬', title: '湾岸の', car: 'shiranui', color: '#17191c', a: '街の灯りが線になるまで、踏めるか?', win: '今夜からこの環状は、君のものだ。', lose: '夜は長い。何度でも来い。' },
};
const CH_REQ = { coast: [0, 0.905], sakura: [0.25, 0.92], maple: [0.7, 0.93], yuki: [1.6, 0.935], wangan: [2.5, 0.945] };
const CHAPTERS = [];
for (const rev of [false, true]) for (const t of TRACKS) {
  const lv = TRACKS.indexOf(t) + (rev ? 5 : 0), id = t.id + (rev ? '_r' : ''), mult = [1, 1.5, 2.2, 3, 4, 5, 6, 7, 8.5, 10][lv];
  const sp = { coast: 'time', sakura: 'drift', maple: 'elim', yuki: 'drift', wangan: 'elim' }[t.id], m2 = rev ? { time: 'elim', drift: 'time', elim: t.id === 'wangan' ? 'time' : 'drift' }[sp] : sp;
  const tier = [['hayate'], ['hayate', 'mizuki'], ['mizuki', 'kurogane'], ['mizuki', 'kurogane', 'raiden'], ['kurogane', 'raiden', 'shiranui'], ['raiden'], ['raiden', 'shiranui'], ['shiranui'], ['shiranui', 'amatsu'], ['amatsu']][lv], up = [0, 0, 1, 1, 1, 2, 2, 2, 2, 3][lv], sk = [0.855, 0.87, 0.885, 0.89, 0.9, 0.91, 0.92, 0.922, 0.94, 0.95][lv];
  CHAPTERS.push({ id, track: t.id, rev, lv, name: t.name + (rev ? ' 逆走' : ''), events: [
    { id: id + '-1', mode: 'race', laps: 2, n: 7, reward: 2600 * mult, sk, tier, up },
    { id: id + '-2', mode: m2, laps: m2 === 'elim' ? 9 : 2, n: m2 === 'elim' ? 5 : 0, reward: 2200 * mult, sk: sk + 0.005, tier, up, every: 22 },
    { id: id + '-3', mode: 'duel', laps: 2, n: 1, reward: 4600 * mult, sk: sk + 0.035, boss: BOSS[t.id], tier: [rev && lv < 9 ? 'shiranui' : rev ? 'amatsu' : BOSS[t.id].car], up: rev ? 1 + (lv > 6) + (lv > 8) : up },
  ].map((e, i) => ({ ...e, track: t.id, rev, lv, ch: id, i })) });
}
const evById = id => { for (const c of CHAPTERS) for (const e of c.events) if (e.id === id) return e; };
const chapterOpen = (s, k) => k === 0 || (s.stars[CHAPTERS[k - 1].events[2].id] || 0) > 0;
const eventOpen = (s, e) => { const k = CHAPTERS.findIndex(c => c.id === e.ch); return chapterOpen(s, k) && (e.i === 0 || (s.stars[CHAPTERS[k].events[e.i - 1].id] || 0) > 0); };
const nextEvent = s => { for (let k = 0; k < CHAPTERS.length; k++) for (const e of CHAPTERS[k].events) if (!(s.stars[e.id] > 0)) return eventOpen(s, e) ? e : null; return null; };
const totalStars = s => Object.values(s.stars).reduce((a, b) => a + b, 0);
function idealTime(T, spec) { const p = speedProfile(T, spec); let t = 0; for (let i = 0; i < T.N; i++) t += T.ds / p[i]; return t; }
const timeTargets = (T, spec) => { const t = idealTime(T, spec); return [t * 1.095, t * 1.16, t * 1.3]; }; // 金・銀・銅(1周)
const driftTargets = T => { let a = 0; for (const c of T.corners) a += c.ang * (c.sev + 1); return [a * 175, a * 105, a * 50].map(v => Math.round(v / 100) * 100); }; // 2周合計
function dailyEvent(d = new Date()) {
  const k = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(), r = makeRng(k), t = TRACKS[r() * 5 | 0], car = CARS[1 + (r() * 5 | 0)], mode = ['time', 'race', 'drift', 'elim'][r() * 4 | 0];
  return { id: 'daily', key: String(k), daily: true, track: t.id, rev: r() < 0.5, mode, laps: mode === 'elim' ? 9 : 2, n: mode === 'race' ? 7 : mode === 'elim' ? 5 : 0, every: 22, loan: car.id, tier: [car.id], up: 1, sk: 0.92, reward: 6000, lv: 3 };
}
const carOf = (s, id = s.cur) => carSpec(CARS.find(c => c.id === id), s.cars[id]?.up);
const LOAN_UP = { engine: 1, tire: 1, brake: 1, boost: 1 }, loanSpec = e => carSpec(CARS.find(c => c.id === e.loan), e.loanUp || LOAN_UP);
