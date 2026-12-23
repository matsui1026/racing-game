// ───────── 車体の造形(断面を連ねて面を張る) ─────────
// 単位m。z前方が+。寸法と輪郭だけで6台を作り分ける。
const BODY = {
  hayate: { L: 4.2, W: 1.78, H: 1.28, wb: 2.5, zc: 0.02, top: [[-2.1, 0.80], [-1.85, 0.93], [-1.2, 0.95], [0.45, 0.93], [1.1, 0.86], [1.75, 0.70], [2.1, 0.52]], belt: [[-2.1, 0.74], [-1.2, 0.83], [0.4, 0.78], [1.5, 0.68], [2.1, 0.5]], bot: 0.19, roof: [[-1.75, 0.93], [-0.95, 1.21], [-0.35, 1.28], [0.1, 1.26], [0.92, 0.91]], cab: 0.80, rw: 0.60, flare: 0.035, wing: 'lip', lamp: 'sharp', tail: 'round', r: 0.315 },
  mizuki: { L: 3.95, W: 1.8, H: 1.42, wb: 2.52, zc: 0.05, top: [[-1.95, 0.92], [-1.8, 1.0], [-1.1, 1.0], [0.6, 0.98], [1.2, 0.92], [1.7, 0.78], [1.97, 0.58]], belt: [[-1.95, 0.85], [-1, 0.9], [0.5, 0.86], [1.5, 0.75], [1.97, 0.55]], bot: 0.2, roof: [[-1.9, 1.0], [-1.68, 1.30], [-0.9, 1.41], [0, 1.41], [1.05, 0.95]], cab: 0.84, rw: 0.66, flare: 0.05, wing: 'roof', lamp: 'round', tail: 'vert', r: 0.32 },
  kurogane: { L: 4.4, W: 1.76, H: 1.34, wb: 2.57, zc: 0.06, top: [[-2.2, 0.90], [-2.1, 0.94], [-1.2, 0.95], [0.45, 0.95], [1.5, 0.91], [2.12, 0.87], [2.2, 0.80]], belt: [[-2.2, 0.84], [-1.2, 0.86], [0.5, 0.86], [2.1, 0.8], [2.2, 0.76]], bot: 0.2, roof: [[-1.62, 0.94], [-1.0, 1.31], [-0.3, 1.34], [0.15, 1.32], [0.72, 0.94]], cab: 0.86, rw: 0.70, flare: 0.07, wing: 'duck', lamp: 'quad', tail: 'quad', r: 0.31, box: 1 },
  raiden: { L: 4.55, W: 1.88, H: 1.34, wb: 2.68, zc: 0.02, top: [[-2.27, 0.90], [-2.05, 1.0], [-1.3, 1.01], [0.55, 0.98], [1.4, 0.90], [2.0, 0.76], [2.28, 0.58]], belt: [[-2.27, 0.84], [-1.2, 0.91], [0.5, 0.86], [1.7, 0.74], [2.28, 0.55]], bot: 0.17, roof: [[-1.85, 1.0], [-1.05, 1.28], [-0.35, 1.34], [0.15, 1.32], [1.02, 0.97]], cab: 0.80, rw: 0.60, flare: 0.055, wing: 'gt', lamp: 'sharp', tail: 'quad', r: 0.335 },
  shiranui: { L: 4.5, W: 1.98, H: 1.16, wb: 2.65, zc: 0.0, top: [[-2.25, 0.82], [-1.9, 0.92], [-1.1, 0.95], [0.75, 0.82], [1.4, 0.68], [2.0, 0.52], [2.28, 0.40]], belt: [[-2.25, 0.76], [-1.1, 0.84], [0.3, 0.68], [1.5, 0.6], [2.28, 0.36]], bot: 0.13, roof: [[-2.0, 0.90], [-0.9, 1.10], [-0.15, 1.16], [0.3, 1.13], [1.42, 0.68]], cab: 0.76, rw: 0.54, flare: 0.075, wing: 'swan', lamp: 'slit', tail: 'bar', r: 0.34, mid: 1 },
  amatsu: { L: 4.65, W: 2.02, H: 1.10, wb: 2.75, zc: 0.02, top: [[-2.32, 0.80], [-2.0, 0.86], [-1.2, 0.86], [0.8, 0.72], [1.5, 0.60], [2.1, 0.44], [2.36, 0.32]], belt: [[-2.32, 0.72], [-1.2, 0.8], [0.3, 0.60], [1.55, 0.55], [2.36, 0.29]], bot: 0.10, roof: [[-2.1, 0.86], [-1.0, 1.02], [-0.1, 1.10], [0.35, 1.07], [1.5, 0.6]], cab: 0.66, rw: 0.44, flare: 0.09, wing: 'lmp', lamp: 'slit', tail: 'bar', r: 0.35, mid: 1 },
};
const curve = (pts, z) => { if (z <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, b] = [pts[i - 1], pts[i]], t = (z - a[0]) / (b[0] - a[0]); const pa = pts[i - 2] || a, nb = pts[i + 1] || b, m0 = (b[1] - pa[1]) / (b[0] - pa[0]) * (b[0] - a[0]), m1 = (nb[1] - a[1]) / (nb[0] - a[0]) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * m0 * 0.8 + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * m1 * 0.8; } return pts[pts.length - 1][1]; };

