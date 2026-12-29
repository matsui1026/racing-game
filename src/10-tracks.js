// ───────── コース定義とコース幾何 ─────────
// pts: [x, z, 標高]。閉じた3次Bスプラインの制御点。
const ring = a => a.map(([d, r, y]) => [Math.cos(d * Math.PI / 180) * r, Math.sin(d * Math.PI / 180) * r, y]); // 火口を一周する道
const streets = (a, r) => { // 町割りの角を曲がる道
  const o = []; a.forEach((p, i) => { const q = a[(i + a.length - 1) % a.length], n = a[(i + 1) % a.length], u = (A, B) => { const l = Math.hypot(B[0] - A[0], B[1] - A[1]); return [(B[0] - A[0]) / l, (B[1] - A[1]) / l, l]; }, s = u(q, p), t = u(p, n); o.push([p[0] - s[0] * r, p[1] - s[1] * r, p[2]], [p[0] + t[0] * r, p[1] + t[1] * r, p[2]]); const k = Math.floor((t[2] - r * 2) / 90); for (let j = 1; j <= k; j++) { const f = j / (k + 1), d = r + (t[2] - r * 2) * f; o.push([p[0] + t[0] * d, p[1] + t[1] * d, lerp(p[2], n[2], f)]); } }); return o;
};
const TRACKS = [
  {
    id: 'coast', scale: 0.95, no: 134, name: '潮見海岸', yomi: 'しおみかいがん', place: '晴れ、昼',
    blurb: '海沿いの高速スイーパー。まずはここで全開の気持ちよさを。',
    laps: 2, hw: 7, runoff: 3.2, grip: 1, seed: 11, theme: 'coast', difficulty: 1,
    pts: [[-300, 400, 7], [-325, 200, 8], [-290, 0, 12], [-345, -200, 9], [-300, -400, 8], [-150, -520, 12], [40, -490, 20], [110, -340, 27], [50, -200, 30],
      [140, -60, 28], [300, -80, 25], [430, 40, 24], [390, 220, 22], [230, 260, 22], [120, 370, 19], [160, 520, 14], [40, 625, 9], [-170, 590, 7]],
    bumps: [[0.12, 1.5, 13]], start: 0.985, tunnels: [[0.735, 0.80]],
  },
  {
    id: 'sakura', scale: 1.0, no: 7, name: '桜坂サーキット', yomi: 'さくらざか', place: '花曇り、朝',
    blurb: '満開の並木を抜ける本格サーキット。縁石を使い切れ。',
    laps: 2, hw: 6.8, runoff: 6, grip: 1.03, seed: 23, theme: 'sakura', difficulty: 2,
    pts: [[-330, 300, 10], [-150, 300, 10], [50, 300, 11], [230, 300, 12], [330, 282, 13], [358, 215, 14], [290, 165, 16], [190, 155, 18], [110, 110, 19], [125, 40, 20],
      [220, 8, 21], [330, -5, 21], [385, -70, 20], [335, -135, 19], [240, -130, 18], [160, -172, 17], [75, -132, 17], [-5, -178, 17], [-85, -140, 18], [-170, -190, 18],
      [-290, -190, 16], [-352, -120, 14], [-300, -52, 13], [-200, -30, 12], [-140, 32, 12], [-185, 100, 12], [-300, 108, 11], [-425, 115, 10], [-485, 190, 10], [-440, 275, 10]],
    start: 0.075, tunnels: [],
  },
  {
    id: 'maple', scale: 0.58, no: 299, name: '楓峠', yomi: 'かえでとうげ', place: '紅葉、夕暮れ',
    blurb: '九十九折りのヘアピンが続く本物の峠。ブレーキとドリフトの腕が出る。',
    laps: 2, hw: 5.4, runoff: 1.9, grip: 1, seed: 37, theme: 'maple', difficulty: 3,
    pts: [[60, 540, 10], [-160, 545, 12], [-370, 520, 16], [-450, 435, 19], [-390, 355, 22], [-220, 370, 27], [-60, 380, 31], [20, 315, 34], [-40, 240, 37], [-200, 235, 42],
      [-360, 220, 46], [-420, 140, 49], [-350, 65, 52], [-200, 85, 56], [-50, 75, 60], [0, -10, 63], [-70, -90, 65], [-230, -90, 68], [-350, -170, 70], [-320, -310, 71],
      [-150, -370, 69], [40, -340, 65], [130, -210, 59], [260, -170, 53], [320, -40, 46], [220, 60, 40], [210, 180, 34], [340, 260, 27], [370, 400, 19], [250, 515, 12]],
    bumps: [[0.925, 1.3, 11]], start: 0.02, tunnels: [[0.655, 0.70]],
  },
  {
    id: 'yuki', scale: 0.72, no: 48, name: '白峰アイスライン', yomi: 'しらみね', place: '雪、夜明け',
    blurb: '圧雪路。早めの減速と、穏やかなステアが速さになる。',
    laps: 2, hw: 6.8, runoff: 2.6, grip: 0.72, seed: 53, theme: 'yuki', difficulty: 3,
    pts: [[-380, 260, 30], [-200, 300, 30], [0, 280, 31], [180, 320, 32], [350, 290, 35], [420, 160, 39], [330, 50, 43], [170, 70, 46], [40, 10, 49], [70, -120, 52], [230, -140, 54],
      [380, -200, 53], [390, -340, 50], [240, -420, 47], [40, -370, 45], [-120, -290, 44], [-290, -340, 42], [-430, -260, 39], [-410, -110, 36], [-270, -60, 34], [-230, 60, 32], [-380, 110, 31], [-460, 190, 30]],
    bumps: [[0.36, 1.3, 11]], start: 0.045, tunnels: [[0.60, 0.655]],
  },
  {
    id: 'wangan', scale: 0.95, no: 357, name: '湾岸ミッドナイト線', yomi: 'わんがん', place: '雨上がり、深夜',
    blurb: '濡れた首都の高速環状。最高速と度胸の勝負。',
    laps: 2, hw: 8, runoff: 1.6, grip: 0.95, seed: 71, theme: 'wangan', difficulty: 4,
    pts: [[-560, 330, 14], [-590, 80, 14], [-500, -170, 15], [-260, -240, 17], [-90, -140, 18], [90, -150, 18], [230, -280, 17], [460, -330, 15], [640, -180, 14], [620, 60, 14],
      [450, 150, 13], [390, 290, 12], [480, 440, 12], [370, 580, 12], [110, 530, 12], [-60, 590, 12], [-300, 600, 13], [-480, 520, 14]],
    start: 0.02, tunnels: [[0.33, 0.40]],
  },
  {
    id: 'mori', scale: 0.8, no: 411, name: '霧ヶ森グラベル', yomi: 'きりがもり', place: '朝霧、砂利道',
    blurb: '杉林を縫う砂利のラリー道。滑らせて曲がり、丘で飛ぶ。',
    laps: 2, hw: 5.2, runoff: 2.4, grip: 0.8, surf: 1, seed: 101, theme: 'mori', difficulty: 3, tight: 0.75,
    pts: [[-420, 380, 22], [-310, 345, 23], [-210, 395, 24], [-110, 350, 26], [-10, 395, 28], [90, 350, 30], [200, 390, 31], [320, 360, 33], [385, 270, 35], [320, 190, 37], [210, 205, 38], [120, 265, 38], [30, 230, 40], [55, 140, 42],
      [170, 105, 44], [290, 85, 46], [400, 20, 48], [420, -100, 50], [330, -175, 50], [220, -125, 48], [125, -60, 46], [40, -110, 45], [85, -215, 44], [205, -275, 43], [240, -380, 42], [130, -445, 40], [10, -390, 38], [-50, -280, 37],
      [-55, -160, 36], [-130, -70, 35], [-225, -110, 34], [-215, -230, 34], [-270, -345, 33], [-390, -360, 31], [-460, -260, 30], [-400, -150, 29], [-335, -40, 28], [-225, 40, 27], [-255, 140, 26], [-385, 150, 24], [-480, 230, 23], [-495, 330, 22]],
    bumps: [[0.440, 2.0, 12], [0.618, 2.2, 12], [0.733, 1.9, 12], [0.838, 2.3, 12]], start: 0.323, tunnels: [], mix: [[0.885, 0.99, 0, 0.98]], wet: [0.23, 0.40, 0.52, 0.68, 0.79],
  },
  {
    id: 'tanada', scale: 0.78, no: 249, name: '千枚田の里', yomi: 'せんまいだ', place: '夏空、田舎道',
    blurb: '水鏡の棚田を抜ける細い里道。壁は近く、景色は広い。',
    laps: 2, hw: 4.5, runoff: 1.5, grip: 0.99, seed: 113, theme: 'tanada', difficulty: 3,
    pts: [[-400, -300, 14], [-240, -360, 15], [-80, -310, 17], [60, -370, 19], [220, -380, 21], [330, -300, 24], [300, -180, 27], [170, -150, 30], [150, -40, 33], [270, 20, 36], [390, 90, 38], [370, 220, 40],
      [230, 250, 42], [110, 180, 43], [0, 230, 43], [20, 350, 42], [-90, 430, 39], [-230, 390, 35], [-210, 270, 32], [-120, 170, 30], [-190, 60, 27], [-320, 100, 24], [-430, 30, 20], [-390, -80, 18], [-270, -140, 16], [-330, -210, 15]],
    bumps: [[0.369, 1.3, 10], [0.642, 1.4, 10]], start: 0.145, tunnels: [],
  },
  {
    id: 'sakyu', scale: 1.06, no: 9, name: '鳴神砂丘', yomi: 'なるかみさきゅう', place: '灼熱、砂の海',
    blurb: '道幅いっぱいに滑る大砂丘。稜線を越えるたび、車が浮く。',
    laps: 2, hw: 8, runoff: 6, grip: 0.74, surf: 2, seed: 127, theme: 'sakyu', difficulty: 3,
    pts: [[-360, 250, 16], [-180, 330, 20], [20, 290, 26], [170, 200, 22], [340, 240, 17], [440, 130, 20], [380, -30, 27], [220, -60, 31], [150, -180, 27], [270, -300, 21], [180, -420, 18], [-10, -390, 22], [-110, -260, 28],
      [-60, -110, 30], [-150, 0, 25], [-300, -60, 19], [-440, -140, 17], [-520, -10, 18], [-480, 150, 15]],
    bumps: [[0.139, 2.6, 15], [0.299, 2.4, 15], [0.590, 2.8, 15], [0.808, 2.6, 15]], start: 0.02, tunnels: [],
  },
  {
    id: 'kazan', scale: 0.84, no: 57, name: '火ノ岳スカイライン', yomi: 'ひのたけ', place: '宵闇、溶岩の光',
    blurb: '噴煙を上げる火口の縁を走る。灰の積もった区間は別の道。',
    laps: 2, hw: 6.2, runoff: 2.2, grip: 0.97, seed: 139, theme: 'kazan', difficulty: 4, tight: 0.7,
    pts: ring([[92, 335, 44], [75, 385, 47], [60, 330, 51], [46, 400, 55], [32, 420, 59], [22, 330, 64], [8, 310, 68], [-6, 400, 72], [-20, 430, 76], [-34, 380, 80], [-44, 285, 84], [-60, 290, 86], [-72, 390, 86], [-88, 410, 84], [-102, 350, 81],
      [-114, 270, 78], [-130, 290, 74], [-142, 390, 70], [-156, 430, 65], [-170, 370, 60], [-182, 300, 56], [-198, 320, 52], [-212, 410, 48], [-228, 420, 45], [-242, 350, 43], [-256, 330, 42]]),
    bumps: [[0.328, 1.7, 12], [0.560, 1.9, 12], [0.748, 1.6, 12]], start: 0.955, tunnels: [[0.10, 0.145]], mix: [[0.36, 0.53, 1, 0.8]],
  },
  {
    id: 'oval', scale: 1.0, no: 500, name: '雷鳥スピードウェイ', yomi: 'らいちょう', place: '薄暮、照明塔',
    blurb: '急斜面のバンクを全開で駆ける楕円コース。風よけと度胸の勝負。',
    laps: 4, hw: 9, runoff: 1.4, grip: 1.03, seed: 149, theme: 'oval', difficulty: 2, bankMax: 0.32, bankK: 30,
    pts: [[-420, 175, 12], [-230, 182, 12], [0, 200, 12], [230, 182, 12], [420, 172, 12], [560, 90, 12], [600, -60, 12], [510, -190, 12], [350, -232, 12], [120, -228, 12], [-120, -228, 12], [-350, -232, 12], [-510, -190, 12], [-600, -60, 12], [-560, 92, 12]],
    start: 0.135, tunnels: [],
  },
  {
    id: 'minato', scale: 0.78, no: 202, name: '灯火の港町', yomi: 'ともしび', place: '夏祭り、花火の夜',
    blurb: '提灯の並ぶ旧街道を走る夜祭りの一夜。直角コーナーの連続。',
    laps: 2, hw: 5.6, runoff: 1.3, grip: 0.98, seed: 151, theme: 'minato', difficulty: 4, tight: 0.9,
    pts: streets([[-420, 280, 7], [90, 280, 9], [90, 110, 12], [310, 110, 15], [310, -50, 17], [470, -50, 17], [470, -300, 14], [215, -300, 12], [215, -130, 11], [-10, -130, 10], [-10, -390, 8], [-250, -390, 7], [-250, -150, 7], [-420, -150, 7], [-420, 50, 7], [-600, 50, 6], [-600, 280, 6]], 40),
    start: 0.055, tunnels: [],
  },
  {
    id: 'kuko', scale: 0.92, no: 330, name: '青嵐国際空港', yomi: 'せいらん', place: '快晴、滑走路わき',
    blurb: '離着陸する旅客機と並んで走る。長い直線のあとは、格納庫の間を縫う。',
    laps: 2, hw: 8.2, runoff: 4.6, grip: 1.02, seed: 167, theme: 'kuko', difficulty: 2,
    pts: [[-460, -560, 7], [-462, -400, 7], [-460, -230, 7], [-460, -60, 7], [-460, 110, 7], [-460, 280, 7], [-455, 430, 7], [-440, 560, 7], [-370, 640, 7], [-265, 625, 7], [-215, 530, 7], [-220, 420, 7], [-160, 335, 7], [-40, 320, 7], [50, 390, 7], [170, 420, 7], [275, 350, 7], [280, 225, 7],
      [170, 160, 7], [30, 150, 7], [-75, 75, 7], [-70, -45, 7], [40, -95, 7], [180, -75, 7], [300, -125, 7], [345, -245, 7], [270, -355, 7], [130, -365, 7], [0, -325, 7], [-105, -390, 7], [-130, -520, 7], [-215, -640, 7], [-350, -665, 7]],
    start: 0.06, tunnels: [],
  },
  {
    id: 'shima', scale: 0.98, no: 390, name: '珊瑚の海道', yomi: 'さんご', place: '真昼、南の海',
    blurb: '島から島へ、海の上を渡る道。橋の頂上で、水平線が開ける。',
    laps: 2, hw: 6.6, runoff: 2.2, grip: 1, seed: 179, theme: 'shima', difficulty: 2,
    pts: [[-420, 270, 5], [-250, 330, 6], [-70, 300, 11], [110, 330, 19], [290, 300, 12], [425, 195, 6], [415, 45, 5], [290, -25, 5], [200, -130, 6], [280, -250, 8], [415, -320, 5], [420, -460, 5], [270, -540, 6], [100, -470, 13], [-10, -330, 21], [-90, -170, 14], [-220, -110, 6], [-330, -220, 5], [-470, -270, 5], [-565, -150, 5], [-535, 20, 5], [-545, 170, 5]],
    start: 0.965, tunnels: [],
  },
  {
    id: 'take', scale: 0.8, no: 24, name: '翠竹の古都', yomi: 'すいちく', place: '木漏れ日、朱の鳥居',
    blurb: '竹林と千本鳥居をくぐる、古い参道。道は細く、先は見えない。',
    laps: 2, hw: 4.9, runoff: 1.4, grip: 0.98, seed: 191, theme: 'take', difficulty: 4, tight: 0.7,
    pts: [[-340, 300, 14], [-200, 330, 16], [-70, 280, 19], [60, 310, 23], [190, 330, 27], [290, 250, 31], [230, 150, 35], [100, 150, 38], [20, 60, 41], [90, -40, 44], [220, -30, 47], [330, -100, 49], [300, -230, 47], [170, -250, 43], [70, -180, 40], [-40, -220, 36], [-70, -340, 32], [-200, -390, 28], [-310, -310, 25], [-260, -200, 23], [-130, -130, 21], [-150, -10, 19], [-280, 20, 17], [-390, 90, 15], [-420, 210, 14]],
    bumps: [[0.262, 1.2, 10]], start: 0.05, tunnels: [],
  },
  {
    id: 'koen', scale: 0.98, no: 777, name: '星降る遊園地', yomi: 'ほしふる', place: '閉園後、ネオンの夜',
    blurb: '観覧車とジェットコースターの下を駆け抜ける。跳ねて、曲がって、また跳ねる。',
    laps: 3, hw: 6.2, runoff: 1.6, grip: 0.99, seed: 199, theme: 'koen', difficulty: 3, tight: 0.7,
    pts: [[-300, 260, 9], [-160, 290, 9], [-30, 250, 10], [90, 290, 11], [230, 280, 12], [300, 180, 12], [230, 95, 12], [110, 110, 11], [10, 60, 10], [60, -45, 10], [190, -40, 11], [310, -90, 12], [330, -220, 12], [220, -290, 11], [90, -240, 10], [-20, -165, 9], [-120, -230, 8], [-240, -300, 8], [-350, -230, 8], [-330, -100, 8], [-210, -60, 8], [-160, 50, 8], [-265, 115, 8], [-375, 165, 8]],
    bumps: [[0.155, 1.8, 10], [0.505, 1.8, 10], [0.735, 1.7, 10]], start: 0.045, tunnels: [],
  },
  {
    id: 'keikoku', scale: 0.86, no: 66, name: '赤岩大峡谷', yomi: 'あかいわ', place: '西日、断崖の底',
    blurb: 'そそり立つ赤い崖の間を抜ける。日なたと日陰が、速さを惑わせる。',
    laps: 2, hw: 5.9, runoff: 2, grip: 0.98, seed: 211, theme: 'keikoku', difficulty: 4, tight: 0.7,
    pts: [[-430, 330, 20], [-300, 390, 22], [-170, 330, 26], [-120, 210, 30], [-10, 170, 34], [90, 250, 38], [210, 300, 42], [330, 240, 46], [350, 110, 48], [250, 30, 46], [140, 60, 42], [40, -10, 38], [90, -120, 36], [230, -140, 38], [355, -210, 42], [350, -350, 40], [220, -400, 36], [90, -330, 32], [-30, -380, 28], [-150, -440, 24], [-270, -380, 22], [-260, -250, 20], [-140, -190, 22], [-130, -75, 24], [-250, -30, 22], [-370, -90, 18], [-490, -30, 16], [-520, 100, 17], [-500, 230, 18]],
    bumps: [[0.215, 1.9, 12], [0.60, 1.9, 12]], start: 0.955, tunnels: [], mix: [[0.46, 0.60, 1, 0.8]],
  },
  {
    id: 'tsuki', scale: 1.0, no: 384, name: '静かの海', yomi: 'しずかのうみ', place: '月面、重力は地球の4割',
    blurb: '黒い空に青い地球。ひと跳ねが長い。着地の向きまで考えて踏み切れ。',
    laps: 2, hw: 8, runoff: 5, grip: 0.86, surf: 2, seed: 223, theme: 'tsuki', difficulty: 3, grav: 0.4, fix: 1,
    pts: [[-380, 280, 16], [-190, 335, 17], [20, 300, 18], [210, 345, 18], [380, 280, 17], [440, 120, 17], [330, -10, 18], [160, 15, 18], [40, -90, 17], [130, -220, 16], [300, -260, 16], [380, -390, 17], [240, -500, 18], [50, -450, 18], [-90, -330, 17], [-240, -380, 16], [-400, -320, 16], [-440, -160, 16], [-300, -60, 17], [-200, 60, 17], [-330, 140, 16], [-460, 190, 16]],
    bumps: [[0.095, 3.0, 17], [0.352, 2.8, 17], [0.585, 3.0, 17], [0.79, 2.6, 17]], start: 0.02, tunnels: [],
  },
];
TRACKS.find(t => t.id === 'wangan').name = '湾岸ナイトライン';
const BASE_N = 5; // 最初からある5コース。挑戦の道の順番と、挑戦状の番号はこの並びに依存する

