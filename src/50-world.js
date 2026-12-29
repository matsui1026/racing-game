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
  const def = T.def, th = themeFor(def), rng = makeRng(def.seed * 7 + (T.reverse ? 1 : 0)), N = T.N, W = def.hw + def.runoff, F = T.free;
  const group = new THREE.Group(), upd = [], glows = [], refl = [], night = !!th.city, dark = !!th.night, wet = !!th.wet, snow = def.theme === 'yuki'; // night は高架の都市、dark は夜の光
  const glowTex = glowTexture();
  const add = (geo, mat, o = {}) => { const m = new THREE.Mesh(geo, mat); Object.assign(m, o); group.add(m); return m; };

  // 地形の高さ(自由ドライブでは、接地の計算と同じものを使う)
  const G2 = F ? F.G2 : makeTerrain(T), { near, height, plane, x0, x1, z0, z1, shore } = G2, shoreLUT = shore || def.theme === 'shima';

  // ── 地形
  const vol = th.lava && { mx: G2.mx, mz: G2.mz, R: 215 }, matGround = groundMaterial(th, snow, Q, vol), matGround2 = groundMaterial(th, snow, Q, vol); matGround2.side = THREE.DoubleSide;
  const gc = th.ground.map(COL), rock = COL(th.rock), sand = COL(dark ? '#6c6658' : '#d9c795'), tc = new THREE.Color();
  if (!night) {
    const gr = F ? F.grid : terrainGrid(G2, 330, Math.max(8.5, (Math.max(x1 - x0, z1 - z0) + 660) / 136)), { nx, nz, step, H } = gr, P = [], C = [], U = [], I = [], drop = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = j * (nx + 1) + i, x = gr.ox + i * step + (i === 0 ? -900 : i === nx ? 900 : 0), z = gr.oz + j * step + (j === 0 ? -900 : j === nz ? 900 : 0), h = H[k], n = gr.I[k];
      P.push(x, h, z); U.push(x / 7, z / 7); drop.push(n >= 0 && T.tunnel[n] && gr.D[k] < 21 ? 1 : 0);
      const sx = (H[j * (nx + 1) + Math.min(nx, i + 1)] - H[j * (nx + 1) + Math.max(0, i - 1)]) / (2 * step), sz = (H[Math.min(nz, j + 1) * (nx + 1) + i] - H[Math.max(0, j - 1) * (nx + 1) + i]) / (2 * step);
      const a = vnoise(x * 0.018, z * 0.018), b = vnoise(x * 0.06 + 9, z * 0.06);
      tc.copy(gc[0]).lerp(gc[1], a).lerp(gc[2], b * 0.55); tc.lerp(rock, sstep(0.5, 0.95, Math.hypot(sx, sz)) * (snow ? 0.75 : th.sand ? 0.35 : 0.9));
      if (shoreLUT) tc.lerp(sand, sstep(4.2, 1.6, h)); C.push(tc.r, tc.g, tc.b);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (!(drop[a] || drop[b] || drop[c])) I.push(a, c, b); if (!(drop[d] || drop[b] || drop[c])) I.push(b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    add(g, matGround, { receiveShadow: true });
  }

  // 帯状メッシュ:profile(i) → [[横位置, 高さ加算, 色, u]...]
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
    if (night) { const q = Math.cos((i % LAMP) / LAMP * TAU) * 0.5 + 0.5; return new THREE.Color(1.5, 1.22, 0.92).multiplyScalar(0.75 + 3.9 * q * q * q); }
    if (th.lamp) { const [r, g, b, lo, am, pr] = th.lamp, q = Math.cos((i % pr) / pr * TAU) * 0.5 + 0.5; return new THREE.Color(r, g, b).multiplyScalar(lo + am * q * q); }
    return white;
  });

  // ── 路面
  const vS = Math.round(T.len / 24) / T.len;
  const runs = []; { let a = 0; while (a < N && T.surf[a] === T.surf[mod(a - 1, N)]) a++; if (a >= N) runs.push([0, N, T.surf[0]]); else { let i = a; do { let c = 1; while (T.surf[(i + c) % N] === T.surf[i]) c++; runs.push([i, c, T.surf[i]]); i = (i + c) % N; } while (i !== a); } }
  const matR = {}; for (const [i0, c, k] of runs) add(ribbon(i0, c, i => [-1, -0.5, 0, 0.5, 1].map(u => [u * T.hw, 0, light[i], 0.5 + u * 0.5]), { uvScale: vS, close: c === N }), matR[k] = matR[k] || roadMaterial(th, def, Q, wet, snow, snow ? 'snow' : ['tar', 'gravel', 'sand'][k]), { receiveShadow: true, renderOrder: wet ? -5 : 0 });

  // ── 路肩
  const vg = COL(th.shoulder || (th.wall === 'circuit' ? '#75864e' : snow ? '#e9eef8' : '#8d8d86')), vg2 = gc[0].clone().lerp(gc[1], 0.5), pit = COL('#5a5c62');
  if (!night) for (const s of [-1, 1]) {
    const lim = (i, d) => G2.lim(i, s, d), outY = G2.outer[s];
    const near2 = th.wall === 'circuit' || th.wall === 'oval' ? pit : vg;
    const g = ribbon(0, N, i => {
      const w = s > 0 ? T.wallR[i] : T.wallL[i], L = light[i], tn = T.tunnel[i], c = (q) => q.clone().multiply(L), p = [[T.hw * s, -0.015, c(near2), 0], [lerp(T.hw, w, 0.35) * s, -0.02, c(near2), 0.3], [lerp(T.hw, w, 0.4) * s, -0.02, c(vg), 0.35], [w * s, -0.03, c(vg), 1], [lim(i, w + 1.6) * s, tn ? 0 : -0.1, tn ? c(vg) : vg2, 1.6], [lim(i, W + 11) * s, tn ? plane(i, W) - 0.2 : outY[i] - 0.5, G2.bridge && outY[i] < 3.6 ? sand : vg2, 3, 1]]; if (G2.bridge?.[i]) { p[4] = [(w + 0.7) * s, 0.02, pit, 1.6]; p[5] = [(w + 0.75) * s, -0.3, pit, 3]; }
      return s > 0 ? p : p.reverse();
    }, { close: true });
    add(g, matGround, { receiveShadow: true, renderOrder: wet ? -5 : 0 });
  }

  // ── 縁石
  if (th.wall === 'circuit') {
    const g = new Geo(), P = [], C = [], I = [], red = COL('#a92a2c'), wh = COL('#cfcfca');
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
  const berm = (i, s) => (th.wall === 'berm' ? 0.35 + 0.95 * vnoise(i * 0.11, s * 5 + 9) : 0.38 + 0.5 * vnoise(i * 0.17, s * 5 + 9)) + 0.18 * vnoise(i * 0.6, s * 3), wallTop = (i, s, d) => (F ? 0 : th.wall === 'bank' || th.wall === 'berm' ? berm(i, s) * sstep(0, 0.8, d) * sstep(4, 2, d) : th.wall === 'stone' ? 0.62 * sstep(2.6, 0.5, d) : 0);
  if (!F) for (const s of [-1, 1]) for (const [i0, cnt] of open) {
    const rev = p => (s > 0 ? p : p.reverse());
    if (th.wall === 'guard') {
      const a = COL('#e9eae6'), b = COL('#d3d5d1'), matRail = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.42, metalness: 0.25, envMapIntensity: 0.9 });
      add(ribbon(i0, cnt, i => { const w = (wOf(i, s) + 0.12); const o = []; for (let q = 0; q <= 12; q++) { const u = q / 12, y = 0.40 + u * 0.33, k = 0.5 - 0.5 * Math.cos(u * TAU * 2), sh = q === 0 || q === 12 ? 0.028 : 0; o.push([(w + 0.012 - 0.078 * Math.pow(k, 0.8) - (sh ? -0.004 : 0)) * s, y, k > 0.5 ? a : b, 0]); } return rev(o); }), matRail, { receiveShadow: true, castShadow: !!Q.shadow });
      const post = new Geo().cyl(0.057, 0.057, 0.95, 0, 0.32, 0, '#dcddd9', 12).cyl(0.06, 0.057, 0.02, 0, 0.80, 0, '#c4c6c2', 12).box(0.10, 0.20, 0.09, -0.06, 0.56, 0, '#c9cbc7').cyl(0.045, 0.045, 0.02, 0, 0.87, 0, '#ff8a1a', 14, Math.PI / 2).build(), L = [];
      for (let k = 0; k < cnt; k += 2) { const i = mod(i0 + k, N); L.push(at(i, (wOf(i, s) + 0.24) * s)); }
      chunked(post, matRail, L, { castShadow: !!Q.shadow });
    } else if (th.wall === 'circuit') {
      const pal = ['#f5f5f3', '#f5f5f3', '#0b50b0', '#f5f5f3', '#f5f5f3', '#d8232a'].map(COL);
      add(ribbon(i0, cnt, i => { const w = wOf(i, s) + 0.1, c = pal[Math.floor(i / 5) % 6]; return rev([[w * s, 0, c, 0], [w * s, 0.86, c, 0], [(w + 0.25) * s, 0.86, c, 0], [(w + 0.25) * s, -0.4, c, 0]]); }), matVC2, { receiveShadow: true });
      const tyre = new THREE.LatheGeometry([[0.17, 0.10], [0.17, -0.10], [0.23, -0.125], [0.30, -0.11], [0.33, -0.07], [0.33, 0.07], [0.30, 0.11], [0.23, 0.125], [0.17, 0.10]].map(p => new THREE.Vector2(...p)), 14), stack = new Geo(); for (let y = 0; y < 3; y++) stack.add(tyre, mat4(0, 0.13 + y * 0.26, 0), y === 1 ? '#e9e9e6' : '#1c1d20');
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
    } else if (th.wall === 'bank' || th.wall === 'berm') { // 土手・砂の盛り上がり
      const a = gc[0].clone().lerp(gc[1], 0.5), b = COL(th.shoulder);
      add(ribbon(i0, cnt, i => { const w = wOf(i, s), h = berm(i, s), L = light[i], c = q => q.clone().multiply(L); return rev([[(w - 0.12) * s, -0.06, c(b), 0], [(w + 0.28) * s, h * 0.7, c(b), 0.3], [(w + 0.95) * s, h, c(a), 0.6], [(w + 2.1) * s, h * 0.85, a, 1.1], [G2.lim(i, s, w + 4.2) * s, -0.7, a, 2]]); }), matGround2, { receiveShadow: true });
    } else if (th.wall === 'stone') { // 石積み
      const a = COL('#8e897e'), b = COL('#6f6b62'), t = COL('#a39e92'), gr = gc[0].clone().lerp(gc[1], 0.5);
      add(ribbon(i0, cnt, i => { const w = wOf(i, s), L = light[i], c = (q, k = 1) => q.clone().multiply(L).multiplyScalar(k * (0.86 + 0.28 * vnoise(i * 0.9, s * 4))); return rev([[(w - 0.02) * s, -0.05, c(b, 0.8), 0], [(w + 0.03) * s, 0.3, c(a), 0.1], [(w + 0.08) * s, 0.74, c(a), 0.3], [(w + 0.12) * s, 0.8, c(t), 0.35], [(w + 0.44) * s, 0.8, c(t), 0.45], [(w + 0.46) * s, 0.58, gr, 0.5], [(w + 2.6) * s, -0.45, gr, 1.4]]); }), matGround2, { receiveShadow: true, castShadow: !!Q.shadow });
    } else if (th.wall === 'oval') { // 白いコンクリート壁と金網
      let cv = 0; for (let i = 0; i < N; i += 7) cv += T.k[i]; const out = cv > 0 ? -1 : 1, pal = ['#f4f4f1', '#f4f4f1', '#f4f4f1', '#0b50b0', '#f4f4f1', '#f4f4f1', '#f4f4f1', '#d7261b', '#f4f4f1', '#f4f4f1', '#f4f4f1', '#ffc400'].map(COL), wh = COL('#dfdfda');
      add(ribbon(i0, cnt, i => { const w = wOf(i, s) + 0.08, c = pal[Math.floor(i / 6) % 12]; return rev([[w * s, -0.05, wh, 0], [w * s, 0.3, wh, 0], [w * s, 0.31, c, 0], [w * s, 0.92, c, 0], [w * s, 0.93, wh, 0], [w * s, 1.12, wh, 0], [(w + 0.34) * s, 1.12, wh, 0], [(w + 0.34) * s, -0.8, wh, 0]]); }), matVC2, { receiveShadow: true, castShadow: !!Q.shadow });
      if (s === out) { const c = makeCanvas(64, 64), g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 3.4; for (const o of [-64, 0, 64]) { g.beginPath(); g.moveTo(o, 0); g.lineTo(o + 64, 64); g.moveTo(o + 64, 0); g.lineTo(o, 64); g.stroke(); } const t = canvasTex(c, { aniso: Q.aniso }), m = new THREE.MeshBasicMaterial({ map: t, color: '#8f96a4', transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide, vertexColors: true });
        add(ribbon(i0, cnt, i => { const w = wOf(i, s) + 0.24; return rev([[w * s, 1.1, white, 0], [w * s, 3.9, white, 7], [(w - 0.9) * s, 4.8, white, 9.6]]); }, { uvScale: 2.5 }), m, { renderOrder: 3 }); const L = []; for (let k = 0; k < cnt; k += 3) { const i = mod(i0 + k, N); L.push(at(i, (wOf(i, s) + 0.32) * s, 0, s > 0 ? 0 : Math.PI)); } chunked(new Geo().cyl(0.06, 0.07, 3.6, 0, 2.3, 0, '#b9bec8', 7).box(0.98, 0.07, 0.07, 0.42, 4.42, 0, '#b9bec8', 0, 0, -0.75).build(), matVC, L); }
    } else if (WALLX[th.wall]) WALLX[th.wall]({ T, W, Q, add, ribbon, wOf, light, plane, matVC2, glows, refl, s, i0, cnt, rev });
    else {
      const a = COL('#7d808b'), b = COL('#4b4e59'), pn = COL('#2c3446');
      add(ribbon(i0, cnt, i => { const w = wOf(i, s), L = light[i], c = q => q.clone().multiply(L); return rev([[(w - 0.18) * s, 0, c(b), 0], [(w + 0.02) * s, 0.35, c(a), 0], [(w + 0.12) * s, 1.0, c(a), 0], [(w + 0.4) * s, 1.0, c(a), 0], [(w + 0.4) * s, -1.7, b, 0], [T.hw * 0.4 * s, -2.5, pn, 0]]); }), matVC2, { receiveShadow: true });
      const L = [], pan = new Geo().box(0.06, 1.5, 3.92, 0, 1.75, 0, '#41506e').box(0.12, 1.6, 0.1, 0, 1.78, 1.96, '#767b8a').build();
      for (let k = 0; k < cnt; k += 2) { const i = mod(i0 + k, N); if (vnoise(i * 0.013, s * 7) > 0.5) L.push(at(i, (wOf(i, s) + 0.26) * s)); }
      chunked(pan, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.8 }), L);
    }
  }

  // ── トンネル
  const names = { coast: '潮見トンネル', maple: '楓隧道', yuki: '白峰シェルター', wangan: '湾岸トンネル', kazan: '火ノ岳トンネル', take: '翠竹隧道', keikoku: '赤岩トンネル' };
  for (const [i0, cnt] of T.tunnelRanges) {
    const inW = W + 0.25, hC = 6.1, seg = 14, base = COL(night ? '#a7a49c' : '#b9b4a8'), strip = COL('#e9e4d6');
    add(ribbon(i0, cnt, i => { const L = light[i], o = []; for (let k = 0; k <= seg; k++) { const a = Math.PI * k / seg, x = Math.cos(a) * (inW + 0.05), y = Math.pow(Math.sin(a), 0.75) * hC; const c = (y < 2.4 && y > 0.3 ? strip : base).clone().multiply(L).multiplyScalar(0.95 + 0.3 * Math.sin(a)); o.push([x, y - 0.02, c, k / seg]); } return o; }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), { castShadow: false });
    if (!night) add(ribbon(i0, cnt, i => [[-24, -3, gc[0], 0], [-24, 11.4, gc[0], 1], [-8, 12.6, gc[1], 3], [8, 12.6, gc[1], 5], [24, 11.4, gc[0], 7], [24, -3, gc[0], 8]].map(q => { const kk = T.k[i] * Math.sign(q[0]); if (kk > 0) q[0] = Math.sign(q[0]) * Math.min(Math.abs(q[0]), 0.9 / kk); return q; }).reverse()), matGround2, { castShadow: true });
    else add(ribbon(i0, cnt, () => [[-inW - 1, -2, COL('#3a3d49'), 0], [-inW - 1, 7, COL('#3a3d49'), 0], [inW + 1, 7, COL('#2a2c36'), 0], [inW + 1, -2, COL('#3a3d49'), 0]].reverse()), matVC2);
    const sh = new THREE.Shape(), pw = night ? inW + 1.2 : 40, ph = night ? 8 : 13; sh.moveTo(-pw, -4); sh.lineTo(pw, -4); sh.lineTo(pw, ph - (night ? 0 : 7)); sh.lineTo(pw * 0.45, ph); sh.lineTo(-pw * 0.45, ph); sh.lineTo(-pw, ph - (night ? 0 : 7)); sh.closePath();
    const ho = new THREE.Path(); ho.moveTo(inW, -0.3); for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20; ho.lineTo(Math.cos(a) * inW, Math.pow(Math.sin(a), 0.75) * hC); } ho.lineTo(-inW, -0.3); ho.closePath(); sh.holes.push(ho);
    const pg = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: false });
    const ring = new THREE.Shape(); const ro = inW + 0.75; ring.moveTo(ro, 0); for (let k = 0; k <= 20; k++) { const a = Math.PI * k / 20; ring.lineTo(Math.cos(a) * ro, Math.pow(Math.sin(a), 0.75) * (hC + 0.75)); } ring.lineTo(-inW, 0); for (let k = 20; k >= 0; k--) { const a = Math.PI * k / 20; ring.lineTo(Math.cos(a) * inW, Math.pow(Math.sin(a), 0.75) * hC); }
    const rg = new THREE.ExtrudeGeometry(ring, { depth: 1.8, bevelEnabled: false });
    [[i0, 0], [mod(i0 + cnt, N), Math.PI]].forEach(([i, ry]) => {
      const g = new Geo(); g.add(pg, null, night ? '#565a68' : snow ? '#c6cbd8' : '#b0a996'); g.add(rg, mat4(0, 0, -0.5), night ? '#8a8d99' : '#d8d3c4');
      const m = add(g.build(), matVC, { receiveShadow: true, castShadow: !night }); m.applyMatrix4(mat4(T.x[i], T.y[i], T.z[i], T.psi[i] + ry + (ry ? 0 : 0))); // 入口は手前向き
      const nm = signBoard(names[def.theme] || 'トンネル', 5.2, 1.15, { bg: '#26463c', fg: '#fff', emis: dark ? 0.9 : 0.25 }); nm.position.set(0, hC + 1.7, -0.12); nm.rotation.y = Math.PI; m.add(nm);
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
    const b1 = signBoard(def.name, Math.min(hw * 1.15, 8.6), 2.0, { bg: '#0b50b0', fg: '#fff', border: true, shield: def.no, emis: dark ? 0.95 : 0.15 }); b1.position.set(0, 6.4, -0.55); b1.rotation.y = Math.PI; m.add(b1); const b2 = b1.clone(); b2.position.z = 0.55; b2.rotation.y = 0; m.add(b2);
    const chk = makeCanvas(256, 32), cg = chk.getContext('2d'); for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { cg.fillStyle = (x + y) % 2 ? '#17181a' : '#eeeeea'; cg.fillRect(x * 16, y * 16, 16, 16); }
    const line = new THREE.Mesh(new THREE.PlaneGeometry(T.hw * 2 - 0.6, 1.3), new THREE.MeshLambertMaterial({ map: canvasTex(chk), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); line.rotation.x = -Math.PI / 2; line.position.y = 0.03; const lw = new THREE.Group(); lw.add(line); lw.applyMatrix4(mat4(T.x[0], T.y[0], T.z[0], T.psi[0], 1, 1, 1, 0, Math.atan(T.bank[0]))); lw.traverse(o => (o.receiveShadow = true)); group.add(lw);
    // スタート枠
    if (T.surf[0] === 0) { const boxG = new Geo(); for (const [w, h, x, z] of [[2.3, 0.14, 0, 2.3], [0.14, 1.4, -1.1, 1.65], [0.14, 1.4, 1.1, 1.65]]) boxG.add(new THREE.PlaneGeometry(w, h), mat4(x, 0, z, 0, 1, 1, 1, -Math.PI / 2), '#f2f2ee');
    const L = []; for (let n = 0; n < 8; n++) { const q = mod(N - Math.round((7 + n * 7.5) / T.ds), N); L.push(at(q, (n % 2 ? 1 : -1) * Math.min(2.3, T.hw * 0.42), 0.022)); }
    inst(boxG.build(), new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), L); }
  }

  // ── コーナー標識
  const chev = chevronTexture(), chevL = [], diaL = { R: [], L: [] };
  for (const c of T.corners) {
    const s = -c.dir; // 外側
    if (c.sev >= 2) { const n = c.sev === 3 ? 8 : 5, st = c.apex - Math.floor(n / 2) * 5; for (let k = 0; k < n; k++) { const i = mod(st + k * 5, N); if (T.tunnel[i]) continue; chevL.push({ m: at(i, (wOf(i, s) + (snow ? 1.4 : night ? 0.35 : 0.7)) * s, snow ? 1.9 : night ? 1.7 : 1.25, Math.PI + s * -0.5), f: c.dir }); } }
    const w = mod(c.i0 - 34, N); if (!T.tunnel[w]) diaL[c.dir > 0 ? 'R' : 'L'].push({ i: w, sev: c.sev });
  }
  const eM = (map, e, o = {}) => new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: e, ...o });
  for (const f of [1, -1]) { const L = chevL.filter(q => q.f === f).map(q => q.m); if (L.length) { const g = new THREE.PlaneGeometry(1.5, 0.95); if (f < 0) { const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, 1 - u.getX(i)); } inst(g, eM(chev, dark ? 0.9 : 0.3, { side: THREE.DoubleSide }), L, { castShadow: true }); } }
  for (const k of ['R', 'L']) for (const sev of [1, 2, 3]) {
    const L = diaL[k].filter(q => q.sev === sev); if (!L.length) continue;
    const t = canvasTex(cornerSignCanvas(k === 'R' ? 1 : -1, sev, 256), { repeat: false });
    inst(new THREE.PlaneGeometry(1.5, 1.5), eM(t, dark ? 0.9 : 0.25, { transparent: true, alphaTest: 0.5 }), L.map(q => at(q.i, -(wOf(q.i, -1) + 1.5), 2.6, Math.PI)));
    inst(new Geo().cyl(0.05, 0.05, 2.9, 0, 1.2, 0.06, '#c9ccd0', 6).build(), matVC, L.map(q => at(q.i, -(wOf(q.i, -1) + 1.5), 0)));
  }

  // ── 植生
  const steep = (x, z, y) => Math.abs(height(x + 4, z) - y) > 1.7 || Math.abs(height(x, z + 4) - y) > 1.7 || Math.abs(height(x - 4, z) - y) > 1.7;
  const pts = (n, dmin, dmax, f, bias = 1.5) => { let t = 0; for (let k = 0; k < n && t < n * 6; t++) { const i = Math.floor(rng() * N), s = rng() < 0.5 ? -1 : 1, d = (W + dmin + Math.pow(rng(), bias) * (dmax - dmin)) * s, x = T.x[i] + T.nx[i] * d + rng() * 6, z = T.z[i] + T.nz[i] * d + rng() * 6, q = near(x, z, 9); if (q.d < W + dmin * 0.8 || (T.tunnel[q.i] && q.d < 27)) continue; const y = height(x, z, q); if ((shoreLUT && y < 3) || (th.strata && steep(x, z, y))) continue; f(x, y, z, q); k++; } };
  const windT = { value: 0 }, forests = []; upd.push((dt, t, p) => { windT.value = t; for (const f of forests) f.update(p); });
  const plant = (kind, list) => { if (F) list = list.filter((q, i) => { const e = (q.m || q).elements, x = e[12], z = e[14]; if (!F.clear(x, z, kind === 'bush' ? 0.5 : 1.4) || inPad(x, z)) return false; if (kind === 'bush') return true; if (hash2(i, 77) < 0.34) return false; F.solid(x, z, 0.2 + 0.13 * Math.hypot(e[0], e[1], e[2]), e[13], 5); return true; }); else if (pads.length) list = list.filter(q => { const e = (q.m || q).elements; return !inPad(e[12], e[14]); }); if (!list.length) return; const f = new Forest(kind, list, th, Q, windT); forests.push(f); group.add(f.group); };
  const bushes = (n, dmax, pal) => { const L = []; pts(n * D, 1.2, dmax, (x, y, z) => { const k = 0.6 + rng() * 1.1; L.push({ m: mat4(x, y - 0.12, z, rng() * TAU, k * (1 + rng() * 0.6), k * (0.7 + rng() * 0.6), k * (1 + rng() * 0.6)), c: vary(pal[rng() * pal.length | 0]) }); }); plant('bush', L); };
  const D = Q.trees, vary = (hex, v = 0.12) => COL(hex).offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * v);
  const roadside = (gap, off, f) => { for (const s of [-1, 1]) for (let i = 0; i < N; i += gap) { if (T.tunnel[i]) continue; const d = (W + off) * s + (rng() - 0.5) * 0.8, x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d, q = near(x, z); if (q.d < W + off - 1.6 || T.tunnel[q.i]) continue; f(i, x, Math.min(height(x, z, q) + 0.6, plane(i, d)) - 0.5, z, s); } };
  const pads = [], inPad = (x, z) => pads.some(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 < p[2]); // 建物や田の場所には木を植えない
  const ctx = { T, def, th, Q, N, W, F, G2, rng, group, add, inst, chunked, at, wOf, near, height, plane, matVC, matVC2, matGround, matGround2, glows, refl, upd, night, dark, snow, shore, x0, x1, z0, z1, eM, ribbon, steep, pads, inPad, plant, bushes: null, pts, vary, D, wallTop, light, ppl: [] }; sceneGround(ctx);
  if (def.theme === 'coast') {
    const palm = [], green = []; roadside(11, 3.6, (i, x, y, z, s) => { if (i % 220 < 150) palm.push({ m: mat4(x, y, z, rng() * TAU, 0.85 + rng() * 0.35), c: vary('#93a866', 0.1) }); });
    pts(1700 * D, 8, 240, (x, y, z) => green.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1 + rng() * 1.3, 0.9 + rng() * 1.1), c: vary(['#76904e', '#8fa05a', '#66804c'][rng() * 3 | 0]) })); plant('palm', palm); plant('leaf', green); bushes(900, 60, ['#76884c', '#8b9958', '#677a48', '#9c9f62']);
  } else if (def.theme === 'sakura') {
    const p = [], g2 = []; roadside(7, 4.4, (i, x, y, z) => { if ((i > 110 && i < N - 90) || rng() < 0.4) p.push({ m: mat4(x, y, z, rng() * TAU, 1.15 + rng() * 0.45), c: vary(['#ffd3df', '#ffe3ea', '#fbbfd2'][rng() * 3 | 0], 0.06) }); });
    pts(900 * D, 14, 210, (x, y, z) => (rng() < 0.55 ? p.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 0.8), c: vary('#ffd3df', 0.06) }) : g2.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 1.2), c: vary('#8a9f5a') }))); plant('petal', p); plant('leaf', g2); bushes(500, 60, ['#80945a', '#93a062', '#72864e']);
  } else if (def.theme === 'maple') {
    const p = [], c = []; const pal = ['#c4552c', '#d17c34', '#d9a044', '#a8402c', '#b98a3c', '#97964a'];
    roadside(8, 4.6, (i, x, y, z) => { if (rng() < 0.75) p.push({ m: mat4(x, y, z, rng() * TAU, 1.2 + rng() * 0.6), c: vary(pal[rng() * 5 | 0], 0.08) }); });
    pts(3000 * D, 7, 260, (x, y, z) => (rng() < 0.72 ? p.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1.2 + rng() * 1.1), c: vary(pal[rng() * 6 | 0], 0.1) }) : c.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1.2 + rng() * 0.8, 1.4 + rng() * 0.9), c: vary('#8fa05c') })), 1.05); plant('maple', p); plant('conifer', c); bushes(2600, 120, ['#a8752c', '#8f7a34', '#b4542a', '#6f7a38', '#c08a3a']);
  } else if (def.theme === 'take') {
    const b = [], g2 = []; roadside(3, 2.0, (i, x, y, z, s) => { if (T.k[i] * s < 0.03 && rng() < 0.86) b.push({ m: mat4(x + T.nx[i] * s * 1.3, y, z + T.nz[i] * s * 1.3, rng() * TAU, 0.95 + rng() * 0.45, 1 + rng() * 0.55), c: vary(['#9cb452', '#8aa648', '#b4bc5c'][rng() * 3 | 0]) }); });
    pts(3400 * D, 3.5, 150, (x, y, z) => { const v = vnoise(x * 0.02, z * 0.02) > 0.34; (v ? b : g2).push({ m: mat4(x, y - 0.3, z, rng() * TAU, v ? 1 + rng() * 0.5 : 1.1 + rng(), v ? 1.05 + rng() * 0.6 : 1.1 + rng()), c: vary(v ? ['#9cb452', '#8aa648'][rng() * 2 | 0] : ['#c4683c', '#7f9a4c', '#c88a3c'][rng() * 3 | 0]) }); }, 1.15); plant('bamboo', b); plant('leaf', g2); bushes(1200, 50, ['#5f7f38', '#7a9444', '#4f7034']);
  } else if (def.theme === 'shima') {
    const p = [], g2 = []; pts(1500 * D, 3, 330, (x, y, z) => (y < 7 || rng() < 0.4 ? p : g2).push({ m: mat4(x, y - 0.2, z, rng() * TAU, 0.85 + rng() * 0.5), c: vary(['#8fb05c', '#a4b868', '#7a9c4c'][rng() * 3 | 0]) }), 0.8); roadside(9, 3.2, (i, x, y, z) => { if (!G2.bridge[i] && y > 2.4 && rng() < 0.5) p.push({ m: mat4(x, y, z, rng() * TAU, 0.85 + rng() * 0.35), c: vary('#93b060', 0.1) }); }); plant('palm', p); plant('leaf', g2); bushes(700, 200, ['#6f9a48', '#88ac58', '#d86a8a']);
  } else if (def.theme === 'kuko') {
    const g2 = []; pts(150 * D, 90, 330, (x, y, z) => { if (x > x0 + 40) g2.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1 + rng() * 0.9), c: vary(['#7f9450', '#8f9e58'][rng() * 2 | 0]) }); }, 0.7); plant('leaf', g2); bushes(160, 60, ['#80945a', '#93a062']);
  } else if (def.theme === 'koen') {
    const g2 = []; roadside(9, 4.6, (i, x, y, z) => { if (rng() < 0.4) g2.push({ m: mat4(x, y, z, rng() * TAU, 0.9 + rng() * 0.4), c: vary(['#8f7ab8', '#6f86b0', '#7a9a6a'][rng() * 3 | 0]) }); }); pts(900 * D, 16, 260, (x, y, z) => g2.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 1.1), c: vary(['#6f7ea8', '#7a9070'][rng() * 2 | 0]) })); plant('leaf', g2); bushes(500, 40, ['#5f7a6a', '#7a6a98', '#8a5a88']);
  } else if (def.theme === 'keikoku') bushes(700, 60, ['#8a8a4c', '#a08a4a', '#7a7a44', '#b0904c']);
  else if (snow) {
    const c = []; roadside(9, 6.2, (i, x, y, z) => { if (rng() < 0.6) c.push({ m: mat4(x, y, z, rng() * TAU, 1.2 + rng() * 0.6, 1.3 + rng() * 0.7), c: vary('#ffffff', 0.05) }); });
    pts(2300 * D, 9, 260, (x, y, z) => c.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1.2 + rng() * 0.9, 1.3 + rng() * 1.2), c: vary('#ffffff', 0.05) })); plant('snowfir', c);
  } else if (def.theme === 'mori') {
    const c = [], g2 = []; roadside(7, 4.8, (i, x, y, z) => { if (rng() < 0.72) c.push({ m: mat4(x, y, z, rng() * TAU, 1.25 + rng() * 0.6, 1.7 + rng() * 0.9), c: vary(['#8a9c5a', '#7c9052', '#96a464'][rng() * 3 | 0]) }); });
    pts(2900 * D, 7, 220, (x, y, z) => (rng() < 0.8 ? c.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1.3 + rng() * 0.9, 1.7 + rng() * 1.3), c: vary(['#8a9c5a', '#7c9052'][rng() * 2 | 0]) }) : g2.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 1.1), c: vary(['#7f9450', '#93a45c', '#a8a452'][rng() * 3 | 0]) })), 1.05); plant('conifer', c); plant('leaf', g2); bushes(1700, 70, ['#6f8244', '#83904e', '#5f7440', '#8d8a4c']);
  } else if (def.theme === 'tanada') {
    const g2 = [], c = []; pts(1500 * D, 12, 260, (x, y, z, q) => { if (q.d < 90 && rng() < 0.8) return; (rng() < 0.7 ? g2 : c).push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 1.2), c: vary(['#7f9a4c', '#8fa858', '#6f8c46'][rng() * 3 | 0]) }); }); plant('leaf', g2); plant('conifer', c); bushes(900, 60, ['#7a9448', '#90a656', '#68843e']);
  } else if (def.theme === 'sakyu') bushes(150, 120, ['#a89c62', '#8f8a52', '#b8a870']);
  else if (def.theme === 'kazan') { const c = []; pts(260 * D, 26, 260, (x, y, z) => { if (Math.hypot(x - G2.mx, z - G2.mz) > 330) c.push({ m: mat4(x, y - 0.4, z, rng() * TAU, 1 + rng() * 0.6, 1.1 + rng() * 0.8), c: vary('#5c6644') }); }); plant('conifer', c); bushes(420, 90, ['#6a6440', '#5a5a3c', '#7a6442']); }
  else if (def.theme === 'oval') { const g2 = []; pts(800 * D, 46, 260, (x, y, z) => g2.push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 1.2), c: vary(['#7f9450', '#8f9e58'][rng() * 2 | 0]) }), 1.1); plant('leaf', g2); }
  else if (def.theme === 'minato') { const g2 = [], c = []; pts(1300 * D, 26, 260, (x, y, z) => (rng() < 0.6 ? g2 : c).push({ m: mat4(x, y - 0.3, z, rng() * TAU, 1.1 + rng() * 1.2), c: vary('#7f9450') }), 1.1); plant('leaf', g2); plant('conifer', c); bushes(260, 40, ['#6f8244', '#83904e']); }
  if (Q.grass && !night && !snow && !th.sand && !th.lava && !th.strata) {
    const pal = def.theme === 'maple' ? ['#a8823a', '#b98f3e', '#8c7c38', '#9c6a30'] : def.theme === 'tanada' || def.theme === 'take' || def.theme === 'shima' ? ['#7a9a42', '#8fac50', '#a4b45c', '#6b8a3c'] : ['#78884a', '#8d9854', '#a6a468', '#6b7c46'];
    const ring = new GrassRing(T, Q, pal, (i, s, h) => { if (T.tunnel[i] || G2.bridge?.[i]) return null; const w = wOf(i, s), inn = th.wall === 'guard' && !F && h(7) < 0.3, d = (inn ? w - 0.05 - h(1) * 0.35 : w + (WALLX[th.wall] ? 0.95 : 0.45) + Math.pow(h(1), 1.4) * 7) * s; if (T.k[i] * s > 0 && Math.abs(d) > 0.85 / Math.abs(T.k[i])) return null; const e = (h(2) - 0.5) * T.ds, x = T.x[i] + T.nx[i] * d + T.tx[i] * e, z = T.z[i] + T.nz[i] * d + T.tz[i] * e; if (!inn && near(x, z, 1).d < w) return null; const k = inn ? 0.45 + h(3) * 0.35 : 0.75 + h(3) * 0.95; return mat4(x, (F ? F.base(x, z, i) - 0.04 : plane(i, d) - 0.09 - Math.max(0, Math.abs(d) - W - 1.6) * 0.16 + wallTop(i, s, Math.abs(d) - w)), z, h(4) * TAU, k, k * (0.75 + h(8) * 0.6), k); }, windT);
    group.add(ring.mesh); upd.push((dt, t, p, i, dir) => { if (i == null) i = near(p.x, p.z).i; if (i >= 0) ring.update(i, dir ?? 1); });
  }

  worldExtras(ctx);

  if (glows.length) group.add(new GlowField(glows, glowTex).mesh);
  if (refl.length) group.add(new GlowField(refl, glowTex, { reflect: true }).mesh);
  group.traverse(o => { if (o.isMesh) { o.matrixAutoUpdate = false; o.updateMatrix(); } });
  return { group, th, update: (dt, t, cam, i, dir) => { for (const f of upd) f(dt, t, cam, i, dir); }, jets: ctx.jets, dispose: () => { ctx.keep?.dispose(); for (const t of ctx.junk || []) t.dispose(); for (const f of forests) f.dispose(); disposeTree(group); glowTex.dispose(); } };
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