function carGeometry(id) {
  const B = BODY[id], hl = B.L / 2, hw = B.W / 2, zf = B.zc + B.wb / 2, zr = B.zc - B.wb / 2, Ra = B.r + 0.065, bx = B.box || 0;
  const plan = z => { const u = Math.abs(z) / hl, e = bx ? 0.10 : z > 0 ? 0.24 : 0.15; return hw * (1 - e * Math.pow(clamp((u - 0.45) / 0.55, 0, 1), bx ? 4 : 2.3)) ; };
  const flare = z => { let f = 0; for (const c of [zf, zr]) { const q = (z - c) / (Ra * 1.55); f = Math.max(f, Math.exp(-q * q * q * q)); } return f * B.flare; };
  const waist = z => (bx ? 0 : -0.035 * Math.exp(-(((z - B.zc) / 0.8) ** 2)));
  // 断面:t 0(下端)→1(中心の天面)
  const prof = (z) => {
    let arch = 0; for (const c of [zf, zr]) { const q = Math.abs(z - c), a = Ra + 0.05; if (q < a * 1.6) arch = Math.max(arch, B.r + (q < a * 0.7 ? Math.sqrt(a * a - q * q) : a * 0.714 * Math.pow(1 - (q / a - 0.7) / 0.9, 1.4) - (q / a - 0.7) * 0.12)); }
    const w = plan(z) + flare(z) + waist(z), top = curve(B.top, z), belt = Math.max(Math.min(curve(B.belt, z), top - 0.015), arch); let bot = B.bot + (z > hl - 0.5 ? 0.04 * (z - hl + 0.5) / 0.5 : 0) + (z < -hl + 0.6 ? 0.14 * (-hl + 0.6 - z) / 0.6 : 0);
    for (const c of [zf, zr]) { const q = z - c; if (Math.abs(q) < Ra) bot = Math.max(bot, B.r + Math.sqrt(Ra * Ra - q * q)); }
    const e = clamp((hl - Math.abs(z)) / 0.11, 0, 1), rn = bx ? 1 : 0.86 + 0.14 * Math.sqrt(e);
    const mk = (x, y) => [x * w * rn, y];
    const h = belt - B.bot, sh = bx ? 0.985 : 0.955, y3 = B.bot + h * 0.62;
    return [mk(0.94, bot), mk(0.985, B.bot + h * 0.12), mk(1.0, B.bot + h * 0.36), mk(bx ? 1.0 : 0.985, y3), mk(bx ? 0.995 : 0.975, y3 + h * 0.06), mk(sh + 0.01, belt - h * 0.07), mk(sh - 0.025, belt), mk(bx ? 0.92 : 0.86, belt + (top - belt) * (bx ? 0.7 : 0.55)), mk(bx ? 0.8 : 0.66, belt + (top - belt) * 0.9), mk(0.34, top + 0.012), mk(0, top + 0.018)].map((p, i) => [p[0], i < 7 ? Math.max(p[1], bot + i * 0.0016) : p[1]]);
  };
  const zs = []; { const s = new Set(); for (let k = 0; k <= 34; k++) s.add(+lerp(-hl, hl, k / 34).toFixed(3)); for (const c of [zf, zr]) for (let k = 0; k <= 12; k++) s.add(+(c - Math.cos(Math.PI * k / 12) * Ra).toFixed(3)); for (const c of [zf, zr]) for (const o of [-Ra - 0.004, Ra + 0.004]) s.add(+(c + o).toFixed(3)); for (const e of [0.02, 0.05, 0.1]) { s.add(+(hl - e).toFixed(3)); s.add(+(-hl + e).toFixed(3)); } zs.push(...[...s].sort((a, b) => a - b)); }
  const loft = (sec, zz) => { // 左右対称の曲面
    const P = [], I = [], rows = zz.map(z => sec(z)), m = rows[0].length, cols = m * 2 - 1;
    rows.forEach((r, k) => { for (let j = 0; j < m; j++) P.push(-r[j][0], r[j][1], zz[k] + (r[j][2] || 0)); for (let j = m - 2; j >= 0; j--) P.push(r[j][0], r[j][1], zz[k] + (r[j][2] || 0)); });
    for (let k = 0; k < zz.length - 1; k++) for (let j = 0; j < cols - 1; j++) { const a = k * cols + j, b = a + 1, c = a + cols, d = c + 1; I.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const cap = (z, dir) => { const r = prof(z), P = [], I = [], pts = [...r.map(p => [-p[0], p[1]]), ...r.slice(0, -1).reverse()]; let cy = 0; pts.forEach(p => (cy += p[1])); cy /= pts.length; P.push(0, cy, z + dir * 0.03); pts.forEach(p => P.push(p[0], p[1], z)); for (let i = 1; i < pts.length; i++) dir > 0 ? I.push(0, i + 1, i) : I.push(0, i, i + 1); dir > 0 ? I.push(0, 1, pts.length) : I.push(0, pts.length, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const span = (a, b, n = 8) => Array.from({ length: n + 1 }, (_, k) => lerp(a, b, k / n));
  const paint = new Geo(), trim = new Geo(), glass = new Geo(), head = new Geo(), tail = new Geo();
  paint.add(loft(prof, zs)).add(cap(hl, 1)).add(cap(-hl, -1));
  // キャビン
  const R = B.roof, zA = R[0][0], zE = R[R.length - 1][0], cz = []; for (let k = 0; k <= 26; k++) cz.push(lerp(zA, zE, k / 26));
  const cab = (z, o = 0) => { const base = Math.min(curve(B.top, z), curve(B.belt, z) + 0.06) - 0.01, y = Math.max(curve(R, z), base + 0.005), f = clamp((y - base) / (B.H - 0.9 + 0.02), 0, 1), k = 1 - 0.12 * clamp(Math.abs(z - (zA + zE) / 2) / ((zE - zA) / 2), 0, 1) ** 2, wb = hw * B.cab * k, wt = lerp(wb * 0.93, hw * B.rw * k, clamp((y - base) / (B.H - base), 0, 1)); return [[wb + o, base - 0.03], [lerp(wb, wt, 0.5) + 0.018 + o, lerp(base, y, 0.52)], [wt + 0.01 + o, y - 0.055 * f], [wt - 0.05 + o * 0.5, y - 0.012 * f + o], [wt * 0.5, y + 0.008 + o], [0, y + 0.014 + o]]; };
  glass.add(loft(cab, cz), null, '#ffffff');
  const zR = R.findIndex(p => p[1] === Math.max(...R.map(q => q[1]))), rA = R[1][0] + 0.05, rE = R[R.length - 2][0] + 0.02; void zR;
  const pick = (z, j0, j1, o) => { const a = cab(z, o); return a.slice(j0, j1 + 1); };
  // 屋根・ピラーは塗装面
  { const zz = []; for (let k = 0; k <= 10; k++) zz.push(lerp(rA, rE, k / 10)); paint.add(loft(z => pick(z, 2, 5, 0.012), zz)); }
  const strip = (zz, fa, fb, o = 0.014) => { for (const s of [-1, 1]) { const P = [], I = []; zz.forEach(z => { const a = cab(z, o); const at = f => { const q = clamp(f, 0, a.length - 1.001), i = Math.floor(q), t = q - i; return [lerp(a[i][0], a[i + 1][0], t), lerp(a[i][1], a[i + 1][1], t)]; }; for (const f of [fa(z), fb(z)]) { const p = at(f); P.push(p[0] * s, p[1], z); } }); for (let k = 0; k < zz.length - 1; k++) { const a = k * 2; s > 0 ? I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) : I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); paint.add(g); } };
  strip(span(rE - 0.02, zE - 0.03), () => 2.0, () => 3.15); // Aピラー
  strip(span(zA + 0.04, rA + 0.02), () => B.mid ? 0.2 : 1.15, () => 3.2); // Cピラー
  if (!B.mid) strip(span(lerp(rA, rE, 0.36) - 0.045, lerp(rA, rE, 0.36) + 0.045, 2), () => 0, () => 2.4, 0.01);
  // 下回りの暗部とタイヤハウス
  trim.add(loft(z => { const w = plan(z) * 0.72, t = Math.min(curve(B.top, z), curve(B.belt, z) + 0.05) - 0.07; return [[0, B.bot + 0.06], [w, B.bot + 0.06], [w, t - 0.04], [w * 0.8, t], [0, t]]; }, span(-hl + 0.03, hl - 0.03, 16)), null, '#08090a'); for (const z of [zf, zr]) for (const s of [-1, 1]) trim.add(new THREE.CylinderGeometry(Ra + 0.012, Ra + 0.012, 0.34, 14, 1, true, 0, Math.PI), mat4(s * (hw - 0.2), B.r, z, 0, 1, 1, 1, 0, Math.PI / 2), '#08090a');
  const fr = z => prof(z), zF = hl + 0.034, zB = -hl - 0.034, face = (w, h, x, y, z, c, g = trim, back = false, rz = 0) => g.add(new THREE.PlaneGeometry(w, h), mat4(x, y, z, back ? Math.PI : 0, 1, 1, 1, 0, rz), c);
  const ft = curve(B.top, hl), fb = B.bot + 0.05, bt = curve(B.top, -hl), carbon = '#17191c';
  // フロント
  if (bx) { face(B.W * 0.8, 0.27, 0, 0.67, zF, '#101215'); for (const x of [-0.62, -0.42, 0.42, 0.62]) { trim.cyl(0.098, 0.098, 0.04, x, 0.67, zF, '#c9ced4', 18, Math.PI / 2); head.cyl(0.08, 0.08, 0.05, x, 0.67, zF + 0.004, '#fff', 18, Math.PI / 2); } trim.box(B.W * 0.96, 0.07, 0.1, 0, 0.47, hl + 0.05, '#d4d8dc'); face(0.9, 0.14, 0, 0.35, zF, '#0c0d0f'); trim.box(0.05, 0.05, 0.02, 0, 0.67, zF + 0.01, '#d8232a'); trim.box(B.W * 0.98, 0.035, 0.24, 0, 0.23, hl - 0.02, '#0f1012'); }
  else {
    const gh = clamp((ft - fb) * 0.5, 0.1, 0.24), gy = fb + gh * 0.62; face(B.W * 0.52, gh, 0, gy, zF, '#090a0c'); for (const s of [-1, 1]) face(B.W * 0.14, gh * 0.9, s * B.W * 0.34, gy, zF - 0.012, '#0b0c0e'); for (let k = 1; k < 4; k++) trim.box(B.W * 0.5, 0.008, 0.01, 0, gy - gh / 2 + gh * k / 4, zF + 0.004, '#3a3e44');
    trim.box(plan(hl) * 1.72, 0.025, 0.22, 0, B.bot + 0.035, hl - 0.05, carbon); for (const s of [-1, 1]) trim.box(0.03, 0.03, 0.8, s * (plan(hl - 0.4) - 0.02), B.bot + 0.035, hl - 0.5, carbon, s * -0.13);
  }
  // 面に沿うパッチ:ライト・ストライプ・窓枠用
  const patch = (g, za, zb, ta, tb, col, o = 0.007, sides = [-1, 1], n = 6, m = 4, skew = 0) => { for (const s of sides) { const P = [], I = []; for (let k = 0; k <= n; k++) for (let j = 0; j <= m; j++) { const v = j / m, z = lerp(za, zb, k / n) + skew * v, r = prof(clamp(z, -hl, hl)), q = clamp(lerp(ta, tb, v), 0, r.length - 1.001), i = Math.floor(q), t = q - i; P.push((lerp(r[i][0], r[i + 1][0], t) + o * (q < 8 ? 1 : 0.2)) * s, lerp(r[i][1], r[i + 1][1], t) + o * (q > 5.5 ? 1 : 0), z); } for (let k = 0; k < n; k++) for (let j = 0; j < m; j++) { const a = k * (m + 1) + j, b = a + 1, c = a + m + 1, d = c + 1; s > 0 ? I.push(a, b, c, b, d, c) : I.push(a, c, b, b, c, d); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setIndex(I); e.computeVertexNormals(); g.add(e, null, col); } };
  if (B.lamp === 'sharp') { patch(trim, hl - 0.62, hl - 0.05, 4.6, 7.8, '#0d0f12', 0.006, [-1, 1], 8, 5, 0.03); patch(head, hl - 0.46, hl - 0.1, 5.4, 7.2, '#ffffff', 0.011, [-1, 1], 6, 4, 0.03); }
  if (B.lamp === 'round') { patch(trim, hl - 0.44, hl - 0.03, 4.4, 8.1, '#0d0f12', 0.006); patch(head, hl - 0.34, hl - 0.08, 5.0, 7.6, '#ffffff', 0.011); }
  if (B.lamp === 'slit') { patch(trim, hl - 0.5, hl - 0.05, 5.6, 8.2, '#0b0c0f', 0.007, [-1, 1], 14, 6, 0.02); patch(head, hl - 0.42, hl - 0.09, 6.9, 7.7, '#ffffff', 0.014, [-1, 1], 14, 3, 0.02); }
  // リア
  const by = lerp(B.bot + 0.14, bt, 0.62), bw = plan(-hl) * 1.66;
  if (B.tail === 'round') for (const s of [-1, 1]) for (const x of [0.62, 0.4]) { trim.cyl(0.1, 0.1, 0.03, s * x, by, zB + 0.005, '#17191c', 18, Math.PI / 2); tail.cyl(0.083, 0.083, 0.03, s * x, by, zB - 0.004, '#fff', 18, Math.PI / 2); }
  if (B.tail === 'quad') { face(bw, 0.2, 0, by, zB, '#0e1013', trim, true); for (const s of [-1, 1]) for (const x of [0.66, 0.43]) tail.cyl(0.08, 0.08, 0.03, s * x, by, zB - 0.006, '#fff', 18, Math.PI / 2); }
  if (B.tail === 'vert') for (const s of [-1, 1]) { trim.box(0.17, 0.42, 0.05, s * (bw / 2 - 0.03), by + 0.04, zB + 0.02, '#17191c'); tail.box(0.11, 0.36, 0.05, s * (bw / 2 - 0.03), by + 0.04, zB + 0.008, '#fff'); }
  if (B.tail === 'bar') { face(bw, 0.13, 0, by, zB, '#0b0c0f', trim, true); tail.box(bw * 0.96, 0.035, 0.03, 0, by + 0.02, zB - 0.004, '#fff'); for (const s of [-1, 1]) tail.box(0.2, 0.085, 0.03, s * bw * 0.38, by, zB - 0.004, '#fff'); }
  face(bw * 0.92, 0.17, 0, B.bot + 0.25, zB - 0.004, '#0b0c0e', trim, true); for (let k = -3; k <= 3; k++) if (Math.abs(k) > 1) trim.box(0.018, 0.16, 0.22, k * B.W * 0.095, B.bot + 0.19, -hl + 0.02, carbon);
  const ex = B.mid ? [-0.13, 0.13] : bx ? [0.5] : [-0.52, 0.52]; for (const x of ex) { trim.cyl(0.055, 0.055, 0.16, x, B.bot + (B.mid ? 0.36 : 0.2), -hl - 0.03, '#9aa0a8', 14, Math.PI / 2); trim.cyl(0.042, 0.042, 0.17, x, B.bot + (B.mid ? 0.36 : 0.2), -hl - 0.033, '#050506', 12, Math.PI / 2); }
  { const pt = makePlateGeo(); trim.add(pt, mat4(0, B.bot + (B.mid ? 0.2 : 0.29), zB - 0.012, Math.PI), '#f2f3ee'); }
  // サイド
  for (const s of [-1, 1]) {
    trim.box(0.05, 0.07, B.wb - Ra * 2 - 0.04, s * (hw + waist(B.zc) + 0.005), B.bot + 0.03, B.zc, carbon);
    const mz = zE - 0.36, mx = hw * B.cab + 0.13; paint.add(new THREE.SphereGeometry(0.105, 10, 8), mat4(s * mx, curve(B.belt, mz) + 0.13, mz, 0, 1.0, 0.68, 0.62)); trim.box(0.12, 0.02, 0.05, s * (mx - 0.09), curve(B.belt, mz) + 0.075, mz, carbon);
    trim.box(0.012, 0.02, 0.17, s * (prof(B.zc - 0.42)[5][0] + 0.008), curve(B.belt, B.zc) - 0.1, B.zc - 0.42, '#22252a');
  }
  const line = (z, a, b) => patch(trim, z - 0.005, z + 0.005, a, b, '#0a0b0c', 0.003, [-1, 1], 1, 8);
  line(B.zc + (B.mid ? 0.92 : 0.78) - (bx ? 0.14 : 0), 0.6, 6.1); line(B.zc - 0.52, 0.6, 6.1);
  if (B.mid) { patch(trim, B.zc - 0.86, B.zc - 0.42, 3.1, 5.7, '#08090b', 0.004, [-1, 1], 5, 4, 0.1); for (let k = 0; k < 5; k++) trim.box(B.W * 0.36, 0.016, 0.07, 0, curve(R, zA + 0.42 + k * 0.14) + 0.03, zA + 0.42 + k * 0.14, '#0b0c0e', 0, -0.2); }
  else { patch(trim, hl - 1.28, hl - 0.98, 8.35, 9.0, '#0b0c0e', 0.004); }
  // ウイング
  const wz = -hl + 0.14, dy = curve(B.top, -hl + 0.2);
  const wing = (w, ch, y, z, c = carbon, t = 0.028) => { const g = new THREE.BoxGeometry(w, t, ch, 1, 1, 4), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const u = a.getZ(i) / ch; a.setY(i, a.getY(i) - u * 0.09 + u * u * 0.05); } g.computeVertexNormals(); (c === 'p' ? paint : trim).add(g, mat4(0, y, z), c === 'p' ? '#fff' : c); };
  if (B.wing === 'lip') wing(B.W * 0.76, 0.2, dy + 0.045, wz, 'p', 0.03);
  if (B.wing === 'duck') { wing(B.W * 0.86, 0.26, dy + 0.06, wz + 0.02, 'p', 0.045); }
  if (B.wing === 'roof') { wing(B.W * 0.64, 0.34, B.H - 0.02, R[1][0] - 0.08, 'p', 0.035); }
  if (B.wing === 'gt') { wing(B.W * 0.9, 0.27, dy + 0.27, wz); for (const s of [-1, 1]) { trim.box(0.025, 0.28, 0.16, s * 0.42, dy + 0.13, wz + 0.04, carbon); trim.box(0.018, 0.16, 0.33, s * B.W * 0.45, dy + 0.25, wz, 'p' === 'q' ? '' : '#d8232a'); } }
  if (B.wing === 'swan') { wing(B.W * 0.92, 0.3, dy + 0.25, wz - 0.03); for (const s of [-1, 1]) { trim.box(0.022, 0.3, 0.12, s * 0.36, dy + 0.15, wz + 0.1, carbon, 0, 0.25); trim.box(0.018, 0.14, 0.36, s * B.W * 0.46, dy + 0.23, wz - 0.03, carbon); } }
  if (B.wing === 'lmp') { wing(B.W * 0.96, 0.34, dy + 0.3, wz - 0.04); wing(B.W * 0.96, 0.14, dy + 0.37, wz - 0.2); for (const s of [-1, 1]) trim.box(0.02, 0.34, 0.5, s * B.W * 0.48, dy + 0.2, wz - 0.03, carbon); paint.box(0.03, 0.3, 1.15, 0, dy + 0.2, wz + 0.62, '#fff', 0, 0.09); }
  // 内装の気配
  trim.box(B.W * 0.55, 0.1, 0.5, 0, curve(B.belt, 0) - 0.02, B.zc - 0.1, '#1a1c20');
  // 塗り分けストライプ
  const stripe = new Geo(), z0 = zr + Ra + 0.07, z1 = zf - Ra - 0.07;
  if (id === 'hayate') { patch(stripe, z0, z1, 1.5, 2.4, '#d8232a', 0.004, [-1, 1], 14, 2); patch(stripe, z0, z1, 2.52, 2.68, '#d8232a', 0.004, [-1, 1], 14, 1); }
  if (id === 'raiden') patch(stripe, -hl + 0.05, hl - 0.05, 9.05, 9.75, '#f3f4f5', 0.005, [-1, 1], 34, 2);
  if (id === 'amatsu') { patch(stripe, z0, z1, 0.4, 2.0, '#15171b', 0.004, [-1, 1], 14, 3); patch(stripe, hl - 1.25, hl - 0.06, 9.2, 9.99, '#d8232a', 0.005, [-1, 1], 10, 2); patch(stripe, zr - 0.5, -hl + 0.1, 9.2, 9.99, '#d8232a', 0.005, [-1, 1], 6, 2); }
  if (id === 'mizuki') patch(stripe, z0, z1, 0.7, 1.7, '#17191c', 0.004, [-1, 1], 14, 2);
  if (id === 'shiranui') patch(stripe, z0, z1, 0.2, 1.2, '#15171b', 0.004, [-1, 1], 14, 2);
  if (id === 'kurogane') patch(stripe, -hl + 0.03, hl - 0.03, 3.9, 4.3, '#d9b45a', 0.004, [-1, 1], 34, 1);
  if (stripe.p.length) trim.add(stripe.build());
  return { B, zf, zr, paint: paint.build(true), trim: trim.build(), glass: glass.build(true), head: head.build(true), tail: tail.build(true) };
}
function makePlateGeo() { return new THREE.PlaneGeometry(0.34, 0.16); }

function wheelGeometry(style = 0) { // 半径1・幅1に正規化(x軸が回転軸)
  const g = new Geo(), tire = '#141518', rim = ['#c8cdd3', '#3b3f45', '#d9c07a'][style] || '#c8cdd3';
  const pr = [[0.62, -0.5], [0.9, -0.5], [0.985, -0.4], [1, -0.2], [1, 0.2], [0.985, 0.4], [0.9, 0.5], [0.66, 0.5]].map(p => new THREE.Vector2(p[0], p[1])); g.add(new THREE.LatheGeometry(pr, 26), mat4(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2), tire);
  g.add(new THREE.LatheGeometry([[0.70, 0.5], [0.66, 0.46], [0.62, 0.2], [0.60, -0.4]].map(p => new THREE.Vector2(...p)), 26), mat4(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2), rim);
  g.cyl(0.6, 0.6, 0.02, 0.02, 0, 0, '#1c1e22', 24, 0, Math.PI / 2); g.cyl(0.46, 0.46, 0.03, 0.1, 0, 0, '#6d7177', 24, 0, Math.PI / 2); g.box(0.1, 0.34, 0.2, 0.17, 0.02, 0.36, '#d8232a');
  const n = [5, 6, 10][style] || 5; for (let k = 0; k < n; k++) { const a = k / n * TAU; for (const o of n === 10 ? [0] : [-0.13, 0.13]) { const b = a + o; g.add(new THREE.BoxGeometry(0.1, 0.56, 0.085), mat4(0.36, Math.cos(b) * 0.36, Math.sin(b) * 0.36, 0, 1, 1, 1, b, 0), rim); } } g.cyl(0.13, 0.15, 0.16, 0.38, 0, 0, rim, 12, 0, Math.PI / 2);
  const o = g.build(); return o;
}

const PAINTS = ['#e9ebee', '#17191c', '#d7261b', '#ffc400', '#0b50b0', '#2f7d5b', '#e88aa8', '#7b8794', '#e8762a', '#26352e', '#5a3f8c', '#7fc4e8'];
const _geoCache = {};
class CarVisual {
  constructor(id, color, Q, isPlayer) {
    const G2 = (_geoCache[id] = _geoCache[id] || carGeometry(id)); this.G = G2; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    const dark = COL(color).getHSL({}).l < 0.25;
    this.paint = Q.clear ? new THREE.MeshPhysicalMaterial({ color, metalness: dark ? 0.5 : 0.35, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.04 }) : new THREE.MeshStandardMaterial({ color, metalness: 0.45, roughness: 0.24 });
    this.glass = new THREE.MeshStandardMaterial({ color: '#0a0d11', metalness: 0.65, roughness: 0.06, envMapIntensity: 1.3 }); this.trim = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.15, roughness: 0.55 });
    this.head = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.65, 1.75) }); this.tail = new THREE.MeshBasicMaterial({ color: '#7a0a0a' });
    for (const k of ['paint', 'glass', 'trim', 'head', 'tail']) { const m = new THREE.Mesh(G2[k], this[k]); m.castShadow = k !== 'head' && k !== 'tail'; this.body.add(m); }
    const B = G2.B; this.wheels = []; const wg = (_geoCache['w' + id] = _geoCache['w' + id] || wheelGeometry({ hayate: 0, mizuki: 1, kurogane: 2, raiden: 1, shiranui: 2, amatsu: 1 }[id])), wm = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.4, roughness: 0.5 }); this.wm = wm;
    for (const [z, f] of [[G2.zf, 1], [G2.zr, 0]]) for (const s of [-1, 1]) { const h = new THREE.Group(), m = new THREE.Mesh(wg, wm), w = 0.225 + (f ? 0 : 0.03) + (B.mid ? 0.03 : 0); m.scale.set(w * s, B.r, B.r); m.castShadow = true; h.add(m); h.position.set(s * (B.W / 2 + B.flare * 0.7 - w / 2 - 0.005), B.r, z); this.root.add(h); this.wheels.push({ h, m, f, s }); }
    if (!Q.shadow) this.addBlob();
  }
  addBlob() { const c = makeCanvas(64, 128), g = c.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(14, 14, 36, 100); const m = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 5.4), new THREE.MeshBasicMaterial({ map: canvasTex(c, { repeat: false }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, fog: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; this.root.add(m); }
  setColor(c) { this.paint.color.set(c); }
  sync(c, T, dt) { // 物理状態 → 表示姿勢
    const i = c.idx, r = this.root; const cr = Math.cos(wrapPi(c.psi - T.psi[i])), sr = Math.sin(wrapPi(c.psi - T.psi[i]));
    const pg = c.air ? 0 : T.grade[i], bk = c.air ? 0 : T.bank[i]; // 進行方向の勾配+横傾斜
    this.gp = damp(this.gp ?? pg, pg * cr - bk * sr, 14, dt); this.gr = damp(this.gr ?? bk, bk * cr + pg * sr, 14, dt);
    r.position.set(c.x, c.y, c.z); r.rotation.set(-Math.atan(this.gp), c.psi, -Math.atan(this.gr), 'YXZ');
    this.body.rotation.set(c.pitch * 1.0, 0, -c.roll); this.body.position.y = 0.012 * Math.sin(c.wheelA * 0.7) * clamp(c.vx / 60, 0, 1);
    const st = c.drift ? clamp(-c.beta * 0.9, -0.6, 0.6) : -c.st * clamp(5 / Math.max(5, c.vx * 0.5), 0.14, 0.5);
    this.sa = damp(this.sa || 0, st, 18, dt);
    for (const w of this.wheels) { if (w.f) w.h.rotation.y = this.sa; w.m.rotation.x = c.wheelA; }
    const b = c.brk > 0.1; this.tail.color.setRGB(b ? 1.7 : 0.3, b ? 0.012 : 0.006, b ? 0.01 : 0.006);
  }
  dispose() { for (const k of ['paint', 'glass', 'trim', 'head', 'tail', 'wm']) this[k].dispose(); }
}