/* 路面の種類。mu は def.grip で決め、ここは走りの性格だけを持つ。loose=滑らせやすさ, rr=転がり抵抗 */
const SURF = [{ n: '舗装', loose: 0, rr: 0 }, { n: '砂利', loose: 1, rr: 0.35 }, { n: '砂', loose: 1, rr: 0.8 }];
const COND = { std: { n: '標準' }, eve: { n: '夕暮れ' }, night: { n: '夜' }, rain: { n: '雨', grip: 0.86 } };
const trackOf = id => TRACKS.find(t => t.id === id) || roadDef(id); // '~' で始まる番号は、自分でつくった道
const trackDef = (id, cond) => { const d = trackOf(id); return d && !d.fix && cond && cond !== 'std' && COND[cond] ? { ...d, cond, grip: d.grip * (COND[cond].grip || 1), mix: d.mix?.map(m => [m[0], m[1], m[2], m[3] * (COND[cond].grip || 1)]) } : d; };
const surfName = d => (d.theme === 'yuki' ? '圧雪' : d.theme === 'tsuki' ? '月の砂' : d.theme === 'wangan' ? 'ウェット' : d.mix ? '舗装と砂利' : SURF[d.surf || 0].n) + (d.cond === 'rain' ? '(雨)' : '');
/* その場所での摩擦。滑る路面では四駆と前輪駆動が有利 */
const muAt = (T, i, drive) => { const m = T.mu[i]; return m < 0.9 && (drive === '4WD' || drive === 'FF') ? m * 1.05 : m; };

