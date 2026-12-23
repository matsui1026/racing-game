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


// 均一3次Bスプライン。端点は通過、中心線(x=0)は左右対称に滑らかにつなぐ
function smoothSection(C, per) {
  const n = C.length, P = [[2 * C[0][0] - C[1][0], 2 * C[0][1] - C[1][1]], ...C, [-C[n - 2][0], C[n - 2][1]]], o = [];
  for (let i = 0; i < n - 1; i++) { const [a, b, c, d] = [P[i], P[i + 1], P[i + 2], P[i + 3]]; for (let k = 0; k < per; k++) { const t = k / per, u = 1 - t, w0 = u * u * u / 6, w1 = (3 * t * t * t - 6 * t * t + 4) / 6, w2 = (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, w3 = t * t * t / 6; o.push([a[0] * w0 + b[0] * w1 + c[0] * w2 + d[0] * w3, a[1] * w0 + b[1] * w1 + c[1] * w2 + d[1] * w3]); } }
  o.push([0, (C[n - 2][1] * 2 + 4 * C[n - 1][1]) / 6]); return o;
}
// 車体の形状関数(造形と描き込みの両方で使う)
function carShape(id) {
  const B = BODY[id], hl = B.L / 2, hw = B.W / 2, zf = B.zc + B.wb / 2, zr = B.zc - B.wb / 2, Ra = B.r + 0.058, bx = B.box || 0;
  const plan = z => { const u = Math.abs(z) / hl, e = bx ? 0.07 : z > 0 ? 0.17 : 0.10; return hw * (1 - e * Math.pow(clamp((u - 0.4) / 0.6, 0, 1), bx ? 3 : 2)); };
  const flare = z => { let f = 0; for (const c of [zf, zr]) { const q = (z - c) / (Ra * 1.75); f = Math.max(f, Math.exp(-q * q * q * q)); } return f * (B.flare + 0.012); };
  const waist = z => (bx ? -0.012 : -0.052) * Math.exp(-(((z - B.zc + 0.05) / 0.78) ** 4));
  const Rf = bx ? 0.13 : 0.40, Rr = bx ? 0.12 : 0.27;
  const endK = z => { const e = hl - Math.abs(z), R = z > 0 ? Rf : Rr; if (e >= R) return 1; const q = 1 - Math.max(0, e) / R; return Math.pow(Math.max(0, 1 - Math.pow(q, 2.3)), 1 / 2.3); };
  const prof = z => {
    let arch = 0; for (const c of [zf, zr]) { const q = Math.abs(z - c), a = Ra + 0.055; if (q < a * 1.7) arch = Math.max(arch, B.r + (q < a * 0.75 ? Math.sqrt(a * a - q * q) : a * 0.661 * Math.pow(clamp(1 - (q / a - 0.75) / 0.95, 0, 1), 1.5))); }
    const w = plan(z) + flare(z) + waist(z), top = Math.max(curve(B.top, z), arch + 0.03), belt = Math.max(Math.min(curve(B.belt, z), top - 0.015), arch);
    let bot = B.bot + (z > hl - 0.6 ? 0.05 * ((z - hl + 0.6) / 0.6) ** 2 : 0) + (z < -hl + 0.7 ? 0.15 * ((-hl + 0.7 - z) / 0.7) ** 1.6 : 0);
    for (const c of [zf, zr]) { const q = z - c; if (Math.abs(q) < Ra) bot = Math.max(bot, B.r + Math.sqrt(Ra * Ra - q * q)); }
    const h = belt - B.bot, y3 = B.bot + h * 0.6, m = (x, y) => [x * w, y], haunch = z < -0.4 ? 0.012 : 0;
    const p = bx ? [m(0.955, bot), m(0.99, B.bot + h * 0.12), m(1.0, B.bot + h * 0.36), m(1.0, y3), m(1.0, y3 + h * 0.14), m(0.992, belt - h * 0.05), m(0.985, belt + 0.005), m(0.95, belt + (top - belt) * 0.8), m(0.8, belt + (top - belt) * 0.97), m(0.45, top + 0.012), m(0, top + 0.018)]
      : [m(0.945, bot), m(0.985, B.bot + h * 0.1), m(1.012, B.bot + h * 0.34), m(0.995, y3), m(0.985 + haunch, y3 + h * 0.14), m(0.978 + haunch, belt - h * 0.06), m(0.948 + haunch, belt + 0.004), m(0.86, belt + (top - belt) * 0.62), m(0.66, belt + (top - belt) * 0.95), m(0.34, top + 0.012), m(0, top + 0.018)];
    const k = endK(z), kw = lerp(bx ? 0.93 : z > 0 ? 0.76 : 0.86, 1, k), kv = lerp(bx ? 0.86 : z > 0 ? 0.56 : 0.76, 1, k), yc = z > 0 ? lerp(bot, top, bx ? 0.55 : 0.46) : lerp(bot, top, 0.58);
    return p.map((q, i) => [q[0] * kw, yc + (Math.max(q[1], bot + i * 0.0012) - yc) * kv]);
  };
  const R = B.roof, zA = R[0][0], zE = R[R.length - 1][0], rA = R[1][0], rE = R[R.length - 2][0];
  const baseY = z => Math.min(curve(B.top, z), curve(B.belt, z) + 0.06) - 0.012;
  const cab = z => { const base = baseY(z), y = Math.max(curve(R, z), base + 0.004), f = clamp((y - base) / (B.H - 0.9), 0, 1), mid = (zA + zE) / 2, k = 1 - (bx ? 0.05 : 0.15) * Math.pow(clamp(Math.abs(z - mid) / ((zE - zA) / 2), 0, 1), 2.4), wb = hw * (B.cab + 0.02) * k, wt = lerp(wb * 0.96, hw * (B.rw + 0.04) * k, f);
    return [[wb + 0.004, base - 0.05], [wb, base + 0.01], [lerp(wb, wt, 0.4) + 0.014, lerp(base, y, 0.42)], [lerp(wb, wt, 0.82) + 0.01, lerp(base, y, 0.8)], [wt - 0.03, y - 0.022 * f], [wt * 0.72, y + 0.004 * f], [wt * 0.36, y + 0.014 * f], [0, y + 0.017 * f]]; };
  const lA = hl - (B.lamp === 'round' ? 0.54 : 0.62), lB = hl - 0.17, lamp = [lA, curve(B.belt, lA) + 0.03, lB, curve(B.belt, lB) - (B.mid ? 0.02 : 0.03)];
  return { lamp, lA, lB, B, hl, hw, zf, zr, Ra, bx, plan, flare, waist, prof, cab, baseY, zA, zE, rA, rE, R };
}
function carGeometry(id, hi) {
  const S = carShape(id), { B, hl, hw, zf, zr, Ra, bx, plan, waist, prof, cab, zA, zE } = S;
  const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
  const grid = (rows, zone, closeEnds) => { // rows: {p:[[x,y]..], z}
    const P = [], I = [], m = rows[0].p.length, cols = m * 2 - 1;
    for (const r of rows) { for (let j = 0; j < m; j++) P.push(-r.p[j][0], r.p[j][1], r.z); for (let j = m - 2; j >= 0; j--) P.push(r.p[j][0], r.p[j][1], r.z); }
    for (let k = 0; k < rows.length - 1; k++) for (let j = 0; j < cols - 1; j++) { const a = k * cols + j, b = a + 1, c = a + cols, d = c + 1; I.push(a, c, b, b, c, d); }
    if (closeEnds) for (const e of [0, 1]) { // 端面を半球状に閉じる
      const ri = e ? rows.length - 1 : 0, r = rows[ri], n = hi ? 7 : 4, cy = (r.p[0][1] + r.p[m - 1][1]) / 2; let prev = ri * cols;
      for (let q = 1; q <= n; q++) { const s = 1 - q / n, base = P.length / 3, bz = r.z + (e ? 1 : -1) * closeEnds * (1 - s * s); for (let j = 0; j < cols; j++) { const o = (ri * cols + j) * 3; P.push(P[o] * s, cy + (P[o + 1] - cy) * s, bz); } for (let j = 0; j < cols - 1; j++) { const a = prev + j, b = a + 1, c = base + j, d = c + 1; e ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } { const a = prev + cols - 1, b = prev, c = base + cols - 1, d = base; e ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } prev = base; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const z = new Float32Array(P.length / 3).fill(zone); g.setAttribute('zone', new THREE.BufferAttribute(z, 1)); return g;
  };
  const per = hi ? 4 : 2, zs = new Set(), add = z => zs.add(+clamp(z, -hl, hl).toFixed(4));
  { const n = hi ? 56 : 26; for (let k = 0; k <= n; k++) add(lerp(-hl, hl, k / n)); const m = hi ? 20 : 11; for (const c of [zf, zr]) { for (let k = 0; k <= m; k++) add(c - Math.cos(Math.PI * k / m) * Ra); for (const o of [0.003, 0.02, 0.05]) { add(c - Ra - o); add(c + Ra + o); } } const q = hi ? 16 : 8; for (let k = 0; k <= q; k++) { const e = 0.42 * (1 - Math.cos(k / q * Math.PI / 2)); add(hl - e); add(-hl + e * 0.7); } }
  let zz = [...zs].sort((a, b) => a - b); zz = zz.filter((z, i) => i === 0 || i === zz.length - 1 || z - zz[i - 1] > 0.0025);
  const body = grid(zz.map(z => ({ z, p: smoothSection(prof(z), per) })), 0, 0.03);
  const nc = hi ? 52 : 26, cz = Array.from({ length: nc + 1 }, (_, k) => lerp(zA, zE, (1 - Math.cos(Math.PI * k / nc)) / 2 * 0.35 + k / nc * 0.65)), cabin = grid(cz.map(z => ({ z, p: smoothSection(cab(z), hi ? 4 : 2) })), 1, 0);
  const merge = L => { const P = [], N = [], Z = [], I = []; for (const g of L) { const b = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); Z.push(...(g.attributes.zone ? g.attributes.zone.array : new Float32Array(g.attributes.position.count).fill(2))); if (g.index) for (const i of g.index.array) I.push(b + i); else for (let i = 0; i < g.attributes.position.count; i++) I.push(b + i); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('zone', new THREE.Float32BufferAttribute(Z, 1)); g.setIndex(I); return g; };
  const extra = [], put = (g, m) => { if (m) g.applyMatrix4(m); extra.push(g); };
  const trim = new Geo(), carbon = '#101113', seg = hi ? 28 : 14;
  // 翼断面のウイング(両端を丸め、中央をわずかに反らせる)
  const airfoil = (w, ch, t, camber = 0.09, sweep = 0) => {
    const U = hi ? 14 : 8, X = hi ? 22 : 10, P = [], I = [], ring = []; for (let k = 0; k < U; k++) { const a = k / U * TAU, x = 0.5 + 0.5 * Math.cos(a), th = 1.6 * Math.sqrt(Math.max(0, 1 - x)) * (0.35 + 0.65 * x) ; ring.push([x - 0.5, (Math.sin(a) >= 0 ? 1 : -1) * th * 0.5 * Math.abs(Math.sin(a)) ** 0.6 * t - camber * 4 * (x - 0.5) ** 2 * ch * 0.5 - (x - 0.5) * camber * ch]); }
    for (let i = 0; i <= X; i++) { const u = i / X * 2 - 1, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 14)), 0.5); for (const r of ring) P.push(u * w / 2, r[1] * (0.4 + 0.6 * e) + 0.02 * (1 - u * u), r[0] * ch * (0.72 + 0.28 * e) - sweep * u * u); }
    for (let i = 0; i < X; i++) for (let k = 0; k < U; k++) { const a = i * U + k, b = i * U + (k + 1) % U, c = a + U, d = b + U; I.push(a, b, c, b, d, c); } for (const e of [0, X]) for (let k = 1; k < U - 1; k++) { const o = e * U; e ? I.push(o, o + k, o + k + 1) : I.push(o, o + k + 1, o + k); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  const plateX = (pts, t, x) => { const s = new THREE.Shape(); pts.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1])); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: hi, bevelSize: 0.004, bevelThickness: 0.003, bevelSegments: 1 }); g.applyMatrix4(new THREE.Matrix4().makeBasis(new V3(0, 0, 1), new V3(0, 1, 0), new V3(-1, 0, 0))); g.translate(x + t / 2, 0, 0); return g; }; // 点は[z,y]
  // 床とホイールハウス
  trim.add(new THREE.BoxGeometry(hw * 1.5, 0.1, B.L * 0.9), mat4(0, B.bot + 0.09, 0), '#060607');
  for (const z of [zf, zr]) for (const s of [-1, 1]) { { const h = new THREE.CylinderGeometry(Ra + 0.012, Ra + 0.012, 0.36, seg, 1, true, -0.25, Math.PI + 0.5); h.applyMatrix4(mat4(s * (hw - 0.23), B.r, z, 0, 1, 1, 1, 0, Math.PI / 2)); const a = h.attributes.position; for (let i = 0; i < a.count; i++) a.setX(i, s * Math.min(Math.abs(a.getX(i)), prof(clamp(a.getZ(i), -hl, hl))[0][0] - 0.012)); trim.add(h, null, '#050506'); } trim.add(new THREE.CircleGeometry(Ra + 0.02, seg), mat4(s * (hw - 0.40), B.r, z, s * Math.PI / 2), '#050506');
    const lip = new THREE.TorusGeometry(Ra + 0.006, 0.011, 6, seg, Math.PI * 0.98); const a = lip.attributes.position; for (let i = 0; i < a.count; i++) { const zz2 = a.getX(i) + z, q = prof(clamp(zz2, -hl, hl)); a.setZ(i, a.getZ(i) + (q[0][0] - 0.004)); } lip.computeVertexNormals(); trim.add(lip, new THREE.Matrix4().set(0, 0, s, 0, 0, 1, 0, B.r, 1, 0, 0, z, 0, 0, 0, 1), '#0b0c0d'); }
  // エアロ:フロントリップ、サイドスカート、ディフューザー
  if (!bx) { const lw = prof(hl - 0.16)[1][0] * 0.97; const sh = new THREE.Shape(); sh.moveTo(-lw, -0.35); for (let k = 0; k <= 16; k++) { const u = k / 16 * 2 - 1; sh.lineTo(u * lw, -0.005 + 0.055 * (1 - Math.pow(Math.abs(u), 3)) - 0.24 * Math.pow(Math.abs(u), 5)); } sh.lineTo(lw, -0.35); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: hi, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 12 }); g.rotateX(Math.PI / 2); trim.add(g, mat4(0, B.bot + 0.045, hl - 0.03), carbon); }
  for (const s of [-1, 1]) { const L = [], a = zr + Ra + 0.03, b = zf - Ra - 0.03; for (let k = 0; k <= 8; k++) { const z = lerp(a, b, k / 8), x = prof(z)[0][0]; L.push([x, z]); } const P = [], I = []; L.forEach(([x, z], k) => { const o = 0.022 * Math.sin(Math.PI * k / 8) ** 0.4; for (const [dx, y] of [[-0.05, B.bot + 0.06], [0.004, B.bot + 0.055], [0.012 + o, B.bot + 0.03], [0.012 + o, B.bot + 0.012], [-0.05, B.bot + 0.008]]) P.push(s * (x + dx), y, z); }); for (let k = 0; k < 8; k++) for (let j = 0; j < 4; j++) { const p = k * 5 + j, q = p + 1, c = p + 5, d = c + 1; s > 0 ? I.push(p, c, q, q, c, d) : I.push(p, q, c, q, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); trim.add(g, null, carbon); }
  const dfn = bx ? 0 : B.mid ? 6 : 4, dw = prof(-hl + 0.1)[0][0] * 0.8; for (let k = 0; k < dfn; k++) { const x = lerp(-dw, dw, (k + 0.5) / dfn) * 0.86; trim.add(plateX([[-hl - 0.045, B.bot + 0.20], [-hl + 0.42, B.bot + 0.07], [-hl + 0.42, B.bot + 0.02], [-hl - 0.03, B.bot + 0.045]], 0.011, x), null, carbon); }
  if (!bx) trim.add(new THREE.BoxGeometry(dw * 1.9, 0.012, 0.5), mat4(0, B.bot + 0.13, -hl + 0.2, 0, 1, 1, 1, 0.33), carbon);
  // 排気管
  const exY = B.bot + (B.mid ? 0.33 : 0.165), ex = B.mid ? [-0.27, 0.27] : bx ? [0.5] : B.tail === 'quad' ? [-0.62, -0.49, 0.49, 0.62] : [-0.56, 0.56], er = B.mid ? 0.056 : ex.length > 2 ? 0.043 : 0.052;
  for (const x of ex) { trim.add(lathe([[er * 0.8, -0.16], [er, -0.15], [er, 0.0], [er * 0.97, 0.01], [er * 0.88, 0.008], [er * 0.84, -0.01], [er * 0.82, -0.12]], seg), mat4(x, exY, -hl - 0.045, 0, 1, 1, 1, -Math.PI / 2), '#aab0b8'); trim.add(new THREE.CircleGeometry(er * 0.84, seg), mat4(x, exY, -hl - 0.0, Math.PI), '#020202'); }
  // ミラー
  for (const s of [-1, 1]) { const mz = zE - (bx ? 0.24 : 0.42), c = cab(mz), mx = c[1][0] + 0.135, my = S.baseY(mz) + 0.125; const g = new THREE.SphereGeometry(1, hi ? 22 : 10, hi ? 16 : 8), a = g.attributes.position; for (let i = 0; i < a.count; i++) { let x = a.getX(i), y = a.getY(i), z = a.getZ(i); const q = Math.pow(Math.pow(Math.abs(x), 3) + Math.pow(Math.abs(y), 3) + 1e-6, -1 / 3) * Math.hypot(x, y); x *= q; y *= q; if (z < -0.25) z = -0.25 + (z + 0.25) * 0.12; a.setXYZ(i, x * 0.108, y * 0.064 + x * s * 0.012, z * 0.085); } g.computeVertexNormals(); put(g, mat4(s * mx, my, mz, s * 0.1)); trim.add(new THREE.CircleGeometry(1, seg), mat4(s * mx, my, mz - 0.0335, Math.PI + s * 0.1, 0.09, 0.048, 1), '#8fa0b0'); trim.add(new THREE.CylinderGeometry(0.014, 0.024, 0.13, 8), mat4(s * (mx - 0.10), my - 0.055, mz + 0.01, 0, 1, 1, 1, 0, s * 1.05), carbon); }
  // ウイング
  const wz = -hl + 0.16, dy = curve(B.top, -hl + 0.22), pw = B.W;
  if (B.wing === 'lip') put(airfoil(pw * 0.80, 0.22, 0.034, 0.16, -0.05), mat4(0, dy + 0.036, wz + 0.02));
  if (B.wing === 'duck') put(airfoil(pw * 0.88, 0.27, 0.05, 0.22, 0), mat4(0, dy + 0.042, wz - 0.01));
  if (B.wing === 'roof') { put(airfoil(pw * 0.68, 0.33, 0.036, 0.1, -0.03), mat4(0, B.H - 0.035, S.rA - 0.12)); }
  const stay = (x, y0, y1, z0, z1, w) => trim.add(plateX([[z0 - w / 2, y0], [z1 - w / 2, y1], [z1 + w / 2, y1], [z0 + w * 0.8, y0]], 0.014, x), null, carbon);
  if (B.wing === 'gt') { trim.add(airfoil(pw * 0.92, 0.27, 0.036, 0.13), mat4(0, dy + 0.265, wz - 0.02), carbon); for (const s of [-1, 1]) { stay(s * 0.44, dy - 0.02, dy + 0.25, wz + 0.1, wz + 0.0, 0.12); trim.add(plateX([[wz - 0.19, dy + 0.16], [wz - 0.19, dy + 0.33], [wz + 0.13, dy + 0.30], [wz + 0.15, dy + 0.21]], 0.009, s * pw * 0.462), null, carbon); } }
  if (B.wing === 'swan') { trim.add(airfoil(pw * 0.94, 0.30, 0.036, 0.13, 0.05), mat4(0, dy + 0.25, wz - 0.07), carbon); for (const s of [-1, 1]) { trim.add(plateX([[wz + 0.30, dy - 0.03], [wz + 0.16, dy + 0.27], [wz + 0.02, dy + 0.315], [wz - 0.06, dy + 0.30], [wz - 0.05, dy + 0.275], [wz + 0.05, dy + 0.255], [wz + 0.12, dy - 0.03]], 0.013, s * 0.38), null, carbon); trim.add(plateX([[wz - 0.26, dy + 0.13], [wz - 0.26, dy + 0.32], [wz + 0.12, dy + 0.27], [wz + 0.13, dy + 0.17]], 0.009, s * pw * 0.472), null, carbon); } }
  if (B.wing === 'lmp') { trim.add(airfoil(pw * 0.965, 0.34, 0.038, 0.13), mat4(0, dy + 0.30, wz - 0.08), carbon); trim.add(airfoil(pw * 0.965, 0.13, 0.02, 0.2), mat4(0, dy + 0.375, wz - 0.265, 0, 1, 1, 1, 0.25), carbon); for (const s of [-1, 1]) trim.add(plateX([[wz - 0.36, dy + 0.02], [wz - 0.36, dy + 0.43], [wz - 0.02, dy + 0.38], [wz + 0.2, dy + 0.1], [wz + 0.2, dy - 0.02]], 0.012, s * pw * 0.483), null, carbon); const fin = plateX([[wz + 0.0, dy + 0.26], [wz + 0.5, B.H - 0.06], [wz + 1.35, B.H - 0.035], [wz + 1.35, dy], [wz + 0.0, dy]], 0.016, 0); put(fin); }
  // ワイパー、アンテナ
  if (hi) { for (const s of [-0.05, 0.36]) { const z0 = zE - 0.17, y0 = cab(z0)[7][1] + 0.012, L = 0.5; trim.add(new THREE.BoxGeometry(L, 0.012, 0.014), mat4(s + (s < 0 ? -0.16 : 0.04), y0 + 0.012, z0 - 0.03, 0.07, 1, 1, 1, 0, 0.0), '#0a0a0b'); } if (!B.mid) { const g = new THREE.ConeGeometry(0.045, 0.07, 10); g.scale(0.42, 1, 1.5); put(g, mat4(0, cab(S.rA + 0.22)[7][1] + 0.03, S.rA + 0.22, 0, 1, 1, 1, -0.3)); } }
  return { B, S, zf, zr, paint: merge([body, cabin, ...extra]), trim: trim.build() };
}

