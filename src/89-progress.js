// ───────── 段位、今日の課題、手帳の印 ─────────
const RANKS = ['十級', '九級', '八級', '七級', '六級', '五級', '四級', '三級', '二級', '一級', '初段', '二段', '三段', '四段', '五段', '六段', '七段', '八段', '九段', '十段'];
const rankNeed = i => Math.round(20 * i ** 1.85) * 10, rankOf = xp => { let i = 0; while (i < RANKS.length - 1 && xp >= rankNeed(i + 1)) i++; return i; };
const rankPay = i => 1500 + i * 700; // その段に上がったときの祝い金
const rankFrac = xp => { const i = rankOf(xp); return i >= RANKS.length - 1 ? 1 : (xp - rankNeed(i)) / (rankNeed(i + 1) - rankNeed(i)); };

/* 走り終えるたびに、できごとの数(D)を足し込む。sum は合計、max は最高値で数える */
const CNT_MAX = new Set(['chain', 'pts', 'gates', 'dist', 'top', 'grade', 'jumpM', 'fleeT', 'bus']);
const TASKS = [
  { k: 'near', n: [5, 8, 12], t: n => `すれすれで${n}回抜く`, go: 'rush' }, { k: 'over', n: [8, 12, 16], t: n => `${n}台を追い抜く`, go: 'race' }, { k: 'corner', n: [8, 12, 18], t: n => `曲がりを${n}回きれいに抜ける`, go: 'race' },
  { k: 'driftPt', n: [2000, 4000, 6000], t: n => `ドリフトで合計${fmtNum(n)}点`, go: 'drift' }, { k: 'chain', n: [5, 7, 10], t: n => `${n}つ続けて決める`, go: 'race' }, { k: 'win', n: [1, 2], t: n => `${n}回、1位でゴールする`, go: 'race' },
  { k: 'gates', n: [4, 6, 9], t: n => `どこまでもで関門を${n}つ越える`, go: 'rush' }, { k: 'km', n: [10, 15, 20], t: n => `合わせて${n}km走る`, go: 'race' }, { k: 'lesson', n: [1, 2], t: n => `教習所で${n}課目に合格する`, go: 'school' },
  { k: 'grade', n: [2, 3], t: n => `走りの評価「${GRADES[4 - n][0]}」以上をとる`, go: 'race' }, { k: 'jump', n: [2, 4], t: n => `ジャンプを${n}回決める`, go: 'drive' }, { k: 'chase', n: [1], t: () => '追走で勝つ', go: 'chase' }, { k: 'clear', n: [1, 2], t: n => `無接触で${n}回走りきる`, go: 'time' },
  { k: 'fun', n: [1, 2], t: n => `変わり種レースで${n}回、3位までに入る`, go: 'funs' }, { k: 'trick', n: [2, 3], t: n => `腕だめしに${n}回挑む`, go: 'tricks' }, { k: 'fleeT', n: [40, 60, 90], t: n => `逃げ切りで${n}秒逃げる`, go: 'flee' }, { k: 'balloon', n: [40, 60], t: n => `風船を合わせて${n}個割る`, go: 'tricks' },
];
const TASK_PAY = 2500, TASK_ALL = 5000, dayKey = (d = new Date()) => String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate());
function today(s, d = new Date()) { // 日付が変わると、新しい3つに替わる
  const key = dayKey(d); if (s.today?.key === key && Array.isArray(s.today.v)) return s.today; const r = makeRng(+key * 7 + 3), L = TASKS.map((t, i) => [r(), i]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(q => q[1]); return (s.today = { key, t: L.map(i => [i, r() * TASKS[i].n.length | 0]), v: [0, 0, 0], all: 0 });
}
const taskOf = q => { const t = TASKS[q[0]] || TASKS[0], n = t.n[q[1]] ?? t.n[0]; return { ...t, need: n, text: t.t(n) }; };

/* 手帳に押す印。ck は達成の条件、v は途中経過 */
const totalLic = s => LESSONS.reduce((a, l) => a + (s.lic[l.id]?.m || 0), 0), passed = s => LESSONS.filter(l => s.lic[l.id]?.m > 0).length;
const SEALS = [
  { id: 'win1', n: '初勝利', d: 'レースで1位になる', p: 1000, v: s => [s.wins, 1] }, { id: 'win30', n: '三十勝', d: 'レースで30回1位になる', p: 6000, v: s => [s.wins, 30] },
  { id: 'near100', n: '紙一重', d: 'すれすれで100回抜く', p: 5000, v: s => [s.cnt.near || 0, 100] }, { id: 'over100', n: '百台抜き', d: '合わせて100台を追い抜く', p: 5000, v: s => [s.cnt.over || 0, 100] },
  { id: 'chain10', n: '十連鎖', d: '10回続けて決める', p: 3000, v: s => [s.cnt.chain || 0, 10] }, { id: 'chain20', n: '二十連鎖', d: '20回続けて決める', p: 8000, v: s => [s.cnt.chain || 0, 20] },
  { id: 'shu', n: '秀', d: '走りの評価で「秀」をとる', p: 3000, v: s => [s.cnt.grade === 4 ? 1 : 0, 1] }, { id: 'clean', n: '無傷', d: '無接触で10回走りきる', p: 4000, v: s => [s.cnt.clear || 0, 10] },
  { id: 'lic', n: '免許皆伝', d: '教習所の全課目に合格する', p: 5000, v: s => [passed(s), LESSONS.length] }, { id: 'licg', n: '模範運転士', d: '教習所の全課目で金をとる', p: 15000, v: s => [LESSONS.filter(l => s.lic[l.id]?.m === 3).length, LESSONS.length] },
  { id: 'gate10', n: '十関', d: 'どこまでもで関門を10越える', p: 4000, v: s => [s.cnt.gates || 0, 10] }, { id: 'gate20', n: '二十関', d: 'どこまでもで関門を20越える', p: 12000, v: s => [s.cnt.gates || 0, 20] },
  { id: 'chase1', n: '追走勝ち', d: '追走で勝つ', p: 3000, v: s => [s.cnt.chase || 0, 1] }, { id: 'chase11', n: '峠の主', d: '17の道すべてで追走に勝つ', p: 20000, v: s => [TRACKS.filter(t => s.chw[t.id]).length, TRACKS.length] },
  { id: 'drift', n: '横一文字', d: '一度のドリフトで3,000点', p: 4000, v: s => [s.drift, 3000] }, { id: 'v300', n: '時速三百', d: '時速300kmに届く', p: 4000, v: s => [Math.floor(s.cnt.top || 0), 300] },
  { id: 'jump', n: '大跳躍', d: '自由ドライブで40m跳ぶ', p: 4000, v: s => [Math.floor(Math.max(0, ...Object.values(s.fr).map(f => f.jump || 0))), 40] }, { id: 'st30', n: '印あつめ', d: '自由ドライブのスタンプを30個', p: 6000, v: s => [TRACKS.reduce((a, t) => a + (s.fr[t.id]?.st?.length || 0), 0), 30] },
  { id: 'rally', n: 'ラリー優勝', d: 'ラリーの総合で1位になる', p: 5000, v: s => [Object.values(s.rwin).filter(v => v === 1).length, 1] }, { id: 'cup', n: '王者', d: '選手権で優勝する', p: 5000, v: s => [s.cups, 1] },
  { id: 'star45', n: '挑戦者', d: '挑戦の道で星45', p: 8000, v: s => [totalStars(s), 45] }, { id: 'starall', n: '全道制覇', d: '挑戦の道の星をすべて集める', p: 50000, v: s => [totalStars(s), CHAPTERS.length * 9] },
  { id: 'mas3', n: '三車三様', d: '3台を制覇する', p: 8000, v: s => [conquered(s), 3] }, { id: 'km300', n: '三百里', d: '合わせて300km走る', p: 8000, v: s => [Math.floor(s.cnt.km || 0), 300] },
  { id: 'net', n: '好敵手', d: '通信対戦で1位になる', p: 5000, v: s => [s.netw || 0, 1] }, { id: 'look', n: '伊達者', d: '装いの品を5つそろえる', p: 3000, v: s => [Object.keys(s.own).length, 5] },
  { id: 'fun12', n: '物好き', d: '変わり種レースの全種目で3位までに入る', p: 10000, v: s => [FUNS.filter(f => s.fun[f.id]).length, FUNS.length] }, { id: 'funw', n: '天下御免', d: '変わり種レースの全種目で1位になる', p: 25000, v: s => [FUNS.filter(f => s.fun[f.id] === 3).length, FUNS.length] },
  { id: 'trk6', n: '曲芸師', d: '腕だめしの全種目でメダルをとる', p: 6000, v: s => [TRICKS.filter(q => s.trk[q.id]?.m).length, TRICKS.length] }, { id: 'trkg', n: '千両役者', d: '腕だめしの全種目で金をとる', p: 18000, v: s => [TRICKS.filter(q => s.trk[q.id]?.m === 3).length, TRICKS.length] },
  { id: 'strike', n: '全倒し', d: '車ボウリングでストライクを出す', p: 3000, v: s => [s.cnt.strike || 0, 1] }, { id: 'bus30', n: '八艘跳び', d: 'バスを30台跳び越す', p: 5000, v: s => [s.cnt.bus || 0, 30] },
  { id: 'away', n: '雲隠れ', d: '逃げ切りで2分間逃げきる', p: 6000, v: s => [s.cnt.away || 0, 1] }, { id: 'road3', n: '道普請', d: '道を3本つくる', p: 4000, v: s => [s.cnt.road || 0, 3] },
  { id: 'turn', n: '好敵手たち', d: '「順番に遊ぶ」で最後まで競う', p: 1500, v: s => [s.cnt.turn || 0, 1] }, { id: 'photo', n: '写真家', d: '写真を1枚のこす', p: 1000, v: s => [s.cnt.photo || 0, 1] }, { id: 'day7', n: '七日通い', d: '今日の課題を、7日ぶんやりきる', p: 10000, v: s => [s.cnt.days || 0, 7] },
];
/* 走りの記録を足し込み、段位・課題・印をまとめて進める。返り値は結果画面で見せる */
function progress(s, D, xp = 0) {
  const c = s.cnt, T = today(s), out = { xp: Math.round(xp), x0: s.xp, r0: rankOf(s.xp), tasks: [], seals: [], pay: 0, rows: [] }, was = T.v.slice();
  for (const k in D) { const v = +D[k] || 0; if (!isFinite(v)) continue; c[k] = CNT_MAX.has(k) ? Math.max(c[k] || 0, v) : Math.round(((c[k] || 0) + v) * 100) / 100; }
  T.t.forEach((q, i) => { const t = taskOf(q), v = D[t.k] || 0; if (was[i] >= t.need || !v) return; T.v[i] = Math.min(t.need, CNT_MAX.has(t.k) ? Math.max(T.v[i], v) : Math.round((T.v[i] + v) * 10) / 10); if (T.v[i] >= t.need) { out.pay += TASK_PAY; out.xp += 120; out.rows.push([`課題「${t.text}」`, TASK_PAY]); } if (T.v[i] !== was[i]) out.tasks.push({ text: t.text, v: T.v[i], need: t.need, was: was[i] }); });
  if (!T.all && T.t.every((q, i) => T.v[i] >= taskOf(q).need)) { T.all = 1; c.days = (c.days || 0) + 1; out.pay += TASK_ALL; out.xp += 200; out.rows.push(['今日の課題を、すべて達成', TASK_ALL]); }
  for (const q of SEALS) if (!s.seal[q.id]) { const [v, n] = q.v(s); if (v >= n) { s.seal[q.id] = +dayKey(); out.seals.push(q); out.pay += q.p; out.xp += 80; out.rows.push([`印「${q.n}」`, q.p]); } }
  s.xp += out.xp; out.x1 = s.xp; out.r1 = rankOf(s.xp); for (let i = out.r0 + 1; i <= out.r1; i++) { out.pay += rankPay(i); out.rows.push([`${RANKS[i]}に昇段`, rankPay(i)]); } s.cr += out.pay; return out;
}
/* 1回の走りから、数える項目を取り出す */
function runStats(R, ev, place) {
  const S = R.style, P = R.player, c = S?.cnt || {}, D = { km: Math.max(0, ev.mode === 'drive' ? 0 : (P.prog + 60) / 1000), top: P.top * 3.6, driftPt: P.driftTotal || 0, clear: P.hits === 0 && !P.out && !['drive', 'school'].includes(ev.mode) ? 1 : 0 };
  if (S) Object.assign(D, { near: c.near || 0, over: (c.pass || 0) + (c.slip || 0), corner: (c.clean || 0) + (c.perfect || 0), jump: c.jump || 0, chain: S.bestN, pts: S.pts, grade: 4 - gradeOf(S, R.time, ev.mode) }); if (place === 1 && ev.n && ['race', 'duel', 'elim'].includes(ev.mode)) D.win = 1; return D;
}
/* 装いの品は一度買えば、全部の車で使える。色で選ぶもの(wc k u b)とナンバーは、まとめて1つの品 */
const LOOK_ONE = new Set(['wc', 'k', 'u', 'b', 'n']), ownKey = (k, v) => (LOOK_ONE.has(k) ? k : k + ':' + v);
const lookItem = (k, v) => (v == null || v === '' ? {} : k === 'f' ? FINISH[v] : k === 'p' ? PATTERN[v] : k === 'h' ? HEIGHTS[v] : k === 'g' ? { p: WINGS.find(w => w[0] === v)?.[2] } : { p: LOOK_P[k] }) || {};
const lookOwned = (s, k, v) => { const q = lookItem(k, v); return q.rk != null ? rankOf(s.xp) >= q.rk : !q.p || !!s.own[ownKey(k, v)]; };
