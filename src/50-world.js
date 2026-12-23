// ───────── コース景観の生成 ─────────
class GlowField { // 光の玉・濡れた路面への映り込み(ビルボード)
  constructor(list, tex, { reflect = false } = {}) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const p = [], c = [], s = []; for (const l of list) { p.push(...l.p); c.push(l.c.r * (l.i ?? 1), l.c.g * (l.i ?? 1), l.c.b * (l.i ?? 1)); s.push(l.s, l.sy ?? l.s); }
    g.setAttribute('ip', new THREE.InstancedBufferAttribute(new Float32Array(p), 3)); g.setAttribute('ic', new THREE.InstancedBufferAttribute(new Float32Array(c), 3)); g.setAttribute('is', new THREE.InstancedBufferAttribute(new Float32Array(s), 2)); g.instanceCount = list.length;
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, blending: THREE.AdditiveBlending, transparent: !reflect, depthWrite: false, depthTest: !reflect,
      vertexShader: `attribute vec3 ip,ic;attribute vec2 is;varying vec2 v;varying vec3 c;void main(){v=uv;vec4 m=modelViewMatrix*vec4(ip,1.);float d=length(m.xyz);${reflect ? 'vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);m.xyz+=vec3(1.,0.,0.)*position.x*is.x+up*position.y*is.y;' : 'm.xy+=position.xy*is;'}c=ic*exp(-d*${reflect ? '.0052' : '.0021'});gl_Position=projectionMatrix*m;${reflect ? '' : 'gl_Position.z-=.0006*gl_Position.w;'}}`,
      fragmentShader: 'uniform sampler2D t;varying vec2 v;varying vec3 c;void main(){gl_FragColor=vec4(c*texture2D(t,v).a,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = reflect ? -4 : 5;
  }
}

