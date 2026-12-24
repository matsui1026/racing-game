// ───────── コース定義とコース幾何 ─────────
// pts: [x, z, 標高]。閉じた3次Bスプラインの制御点。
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
];
TRACKS.find(t => t.id === 'wangan').name = '湾岸ナイトライン';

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
  const T = { def, reverse, len, N, ds, x: F(), y: F(), z: F(), tx: F(), tz: F(), nx: F(), nz: F(), psi: F(), k: F(), bank: F(), grade: F(), hw: def.hw, wall: F(), wallL: F(), wallR: F(), tunnel: new Uint8Array(N) };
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
    let s = 0; for (let o = -10; o <= 10; o++) s += T.k[mod(i + o, N)];
    T.bank[i] = -clamp(s / 21 * 3.2, -0.075, 0.075); // 右カーブ(k>0)で右側が下がる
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
  const N = T.N, v = new Float32Array(N), mu = spec.grip * T.def.grip * (T.def.grip < 0.9 && (spec.drive === '4WD' || spec.drive === 'FF') ? 1.05 : 1), G = 9.81; // 滑る路面では四駆と前輪駆動が有利
  for (let i = 0; i < N; i++) {
    const k = Math.max(Math.abs(T.lineK[i]), 1e-4);
    let u = 40;
    for (let r = 0; r < 3; r++) u = Math.min(spec.vmax, Math.sqrt(mu * (G + spec.df * u * u) / k));
    v[i] = u;
  }
  for (let r = 0; r < 2; r++) for (let i = N - 1; i >= 0; i--) {
    const nx = v[(i + 1) % N], grip = mu * (G + spec.df * nx * nx), lat = nx * nx * Math.abs(T.lineK[i]);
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