// ── 車体の描き込み(側面・上面・前後の投影図を1枚に収めた図面)
const CAR_AT = { px: 409.6, ep: 468.114, w: 2048 };
const MAKER = { hayate: 'HAYATE', mizuki: 'MIZUKI', kurogane: 'KUROGANE', raiden: 'RAIDEN', shiranui: 'SHIRANUI', amatsu: 'AMATSU' };
function carAtlas(id, size) {
  const S = carShape(id), { B, hl, hw, zf, zr, Ra, bx, prof, cab, baseY, zA, zE, rA, rE, R, lA, lB } = S, q0 = size / 2048;
  const cc = makeCanvas(size, size), dc = makeCanvas(size, size), c = cc.getContext('2d'), d = dc.getContext('2d'); d.fillStyle = 'rgb(80,128,0)'; d.fillRect(0, 0, size, size);
  let mir = false; const both = f => { f(c); f(d); };
  const view = v => { const p = CAR_AT.px * q0, e = CAR_AT.ep * q0; both(g => { g.restore(); g.save(); g.beginPath();
    if (v === 'side') { g.rect(0, 0, size, 604 * q0); g.clip(); g.setTransform(p, 0, 0, -p, 2.5 * p, 640 * q0); } if (v === 'top') { g.rect(0, 608 * q0, size, 472 * q0); g.clip(); g.setTransform(p, 0, 0, p, 2.5 * p, 640 * q0); }
    if (v === 'rear') { g.rect(0, 1088 * q0, 1024 * q0, 634 * q0); g.clip(); g.setTransform(e, 0, 0, -e, 512 * q0, 1722 * q0); } if (v === 'front') { g.rect(1024 * q0, 1088 * q0, 1024 * q0, 634 * q0); g.clip(); g.setTransform(e, 0, 0, -e, 1536 * q0, 1722 * q0); } }); };
  both(g => g.save());
  const dat = (r, h, l) => `rgb(${Math.round(r * 255)},${Math.round(h * 255)},${Math.round(l * 255)})`;
  const path = (g, P, r = 0) => { g.beginPath(); if (P instanceof Function) return P(g); if (!r) { P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); return; } const n = P.length; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], b = P[i], e = P[(i + 1) % n], l1 = Math.hypot(a[0] - b[0], a[1] - b[1]), l2 = Math.hypot(e[0] - b[0], e[1] - b[1]), k = Math.min(r, l1 / 2, l2 / 2); const s = [b[0] + (a[0] - b[0]) / l1 * k, b[1] + (a[1] - b[1]) / l1 * k], t = [b[0] + (e[0] - b[0]) / l2 * k, b[1] + (e[1] - b[1]) / l2 * k]; g[i ? 'lineTo' : 'moveTo'](s[0], s[1]); g.quadraticCurveTo(b[0], b[1], t[0], t[1]); } g.closePath(); };
  const flip = P => (P instanceof Function ? P : P.map(p => [-p[0], p[1]]));
  const fill = (P, col, { r = 0.3, h = 0.5, l = 0, rad = 0 } = {}) => { for (const Q of mir && !(P instanceof Function) ? [P, flip(P)] : [P]) { path(c, Q, rad); c.fillStyle = col; c.fill(); path(d, Q, rad); d.fillStyle = dat(r, h, l); d.fill(); } };
  const line = (P, w = 0.007, col = 'rgba(3,3,4,.92)', o = {}) => { for (const Q of mir ? [P, flip(P)] : [P]) for (const [g, ww, s] of [[d, w * 2.6, dat(0.5, 0.38, 0)], [d, w * 1.1, dat(o.r ?? 0.6, o.h ?? 0.12, o.l ?? 0)], [c, w, col]]) { g.beginPath(); Q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); if (o.close) g.closePath(); g.lineWidth = ww; g.lineJoin = g.lineCap = 'round'; g.strokeStyle = s; g.stroke(); } };
  const disc = (x, y, r, col, o = {}) => { for (const X of mir ? [x, -x] : [x]) fill(g => g.arc(X, y, r, 0, TAU), col, o); };
  const rect = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
  const text = (t, x, y, h, col, o = {}) => { for (const [g, s] of [[c, col], [d, dat(o.r ?? 0.12, 0.68, 0)]]) { g.save(); g.translate(x, y); if (o.top) g.rotate(Math.PI / 2); else g.scale(1, -1); g.font = `${o.w || 800} 100px ${o.f || 'Overpass,"M PLUS 1p",sans-serif'}`; const k = h / 74, m = g.measureText(t).width; g.scale(k * (o.sx || 1), k); if (o.ls) g.letterSpacing = o.ls + 'px'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; void m; g.fillStyle = s; g.fillText(t, 0, 37); g.restore(); } };
  const mesh = (P, st, ang = true) => { for (const Q of mir ? [P, flip(P)] : [P]) both(g => { g.save(); path(g, Q); g.clip(); g.strokeStyle = g === c ? 'rgba(74,78,84,.9)' : dat(0.45, 0.62, 0); g.lineWidth = st * 0.22; g.beginPath(); for (let k = -80; k < 80; k++) { if (ang) { g.moveTo(k * st, -1); g.lineTo(k * st + 2, 1); g.moveTo(k * st, 1); g.lineTo(k * st + 2, -1); } else { g.moveTo(-2, k * st); g.lineTo(2, k * st); } } g.stroke(); g.restore(); }); };
  const GL = '#0b0f13', BLK = '#0a0b0c', gloss = { r: 0.05, h: 0.42 }, matte = { r: 0.62, h: 0.3 };
  const span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, k) => f(lerp(a, b, k / n)));

  // ── 側面
  view('side');
  const doorF = B.zc + (B.mid ? 0.86 : bx ? 0.62 : 0.74), doorR = B.zc - (B.mid ? 0.30 : 0.50), beltY = z => baseY(z) + 0.035, roofY = z => cab(z)[4][1] - 0.055;
  { // 窓
    const za = B.mid ? doorR - 0.12 : bx ? S.rA - 0.28 : S.rA - 0.12, zb = zE - (bx ? 0.16 : 0.42), up = [], dn = []; for (let k = 0; k <= 26; k++) { const z = lerp(za, zb, k / 26); const u = roofY(z), l = beltY(z); up.push([z, Math.max(u, l + 0.004)]); dn.push([z, l]); }
    const P = [...up, ...dn.reverse()]; fill(P, '#050506', { r: 0.35, h: 0.40, rad: 0.05 });
    const ins = P.map(([z, y]) => [z + (z > (za + zb) / 2 ? -0.018 : 0.018), y + (y > (beltY(z) + roofY(z)) / 2 ? -0.016 : 0.014)]); fill(ins, GL, { ...gloss, rad: 0.045 });
    both(g => { g.save(); path(g, ins, 0.045); g.clip(); if (g === c) { const gr = g.createLinearGradient(0, beltY(0), 0, B.H); gr.addColorStop(0, 'rgba(4,5,6,.9)'); gr.addColorStop(0.55, 'rgba(26,32,38,.55)'); gr.addColorStop(1, 'rgba(14,18,22,.4)'); g.fillStyle = gr; g.fillRect(-3, 0, 6, 2); g.fillStyle = 'rgba(2,2,3,.75)'; for (const z of [B.zc - 0.18]) { g.beginPath(); g.ellipse(z, beltY(z) + 0.09, 0.10, 0.17, 0.25, 0, TAU); g.fill(); g.beginPath(); g.ellipse(z - 0.03, beltY(z) + 0.28, 0.06, 0.07, 0.2, 0, TAU); g.fill(); } } g.restore(); });
    if (!B.mid) fill([[doorR - 0.035, beltY(doorR) - 0.01], [doorR + 0.03, beltY(doorR) - 0.01], [doorR + 0.015, roofY(doorR) + 0.03], [doorR - 0.045, roofY(doorR) + 0.03]], '#060607', { r: 0.3, h: 0.5 });
    line(dn.slice().sort((a, b) => a[0] - b[0]).map(([z, y]) => [z, y - 0.012]), 0.012, 'rgba(6,6,7,1)', { r: 0.3, h: 0.6 });
  }
  { const y0 = B.bot + 0.10, yb = beltY(doorF) - 0.02; // ドア
    line([[doorF - 0.04, yb], [doorF, lerp(y0, yb, 0.7)], [doorF - 0.01, y0 + 0.05], [doorF - 0.07, y0], [doorR + 0.12, y0], [doorR + 0.02, y0 + 0.09], [doorR - 0.05, lerp(y0, yb, 0.55)], [doorR - 0.045, beltY(doorR) - 0.02]]);
    const hy = lerp(y0, yb, bx ? 0.78 : 0.75), hz = doorR + 0.14; fill(rect(hz, hy, 0.17, 0.042), 'rgba(0,0,0,.35)', { r: 0.3, h: 0.36, rad: 0.02 }); fill(rect(hz, hy + 0.004, 0.155, 0.02), bx ? '#c3c8ce' : 'rgba(20,21,23,.55)', { r: 0.18, h: 0.75, rad: 0.009 });
    disc(zr + 0.02, beltY(zr) - 0.09, 0.066, 'rgba(0,0,0,0)', { r: 0.3, h: 0.5 }); line(span(0, TAU, 28, a => [zr + 0.1 + Math.cos(a) * 0.064, curve(B.belt, zr) - 0.055 + Math.sin(a) * 0.05]), 0.005);
    // フェンダー後端・バンパーの合わせ目
    line([[hl - 0.62, curve(B.belt, hl - 0.62) + 0.02], [hl - 0.60, B.bot + 0.34], [zf + Ra + 0.02, B.bot + 0.30]], 0.006); line([[-hl + 0.42, curve(B.belt, -hl + 0.42) - 0.08], [-hl + 0.44, B.bot + 0.36], [zr - Ra - 0.01, B.bot + 0.30]], 0.006);
    fill(rect(zf + Ra + 0.13, B.bot + 0.40, 0.10, 0.025), '#ff9a2a', { r: 0.12, h: 0.6, rad: 0.012 }); fill(rect(-hl + 0.26, B.bot + 0.36, 0.09, 0.022), '#b3150f', { r: 0.12, h: 0.6, rad: 0.01 });
    fill([[zr + Ra + 0.02, B.bot - 0.05], [zf - Ra - 0.02, B.bot - 0.05], [zf - Ra - 0.02, B.bot + 0.045], [zr + Ra + 0.02, B.bot + 0.055]], '#0c0d0e', { r: 0.5, h: 0.5 });
  }
  if (B.mid) { const z0 = B.zc - 0.86, z1 = B.zc - 0.38, y0 = B.bot + 0.26, y1 = beltY(z1) - 0.05; fill([[z1, y0 + 0.06], [z1 + 0.03, y1], [z0 + 0.12, y1 - 0.02], [z0, y0 + 0.14], [z0 + 0.05, y0]], '#040405', { r: 0.7, h: 0.05, rad: 0.05 }); mesh([[z1 - 0.12, y0 + 0.06], [z1 - 0.10, y1 - 0.02], [z0 + 0.13, y1 - 0.04], [z0 + 0.02, y0 + 0.14], [z0 + 0.06, y0 + 0.02]], 0.03); line([[z1 + 0.03, y1], [doorF - 0.35, y0 + 0.17]], 0.004, 'rgba(0,0,0,.25)', { h: 0.36 }); }
  else if (!bx) { const z0 = zf - Ra - 0.10, y0 = lerp(B.bot, curve(B.belt, zf), 0.56); fill([[z0, y0 - 0.05], [z0 - 0.02, y0 + 0.045], [z0 - 0.17, y0 + 0.02], [z0 - 0.12, y0 - 0.03]], '#050506', { r: 0.6, h: 0.1, rad: 0.015 }); }
  // 塗り分け
  const zL = zr + Ra + 0.02, zR2 = zf - Ra - 0.02;
  if (id === 'hayate') { const y = B.bot + 0.215; fill([[zL, y], [zR2, y + 0.012], [zR2, y + 0.075], [zL, y + 0.105]], '#c4161c', { r: 0.3 }); fill([[zL, y + 0.122], [zR2, y + 0.088], [zR2, y + 0.098], [zL, y + 0.137]], '#c4161c', { r: 0.3 }); }
  if (id === 'mizuki') { fill([[zL, B.bot + 0.06], [zR2, B.bot + 0.06], [zR2, B.bot + 0.13], [zL, B.bot + 0.17]], '#0d0e10', { r: 0.3 }); }
  if (id === 'kurogane') { line([[-hl + 0.1, 0.60], [hl - 0.1, 0.62]], 0.013, '#c9a24a', { r: 0.2, h: 0.7 }); line([[-hl + 0.1, 0.42], [zr - Ra, 0.42]], 0.02, '#c9ced4', { r: 0.1, h: 0.7 }); line([[zL, 0.40], [zR2, 0.40]], 0.022, '#c9ced4', { r: 0.1, h: 0.75 }); }
  if (id === 'amatsu') { fill([[zL, B.bot + 0.06], [zR2, B.bot + 0.06], [zR2 - 0.1, B.bot + 0.24], [zL + 0.35, B.bot + 0.18]], '#0c0d0f', { r: 0.25 }); }

  // ── 上面(横は絶対値)
  view('top');
  { // 前後ガラス
    const wind = (za, zb, inset, seatBack) => { const f = z => { const s = smoothSection(cab(z), 4), i = Math.round(s.length * 0.60); return s[i][0] - inset; }; const e = [], n = 20; for (let k = 0; k <= n; k++) { const z = lerp(za, zb, k / n); e.push([z, Math.max(0.05, f(z))]); } const P = [[za, -0.2], ...e, [zb, -0.2]]; fill(P, '#040405', { r: 0.28, h: 0.42, rad: 0.07 }); const s = Math.sign(zb - za), Q = [[za + 0.03 * s, -0.2], ...e.map(([z, x]) => [clamp(z, Math.min(za, zb) + 0.03, Math.max(za, zb) - 0.03), x - 0.03]), [zb - 0.03 * s, -0.2]]; fill(Q, GL, { ...gloss, rad: 0.06 });
      c.save(); path(c, Q, 0.06); c.clip(); const gr = c.createLinearGradient(za, 0, zb, 0); gr.addColorStop(0, 'rgba(20,25,30,.6)'); gr.addColorStop(1, 'rgba(2,3,4,.9)'); c.fillStyle = gr; c.fillRect(-3, 0, 6, 2); if (seatBack) { c.fillStyle = 'rgba(0,0,0,.8)'; c.beginPath(); c.ellipse(lerp(za, zb, 0.35), 0.34, 0.12, 0.17, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(140,96,60,.32)'; c.lineWidth = 0.0035; for (let k = 1; k < 12; k++) { const z = lerp(za, zb, 0.1 + k * 0.07); c.beginPath(); c.moveTo(z, 0); c.lineTo(z, f(z) - 0.07); c.stroke(); } } c.restore(); };
    wind(rE - 0.03, zE - (bx ? 0.03 : 0.06), 0.02, false); if (!B.mid) wind(rA + 0.03, zA + (B.wing === 'roof' ? 0.06 : 0.12), 0.05, true);
    else { const za = rA + 0.12, zb = zA + 0.14, w = z => cab(z)[5][0] * 0.86; fill([[za, -0.2], [za, w(za)], [zb, w(zb) * 0.86], [zb, -0.2]], '#060607', { r: 0.4, h: 0.34, rad: 0.06 }); for (let k = 0; k < 6; k++) { const z = lerp(za, zb, 0.1 + k * 0.155); fill([[z, -0.1], [z, w(z) * 0.86], [z - 0.045, w(z) * 0.84], [z - 0.045, -0.1]], '#17191c', { r: 0.35, h: 0.8, rad: 0.008 }); } }
    line(span(rA + 0.02, rE, 12, z => [z, cab(z)[4][0] - 0.06]), 0.008, 'rgba(4,4,5,.85)');
  }
  { // ボンネットとトランク
    const hz = zE + 0.02, hx = z => prof(z)[8][0] * (bx ? 1.12 : 1.13), zn = hl - (bx ? 0.05 : 0.40); line([...span(hz, zn, 14, z => [z, hx(z) - 0.02 * sstep(zn - 0.3, zn, z)]), [zn + 0.04, hx(zn) * 0.72], [zn + 0.06, -0.05]], 0.008);
    line([[hz + 0.0, hx(hz)], [hz - 0.03, hx(hz) * 0.5], [hz - 0.04, -0.05]], 0.007); fill([[hz - 0.09, -0.1], [hz - 0.08, hx(hz) * 0.9], [hz - 0.02, hx(hz) * 0.92], [hz - 0.045, -0.1]], '#070708', { r: 0.6, h: 0.2, rad: 0.01 });
    if (!B.mid && !bx) { for (const [z, x] of [[zf + 0.05, 0.34]]) { fill([[z + 0.16, x - 0.13], [z + 0.12, x + 0.10], [z - 0.10, x + 0.13], [z - 0.06, x - 0.11]], '#050506', { r: 0.6, h: 0.08, rad: 0.03 }); for (let k = 0; k < 4; k++) line([[z + 0.10 - k * 0.055, x - 0.10], [z + 0.08 - k * 0.055, x + 0.095]], 0.012, '#1a1c1f', { r: 0.35, h: 0.85 }); } }
    if (B.mid) { const z = hl - 0.62; fill([[z, 0.10], [z - 0.05, 0.52], [z - 0.24, 0.50], [z - 0.26, 0.13]], '#040405', { r: 0.6, h: 0.05, rad: 0.04 }); mesh([[z - 0.02, 0.12], [z - 0.06, 0.50], [z - 0.18, 0.49], [z - 0.2, 0.14]], 0.028); }
    if (!B.mid) { const t0 = zA - 0.02, tx = z => prof(z)[8][0] * 1.13; line([[t0, tx(t0)], ...span(t0, -hl + 0.16, 8, z => [z, tx(z)]), [-hl + 0.12, -0.05]], 0.007); }
    if (id === 'raiden') { for (const [a, b] of [[-hl - 0.1, hl + 0.1]]) { fill([[a, 0.10], [b, 0.10], [b, 0.32], [a, 0.32]], '#eceef0', { r: 0.3 }); fill([[a, 0.34], [b, 0.34], [b, 0.352], [a, 0.352]], '#eceef0', { r: 0.3 }); } wind2(); }
    function wind2() { }
    if (id === 'amatsu') { fill([[hl - 1.35, -0.1], [hl - 1.35, 0.03], [hl + 0.1, 0.10], [hl + 0.1, -0.1]], '#c4161c', { r: 0.3 }); }
    if (id === 'shiranui') { fill([[B.zc + 0.35, 0.0], [rA, 0.0], [rA, cab(rA)[5][0]], [rE + 0.02, cab(rE)[5][0]], [rE + 0.02, 0]], '#0a0b0d', { r: 0.12 }); }
  }
  if (id === 'raiden') { const f = z => cab(z)[5][0]; fill([[rE + 0.0, -0.1], [zE - 0.1, -0.1], [zE - 0.1, f(zE - 0.1) * 0.95], [rE, f(rE) * 0.95]], GL, { ...gloss, rad: 0.05 }); fill([[rA, -0.1], [zA + 0.14, -0.1], [zA + 0.14, f(zA + 0.14) * 0.9], [rA, f(rA) * 0.95]], GL, { ...gloss, rad: 0.05 }); }

  // ── ナンバープレート
  const plate = (y, w = 0.33, no = '88-08') => { const h = w / 2; mir = false; fill(rect(0, y, w + 0.03, h + 0.03), '#050506', { r: 0.5, h: 0.25, rad: 0.01 }); fill(rect(0, y, w, h), '#eef0ea', { r: 0.3, h: 0.6, rad: 0.008 }); text('峠  330', 0, y + h * 0.29, h * 0.24, '#1b5a3a', { f: '"M PLUS 1p",sans-serif', r: 0.3 }); text(no, w * 0.07, y - h * 0.14, h * 0.5, '#1b5a3a', { r: 0.3, w: 900 }); text('と', -w * 0.42, y - h * 0.14, h * 0.2, '#1b5a3a', { f: '"M PLUS 1p",sans-serif', r: 0.3 }); mir = true; };
  // 点灯体:発光は図面の青成分に入れる
  const lampBar = (P, l, col = '#7a0d0a', rad = 0.01) => fill(P, col, { r: 0.12, h: 0.7, l, rad });
  const ribs = (P, st, a = 0.35) => { for (const Q of [P, flip(P)]) { d.save(); path(d, Q); d.clip(); d.globalCompositeOperation = 'multiply'; d.strokeStyle = `rgb(255,255,${Math.round(255 * (1 - a))})`; d.lineWidth = st * 0.4; d.beginPath(); for (let k = -120; k < 120; k++) { d.moveTo(k * st, 0); d.lineTo(k * st, 2); } d.stroke(); d.restore(); } };

  // ── 後面
  view('rear'); mir = true;
  { const P0 = prof(-hl), yb = P0[0][1], yt = P0[10][1], wR = prof(-hl + 0.12)[3][0], by = curve(B.top, -hl) - (bx ? 0.16 : 0.13), low = B.bot + 0.17;
    fill([[-0.2, 0], [wR * 1.1, 0], [wR * 1.1, low + 0.02], [wR * 0.93, low + 0.05], [wR * 0.80, low + (bx ? 0.02 : 0.13)], [-0.2, low + (bx ? 0.02 : 0.13)]], '#0a0b0c', { r: 0.42, h: 0.34, rad: 0.03 });
    if (!bx) { mesh([[0.24, low + 0.0], [wR * 0.72, low + 0.0], [wR * 0.70, low + 0.10], [0.24, low + 0.10]], 0.024); fill(rect(wR * 0.86, low + 0.10, 0.13, 0.026), '#a5120d', { r: 0.12, h: 0.7, rad: 0.012 }); }
    line([[-0.1, low + 0.27], [wR * 0.52, low + 0.27], [wR * 0.72, low + 0.24], [wR * 1.2, low + 0.24]], 0.007);
    if (B.tail === 'round') { fill([[0.30, by - 0.115], [0.30, by + 0.09], [wR + 0.1, by + 0.10], [wR + 0.1, by - 0.10]], '#0b0c0d', { r: 0.08, h: 0.36, rad: 0.05 }); for (const x of [0.41, 0.63]) { disc(x, by - 0.008, 0.093, '#15171a', { r: 0.15, h: 0.75 }); disc(x, by - 0.008, 0.083, '#3a0705', { r: 0.08, h: 0.45 }); disc(x, by - 0.008, 0.078, '#8a100b', { r: 0.08, h: 0.5, l: 0.95 }); disc(x, by - 0.008, 0.050, '#2c0504', { r: 0.08, h: 0.4, l: 0.10 }); disc(x, by - 0.008, x > 0.5 ? 0.034 : 0.036, x > 0.5 ? '#c9661a' : '#a9b0b6', { r: 0.1, h: 0.6, l: x > 0.5 ? 0.12 : 0 }); } line([[-0.1, by + 0.13], [wR * 0.9, by + 0.13]], 0.006); }
    if (B.tail === 'quad' && !bx) { fill([[-0.2, by - 0.105], [-0.2, by + 0.085], [wR + 0.1, by + 0.095], [wR + 0.1, by - 0.09]], '#090a0b', { r: 0.07, h: 0.36, rad: 0.04 }); for (const x of [0.46, 0.685]) { disc(x, by, 0.086, '#1a1c1f', { r: 0.12, h: 0.78 }); disc(x, by, 0.077, '#98120c', { r: 0.08, h: 0.5, l: 1 }); disc(x, by, 0.056, '#200403', { r: 0.08, h: 0.4, l: 0.06 }); disc(x, by, 0.040, '#7e0e09', { r: 0.08, h: 0.5, l: 0.5 }); disc(x, by, 0.026, '#180302', { r: 0.08, h: 0.4, l: 0.04 }); } }
    if (bx) { fill([[0.26, by - 0.10], [0.26, by + 0.075], [wR + 0.05, by + 0.075], [wR + 0.05, by - 0.10]], '#b9bec4', { r: 0.12, h: 0.7, rad: 0.012 }); const cell = [[0.275, 0.39, '#aeb4ba', 0], [0.40, 0.60, '#7c0e0a', 0.95], [0.61, 0.70, '#b85a14', 0.15], [0.71, wR + 0.04, '#7c0e0a', 0.95]]; for (const [a, b2, co, l] of cell) { const P = [[a, by - 0.086], [a, by + 0.06], [b2, by + 0.06], [b2, by - 0.086]]; fill(P, co, { r: 0.1, h: 0.55, l, rad: 0.006 }); ribs(P, 0.012, 0.45); } fill([[-0.2, by - 0.24], [wR + 0.1, by - 0.24], [wR + 0.1, by - 0.16], [-0.2, by - 0.16]], '#cfd4d9', { r: 0.08, h: 0.8 }); line([[-0.1, by - 0.2], [wR + 0.1, by - 0.2]], 0.012, '#111214', { r: 0.4 }); }
    if (B.tail === 'vert') { const x0 = wR - 0.19; const P = [[x0, by - 0.15], [x0 - 0.04, by + 0.20], [wR + 0.1, by + 0.24], [wR + 0.1, by - 0.12]]; fill(P, '#0b0c0d', { r: 0.07, h: 0.4, rad: 0.05 }); const ring = [[x0 + 0.02, by - 0.115], [x0 - 0.01, by + 0.165], [wR + 0.02, by + 0.20], [wR + 0.02, by - 0.10]]; lampBar(ring, 1, '#9c120c', 0.045); lampBar([[x0 + 0.045, by - 0.085], [x0 + 0.02, by + 0.135], [wR - 0.005, by + 0.165], [wR - 0.005, by - 0.07]], 0.05, '#220403', 0.03); for (let k = 0; k < 3; k++) lampBar(rect((x0 + wR) / 2 + 0.012, by - 0.045 + k * 0.075, 0.085, 0.030), 0.55, '#8a100b', 0.012); line([[-0.1, by + 0.26], [wR * 0.8, by + 0.26]], 0.006); fill([[-0.2, by + 0.0], [x0 - 0.03, by + 0.0], [x0 - 0.035, by + 0.045], [-0.2, by + 0.045]], '#0a0b0c', { r: 0.1, h: 0.4, rad: 0.01 }); }
    if (B.tail === 'bar') { fill([[-0.2, by - 0.085], [-0.2, by + 0.055], [wR + 0.1, by + 0.085], [wR + 0.1, by - 0.055]], '#070809', { r: 0.06, h: 0.32, rad: 0.02 }); lampBar([[-0.2, by + 0.004], [-0.2, by + 0.022], [wR * 0.6, by + 0.026], [wR * 0.6, by + 0.008]], 0.95, '#a5140d', 0); if (id === 'shiranui') { lampBar([[wR * 0.58, by + 0.008], [wR * 0.62, by + 0.028], [wR + 0.05, by + 0.062], [wR + 0.05, by + 0.042]], 1, '#a5140d', 0.004); lampBar([[wR * 0.62, by - 0.05], [wR * 0.60, by - 0.032], [wR + 0.05, by - 0.012], [wR + 0.05, by - 0.030]], 1, '#a5140d', 0.004); mesh([[-0.1, by - 0.08], [wR * 0.55, by - 0.08], [wR * 0.55, by - 0.008], [-0.1, by - 0.008]], 0.018); } else for (let k = 0; k < 3; k++) lampBar([[wR * (0.66 + k * 0.12), by - 0.05], [wR * (0.70 + k * 0.12), by + 0.05], [wR * (0.735 + k * 0.12), by + 0.05], [wR * (0.695 + k * 0.12), by - 0.05]], 1, '#a5140d', 0.004); }
    plate(bx ? low + 0.13 : B.mid ? low + 0.145 : B.tail === 'vert' ? low + 0.19 : low + 0.175, 0.33, { hayate: '1-60', mizuki: '20-00', kurogane: '19-72', raiden: '8-08', shiranui: '10-10', amatsu: '・・・1' }[id]); mir = false;
    if (B.tail === 'vert') text(MAKER[id], 0, by + 0.021, 0.026, '#c8cdd2', { ls: 40 }); else if (B.tail !== 'bar') text(MAKER[id], 0, bx ? by + 0.02 : B.tail === 'quad' ? by - 0.01 : by + 0.03, bx ? 0.04 : 0.036, bx ? '#d9dde1' : B.tail === 'quad' ? '#b8bdc3' : 'rgba(210,214,218,.95)', { ls: 46 }); else text(MAKER[id], 0, by + 0.105, 0.03, 'rgba(200,204,208,.95)', { ls: 60 }); mir = true; }

  // ── 前面
  view('front'); if (id === 'raiden') { mir = true; fill([[0.10, 0], [0.32, 0], [0.32, 2], [0.10, 2]], '#eceef0', { r: 0.3 }); mir = false; } if (id === 'amatsu') fill([[-0.10, 0], [0.10, 0], [0.10, 2], [-0.10, 2]], '#c4161c', { r: 0.3 }); mir = true;
  { const P0 = prof(hl), wF = prof(hl - 0.15)[3][0], yt = curve(B.top, hl), lo = B.bot;
    if (bx) { const y = 0.655; fill([[-0.2, y - 0.125], [-0.2, y + 0.125], [wF + 0.05, y + 0.125], [wF + 0.05, y - 0.125]], '#0a0b0c', { r: 0.45, h: 0.2, rad: 0.01 }); mesh([[-0.2, y - 0.11], [-0.2, y + 0.11], [wF, y + 0.11], [wF, y - 0.11]], 0.028, false); for (const x of [0.43, 0.65]) { disc(x, y, 0.103, '#d3d8dc', { r: 0.08, h: 0.8 }); disc(x, y, 0.090, '#6f777e', { r: 0.1, h: 0.45, l: 0.35 }); disc(x, y, 0.062, '#cdd6de', { r: 0.06, h: 0.6, l: 0.9 }); disc(x, y, 0.024, '#3a4046', { r: 0.08, h: 0.7, l: 0.3 }); } fill([[-0.2, 0.43], [wF + 0.2, 0.43], [wF + 0.2, 0.52], [-0.2, 0.52]], '#cfd4d9', { r: 0.07, h: 0.85 }); line([[-0.1, 0.475], [wF + 0.2, 0.475]], 0.012, '#111214'); fill([[-0.2, 0.28], [0.55, 0.28], [0.5, 0.40], [-0.2, 0.40]], '#060607', { r: 0.6, h: 0.1, rad: 0.02 }); for (const x of [0.66]) disc(x, 0.36, 0.05, '#e0b437', { r: 0.1, h: 0.6, l: 0.25 }); mir = false; text('峠', 0, y, 0.09, '#c4161c', { f: '"M PLUS 1p",sans-serif' }); mir = true; plate(0.345, 0.30, '19-72'); }
    else { const g0 = lo + 0.045, g1 = lerp(lo, yt, B.mid ? 0.62 : 0.66), gw = wF * (B.mid ? 0.34 : 0.56);
      const gr = [[-0.2, g0], [gw * 0.92, g0], [gw * 1.05, lerp(g0, g1, 0.45)], [gw * 0.82, g1], [-0.2, g1]]; fill(gr, '#040405', { r: 0.7, h: 0.05, rad: 0.035 }); mesh(gr, 0.03); line([[-0.1, g1], [gw * 0.82, g1], [gw * 1.05, lerp(g0, g1, 0.45)], [gw * 0.92, g0]], 0.012, '#15171a', { r: 0.3, h: 0.8 });
      const s0 = gw * 1.18, sd = [[s0, g0 + 0.01], [wF * 1.1, g0 + 0.05], [wF * 1.1, g1 - 0.0], [s0 + 0.10, g1 - 0.05]]; fill(sd, '#050506', { r: 0.6, h: 0.1, rad: 0.035 }); mesh(sd, 0.03); fill([[s0 + 0.05, lerp(g0, g1, 0.52)], [wF * 1.1, lerp(g0, g1, 0.66)], [wF * 1.1, lerp(g0, g1, 0.74)], [s0 + 0.06, lerp(g0, g1, 0.60)]], '#131518', { r: 0.2, h: 0.85 });
      plate(lerp(g0, g1, 0.55), 0.29, '8-08'); mir = false; if (g1 < yt) text('峠', 0, lerp(g1, yt, 0.55), 0.055, '#d7dbdf', { f: '"M PLUS 1p",sans-serif' }); mir = true; }
  }
  // ヘッドライト:上面・側面・前面の3方向から同じ立体形状を塗る
  if (!bx) { const lampZ = [lA, lB], y0 = curve(B.belt, hl - 0.3), slit = B.lamp === 'slit';
    const w = z => prof(z)[7][0]; view('top'); mir = false; const [a, b] = lampZ;
    const O = slit ? [[a - 0.05, w(a) * 0.99], [a + 0.10, w(a + 0.1) * 0.88], [b + 0.02, w(b) * 0.62], [b + 0.12, w(b) * 0.70], [b + 0.12, w(b) * 1.3], [a + 0.1, w(a) * 1.25]] : [[a, w(a) * 1.0], [a + 0.13, w(a + 0.13) * 0.80], [b, w(b) * 0.68], [b + 0.13, w(b) * 0.74], [b + 0.13, w(b) * 1.4], [a + 0.05, w(a) * 1.3]];
    const T0 = { r: 0.04, h: 0.45 }; fill(O, '#0d1013', { ...T0, rad: 0.05 });
    const mid = (u, v) => { const z = lerp(a + 0.06, b + 0.02, u); return [z, w(z) * lerp(0.78, 1.06, v)]; };
    if (B.lamp === 'round') { const [z, x] = mid(0.62, 0.42); disc(z, x, 0.125, '#aab2b9', { r: 0.1, h: 0.7, l: 0.2 }); disc(z, x, 0.108, '#23282d', { r: 0.05, h: 0.4 }); disc(z, x, 0.10, '#dfe7ee', { r: 0.08, h: 0.6, l: 0.95 }); disc(z, x, 0.074, '#1b2025', { r: 0.05, h: 0.4, l: 0.08 }); disc(z, x, 0.052, '#9fb0bf', { r: 0.04, h: 0.75, l: 0.55 }); }
    else { for (const [u, v, r] of slit ? [[0.45, 0.62, 0.042], [0.72, 0.44, 0.042]] : [[0.40, 0.60, 0.062], [0.74, 0.42, 0.058]]) { const [z, x] = mid(u, v); disc(z, x, r * 1.25, '#7d868e', { r: 0.12, h: 0.7 }); disc(z, x, r, '#15191d', { r: 0.04, h: 0.45, l: 0.1 }); disc(z, x, r * 0.72, '#a8bac9', { r: 0.03, h: 0.75, l: 0.6 }); } const L0 = slit ? 0.86 : 0.80; line(span(a + 0.10, b + 0.07, 10, z => [z, w(z) * lerp(1.0, L0 - 0.12, (z - a) / (b - a))]), 0.016, '#eef4fa', { r: 0.1, h: 0.7, l: 1 }); }
    view('front'); mir = true; const yF = prof(hl - 0.03)[7][1]; void yF; }
  both(g => g.restore());
  const mk = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; t.keep = true; return t; };
  return { color: mk(cc, true), data: mk(dc, false), cc, dc };
}

const _atlas = {}, carLight = { uCube: { value: null }, uCubeI: { value: 0 }, uNight: { value: 0 } };
function carPaint(id, color, Q, hi) { // 塗装:メタリック粒子+クリア層。図面を貼り、溝は法線で彫る
  const sz = hi && Q.clear ? 2048 : 1024, k = id + sz, A = (_atlas[k] = _atlas[k] || carAtlas(id, sz)), B = BODY[id];
  const M = new THREE.MeshPhysicalMaterial({ color, metalness: 0.0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1 }), U = (M.U = { uC: { value: A.color }, uD: { value: A.data }, uTail: { value: new THREE.Color() }, uHead: { value: new THREE.Color(1.2, 1.25, 1.35) }, uSz: { value: sz }, uFl: { value: 0.5 } });
  const S0 = carShape(id); M.defines = { ...M.defines, ...(Q.clear ? { DYNCUBE: 1 } : {}) }; Object.assign(U, { uEnd: { value: B.L / 2 - 0.46 }, uLamp: { value: new THREE.Vector4(...S0.lamp) }, uLampX: { value: B.box ? 99 : B.W * 0.2 } });
  M.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, carLight);
    s.vertexShader = 'attribute float zone;varying vec3 oP;varying vec3 oN;varying float oZ;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oN=normal;oZ=zone;');
    s.fragmentShader = `varying vec3 oP;varying vec3 oN;varying float oZ;uniform sampler2D uC,uD;uniform vec3 uTail,uHead;uniform float uFl,uNight,uEnd,uLampX;uniform vec4 uLamp;
      #ifdef DYNCUBE
      uniform samplerCube uCube;uniform float uCubeI;
      #endif
      vec4 dC,dD;float hsh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void carDecal(){vec3 P=oP,N=normalize(oN),dx=dFdx(P),dy=dFdy(P);vec2 u,gx,gy;const float K=1./2048.;float p=409.6*K,e=468.114*K;
        if(oZ>1.5){dC=vec4(0.);dD=vec4(.3,.5,0.,1.);return;}
        bool endF=oZ<.5&&abs(P.z)>uEnd&&abs(N.z)>.56;
        if(endF){float s=P.z>0.?1.:-1.;u=vec2((P.z>0.?1536.:512.)*K+s*P.x*e,1722.*K-P.y*e);gx=vec2(s*dx.x,-dx.y)*e;gy=vec2(s*dy.x,-dy.y)*e;}
        else if(abs(N.x)>(oZ>.5?.62:.66)){u=vec2((P.z+2.5)*p,640.*K-P.y*p);gx=vec2(dx.z,-dx.y)*p;gy=vec2(dy.z,-dy.y)*p;}
        else {float s=P.x<0.?-1.:1.;u=vec2((P.z+2.5)*p,640.*K+abs(P.x)*p);gx=vec2(dx.z,dx.x*s)*p;gy=vec2(dy.z,dy.x*s)*p;}
        dC=textureGrad(uC,u,gx,gy);dD=textureGrad(uD,u,gx,gy);
        {float yl=mix(uLamp.y,uLamp.w,(P.z-uLamp.x)/(uLamp.z-uLamp.x)),q=P.y-yl,k=clamp(q/max(fwidth(q),1e-4)+.5,0.,1.)*step(uLamp.x-.09,P.z)*step(uLampX,abs(P.x))*step(oZ,.5);float s=P.x<0.?-1.:1.;
        if(k>0.){u=vec2((P.z+2.5)*p,640.*K+abs(P.x)*p);gx=vec2(dx.z,dx.x*s)*p;gy=vec2(dy.z,dy.x*s)*p;vec4 c=textureGrad(uC,u,gx,gy),e2=textureGrad(uD,u,gx,gy);dC=mix(dC,c,k);dD=mix(dD,e2,k);}}
        }
      ` + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\ncarDecal();float dA=dC.a;diffuseColor.rgb=mix(diffuseColor.rgb,dC.rgb,dA);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,dD.r,smoothstep(.0,.6,dA));')
      .replace('#include <metalnessmap_fragment>', 'float gls=smoothstep(.14,.06,dD.r)*step(.5,dA);float metalnessFactor=mix(uFl*.52,gls*.35,smoothstep(0.,.5,dA));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec2 hd=vec2(dFdx(dD.g),dFdy(dD.g))*.020;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1)*faceDirection;vec3 g=sign(dt)*(hd.x*r1+hd.y*r2);normal=normalize(abs(dt)*normal-clamp(g,-abs(dt)*1.2,abs(dt)*1.2));
        float fd=length(vViewPosition);float fk=(1.-smoothstep(2.,9.,fd))*(1.-dA)*uFl;vec3 fq=floor(oP*950.);normal=normalize(normal+(vec3(hsh(fq),hsh(fq+7.),hsh(fq+13.))-.5)*.16*fk);}`)
      .replace('#include <clearcoat_normal_fragment_maps>', 'clearcoatNormal=normalize(mix(clearcoatNormal,normal,smoothstep(.1,.5,dA)));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=dD.b*dD.b*(oP.z<0.?uTail:uHead)*step(.02,dA);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-smoothstep(.2,.4,dD.r)*dA;material.clearcoatF0=vec3(mix(.055,.15,gls));\n#endif')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined(DYNCUBE)&&defined(USE_CLEARCOAT)&&defined(USE_ENVMAP)
        if(uCubeI>0.){vec3 rv=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix);clearcoatRadiance=mix(clearcoatRadiance,textureLod(uCube,rv,.6).rgb,uCubeI);}
        #endif
        radiance*=1.+uNight*1.4;clearcoatRadiance*=1.+uNight*.8;iblIrradiance+=uNight*vec3(1.,.86,.68)*(.35+.95*max(normalize(oN).y,0.));{float ao=smoothstep(-.05,.55,oP.y)*.75+.25;float up=clamp(normalize(oN).y*.5+.5,0.,1.);ao*=mix(.55,1.,up);iblIrradiance*=ao;radiance*=mix(ao,1.,.4);}`);
  };
  M.customProgramCacheKey = () => 'car' + (Q.clear ? 1 : 0); return M;
}