function buildWorld(T, Q) {
  const def = T.def, th = THEMES[def.theme], rng = makeRng(def.seed * 7 + (T.reverse ? 1 : 0)), N = T.N, W = def.hw + def.runoff;
  const group = new THREE.Group(), upd = [], glows = [], refl = [], night = !!th.night, snow = def.theme === 'yuki';
  const glowTex = glowTexture();
  const add = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); Object.assign(m, o); group.add(m); return m; };

  // 近傍探索用の空間ハッシュ
  const CELL = 40, hash = new Map();
  for (let i = 0; i < N; i++) { const k = Math.floor(T.x[i] / CELL) + ',' + Math.floor(T.z[i] / CELL); (hash.get(k) || hash.set(k, []).get(k)).push(i); }
  function near(x, z, rings = 4) {
    const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL); let b = 1e9, bi = -1;
    for (let r = 0; r <= rings; r++) {
      if (bi >= 0 && b < (r - 1) * CELL * ((r - 1) * CELL)) break;
      for (let a = -r; a <= r; a++) for (let c = -r; c <= r; c++) { if (Math.max(Math.abs(a), Math.abs(c)) !== r) continue; const L = hash.get((cx + a) + ',' + (cz + c)); if (L) for (const i of L) { const d = (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2; if (d < b) { b = d; bi = i; } } }
    }
    return { d: Math.sqrt(b), i: bi };
  }
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < N; i++) { x0 = Math.min(x0, T.x[i]); x1 = Math.max(x1, T.x[i]); z0 = Math.min(z0, T.z[i]); z1 = Math.max(z1, T.z[i]); }
  const shoreAt = z => { let m = 1e9; for (let i = 0; i < N; i += 6) { const q = Math.abs(T.z[i] - z); if (q < 110) m = Math.min(m, T.x[i] + q * q * 0.004); } return Math.min(m, x0 + 120) - W - 17; };
  const shoreLUT = def.theme === 'coast' ? Array.from({ length: 121 }, (_, i) => shoreAt(z0 - 500 + (z1 - z0 + 1000) * i / 120)) : null;
  const shore = z => { const u = clamp((z - z0 + 500) / (z1 - z0 + 1000), 0, 0.9999) * 120, i = Math.floor(u); return lerp(shoreLUT[i], shoreLUT[i + 1], u - i); };

  function height(x, z, nr) {
    const n = nr || near(x, z);
    let num = 0, den = 0; const st = 5;
    for (let i = 0; i < N; i += st) { const q = (x - T.x[i]) ** 2 + (z - T.z[i]) ** 2 + 1, w = 1 / (q * q); num += w * T.y[i]; den += w; }
    let h = num / den;
    if (n.d < 30 && n.i >= 0) h = lerp(T.y[n.i], h, sstep(8, 30, n.d));
    const f = fbm(x * 0.0052 + def.seed, z * 0.0052, 4) - 0.36, far = sstep(W + 10, 190, n.d);
    h += f * th.hill * 2.1 * far + (vnoise(x * 0.05, z * 0.05) - 0.5) * 2.4 * sstep(W + 6, W + 40, n.d);
    if (def.theme === 'maple' || snow) h += sstep(120, 480, n.d) * 60 * (0.4 + f * 2);
    h -= 0.45 + 1.5 * (1 - sstep(W + 1, W + 13, n.d));
    if (n.i >= 0 && T.tunnel[n.i]) h += 12.5 * (1 - sstep(30, 110, n.d)) * (n.d < 90 ? 1 : 1);
    if (shoreLUT) { const s = shore(z) - x; if (s > -10) h = lerp(h, -9, sstep(-4, 46, s)); }
    return h;
  }

  // ── 地形
  const gmap = groundTexture(th, snow, Q.aniso);
  const matGround = new THREE.MeshLambertMaterial({ vertexColors: true, map: gmap });
  const gc = th.ground.map(COL), rock = COL(th.rock), sand = COL('#d9c795'), tc = new THREE.Color();
  if (!night) {
    const pad = 330, step = Math.max(9, (Math.max(x1 - x0, z1 - z0) + pad * 2) / 128), nx = Math.ceil((x1 - x0 + pad * 2) / step), nz = Math.ceil((z1 - z0 + pad * 2) / step);
    const P = [], C = [], U = [], I = [], H = [], drop = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const ed = i === 0 || j === 0 || i === nx || j === nz, x = x0 - pad + i * step + (ed ? (i === 0 ? -900 : i === nx ? 900 : 0) : 0), z = z0 - pad + j * step + (ed ? (j === 0 ? -900 : j === nz ? 900 : 0) : 0), n = near(x, z, 9);
      const h = height(x, z, n); H.push(h); P.push(x, h, z); U.push(x / 7, z / 7); drop.push(n.i >= 0 && T.tunnel[n.i] && n.d < 21 ? 1 : 0);
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, x = P[k * 3], z = P[k * 3 + 2], h = H[k];
      const sx = (H[j * (nx + 1) + Math.min(nx, i + 1)] - H[j * (nx + 1) + Math.max(0, i - 1)]) / (2 * step), sz = (H[Math.min(nz, j + 1) * (nx + 1) + i] - H[Math.max(0, j - 1) * (nx + 1) + i]) / (2 * step);
      const a = vnoise(x * 0.018, z * 0.018), b = vnoise(x * 0.06 + 9, z * 0.06);
      tc.copy(gc[0]).lerp(gc[1], a).lerp(gc[2], b * 0.55); tc.lerp(rock, sstep(0.5, 0.95, Math.hypot(sx, sz)) * (snow ? 0.75 : 0.9));
      if (shoreLUT) tc.lerp(sand, sstep(4.2, 1.6, h)); C.push(tc.r, tc.g, tc.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (!(drop[a] || drop[b] || drop[c])) I.push(a, c, b); if (!(drop[d] || drop[b] || drop[c])) I.push(b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    add(g, matGround, { receiveShadow: true });
  }

  // 帯状メッシュ:profile(i) → [[横位置, 高さ加算, 色, u]...]
  const plane = (i, d) => T.y[i] + T.bank[i] * clamp(d, -T.wallL[i], T.wallR[i]);
  function ribbon(i0, cnt, prof, { uvScale = 1 / 6, close = false, abs = false } = {}) {
    const P = [], C = [], U = [], I = []; let m = 0;
    for (let k = 0; k <= cnt; k++) {
      const i = mod(i0 + k, N), pts = prof(i, k); m = pts.length;
      for (const q of pts) { P.push(T.x[i] + T.nx[i] * q[0], (abs || q[4] ? 0 : plane(i, q[0])) + q[1], T.z[i] + T.nz[i] * q[0]); const c = q[2]; C.push(c.r, c.g, c.b); U.push(q[3], k * T.ds * uvScale); }
    }
    for (let k = 0; k < cnt; k++) for (let j = 0; j < m - 1; j++) { const a = k * m + j, b = a + 1, c = a + m, d = c + 1; I.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    if (close) { const n = g.attributes.normal; for (let j = 0; j < m; j++) { const a = j, b = cnt * m + j, v = new V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
    return g;
  }

  // 明るさの焼き込み(トンネル照明・街灯)
  const LAMP = 16, lampAt = i => night && i % LAMP === 0;
  const white = new THREE.Color(1, 1, 1);
  const light = Array.from({ length: N }, (_, i) => {
    if (T.tunnel[i]) { const p = 0.5 + 0.5 * Math.cos((i % 6) / 6 * TAU); return new THREE.Color(1.5, 0.92, 0.45).multiplyScalar(night ? 1.5 + p * 1.4 : 0.3 + p * 0.5); }
    if (night) { const q = Math.cos((i % LAMP) / LAMP * TAU) * 0.5 + 0.5; return new THREE.Color(1.5, 1.25, 1.02).multiplyScalar(0.95 + 2.3 * q * q * q); }
    return white;
  });

  // ── 路面
  const vS = Math.round(T.len / 24) / T.len;
  const matRoad = new THREE.MeshStandardMaterial({ map: roadTexture(th, def, Q.aniso), vertexColors: true, roughness: night ? 0.34 : snow ? 0.72 : 0.86, metalness: night ? 0.15 : 0, envMapIntensity: night ? 1.3 : snow ? 0.7 : 0.45 });
  add(ribbon(0, N, i => [-1, -0.5, 0, 0.5, 1].map(u => [u * T.hw, 0, light[i], 0.5 + u * 0.5]), { uvScale: vS, close: true }), matRoad, { receiveShadow: true, renderOrder: night ? -5 : 0 });

  // ── 路肩
  const vg = COL(th.wall === 'circuit' ? '#7fa04a' : snow ? '#e9eef8' : '#8d8d86'), vg2 = gc[0].clone().lerp(gc[1], 0.5), pit = COL('#5a5c62');
  if (!night) for (const s of [-1, 1]) {
    const lim = (i, d) => { const kk = T.k[i] * s; return kk > 0 ? Math.min(d, 0.9 / kk) : d; };
    const outY = Array.from({ length: N }, (_, i) => { const d = lim(i, W + 11) * s, x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d; return Math.min(plane(i, d) - 0.2, i % 3 ? 1e9 : height(x, z)); });
    for (let i = 0; i < N; i++) if (i % 3) outY[i] = Math.min(plane(i, W), lerp(outY[i - i % 3], outY[(i - i % 3 + 3) % N] ?? outY[0], (i % 3) / 3));
    const near2 = th.wall === 'circuit' ? pit : vg;
    const g = ribbon(0, N, i => {
      const w = s > 0 ? T.wallR[i] : T.wallL[i], L = light[i], tn = T.tunnel[i], c = (q) => q.clone().multiply(L), p = [[T.hw * s, -0.015, c(near2), 0], [lerp(T.hw, w, 0.35) * s, -0.02, c(near2), 0.3], [lerp(T.hw, w, 0.4) * s, -0.02, c(vg), 0.35], [w * s, -0.03, c(vg), 1], [lim(i, w + 1.6) * s, tn ? 0 : -0.1, tn ? c(vg) : vg2, 1.6], [lim(i, W + 11) * s, tn ? plane(i, W) - 0.2 : outY[i] - 0.5, vg2, 3, 1]];
      return s > 0 ? p : p.reverse();
    }, { close: true });
    add(g, matGround, { receiveShadow: true });
  }

  // ── 縁石
  if (th.wall === 'circuit') {
    const g = new Geo(), P = [], C = [], I = [], red = COL('#d8232a'), wh = COL('#f3f3f0');
    for (const c of T.corners) for (const s of [-1, 1]) for (let i = c.i0 - 8; i < c.i1 + 10; i++) {
      const a = mod(i, N), b = (a + 1) % N, col = (Math.floor(i / 1) % 2) ? red : wh, base = P.length / 3;
      for (const [q, d, y] of [[a, T.hw - 0.1, 0.012], [a, T.hw + 0.55, 0.075], [a, T.hw + 1.15, 0.0], [b, T.hw - 0.1, 0.012], [b, T.hw + 0.55, 0.075], [b, T.hw + 1.15, 0.0]]) { P.push(T.x[q] + T.nx[q] * d * s, plane(q, d * s) + y, T.z[q] + T.nz[q] * d * s); C.push(col.r, col.g, col.b); }
      for (const j of [0, 1]) { const A = base + j, B = A + 1, D = A + 3, E = A + 4; s > 0 ? I.push(A, B, D, B, E, D) : I.push(A, D, B, B, D, E); }
    }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); q.computeVertexNormals();
    add(q, new THREE.MeshLambertMaterial({ vertexColors: true }), { receiveShadow: true });
  }

  // ── 壁・ガードレール
  const matVC = new THREE.MeshLambertMaterial({ vertexColors: true }), matVC2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const inst = (geo, mat, list, o = {}) => { if (!list.length) return; const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((q, i) => { m.setMatrixAt(i, q.m || q); if (q.c) m.setColorAt(i, q.c); }); Object.assign(m, o); m.computeBoundingSphere(); group.add(m); return m; };
  const chunked = (geo, mat, list, o) => { const b = new Map(); for (const q of list) { const m = q.m || q, k = Math.floor(m.elements[12] / 200) + ',' + Math.floor(m.elements[14] / 200); (b.get(k) || b.set(k, []).get(k)).push(q); } for (const l of b.values()) inst(geo, mat, l, o); };
  const at = (i, d, y = 0, ry = 0, s = 1) => mat4(T.x[i] + T.nx[i] * d, plane(i, d) + y, T.z[i] + T.nz[i] * d, T.psi[i] + ry, s);
  const wOf = (i, s) => (s > 0 ? T.wallR[i] : T.wallL[i]);
  const open = []; { let a = -1; for (let k = 0; k <= N; k++) { const i = k % N; if (!T.tunnel[i] && k < N) { if (a < 0) a = k; } else if (a >= 0) { open.push([a, k - a]); a = -1; } } }
  for (const s of [-1, 1]) for (const [i0, cnt] of open) {
    const rev = p => (s > 0 ? p : p.reverse());
    if (th.wall === 'guard') {
      const a = COL('#f4f5f2'), b = COL('#c9ccc8');
      add(ribbon(i0, cnt, i => { const w = (wOf(i, s) + 0.12); return rev([[(w + 0.03) * s, 0.38, b, 0], [(w - 0.05) * s, 0.45, a, 0], [(w + 0.02) * s, 0.54, b, 0], [(w - 0.05) * s, 0.63, a, 0], [(w + 0.03) * s, 0.72, a, 0]]); }), matVC2, { receiveShadow: true });
      const post = new Geo().cyl(0.055, 0.055, 0.85, 0, 0.36, 0, '#e8e9e6', 6).box(0.1, 0.1, 0.03, 0, 0.83, 0, '#ff8a1a').build(), L = [];
      for (let k = 0; k < cnt; k += 2) { const i = mod(i0 + k, N); L.push(at(i, (wOf(i, s) + 0.24) * s)); }
      chunked(post, matVC, L);
    } else if (th.wall === 'circuit') {
      const pal = ['#f5f5f3', '#f5f5f3', '#0b50b0', '#f5f5f3', '#f5f5f3', '#d8232a'].map(COL);
      add(ribbon(i0, cnt, i => { const w = wOf(i, s) + 0.1, c = pal[Math.floor(i / 5) % 6]; return rev([[w * s, 0, c, 0], [w * s, 0.86, c, 0], [(w + 0.25) * s, 0.86, c, 0], [(w + 0.25) * s, -0.4, c, 0]]); }), matVC2, { receiveShadow: true });
      const tyre = new THREE.CylinderGeometry(0.33, 0.33, 0.26, 9), stack = new Geo(); for (let y = 0; y < 3; y++) stack.add(tyre, mat4(0, 0.13 + y * 0.26, 0), y === 1 ? '#e9e9e6' : '#1c1d20');
      const L = []; for (const c of T.corners) if (c.dir === -s) for (let i = c.i0; i < c.i1; i++) { const q = mod(i, N); L.push(at(q, (wOf(q, s) - 0.25) * s), mat4(T.x[q] + T.nx[q] * (wOf(q, s) - 0.25) * s + T.tx[q] * 0.8, plane(q, W * s), T.z[q] + T.nz[q] * (wOf(q, s) - 0.25) * s + T.tz[q] * 0.8)); }
      chunked(stack.build(), matVC, L);
    } else if (th.wall === 'snow') {
      const a = COL('#f3f7ff'), b = COL('#cfd9ee');
      const hh = i => 0.75 + 0.75 * vnoise(i * 0.21, s * 5 + 9) + 0.35 * vnoise(i * 0.7, s * 3);
      add(ribbon(i0, cnt, i => { const w = wOf(i, s), h = hh(i), ii = T.k[i] * s > 0 ? Math.min(1, 0.05 / T.k[i] * s) : 1; return rev([[(w - 0.1) * s, -0.05, b, 0], [(w + 0.25) * s, h * 0.65, a, 0.2], [(w + 0.9) * s, h, a, 0.5], [(w + 2) * s, h * 0.86, a, 0.8], [(w + 3.6) * s, -0.5, b, 1]]); }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { receiveShadow: true });
      const pole = new Geo(); for (let k = 0; k < 6; k++) pole.cyl(0.05, 0.05, 0.62, 0, 0.3 + k * 0.62, 0, k % 2 ? '#f4f4f4' : '#d8232a', 6); pole.box(0.05, 0.05, 1.2, 0, 3.7, 0.55, '#e8e8e8');
      const ar = new THREE.Shape(); [[-0.24, 0.3], [0.24, 0.3], [0.24, -0.1], [0, -0.42], [-0.24, -0.1]].forEach((p, i) => ar[i ? 'lineTo' : 'moveTo'](...p)); pole.add(new THREE.ShapeGeometry(ar), mat4(0, 3.35, 1.1, Math.PI / 2), '#d8232a');
      const L = []; for (let k = 6; k < cnt; k += 13) { const i = mod(i0 + k, N); L.push(at(i, (wOf(i, s) + 0.6) * s, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2)); }
      chunked(pole.build(), matVC2, L, { castShadow: true });
    } else {
      const a = COL('#7d808b'), b = COL('#4b4e59'), pn = COL('#2c3446');
      add(ribbon(i0, cnt, i => { const w = wOf(i, s), L = light[i], c = q => q.clone().multiply(L); return rev([[(w - 0.18) * s, 0, c(b), 0], [(w + 0.02) * s, 0.35, c(a), 0], [(w + 0.12) * s, 1.0, c(a), 0], [(w + 0.4) * s, 1.0, c(a), 0], [(w + 0.4) * s, -1.7, b, 0], [T.hw * 0.4 * s, -2.5, pn, 0]]); }), matVC2, { receiveShadow: true });
      const L = [], pan = new Geo().box(0.06, 1.5, 3.92, 0, 1.75, 0, '#41506e').box(0.12, 1.6, 0.1, 0, 1.78, 1.96, '#767b8a').build();
      for (let k = 0; k < cnt; k += 2) { const i = mod(i0 + k, N); if (vnoise(i * 0.013, s * 7) > 0.5) L.push(at(i, (wOf(i, s) + 0.26) * s)); }
      chunked(pan, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }), L);
    }
  }

  // ── トンネル
  const names = { coast: '潮見トンネル', maple: '楓隧道', yuki: '白峰シェルター', wangan: '湾岸トンネル' };
  for (const [i0, cnt] of T.tunnelRanges) {
    const inW = W + 0.25, hC = 6.1, seg = 14, base = COL(night ? '#a7a49c' : '#b9b4a8'), strip = COL('#e9e4d6');
    add(ribbon(i0, cnt, i => { const L = light[i], o = []; for (let k = 0; k <= seg; k++) { const a = Math.PI * k / seg, x = Math.cos(a) * (inW + 0.05), y = Math.pow(Math.sin(a), 0.75) * hC; const c = (y < 2.4 && y > 0.3 ? strip : base).clone().multiply(L).multiplyScalar(0.95 + 0.3 * Math.sin(a)); o.push([x, y - 0.02, c, k / seg]); } return o; }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { castShadow: false });
    if (!night) add(ribbon(i0, cnt, i => [[-24, -3, gc[0], 0], [-24, 11.4, gc[0], 1], [-8, 12.6, gc[1], 3], [8, 12.6, gc[1], 5], [24, 11.4, gc[0], 7], [24, -3, gc[0], 8]].map(q => { const kk = T.k[i] * Math.sign(q[0]); if (kk > 0) q[0] = Math.sign(q[0]) * Math.min(Math.abs(q[0]), 0.9 / kk); return q; }).reverse()), new THREE.MeshLambertMaterial({ vertexColors: true, map: gmap, side: THREE.DoubleSide }), { castShadow: true });
    else add(ribbon(i0, cnt, () => [[-inW - 1, -2, COL('#3a3d49'), 0], [-inW - 1, 7, COL('#3a3d49'), 0], [inW + 1, 7, COL('#2a2c36'), 0], [inW + 1, -2, COL('#3a3d49'), 0]].reverse()), matVC2);
    const sh = new THREE.Shape(), pw = night ? inW + 1.2 : 40, ph = night ? 8 : 13; sh.moveTo(-pw, -4); sh.lineTo(pw, -4); sh.lineTo(pw, ph - (night ? 0 : 7)); sh.lineTo(pw * 0.45, ph); sh.lineTo(-pw * 0.45, ph); sh.lineTo(-pw, ph - (night ? 0 : 7)); sh.closePath();
    const ho = new THREE.Path(); ho.moveTo(inW, -0.3); for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20; ho.lineTo(Math.cos(a) * inW, Math.pow(Math.sin(a), 0.75) * hC); } ho.lineTo(-inW, -0.3); ho.closePath(); sh.holes.push(ho);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false });
    const ring = new THREE.Shape(); const ro = inW + 0.75; ring.moveTo(ro, 0); for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20; ring.lineTo(Math.cos(a) * ro, Math.pow(Math.sin(a), 0.75) * (hC + 0.75)); } ring.lineTo(-inW, 0); for (let k = 20; k >= 0; k--) { const a = Math.PI * k / 20; ring.lineTo(Math.cos(a) * inW, Math.pow(Math.sin(a), 0.75) * hC); }
    const rg = new THREE.ExtrudeGeometry(ring, { depth: 1.8, bevelEnabled: false });
    [[i0, 0], [mod(i0 + cnt, N), Math.PI]].forEach(([i, ry]) => {
      const g = new Geo(); g.add(pg, null, night ? '#565a68' : snow ? '#c6cbd8' : '#b0a996'); g.add(rg, mat4(0, 0, -0.5), night ? '#8a8d99' : '#d8d3c4');
      const m = add(g.build(), matVC, { receiveShadow: true, castShadow: !night }); m.applyMatrix4(mat4(T.x[i], T.y[i], T.z[i], T.psi[i] + ry + (ry ? 0 : 0))); // 入口は手前向き
      const nm = signBoard(names[def.theme] || 'トンネル', 5.2, 1.15, { bg: '#26463c', fg: '#fff', emis: night ? 0.9 : 0.25 }); nm.position.set(0, hC + 1.7, -0.12); nm.rotation.y = Math.PI; m.add(nm);
    });
    const L = []; for (let k = 1; k < cnt; k += 3) { const i = mod(i0 + k, N); for (const s of [-1, 1]) { L.push(at(i, s * inW * 0.66, hC * 0.78)); if (k % 6 === 1) glows.push({ p: [T.x[i] + T.nx[i] * s * inW * 0.62, T.y[i] + hC * 0.74, T.z[i] + T.nz[i] * s * inW * 0.62], c: COL('#ffa040'), s: 3.2, i: 0.5 }); if (night) refl.push({ p: [T.x[i] + T.nx[i] * s * inW * 0.62, T.y[i] - hC * 0.74, T.z[i] + T.nz[i] * s * inW * 0.62], c: COL('#ff9a3c'), s: 0.9, sy: 5, i: 0.5 }); } }
    inst(new THREE.BoxGeometry(0.35, 0.12, 1.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.4, 1.0) }), L);
  }

  // ── スタートゲート(道路情報板を兼ねる)
  {
    const g = new Geo(), hw = W + 0.8, i = 0, my = [-hw, hw].map(d => plane(i, d) - T.y[i]);
    for (const [k, s] of [[0, -1], [1, 1]]) { g.cyl(0.26, 0.3, 7.6, s * hw, 3.8 + my[k], 0, '#8d949c', 10); g.box(0.9, 0.7, 0.9, s * hw, 0.25 + my[k], 0, '#6b7078'); }
    for (const y of [6.5, 7.4]) for (const z of [-0.35, 0.35]) g.cyl(0.08, 0.08, hw * 2, 0, y, z, '#9aa1a8', 6, 0, Math.PI / 2);
    for (let k = 0; k < 14; k++) g.cyl(0.045, 0.045, 1.25, -hw + (k + 0.5) * hw / 7, 6.95, 0.35, '#9aa1a8', 5, 0, k % 2 ? 0.75 : -0.75);
    const m = add(g.build(), matVC, { castShadow: true }); m.applyMatrix4(mat4(T.x[0], T.y[0], T.z[0], T.psi[0]));
    const b1 = signBoard(def.name, Math.min(hw * 1.15, 8.6), 2.0, { bg: '#0b50b0', fg: '#fff', border: true, shield: def.no, emis: night ? 0.95 : 0.15 }); b1.position.set(0, 6.4, -0.55); b1.rotation.y = Math.PI; m.add(b1); const b2 = b1.clone(); b2.position.z = 0.55; b2.rotation.y = 0; m.add(b2);
    const chk = makeCanvas(256, 32), cg = chk.getContext('2d'); for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { cg.fillStyle = (x + y) % 2 ? '#17181a' : '#eeeeea'; cg.fillRect(x * 16, y * 16, 16, 16); }
    const line = new THREE.Mesh(new THREE.PlaneGeometry(T.hw * 2 - 0.6, 1.3), new THREE.MeshLambertMaterial({ map: canvasTex(chk), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); line.rotation.x = -Math.PI / 2; line.position.y = 0.03; const lw = new THREE.Group(); lw.add(line); lw.applyMatrix4(mat4(T.x[0], T.y[0], T.z[0], T.psi[0], 1, 1, 1, 0, Math.atan(T.bank[0]))); lw.traverse(o => (o.receiveShadow = true)); group.add(lw);
    // スタート枠
    const boxG = new Geo(); for (const [w, h, x, z] of [[2.3, 0.14, 0, 2.3], [0.14, 1.4, -1.1, 1.65], [0.14, 1.4, 1.1, 1.65]]) boxG.add(new THREE.PlaneGeometry(w, h), mat4(x, 0, z, 0, 1, 1, 1, -Math.PI / 2), '#f2f2ee');
    const L = []; for (let n = 0; n < 8; n++) { const q = mod(N - Math.round((7 + n * 7.5) / T.ds), N); L.push(at(q, (n % 2 ? 1 : -1) * Math.min(2.3, T.hw * 0.42), 0.022)); }
    inst(boxG.build(), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), L);
  }

  // ── コーナー標識
  const chev = chevronTexture(), chevL = [], diaL = { R: [], L: [] };
  for (const c of T.corners) {
    const s = -c.dir; // 外側
    if (c.sev >= 2) { const n = c.sev === 3 ? 8 : 5, st = c.apex - Math.floor(n / 2) * 5; for (let k = 0; k < n; k++) { const i = mod(st + k * 5, N); if (T.tunnel[i]) continue; chevL.push({ m: at(i, (wOf(i, s) + (snow ? 1.4 : night ? 0.35 : 0.7)) * s, snow ? 1.9 : night ? 1.7 : 1.25, Math.PI + s * -0.5), f: c.dir }); } }
    const w = mod(c.i0 - 34, N); if (!T.tunnel[w]) diaL[c.dir > 0 ? 'R' : 'L'].push({ i: w, sev: c.sev });
  }
  const eM = (map, e, o = {}) => new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: e, ...o });
  for (const f of [1, -1]) { const L = chevL.filter(q => q.f === f).map(q => q.m); if (L.length) { const g = new THREE.PlaneGeometry(1.5, 0.95); if (f < 0) { const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, 1 - u.getX(i)); } inst(g, eM(chev, night ? 0.9 : 0.3, { side: THREE.DoubleSide }), L, { castShadow: true }); } }
  for (const k of ['R', 'L']) for (const sev of [1, 2, 3]) {
    const L = diaL[k].filter(q => q.sev === sev); if (!L.length) continue;
    const t = canvasTex(cornerSignCanvas(k === 'R' ? 1 : -1, sev, 256), { repeat: false });
    inst(new THREE.PlaneGeometry(1.5, 1.5), eM(t, night ? 0.9 : 0.25, { transparent: true, alphaTest: 0.5 }), L.map(q => at(q.i, -(wOf(q.i, -1) + 1.5), 2.6, Math.PI)));
    inst(new Geo().cyl(0.05, 0.05, 2.9, 0, 1.2, 0.06, '#c9ccd0', 6).build(), matVC, L.map(q => at(q.i, -(wOf(q.i, -1) + 1.5), 0)));
  }

  // ── 植生
  const pts = (n, dmin, dmax, f) => { let t = 0; for (let k = 0; k < n && t < n * 6; t++) { const i = Math.floor(rng() * N), s = rng() < 0.5 ? -1 : 1, d = (W + dmin + Math.pow(rng(), 1.5) * (dmax - dmin)) * s, x = T.x[i] + T.nx[i] * d + rng() * 6, z = T.z[i] + T.nz[i] * d + rng() * 6, q = near(x, z); if (q.d < W + dmin * 0.8 || (T.tunnel[q.i] && q.d < 27)) continue; const y = height(x, z, q); if (shoreLUT && y < 3) continue; f(x, y, z, q); k++; } };
  const tree = (kind) => {
    const g = new Geo(), leaf = kind === 'conifer' ? 'needle' : kind;
    if (kind === 'conifer') {
      const tr = new Geo().cyl(0.12, 0.22, 1.6, 0, 0.7, 0, '#6b5442', 6).build(), L = [];
      for (let k = 0; k < 5; k++) { const r = 1.95 - k * 0.36, y = 1.6 + k * 1.28, c = new THREE.ConeGeometry(r, 2.5, 9, 1, true), a = c.attributes.uv; const cc = []; for (let i = 0; i < a.count; i++) { const top = a.getY(i) > 0.5; const sh = 0.55 + 0.1 * k, w = snow ? (top ? 1 : 0.5) : 0; const q = new THREE.Color(0.28 * sh, 0.46 * sh, 0.26 * sh).multiplyScalar(top ? 0.8 : 1.35).lerp(COL('#eef4ff'), w); cc.push(q.r, q.g, q.b); a.setX(i, a.getX(i) * 2 + k * 0.17); a.setY(i, top ? 0.98 : 0.02); } c.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); L.push([c, mat4(0, y + 0.3, 0, k * 0.7)]); }
      L.forEach(([c, m]) => g.add(c, m)); return { g: g.build(), tr, tex: leafTexture(leaf), dbl: true };
    }
    if (kind === 'palm') {
      const tr = new Geo(); for (let k = 0; k < 7; k++) tr.cyl(0.13 - k * 0.006, 0.17 - k * 0.008, 1.1, Math.pow(k / 7, 2) * 1.1, 0.5 + k, 0, k % 2 ? '#9a8262' : '#87704f', 7, 0, -0.05 * k);
      for (let k = 0; k < 13; k++) { const p = new THREE.PlaneGeometry(3.4, 1.35, 5, 1), a = p.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) + 1.7, zz = a.getY(i), y = 0.55 * x - 0.24 * x * x * (0.8 + (k % 3) * 0.22) - Math.abs(zz) * 0.25; a.setXYZ(i, x, y, zz); } p.computeVertexNormals(); g.add(p, mat4(0.82, 7.1, 0, k / 13 * TAU + (k % 2) * 0.2), k % 2 ? '#8cc455' : '#6fae48'); }
      return { g: g.build(), tr: tr.build(), tex: leafTexture('palm'), dbl: true };
    }
    const R2 = makeRng(kind.length + 40), wide = kind === 'petal' ? 1.18 : 1, tr = new Geo().cyl(0.13, 0.26, 2.6, 0, 1.2, 0, kind === 'petal' ? '#4a3a3a' : '#5c4938', 6);
    for (let k = 0; k < 3; k++) { const a = k * 2.1 + 0.4; tr.cyl(0.05, 0.12, 2.4, Math.cos(a) * 0.65, 2.9, Math.sin(a) * 0.65, '#4f3f36', 5, Math.sin(a) * 0.62, -Math.cos(a) * 0.62); }
    const cen = [[0, 4.1, 0, 1.75], [1.25, 3.5, 0.4, 1.25], [-1.1, 3.6, 0.7, 1.3], [0.1, 3.4, -1.25, 1.25], [-0.2, 5.0, 0.2, 1.15]];
    for (const [x, y, z, r] of cen) { const c = new THREE.IcosahedronGeometry(r * 0.72, r > 1.5 ? 1 : 0), cc = [], p = c.attributes.position, uv = c.attributes.uv; for (let i = 0; i < p.count; i++) { const v = (kind === 'petal' ? 0.72 : 0.5) + 0.22 * (p.getY(i) / r + 0.5); cc.push(v, v, v); uv.setXY(i, 0.015, 0.985); } c.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.add(c, mat4(x * wide, y, z * wide)); }
    const n0 = 42; for (let k = 0; k < n0; k++) {
      const [x, y, z, r] = cen[k % 5], yy = 1 - 1.85 * ((k + 0.5) / n0), a = k * 2.39996, q = Math.sqrt(Math.max(0, 1 - yy * yy)), nx = Math.cos(a) * q, nz = Math.sin(a) * q, s = r * (1.15 + R2() * 0.5);
      const p = new THREE.PlaneGeometry(s, s), m = new THREE.Matrix4().lookAt(new V3(nx, yy, nz), new V3(), new V3(R2() - 0.5, 1, R2() - 0.5)); m.setPosition((x + nx * r * 0.72) * wide, y + yy * r * 0.68, (z + nz * r * 0.72) * wide);
      const v = (kind === 'petal' ? 0.86 : 0.7) + 0.4 * (yy * 0.5 + 0.5) + R2() * 0.12; g.add(p, m, new THREE.Color(v, v, v));
      const b = g.n.length; for (let i = 1; i <= 4; i++) { const w = new V3(nx + x * 0.3, yy * 0.8 + 0.35 + (y - 4) * 0.3, nz + z * 0.3).normalize(); g.n[b - i * 3] = w.x; g.n[b - i * 3 + 1] = w.y; g.n[b - i * 3 + 2] = w.z; }
    }
    return { g: g.build(), tr: tr.build(), tex: leafTexture(leaf), dbl: true };
  };
  const plant = (kind, list, shadow = true) => {
    if (!list.length) return; const t = tree(kind), mat = new THREE.MeshLambertMaterial({ map: t.tex, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
    if (kind !== 'conifer') { mat.emissive = COL('#ffffff'); mat.emissiveMap = t.tex; mat.emissiveIntensity = 0; }
    // 逆光で葉が透ける表現+風
    mat.onBeforeCompile = s => { s.uniforms.uT = windT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n float ph_=instanceMatrix[3].x*.13+instanceMatrix[3].z*.17; transformed.x+=sin(uT*1.6+ph_+position.y*.6)*.05*max(0.,position.y-1.5); transformed.z+=cos(uT*1.25+ph_)*.04*max(0.,position.y-1.5);\n#endif`);
      s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'normal=normalize(vNormal);\n#include <lights_fragment_begin>').replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*${({ petal: 0.42, maple: 0.34, palm: 0.26, leaf: 0.2 }[kind] || 0.14).toFixed(2)};\n#include <opaque_fragment>`); };
    chunked(t.g, mat, list, { castShadow: shadow, receiveShadow: false }); chunked(t.tr, matVC, list.map(q => q.m || q), { castShadow: shadow });
  };
  const windT = { value: 0 }; upd.push((dt, t) => (windT.value = t));
  const D = Q.trees, vary = (hex, v = 0.12) => COL(hex).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * v);
  const roadside = (gap, off, f) => { for (const s of [-1, 1]) for (let i = 0; i < N; i += gap) { if (T.tunnel[i]) continue; const d = (W + off) * s + (rng() - 0.5) * 0.8, x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d, q = near(x, z); if (q.d < W + off - 1.6 || T.tunnel[q.i]) continue; f(i, x, Math.min(height(x, z, q) + 0.6, plane(i, d)) - 0.5, z, s); } };
  if (def.theme === 'coast') {
    const palm = [], green = []; roadside(11, 3.6, (i, x, y, z, s) => { if (i % 220 < 150) palm.push({ m: mat4(x, y, z, rng() * TAU, 0.85 + rng() * 0.35), c: vary('#ffffff', 0.1) }); });
    pts(620 * D, 9, 190, (x, y, z) => green.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1 + rng() * 1.3, 0.9 + rng() * 1.1), c: vary(['#5d8f36', '#7aa53f', '#4d7d38'][rng() * 3 | 0]) })); plant('palm', palm); plant('leaf', green);
  } else if (def.theme === 'sakura') {
    const p = [], g2 = []; roadside(7, 4.4, (i, x, y, z) => { if ((i > 110 && i < N - 90) || rng() < 0.4) p.push({ m: mat4(x, y, z, rng() * TAU, 1.15 + rng() * 0.45), c: vary(['#ffd3df', '#ffe3ea', '#fbbfd2'][rng() * 3 | 0], 0.06) }); });
    pts(420 * D, 14, 170, (x, y, z) => (rng() < 0.55 ? p.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 0.8), c: vary('#ffd3df', 0.06) }) : g2.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 1.2), c: vary('#7ea04a') }))); plant('petal', p); plant('leaf', g2);
  } else if (def.theme === 'maple') {
    const p = [], c = []; const pal = ['#e0451f', '#f07a22', '#f4a62a', '#c92f22', '#d98a2a', '#b9b23a'];
    roadside(8, 4.6, (i, x, y, z) => { if (rng() < 0.75) p.push({ m: mat4(x, y, z, rng() * TAU, 1.2 + rng() * 0.6), c: vary(pal[rng() * 5 | 0], 0.08) }); });
    pts(1250 * D, 7, 210, (x, y, z) => (rng() < 0.72 ? p.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1.2 + rng() * 1.1), c: vary(pal[rng() * 6 | 0], 0.1) }) : c.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1.2 + rng() * 0.8, 1.4 + rng() * 0.9), c: vary('#e8e2c0') }))); plant('maple', p); plant('conifer', c);
  } else if (snow) {
    const c = []; roadside(9, 6.2, (i, x, y, z) => { if (rng() < 0.6) c.push({ m: mat4(x, y, z, rng() * TAU, 1.2 + rng() * 0.6, 1.3 + rng() * 0.7), c: vary('#ffffff', 0.05) }); });
    pts(1300 * D, 9, 230, (x, y, z) => c.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1.2 + rng() * 0.9, 1.3 + rng() * 1.2), c: vary('#ffffff', 0.05) })); plant('conifer', c);
  }
  if (Q.grass && !night && !snow) {
    const g = new Geo(); for (const a of [0, 1.05, 2.1]) { const p = new THREE.PlaneGeometry(1.1, 0.62); p.translate(0, 0.28, 0); g.add(p, mat4(0, 0, 0, a), '#fff'); } for (let i = 0; i < g.n.length; i += 3) { g.n[i] = 0; g.n[i + 1] = 1; g.n[i + 2] = 0; }
    const L = [], pal = def.theme === 'maple' ? ['#b08a3c', '#c79a3e', '#8f8038'] : ['#6f9a3c', '#8db04c', '#a8b85a'];
    for (let k = 0; k < 2600 * Q.grass; k++) { const i = rng() * N | 0, s = rng() < 0.5 ? -1 : 1, d = (wOf(i, s) + 0.7 + rng() * 5.5) * s; if (T.tunnel[i] || (T.k[i] * s > 0 && Math.abs(d) > 0.85 / Math.abs(T.k[i]))) continue; const x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d; if (near(x, z, 1).d < wOf(i, s)) continue; L.push({ m: mat4(x, plane(i, d) - 0.12 - Math.max(0, Math.abs(d) - W - 1.6) * 0.16, z, rng() * TAU, 0.8 + rng() * 0.9), c: vary(pal[rng() * 3 | 0]) }); }
    const gm = new THREE.MeshLambertMaterial({ map: leafTexture('grass'), vertexColors: true, alphaTest: 0.4, side: THREE.DoubleSide }); gm.onBeforeCompile = q => (q.fragmentShader = q.fragmentShader.replace('#include <lights_fragment_begin>', 'normal=normalize(vNormal);\n#include <lights_fragment_begin>')); chunked(g.build(), gm, L, { receiveShadow: true });
  }

  worldExtras({ T, def, th, Q, N, W, rng, group, add, inst, chunked, at, wOf, near, height, plane, matVC, matVC2, glows, refl, upd, night, snow, shore: shoreLUT && shore, x0, x1, z0, z1, eM, ribbon });

  if (glows.length) group.add(new GlowField(glows, glowTex).mesh);
  if (refl.length) group.add(new GlowField(refl, glowTex, { reflect: true }).mesh);
  group.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
  return { group, th, update: (dt, t, cam) => { for (const f of upd) f(dt, t, cam); }, dispose: () => { disposeTree(group); glowTex.dispose(); } };
}