const SEG = 2; // サンプル間隔の目安(m)

function trackDense(def, reverse) {
  let cp = def.pts;
  if (reverse) cp = cp.slice().reverse();
  const n = cp.length, dense = [], sc = def.scale || 1;
  cp = cp.map(p => [p[0] * sc, p[1] * sc, p[2]]);
  // 制御点を通る(に近い)C2連続曲線になるよう逆フィルタ
  const goal = cp.map(p => p.slice());
  for (let r = 0; r < 12; r++) cp = cp.map((c, i) => c.map((v, k) => v + (goal[i][k] - (cp[mod(i - 1, n)][k] + 4 * v + cp[(i + 1) % n][k]) / 6) * (def.tight ?? 0.5)));
  for (let i = 0; i < n; i++) {
    const a = cp[mod(i - 1, n)], b = cp[i], c = cp[(i + 1) % n], d = cp[(i + 2) % n];
    for (let j = 0; j < 60; j++) {
      const t = j / 60, t2 = t * t, t3 = t2 * t;
      const w0 = (1 - 3 * t + 3 * t2 - t3) / 6, w1 = (4 - 6 * t2 + 3 * t3) / 6, w2 = (1 + 3 * t + 3 * t2 - 3 * t3) / 6, w3 = t3 / 6;
      dense.push([0, 1, 2].map(k => a[k] * w0 + b[k] * w1 + c[k] * w2 + d[k] * w3));
    }
  }
  return dense;
}
function buildTrack(def, reverse = false) {
  const dense = trackDense(def, reverse);
  // 弧長で等間隔に取り直す
  const M = dense.length, cum = [0];
  for (let i = 0; i < M; i++) { const p = dense[i], q = dense[(i + 1) % M]; cum.push(cum[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const len = cum[M], N = Math.round(len / SEG), ds = len / N;
  const startFrac = reverse ? mod(1 - def.start, 1) : def.start;
  const F = () => new Float32Array(N);
  const T = { def, reverse, len, N, ds, x: F(), y: F(), z: F(), tx: F(), tz: F(), nx: F(), nz: F(), psi: F(), k: F(), bank: F(), grade: F(), hw: def.hw, gv: def.grav || 1, wall: F(), wallL: F(), wallR: F(), tunnel: new Uint8Array(N), mu: F(), surf: new Uint8Array(N) };
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = mod(startFrac * len + i * ds, len);
    if (s < cum[j]) j = 0;
    while (cum[j + 1] < s) j++;
    const f = (s - cum[j]) / (cum[j + 1] - cum[j]), p = dense[j], q = dense[(j + 1) % M];
    T.x[i] = lerp(p[0], q[0], f); T.z[i] = lerp(p[1], q[1], f); T.y[i] = lerp(p[2], q[2], f);
  }
  for (const [f, h, sg] of def.bumps || []) for (let i = 0; i < N; i++) {
    const c = mod((reverse ? 1 - f : f) - startFrac, 1), u = Math.abs(i / N - c), q = Math.min(u, 1 - u) * len / sg;
    if (q < 5) T.y[i] += h * Math.exp(-q * q / 2);
  }
  { const at0 = f => mod((reverse ? 1 - f : f) - startFrac, 1); T.mu.fill(def.grip); T.surf.fill(def.surf || 0); // 場所ごとの路面
    for (const [a, b, k, g] of def.mix || []) { const i0 = Math.floor(at0(reverse ? b : a) * N), c = Math.floor((b - a) * N); for (let i = 0; i < c; i++) { T.surf[(i0 + i) % N] = k; T.mu[(i0 + i) % N] = g; } }
    T.puddles = (def.wet || []).map((f, n) => ({ i: Math.floor(at0(f) * N) % N, d: (n % 2 ? 1 : -1) * def.hw * 0.42, r: 2.2 + (n % 3) * 0.5 })); }
  T.crest = F();
  for (let i = 0; i < N; i++) { const g = 6, w = g * ds; T.crest[i] = (T.y[(i + g) % N] - 2 * T.y[i] + T.y[mod(i - g, N)]) / (w * w); }
  for (let i = 0; i < N; i++) {
    const a = mod(i - 1, N), b = (i + 1) % N;
    const dx = T.x[b] - T.x[a], dz = T.z[b] - T.z[a], l = Math.hypot(dx, dz);
    T.tx[i] = dx / l; T.tz[i] = dz / l; T.nx[i] = -T.tz[i]; T.nz[i] = T.tx[i];
    T.psi[i] = Math.atan2(T.tx[i], T.tz[i]); T.grade[i] = (T.y[b] - T.y[a]) / l;
  }
  const raw = F();
  for (let i = 0; i < N; i++) raw[i] = -wrapPi(T.psi[(i + 1) % N] - T.psi[mod(i - 1, N)]) / (2 * ds);
  for (let i = 0; i < N; i++) { let s = 0; for (let o = -4; o <= 4; o++) s += raw[mod(i + o, N)]; T.k[i] = s / 9; }
  for (let i = 0; i < N; i++) {
    const bw = def.bankMax ? 26 : 10, bm = def.bankMax || 0.075; let s = 0; for (let o = -bw; o <= bw; o++) s += T.k[mod(i + o, N)];
    T.bank[i] = -clamp(s / (bw * 2 + 1) * (def.bankK || 3.2), -bm, bm); // 右カーブ(k>0)で右側が下がる
    if (def.bankMax) T.mu[i] *= 1 + Math.abs(T.bank[i]) * 0.85; // 深いバンクは横向きの力を支える
    const base = def.hw + def.runoff;
    T.wallR[i] = T.k[i] > 0 ? Math.min(base, 0.82 / T.k[i]) : base;
    T.wallL[i] = T.k[i] < 0 ? Math.min(base, -0.82 / T.k[i]) : base;
  }
  T.tunnelRanges = (def.tunnels || []).map(([a, b]) => reverse ? [1 - b, 1 - a] : [a, b]);
  // トンネル範囲は制御点列の割合で指定 → 開始位置ぶんずらす
  T.tunnelRanges = T.tunnelRanges.map(([a, b]) => [Math.floor(mod(a - startFrac, 1) * N), Math.floor((b - a) * N)]);
  for (const [i0, c] of T.tunnelRanges) for (let i = 0; i < c; i++) T.tunnel[(i0 + i) % N] = 1;
  computeLine(T);
  findCorners(T);
  return T;
}

// レコードライン:曲率を最小化するように横位置を緩和
function computeLine(T) {
  const N = T.N, off = new Float32Array(N), lim = T.hw - 1.35;
  const X = i => T.x[i] + T.nx[i] * off[i], Z = i => T.z[i] + T.nz[i] * off[i];
  for (const g of [40, 24, 14, 8, 5, 3]) {
    const it = g > 10 ? 60 : 90;
    for (let r = 0; r < it; r++) {
      for (let i = 0; i < N; i++) {
        const a = mod(i - g, N), b = (i + g) % N;
        const mx = (X(a) + X(b)) / 2 - T.x[i], mz = (Z(a) + Z(b)) / 2 - T.z[i];
        off[i] = clamp(lerp(off[i], mx * T.nx[i] + mz * T.nz[i], 0.7), -lim, lim);
      }
    }
  }
  const tmp = new Float32Array(N);
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < N; i++) { let s = 0; for (let o = -4; o <= 4; o++) s += off[mod(i + o, N)]; tmp[i] = s / 9; }
    off.set(tmp);
  }
  T.line = off;
  const lk = new Float32Array(N), raw = new Float32Array(N), h = 4;
  for (let i = 0; i < N; i++) {
    const a = mod(i - h, N), b = (i + h) % N;
    const x1 = X(i) - X(a), z1 = Z(i) - Z(a), x2 = X(b) - X(i), z2 = Z(b) - Z(i);
    const l = (Math.hypot(x1, z1) + Math.hypot(x2, z2)) / 2;
    raw[i] = -wrapPi(Math.atan2(x2, z2) - Math.atan2(x1, z1)) / l;
  }
  for (let i = 0; i < N; i++) { let s = 0; for (let o = -5; o <= 5; o++) s += raw[mod(i + o, N)]; lk[i] = s / 11; }
  T.lineK = lk;
}