function wheelGeometry(style = 0, hi = true) { // 半径1・幅1に正規化(x軸が回転軸、外側が+x)
  const g = new Geo(), n = hi ? 56 : 24, tire = '#0f1011', rim = ['#8f959c', '#1b1d20', '#7d5f2c'][style], lat = (p, c) => g.add(new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), n), mat4(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2), c);
  lat([[0.70, -0.44], [0.78, -0.50], [0.88, -0.515], [0.955, -0.47], [0.99, -0.40], [1.0, -0.30], [1.0, -0.17], [0.982, -0.165], [0.982, -0.125], [1.0, -0.12], [1.0, 0.12], [0.982, 0.125], [0.982, 0.165], [1.0, 0.17], [1.0, 0.30], [0.99, 0.40], [0.955, 0.47], [0.88, 0.515], [0.82, 0.512], [0.81, 0.505], [0.78, 0.50], [0.735, 0.455]], tire);
  lat([[0.745, 0.44], [0.755, 0.475], [0.735, 0.485], [0.715, 0.46], [0.70, 0.40], [0.675, 0.30], [0.67, -0.38], [0.72, -0.44]], rim);
  // スポーク(面取りした押し出し)
  const cnt = [5, 7, 10][style], twin = [1, 0, 0][style]; const sp = new THREE.Shape(); const w0 = [0.062, 0.088, 0.048][style], w1 = [0.038, 0.040, 0.034][style]; sp.moveTo(-w0, 0.10); sp.lineTo(-w1, 0.44); sp.quadraticCurveTo(-w1 * 0.95, 0.62, -w1 * 1.9, 0.705); sp.lineTo(w1 * 1.9, 0.705); sp.quadraticCurveTo(w1 * 0.95, 0.62, w1, 0.44); sp.lineTo(w0, 0.10); sp.closePath();
  const eg = new THREE.ExtrudeGeometry(sp, { depth: 0.10, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.05, bevelSegments: hi ? 3 : 1, curveSegments: hi ? 5 : 2 }); { const a = eg.attributes.position; for (let i = 0; i < a.count; i++) { const r = a.getY(i); a.setZ(i, a.getZ(i) + 0.10 * sstep(0.35, 0.70, r) - 0.05 * sstep(0.4, 0.1, r)); } eg.computeVertexNormals(); }
  const M0 = new THREE.Matrix4().makeBasis(new V3(0, 0, -1), new V3(0, 1, 0), new V3(1, 0, 0)); for (let k = 0; k < cnt; k++) for (const o of twin ? [-0.17, 0.17] : [0]) { const m = new THREE.Matrix4().makeRotationX(k / cnt * TAU + o).multiply(new THREE.Matrix4().makeTranslation(0.20, 0, 0)).multiply(M0); g.add(eg, m, rim); }
  const cap = new THREE.LatheGeometry([[0.0, 0.36], [0.09, 0.36], [0.115, 0.34], [0.125, 0.30], [0.19, 0.27], [0.20, 0.20], [0.20, 0.1]].map(p => new THREE.Vector2(...p)), hi ? 28 : 14); g.add(cap, mat4(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2), rim); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; g.cyl(0.022, 0.022, 0.05, 0.27, Math.cos(a) * 0.155, Math.sin(a) * 0.155, '#4a4e54', 6, 0, Math.PI / 2); }
  // ブレーキローター
  const rt = new THREE.LatheGeometry([[0.24, 0.02], [0.60, 0.02], [0.60, -0.08], [0.24, -0.08]].map(p => new THREE.Vector2(...p)), n); g.add(rt, mat4(0, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2), '#7d8187'); g.cyl(0.665, 0.665, 0.02, -0.2, 0, 0, '#0a0b0c', n, 0, Math.PI / 2);
  return g.build();
}
function caliperGeometry() { const s = new THREE.Shape(); const a0 = -0.42, a1 = 0.42; for (let k = 0; k <= 8; k++) { const a = lerp(a0, a1, k / 8); s[k ? 'lineTo' : 'moveTo'](Math.sin(a) * 0.655, Math.cos(a) * 0.655); } for (let k = 8; k >= 0; k--) { const a = lerp(a0, a1, k / 8); s.lineTo(Math.sin(a) * 0.40, Math.cos(a) * 0.40); } const g = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.02, bevelSegments: 2 }); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-1.3).multiply(new THREE.Matrix4().makeTranslation(-0.02, 0, 0)).multiply(new THREE.Matrix4().makeBasis(new V3(0, 0, -1), new V3(0, 1, 0), new V3(1, 0, 0)))); return g; }
let _aoTex = null; function carShadowTex() { if (_aoTex) return _aoTex; const c = makeCanvas(128, 256), g = c.getContext('2d'), im = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const u = Math.abs(x / 127 * 2 - 1), v = Math.abs(y / 255 * 2 - 1), dx = Math.max(0, u - 0.52) / 0.48, dy = Math.max(0, v - 0.70) / 0.30, r = Math.min(1, Math.hypot(dx, dy)), k = Math.pow(1 - r, 2.1); im.data[(y * 128 + x) * 4 + 3] = 235 * k; } g.putImageData(im, 0, 0); _aoTex = canvasTex(c, { repeat: false }); _aoTex.keep = true; return _aoTex; }