// ───────── 看板・標識のテクスチャ ─────────
const SIGN_FONT = '"M PLUS 1p","Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif';
function onigiri(g, x, y, s, no) { // 国道番号の「おにぎり」
  const p = (k) => { const a = s * k; g.beginPath(); g.moveTo(x - a * 0.62, y - a * 0.78); g.quadraticCurveTo(x, y - a * 1.02, x + a * 0.62, y - a * 0.78); g.quadraticCurveTo(x + a * 1.02, y - a * 0.62, x + a * 0.86, y - a * 0.2); g.quadraticCurveTo(x + a * 0.5, y + a * 0.62, x + a * 0.24, y + a * 0.9); g.quadraticCurveTo(x, y + a * 1.1, x - a * 0.24, y + a * 0.9); g.quadraticCurveTo(x - a * 0.5, y + a * 0.62, x - a * 0.86, y - a * 0.2); g.quadraticCurveTo(x - a * 1.02, y - a * 0.62, x - a * 0.62, y - a * 0.78); g.closePath(); };
  g.fillStyle = '#fff'; p(1); g.fill(); g.fillStyle = '#0b50b0'; p(0.88); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `800 ${s * 0.82}px Overpass,${SIGN_FONT}`; g.fillText(no, x, y + s * 0.04); g.font = `700 ${s * 0.24}px ${SIGN_FONT}`; g.fillText('国道', x, y - s * 0.52);
}
function signBoard(text, w, h, { bg = '#0b50b0', fg = '#fff', border = false, shield = null, emis = 0.2, sub = null } = {}) {
  const H = 160, WW = Math.round(H * w / h), c = makeCanvas(WW, H), g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, WW, H); if (border) { g.strokeStyle = fg; g.lineWidth = 6; g.beginPath(); g.roundRect(9, 9, WW - 18, H - 18, 14); g.stroke(); }
  const x0 = shield ? H * 1.02 : 0; if (shield) onigiri(g, H * 0.6, H * 0.5, H * 0.37, shield);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = sub ? H * 0.42 : H * 0.56; g.font = `800 ${fs}px ${SIGN_FONT}`; const mw = WW - x0 - 40, m = g.measureText(text).width; if (m > mw) fs *= mw / m; g.font = `800 ${fs}px ${SIGN_FONT}`; g.fillText(text, x0 + (WW - x0) / 2 - (shield ? 10 : 0), sub ? H * 0.38 : H * 0.53);
  if (sub) { g.font = `700 ${H * 0.2}px Overpass,${SIGN_FONT}`; g.fillText(sub, x0 + (WW - x0) / 2, H * 0.76); }
  const t = canvasTex(c, { repeat: false }), m0 = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: emis }));
  const b = new THREE.Mesh(m0.geometry, SIGN_BACK); b.rotation.y = Math.PI; b.position.z = -0.03; m0.add(b); return m0;
}
const SIGN_BACK = new THREE.MeshLambertMaterial({ color: '#8b9299' });
function chevronTexture() {
  const c = makeCanvas(192, 120), g = c.getContext('2d'); g.fillStyle = '#ffc400'; g.fillRect(0, 0, 192, 120); g.strokeStyle = '#17181a'; g.lineWidth = 7; g.strokeRect(4, 4, 184, 112);
  g.fillStyle = '#17181a'; for (const x of [34, 100]) { g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 28, 18); g.lineTo(x + 62, 60); g.lineTo(x + 28, 102); g.lineTo(x, 102); g.lineTo(x + 34, 60); g.closePath(); g.fill(); } return canvasTex(c, { repeat: false });
}
// 警戒標識(黄色ひし形)。HUDでも同じ絵を使う
function cornerSignPath(dir, sev) { return sev === 3 ? `M${50 - dir * 16} 76 V44 Q${50 - dir * 16} 27 50 27 Q${50 + dir * 16} 27 ${50 + dir * 16} 44 V56` : sev === 2 ? `M${50 - dir * 12} 76 V52 Q${50 - dir * 12} 38 ${50 + dir * 10} 38` : `M${50 - dir * 8} 77 V60 Q${50 - dir * 8} 46 ${50 + dir * 8} 33`; }
function cornerSignArrow(dir, sev) { const [x, y, a] = sev === 3 ? [50 + dir * 16, 66, 180] : sev === 2 ? [50 + dir * 21, 38, dir * 90] : [50 + dir * 14, 25, dir * 40]; return { x, y, a }; }
function cornerSignCanvas(dir, sev, S) {
  const c = makeCanvas(S, S), g = c.getContext('2d'), k = S / 100; g.scale(k, k); g.translate(50, 50); g.rotate(Math.PI / 4); g.fillStyle = '#ffc400'; g.beginPath(); g.roundRect(-34, -34, 68, 68, 7); g.fill(); g.strokeStyle = '#17181a'; g.lineWidth = 2.6; g.beginPath(); g.roundRect(-31, -31, 62, 62, 5); g.stroke(); g.setTransform(k, 0, 0, k, 0, 0);
  g.lineWidth = 9; g.stroke(new Path2D(cornerSignPath(dir, sev))); const a = cornerSignArrow(dir, sev); g.translate(a.x, a.y); g.rotate(a.a * Math.PI / 180); g.fillStyle = '#17181a'; g.beginPath(); g.moveTo(0, -11); g.lineTo(11, 6); g.lineTo(-11, 6); g.fill(); return c;
}