// 車の性能に応じた目標速度(後ろ向き=制動、前向き=加速)
function speedProfile(T, spec) {
  const N = T.N, v = new Float32Array(N), M = new Float32Array(N), G = 9.81; for (let i = 0; i < N; i++) M[i] = spec.grip * muAt(T, i, spec.drive);
  for (let i = 0; i < N; i++) {
    const k = Math.max(Math.abs(T.lineK[i]), 1e-4);
    let u = 40;
    for (let r = 0; r < 3; r++) u = Math.min(spec.vmax, Math.sqrt(M[i] * (G + spec.df * u * u) / k));
    v[i] = u;
  }
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) {
    const nx = v[(i + 1) % N], grip = M[i] * (G + spec.df * nx * nx), lat = nx * nx * Math.abs(T.lineK[i]);
    const dec = Math.sqrt(Math.max(0, grip * grip - lat * lat)) * 0.86 * spec.brake + G * T.grade[i] + 0.4;
    v[i] = Math.min(v[i], Math.sqrt(nx * nx + 2 * Math.max(1.5, dec) * T.ds));
  }
  return v;
}

// コーナー検出(標識・評価用)
function findCorners(T) {
  const N = T.N, list = [];
  let i = 0;
  while (i < N) {
    if (Math.abs(T.k[i]) > 1 / 170) {
      const s = Math.sign(T.k[i]); let j = i, ang = 0, mk = 0, apex = i;
      while (j < N && T.k[j] * s > 1 / 230) { ang += Math.abs(T.k[j]) * T.ds; if (Math.abs(T.k[j]) > mk) { mk = Math.abs(T.k[j]); apex = j; } j++; }
      if (ang > 0.35) list.push({ i0: i, i1: j, apex, dir: s, ang, r: 1 / mk, sev: ang > 2.3 && mk > 1 / 55 ? 3 : mk > 1 / 60 ? 2 : 1 });
      i = j + 1;
    } else i++;
  }
  T.corners = list;
}

// 位置→コース座標。hint付近だけを探す
function locate(T, x, z, hint) {
  const N = T.N; let best = 1e9, bi = hint;
  const R = 12;
  for (let o = -R; o <= R; o++) {
    const i = mod(hint + o, N), dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz;
    if (d < best) { best = d; bi = i; }
  }
  return bi;
}
function locateGlobal(T, x, z) {
  let best = 1e9, bi = 0;
  for (let i = 0; i < T.N; i++) { const dx = x - T.x[i], dz = z - T.z[i], d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
  return bi;
}