const PAINTS = ['#e9ebee', '#17191c', '#d7261b', '#ffc400', '#0b50b0', '#2f7d5b', '#e88aa8', '#7b8794', '#e8762a', '#26352e', '#5a3f8c', '#7fc4e8'];
const _geoCache = {};
class CarVisual {
  constructor(id, color, Q, isPlayer) {
    const hi = !!isPlayer && Q.clear !== undefined && Q.dpr > 1, gk = id + (hi ? 'h' : 'm'), G2 = (_geoCache[gk] = _geoCache[gk] || carGeometry(id, hi)); this.G = G2; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); const B = G2.B;
    this.paint = carPaint(id, color, Q, hi); this.trim = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.2, roughness: 0.42, side: THREE.DoubleSide }); this.setColor(color);
    this.trim.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', 'float lum_=dot(vColor.rgb,vec3(.33));float metalnessFactor=mix(.05,.95,smoothstep(.06,.25,lum_));').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.5,.16,smoothstep(.06,.25,dot(vColor.rgb,vec3(.33))));').replace('#include <opaque_fragment>', 'outgoingLight*=smoothstep(.0019,.0028,vColor.g);\n#include <opaque_fragment>'); };
    for (const k of ['paint', 'trim']) { const m = new THREE.Mesh(G2[k], this[k]); m.castShadow = true; this.body.add(m); }
    const st = { hayate: 0, mizuki: 1, kurogane: 2, raiden: 1, shiranui: 2, amatsu: 1 }[id], wk = 'w' + st + hi, wg = (_geoCache[wk] = _geoCache[wk] || wheelGeometry(st, hi)), cg = (_geoCache.cal = _geoCache.cal || caliperGeometry());
    this.wm = new THREE.MeshStandardMaterial({ vertexColors: true }); this.wm.onBeforeCompile = this.trim.onBeforeCompile; this.wm.customProgramCacheKey = this.trim.customProgramCacheKey = () => 'cartrim'; this.cm = new THREE.MeshStandardMaterial({ color: id === 'kurogane' ? '#55585c' : '#b3140f', roughness: 0.35 });
    this.wheels = []; for (const [z, f] of [[G2.zf, 1], [G2.zr, 0]]) for (const s of [-1, 1]) { const h = new THREE.Group(), m = new THREE.Mesh(wg, this.wm), w = 0.232 + (f ? 0 : 0.03) + (B.mid ? 0.03 : 0); m.scale.set(w * s, B.r, B.r); m.castShadow = true; h.add(m); if (hi) { const q = new THREE.Mesh(cg, this.cm); q.scale.set(w * s, B.r, B.r); h.add(q); } h.position.set(s * (B.W / 2 + B.flare - w / 2 - 0.028), B.r, z); this.root.add(h); this.wheels.push({ h, m, f, s }); }
    const sm = (this.sm = new THREE.MeshBasicMaterial({ map: carShadowTex(), color: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false, opacity: Q.shadow ? 0.82 : 0.95 })), sh = new THREE.Mesh(_geoCache.sh = _geoCache.sh || new THREE.PlaneGeometry(1, 1), sm); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.022; sh.scale.set(B.W * 1.42, B.L * 1.2, 1); sh.renderOrder = 2; this.root.add(sh); this.shd = sh;
  }
  setColor(c) { this.paint.color.set(c).multiplyScalar(0.86); const h = this.paint.color.getHSL({}); this.paint.U.uFl.value = h.l > 0.75 ? 0.25 : h.l < 0.12 ? 0.75 : 0.62; }
  sync(c, T, dt) { // 物理状態 → 表示姿勢
    const i = c.idx, r = this.root; const cr = Math.cos(wrapPi(c.psi - T.psi[i])), sr = Math.sin(wrapPi(c.psi - T.psi[i]));
    const pg = c.air ? 0 : T.grade[i], bk = c.air ? 0 : T.bank[i]; // 進行方向の勾配+横傾斜
    this.gp = damp(this.gp ?? pg, pg * cr - bk * sr, 14, dt); this.gr = damp(this.gr ?? bk, bk * cr + pg * sr, 14, dt);
    r.position.set(c.x, c.y, c.z); r.rotation.set(-Math.atan(this.gp), c.psi, -Math.atan(this.gr), 'YXZ');
    this.body.rotation.set(c.pitch * 1.0, 0, -c.roll); this.body.position.y = 0.012 * Math.sin(c.wheelA * 0.7) * clamp(c.vx / 60, 0, 1);
    const st = c.drift ? clamp(-c.beta * 0.9, -0.6, 0.6) : -c.st * clamp(5 / Math.max(5, c.vx * 0.5), 0.14, 0.5);
    this.sa = damp(this.sa || 0, st, 18, dt);
    for (const w of this.wheels) { if (w.f) w.h.rotation.y = this.sa; w.m.rotation.x = c.wheelA; }
    const b = c.brk > 0.1; this.bk = damp(this.bk ?? 0, b ? 1 : 0, 26, dt); const q = lerp(0.62, 7.5, this.bk); this.paint.U.uTail.value.setRGB(q, q * 0.022, q * 0.012); this.shd.visible = !c.air;
  }
  dispose() { for (const k of ['paint', 'trim', 'wm', 'cm', 'sm']) this[k].dispose(); }
}
