// ───────── 道をつくる:指で描いた線を、走れる道に直す(描画に依存しない) ─────────
/* 道の文字列(リンクと保存に使う)。
   [版1, 景色の番号, 道幅2bit | 起伏2bit | 跳躍2bit, 点数n, 名前の長さ, 名前(UTF-8), 点×n(x 12bit, z 12bit、0.5m 単位)] */
const ROAD = { V: 1, HW: [4.8, 6.2, 8], HWN: ['細い', 'ふつう', '広い'], REL: [0, 9, 22, 40], RELN: ['平ら', 'なだらか', '起伏', '山道'], LEN: [900, 1500, 2300, 3200], LENN: ['短い', 'ふつう', '長い', '大長編'], MAX: 12, NAME: 12, B: 1000 };
const segCross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const loopLen = P => P.reduce((a, p, i) => { const q = P[(i + 1) % P.length]; return a + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
/* 輪を等間隔の n 点に取り直す */
function loopEven(P, n) {
  const L = loopLen(P), o = [], m = P.length; let i = 0, at = 0, q = P[1 % m], sl = Math.hypot(q[0] - P[0][0], q[1] - P[0][1]);
  for (let k = 0; k < n; k++) { const s = k * L / n; while (at + sl < s && i < m * 2) { at += sl; i++; const a = P[i % m], b = P[(i + 1) % m]; sl = Math.hypot(b[0] - a[0], b[1] - a[1]); } const a = P[i % m], b = P[(i + 1) % m], f = sl ? (s - at) / sl : 0; o.push([lerp(a[0], b[0], f), lerp(a[1], b[1], f)]); }
  return o;
}
/* 交わっている線をほどく。交点の間を逆にたどると、交わりが1つ消える */
function loopUncross(P) { for (let r = 0; r < 400; r++) { let hit = false; const n = P.length; for (let i = 0; i < n - 2 && !hit; i++) for (let j = i + 2; j < n - (i ? 0 : 1); j++) if (segCross(P[i], P[i + 1], P[j], P[(j + 1) % n])) { P = [...P.slice(0, i + 1), ...P.slice(i + 1, j + 1).reverse(), ...P.slice(j + 1)]; hit = true; break; } if (!hit) return P; } return P; }
const loopSep = hw => 2 * hw + 24; // 道どうしの間隔(中心線の間)
/* 描いた線 → 走れる輪。きつすぎる曲がりをゆるめ、近すぎる道を離す。返り値は8mほどの間隔の点 */
function shapeRoad(raw, len, hw) {
  let P = raw.filter((p, i) => !i || Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]) > 1e-3); if (P.length < 4) return null; const L0 = loopLen(P); if (!(L0 > 1)) return null;
  P = loopUncross(loopEven(P, 110)); let cx = 0, cz = 0; for (const p of P) { cx += p[0] / P.length; cz += p[1] / P.length; } const k0 = len / loopLen(P); P = P.map(p => [(p[0] - cx) * k0, (p[1] - cz) * k0]);
  const n = clamp(Math.round(len / 8), 60, 420), sep = loopSep(hw), R0 = 15, g = 2; P = loopEven(P, n); const smooth = (a, w) => a.map((p, i) => { const q = a[(i + n - 1) % n], r = a[(i + 1) % n]; return [lerp(p[0], (q[0] + r[0]) / 2, w), lerp(p[1], (q[1] + r[1]) / 2, w)]; }); for (let r = 0; r < 4; r++) P = smooth(P, 0.5);
  for (let q = 0; q < 4; q++) { if (q) { const k = len / loopLen(P); if (k < 1.09) break; P = P.map(p => [p[0] * k * 1.04, p[1] * k * 1.04]); } // ゆるめて縮んだぶんは、広げ直す
  for (let it = 0; it < 260; it++) {
    const M = P.map(() => [0, 0]), ds = loopLen(P) / n; let bad = 0;
    for (let i = 0; i < n; i++) { const a = P[(i + n - g) % n], b = P[i], c = P[(i + g) % n], mx = (a[0] + c[0]) / 2 - b[0], mz = (a[1] + c[1]) / 2 - b[1], h = Math.hypot(mx, mz), w = Math.hypot(c[0] - a[0], c[1] - a[1]) / 2, R = (w * w + h * h) / (2 * h + 1e-6); if (R < R0) { const u = 0.5 * (1 - R / R0) + 0.05; M[i][0] += mx * u; M[i][1] += mz * u; bad++; } }
    const near = Math.ceil(sep * 1.75 / ds); for (let i = 0; i < n; i++) for (let j = i + near; j < n; j++) { if (n - j + i < near) break; const dx = P[j][0] - P[i][0], dz = P[j][1] - P[i][1], d2 = dx * dx + dz * dz; if (d2 < sep * sep) { const d = Math.sqrt(d2) || 1e-3, u = (sep - d) / d * 0.16; M[i][0] -= dx * u; M[i][1] -= dz * u; M[j][0] += dx * u; M[j][1] += dz * u; bad++; } }
    for (let i = 0; i < n; i++) { const m = Math.hypot(M[i][0], M[i][1]), q = m > 5 ? 5 / m : 1; P[i][0] = clamp(P[i][0] + M[i][0] * q, -ROAD.B, ROAD.B); P[i][1] = clamp(P[i][1] + M[i][1] * q, -ROAD.B, ROAD.B); }
    P = loopEven(smooth(P, bad ? 0.12 : 0.05), n); if (it > 30 && !bad) break;
  } }
  P = loopUncross(P); return P;
}
/* いちばん長い直線の、手前寄りを出発点にする */
function roadStart(P) { const n = P.length, ds = loopLen(P) / n, ang = P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; return Math.abs(wrapPi(Math.atan2(b[0] - p[0], b[1] - p[1]) - Math.atan2(p[0] - a[0], p[1] - a[1]))) / ds; }); let b = -1e9, bi = 0; const A = Math.round(75 / ds), B = Math.round(70 / ds); for (let i = 0; i < n; i++) { let s = 0; for (let o = -A; o <= B; o++) s -= ang[mod(i + o, n)] ** 1.5; let r = 0; for (let o = -A; o <= B * 3; o++) { if (ang[mod(i + o, n)] > 0.006) break; r++; } s += r * 1e-4; if (s > b) { b = s; bi = i; } } return P.slice(bi).concat(P.slice(0, bi)); }
/* 点を間引いて文字列に。34mごとに1点あれば、同じ形に戻せる */
function roadCode(o) { // o: {pts, th, hw, rel, jmp, name}。raw があれば、その点をそのまま使う(形を変えずに名前だけ直すとき)
  let P = o.raw; if (!P) { P = roadStart(o.pts); P = loopEven(P, clamp(Math.round(loopLen(P) / 34), 12, 96)); } const n = P.length; const nm = new TextEncoder().encode([...String(o.name || '')].slice(0, ROAD.NAME).join('')), B = [ROAD.V, o.th, o.hw | o.rel << 2 | o.jmp << 4, n, nm.length, ...nm]; for (const p of P) { const x = clamp(Math.round((p[0] + 1023) * 2), 0, 4095), z = clamp(Math.round((p[1] + 1023) * 2), 0, 4095); B.push(x >> 4, (x & 15) << 4 | z >> 8, z & 255); }
  return btoa(String.fromCharCode(...B)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
/* 粗い点を、なめらかな曲線でつなぐ */
function loopCurve(P, m = 8) { const n = P.length, D = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n]; for (let j = 0; j < m; j++) { const u = j / m; D.push([0, 1].map(k => b[k] + 0.5 * u * (c[k] - a[k] + u * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + u * (3 * (b[k] - c[k]) + d[k] - a[k]))))); } } return D; }
function roadParse(s) { // 外から来る値なので、範囲外なら捨てる
  try {
    if (!/^[\w-]{40,520}$/.test(s)) return null; const B = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), n = B[3], m = B[4]; if (B[0] !== ROAD.V || n < 12 || n > 96 || m > 48 || B.length !== 5 + m + n * 3 || B[1] >= TRACKS.length) return null; const hw = B[2] & 3, rel = B[2] >> 2 & 3, jmp = B[2] >> 4 & 3; if (hw > 2) return null;
    const name = [...new TextDecoder().decode(B.slice(5, 5 + m)).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '')].slice(0, ROAD.NAME).join('').trim(), pts = []; for (let i = 0; i < n; i++) { const a = 5 + m + i * 3; pts.push([(B[a] << 4 | B[a + 1] >> 4) / 2 - 1023, ((B[a + 1] & 15) << 8 | B[a + 2]) / 2 - 1023]); }
    const L = loopLen(pts); if (L < 500 || L > 5200) return null; for (let i = 0; i < n; i++) { const q = pts[(i + 1) % n]; if (Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]) < 4) return null; } return { pts, th: B[1], hw, rel, jmp, name, len: L };
  } catch { return null; }
}
/* 高さ:ゆるやかな波を3つ重ね、勾配と、隣り合う道との段差を抑える */
function roadRelief(P, rel, hw, r, base) {
  const n = P.length, L = loopLen(P), A = ROAD.REL[rel], a = [1, 0.5 + r() * 0.4, 0.25 + r() * 0.35, 0.12 + r() * 0.14], f = a.map(() => r() * TAU), y = P.map((_, i) => a.reduce((s, v, k) => s + v * Math.cos((k + 1) * i / n * TAU + f[k]), 0)), lo = Math.min(...y), hi = Math.max(...y); let H = y.map(v => (v - lo) / (hi - lo) * A);
  for (let t = 0; t < 14; t++) { let ok = true; for (let i = 0; i < n && ok; i++) { const j = (i + 1) % n, d = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]); if (Math.abs(H[j] - H[i]) > d * 0.115) ok = false; for (let k = i + 3; k < n && ok; k++) { const e = Math.hypot(P[k][0] - P[i][0], P[k][1] - P[i][1]); if (e < 90 && Math.min(k - i, n - k + i) * L / n > 90 && Math.abs(H[k] - H[i]) > 1.5 + 0.55 * Math.max(0, e - 2 * hw - 8)) ok = false; } } if (ok) break; H = H.map(v => v * 0.86); }
  return H.map(v => +(base + v).toFixed(2));
}
const _road = new Map(), ROAD_BASE = { coast: 8, minato: 8, shima: 5, kuko: 7 };
function roadDef(id) {
  if (typeof id !== 'string' || id[0] !== '~') return undefined; if (_road.has(id)) return _road.get(id); const o = roadParse(id.slice(1)); if (!o) { return undefined; }
  let h = 7; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; const r = makeRng(h), tp = TRACKS[o.th], hw = ROAD.HW[o.hw], base = ROAD_BASE[tp.theme] ?? 14, y = roadRelief(o.pts, o.rel, hw, r, base), pts = o.pts.map((p, i) => [p[0], p[1], y[i]]), runoff = Math.min(tp.runoff, 5);
  const d = { id, mine: true, scale: 1, tight: 0.92, no: 100 + h % 900, name: o.name || '名もなき道', yomi: '', place: tp.place, blurb: `${tp.name}の景色。`, laps: clamp(Math.round(4500 / o.len), 1, 5), hw, runoff, grip: tp.grip, surf: tp.surf, seed: h % 9000 + 10, theme: tp.theme, grav: tp.grav, difficulty: 2, pts, start: 0, tunnels: [], bumps: [], road: o };
  { const T = buildTrack(d), N = T.N, W = Math.round(46 / T.ds), c = []; let ang = 0; for (const q of T.corners) ang += q.ang; d.len = T.len; d.corners = T.corners.length; d.rmin = Math.min(...T.corners.map(q => q.r), 999); d.up = Math.max(...T.y) - Math.min(...T.y); d.prof = Array.from({ length: 61 }, (_, i) => T.y[Math.floor(i / 60 * N) % N]); d.difficulty = clamp(Math.round(ang * 1000 / T.len / 4.2 + (d.rmin < 24 ? 1 : 0) + (o.hw === 0 ? 1 : 0) - (o.hw === 2 ? 1 : 0)), 1, 5);
    if (o.jmp) { for (let i = 0; i < N; i += 6) { let s = 0; for (let k = -W; k <= W; k += 2) s = Math.max(s, Math.abs(T.k[mod(i + k, N)])); c.push([s, i / N]); } c.sort((a, b) => a[0] - b[0]); for (const [s, f] of c) { if (d.bumps.length >= o.jmp || s > 0.011) break; if (Math.min(f, 1 - f) * T.len < 150 || d.bumps.some(b => { const u = Math.abs(b[0] - f); return Math.min(u, 1 - u) * T.len < 220; })) continue; d.bumps.push([f, 2.0 + (h >> d.bumps.length & 1) * 0.3, 12]); } } }
  if (_road.size > 60) _road.delete(_road.keys().next().value); _road.set(id, d); return d;
}
/* おまかせ:種と性格から、輪を1つ作る。kind 0 高速 / 1 技巧 / 2 九十九折り */
function roadRandom(seed, kind, len, hw) {
  for (let t = 0; t < 24; t++) {
    const r = makeRng(seed + t * 7919); for (let i = 0; i < 5; i++) r(); let P = [];
    if (kind === 2) { // 折り返しを重ね、最後に外側を回って戻る
      const m = clamp(Math.round(len / 480 + 1 + r() * 1.6), 3, 8), w = 1.5 + r() * 0.8; for (let k = 0; k < m; k++) { const s = k % 2 ? -1 : 1, y = k, a = w * (0.6 + r() * 0.4), b = w * (0.6 + r() * 0.4); P.push([-s * a, y + (r() - 0.5) * 0.3], [(r() - 0.5) * 0.5, y + (r() - 0.5) * 0.6], [s * b, y + (r() - 0.5) * 0.3]); } const s = m % 2 ? 1 : -1; P.push([s * (w + 0.7), m - 0.2], [s * (w + 0.5) * 0.4, m + 0.7], [-s * w * 0.6, m + 0.8]); if (s > 0) P.push([-w - 0.9, m * 0.75], [-w - 1.1 - r() * 0.5, m * 0.4], [-w - 0.8, 0.1]); else P.push([w * 0.2, m + 0.9], [w * 0.75, m + 0.7], [w + 0.9, m * 0.75], [w + 1.1, m * 0.3], [w + 0.6, -0.8], [0, -1.1], [-w - 0.5, -0.8]);
    } else { // 円の上に点を置き、半径と角度を乱す
      const m = kind ? clamp(Math.round(len / 125 + r() * 3), 9, 26) : clamp(Math.round(len / 420 + 5 + r() * 3), 7, 12), v = kind ? 0.52 : 0.3, asp = 0.62 + r() * 0.5; for (let k = 0; k < m; k++) { const a = (k + (r() - 0.5) * 0.7) / m * TAU, q = 1 + (r() - 0.5) * 2 * v * (kind ? (k % 2 ? 1 : -1) * (0.4 + r() * 0.6) * (r() < 0.8 ? 1 : -1) + (r() - 0.5) * 0.4 : 1); P.push([Math.cos(a) * q, Math.sin(a) * q * asp]); }
    }
    const S = shapeRoad(loopCurve(P, 14), len, hw); if (S && roadCheck(S, hw).ok) return S;
  } return null;
}
/* 走れる道かどうか。ng には、直してほしい場所の点の番号が入る */
function roadCheck(P, hw) {
  const n = P.length, L = loopLen(P), ds = L / n, sep = 2 * hw + 13, ng = new Set(); for (let i = 0; i < n; i++) { const a = P[(i + n - 2) % n], b = P[i], c = P[(i + 2) % n], mx = (a[0] + c[0]) / 2 - b[0], mz = (a[1] + c[1]) / 2 - b[1], h = Math.hypot(mx, mz), w = Math.hypot(c[0] - a[0], c[1] - a[1]) / 2; if ((w * w + h * h) / (2 * h + 1e-6) < 9) ng.add(i); }
  const near = Math.ceil(sep * 1.75 / ds); for (let i = 0; i < n; i++) for (let j = i + near; j < n; j++) { if (n - j + i < near) break; const dx = P[j][0] - P[i][0], dz = P[j][1] - P[i][1]; if (dx * dx + dz * dz < sep * sep) { ng.add(i); ng.add(j); } }
  let x = 0; for (const p of P) x = Math.max(x, Math.abs(p[0]), Math.abs(p[1])); return { ok: !ng.size && L > 600 && L < 5000 && x < ROAD.B - 1, ng, L };
}
