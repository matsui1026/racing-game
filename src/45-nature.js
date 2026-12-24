// ───────── 自然物と路面の質感:細部テクスチャ、樹木、草 ─────────
const GFX = { r: null };

// 高さ場(周期的)→ RGBA。R=明るさ、G=粗さ・色むら、BA=法線xy
function detailTex(S, draw, aniso, nScale = 1) {
  const H = new Float32Array(S * S), A = new Float32Array(S * S), G = new Float32Array(S * S); draw(H, A, G, S);
  const o = new Uint8Array(S * S * 4), at = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, dx = (at(x + 1, y) - at(x - 1, y)) * nScale, dy = (at(x, y + 1) - at(x, y - 1)) * nScale, l = 1 / Math.hypot(dx, dy, 1); o[i * 4] = clamp(A[i], 0, 1) * 255; o[i * 4 + 1] = clamp(G[i], 0, 1) * 255; o[i * 4 + 2] = 127.5 - dx * l * 127; o[i * 4 + 3] = 127.5 - dy * l * 127; }
  const t = new THREE.DataTexture(o, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
function tileNoise(S, cells, seed) { const g = new Float32Array(cells * cells), r = makeRng(seed); for (let i = 0; i < g.length; i++) g[i] = r(); return (x, y) => { const u = x / S * cells, v = y / S * cells, i = Math.floor(u), j = Math.floor(v); let a = u - i, b = v - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (m, n) => g[(n % cells) * cells + (m % cells)]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); }; }
const stamp = (S, x, y, r, f) => { const R = Math.ceil(r); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j) / r; if (d < 1) f((((y | 0) + j + S * 4) % S) * S + (((x | 0) + i + S * 4) % S), d); } };
function asphaltDetail(aniso) { // 骨材(砕石)とアスファルト目地
  return detailTex(512, (H, A, G, S) => {
    const R = makeRng(21), n1 = tileNoise(S, 7, 3), n2 = tileNoise(S, 23, 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, n = n1(x, y) * 0.6 + n2(x, y) * 0.4; A[i] = 0.36 + n * 0.14 + (R() - 0.5) * 0.06; G[i] = 0.75 + n * 0.2; }
    for (let k = 0; k < 15000; k++) { const r = 1.6 + Math.pow(R(), 2) * 3.6, c = 0.36 + Math.pow(R(), 1.6) * 0.46, h = 0.4 + R() * 0.6; stamp(S, R() * S, R() * S, r, (i, d) => { const q = (1 - d * d * d) * h; if (q > H[i]) { H[i] = q; A[i] = lerp(A[i], c, sstep(1, 0.6, d)); G[i] = 0.62 + c * 0.2; } }); }
  }, aniso, 0.95);
}
function groundDetail(aniso, snow) { // R=草(明度) G=砂利・土(明度) BA=法線
  const S = 512, c = makeCanvas(S, S), g = c.getContext('2d', { willReadFrequently: true }), R = makeRng(77);
  g.fillStyle = snow ? '#b8b8b8' : '#5a5a5a'; g.fillRect(0, 0, S, S);
  if (!snow) for (let i = 0; i < 9000; i++) { const p = i / 9000, v = 52 + p * 120 + R() * 62, x = R() * S, y = R() * S, a = R() * TAU, l = 7 + R() * 17; g.strokeStyle = `rgb(${v | 0},${v | 0},${v | 0})`; g.lineWidth = 0.9 + R() * 1.5; for (const [ox, oy] of [[0, 0], [x > S - 24 ? -S : x < 24 ? S : 0, 0], [0, y > S - 24 ? -S : y < 24 ? S : 0]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + 2, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a + 0.5) * l, y + oy + Math.sin(a + 0.5) * l); g.stroke(); } }
  const im = g.getImageData(0, 0, S, S).data;
  return detailTex(S, (H, A, G) => {
    const n1 = tileNoise(S, 9, 5), n2 = tileNoise(S, 37, 6), n3 = tileNoise(S, 90, 8); for (let i = 0; i < S * S; i++) { const x = i % S, y = i / S | 0, n = n1(x, y) * 0.5 + n2(x, y) * 0.3 + n3(x, y) * 0.2; if (snow) { A[i] = 0.66 + n * 0.22; G[i] = 0.6 + n * 0.25; H[i] = n * 3; } else { A[i] = im[i * 4] / 255 * (0.8 + n * 0.4); G[i] = 0.32 + n * 0.3; H[i] = A[i] * 1.6; } }
    if (!snow) for (let k = 0; k < 5200; k++) { const r = 1.5 + Math.pow(R(), 3) * 8, c2 = 0.34 + R() * 0.42; stamp(S, R() * S, R() * S, r, (i, d) => { G[i] = lerp(G[i], c2 * (1.12 - d * 0.42), sstep(1, 0.8, d)); }); }
  }, aniso, snow ? 0.5 : 0.8);
}
const GLSL_PERT = 'vec3 pertW(vec3 n,vec2 t,float k){vec3 w=vec3(t.x,0.,t.y)*k;return normalize(n+(viewMatrix*vec4(w,0.)).xyz);}';
function roadMaterial(th, def, Q, night, snow) {
  const M = new THREE.MeshStandardMaterial({ map: roadTexture(th, def, Q.aniso, Q.clear), vertexColors: true, roughness: night ? 0.55 : snow ? 0.75 : 0.9, metalness: 0, envMapIntensity: night ? 1.25 : snow ? 0.7 : 0.6 }), det = (M.userData.det = snow ? groundDetail(Q.aniso, true) : asphaltDetail(Q.aniso));
  M.onBeforeCompile = s => {
    s.uniforms.uDet = { value: det }; s.uniforms.uM = { value: new THREE.Vector2(def.hw * 2, 24) };
    s.vertexShader = 'varying vec3 wP_;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwP_=position;');
    s.fragmentShader = `varying vec3 wP_;uniform sampler2D uDet;uniform vec2 uM;vec4 dt1,dt2;float wear_,wet_;${GLSL_PERT}${GLSL_NOISE}\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 mu=vMapUv*uM;dt1=texture2D(uDet,mu/${snow ? '3.1' : '1.35'});dt2=texture2D(uDet,mu.yx/${snow ? '11.' : '6.7'});vec4 sampledDiffuseColor=texture2D(map,vMapUv);
      float mac=fb(wP_.xz*.045);float mac2=vn(wP_.xz*.5);float bright_=max(sampledDiffuseColor.r,sampledDiffuseColor.b);
      wear_=smoothstep(.1,.0,abs(abs(vMapUv.x-.5)-.245));
      ${snow ? 'diffuseColor*=sampledDiffuseColor;diffuseColor.rgb*=.72+.42*dt1.r+.12*(dt2.r-.7);'
        : `float pnt=smoothstep(.34,.6,bright_);vec3 b_=sampledDiffuseColor.rgb*(.80+.45*mac)*(.93+.14*mac2);b_*=mix(.56+.92*dt1.r,.90+.16*dt1.r,pnt)*(.86+.3*dt2.r);diffuseColor.rgb*=b_;`}
      wet_=${night ? 'smoothstep(.42,.62,fb(wP_.xz*.11+3.))*.9+.1' : '0.'};`)
      .replace('#include <roughnessmap_fragment>', night ? 'float roughnessFactor=mix(.52,.09,wet_)+dt1.r*.12*(1.-wet_);' : `float roughnessFactor=clamp(roughness*(.80+.28*dt1.g)-wear_*.10,.05,1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{float fd=1.-smoothstep(8.,70.,length(vViewPosition));vec2 t_=(dt1.ba-.5)*-2.;normal=pertW(normal,t_,${snow ? '.5' : night ? '.3' : '.62'}*(.25+.75*fd)*(1.-wet_));${night ? 'normal=pertW(normal,(vec2(vn(wP_.xz*3.1),vn(wP_.xz*3.1+9.))-.5),.035);' : ''}}`);
  };
  M.customProgramCacheKey = () => 'road' + night + snow; return M;
}
function groundMaterial(th, snow, Q) { // 頂点色の彩度で草地と砂利を切り替える
  const M = new THREE.MeshLambertMaterial({ vertexColors: true }), det = (M.userData.det = groundDetail(Q.aniso, snow));
  M.onBeforeCompile = s => {
    s.uniforms.uDet = { value: det }; s.vertexShader = 'varying vec3 wP_;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwP_=position;');
    s.fragmentShader = `varying vec3 wP_;uniform sampler2D uDet;${GLSL_PERT}${GLSL_NOISE}\nvec4 g1,g2;float gs_;\n` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 gp=wP_.xz;g1=texture2D(uDet,gp/2.6);g2=texture2D(uDet,gp.yx/9.7+.37);vec4 g3=texture2D(uDet,gp/47.);float n1=fb(gp*.035),n2=vn(gp*.21);
      ${snow ? 'diffuseColor.rgb*=.80+.28*g1.r+.18*(g2.r-.7);gs_=.4;' : `vec3 vc=vColor.rgb;float mx=max(vc.r,max(vc.g,vc.b)),mn=min(vc.r,min(vc.g,vc.b));gs_=smoothstep(.10,.38,(mx-mn)/max(mx,.001));float dirt=smoothstep(.56,.74,n1*.72+n2*.33+(g1.r-.4)*.25)*gs_;
      float gr=.34+1.15*g1.r*(.65+.8*g2.r)+.35*(g3.r-.4);float gv=.42+1.05*g1.g*(.72+.55*g2.g);vec3 tint=mix(vec3(.86,.96,.80),vec3(1.16,1.04,.86),n1*1.5-.25);
      vec3 cg=diffuseColor.rgb*tint*gr,cd=mix(diffuseColor.rgb,vec3(.23,.185,.13),.72)*gv*1.15,cs=diffuseColor.rgb*gv;${th.litter ? 'cg=mix(cg,mix(vec3(.42,.13,.045),vec3(.50,.27,.07),vn(gp*1.7))*gr*1.1,smoothstep(.34,.62,n2*.45+fb(gp*.5)*.55)*.72);' : ''}diffuseColor.rgb=mix(cs,mix(cg,cd,dirt),gs_);`}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{float fd=1.-smoothstep(10.,80.,length(vViewPosition));normal=pertW(normal,(g1.ba-.5)*-2.,${snow ? '.45' : '.75'}*fd);normal=pertW(normal,(g2.ba-.5)*-2.,${snow ? '.4' : '.3'});}`);
  };
  M.customProgramCacheKey = () => 'ground' + snow + !!th.litter; return M;
}

// ── 葉の房。色は中間調で描き、個体色を掛けて使う
function foliageTex(kind) {
  const S = 512, c = makeCanvas(S, S), g = c.getContext('2d'), R = makeRng(kind.length * 31 + 5), gray = (v, w = 1) => `rgb(${clamp(v * w, 0, 255) | 0},${clamp(v, 0, 255) | 0},${clamp(v * (2 - w) * 0.93, 0, 255) | 0})`;
  const twig = (x0, y0, a, l, w, col) => { let x = x0, y = y0; g.strokeStyle = col; g.lineCap = 'round'; const P = []; for (let i = 0; i < 9; i++) { const t = i / 9; g.lineWidth = w * (1 - t * 0.8); g.beginPath(); g.moveTo(x, y); a += (R() - 0.5) * 0.32; x += Math.cos(a) * l / 9; y += Math.sin(a) * l / 9; g.lineTo(x, y); g.stroke(); P.push([x, y, a]); } return P; };
  const leaf = {
    leaf: (s, v) => { const w = 0.97 + R() * 0.1, gr = g.createLinearGradient(0, -s * 0.5, 0, s * 0.5); gr.addColorStop(0, gray(v * 1.12, w)); gr.addColorStop(0.5, gray(v * 0.86, w)); gr.addColorStop(1, gray(v * 0.98, w)); g.fillStyle = gr; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.1, -s * 0.72, s, 0); g.quadraticCurveTo(-s * 0.1, s * 0.72, -s, 0); g.fill(); g.strokeStyle = gray(v * 1.18, w); g.lineWidth = 0.9; g.beginPath(); g.moveTo(-s, 0); g.lineTo(s * 0.9, 0); g.stroke(); },
    maple: (s, v) => { const w = 0.96 + R() * 0.12; g.fillStyle = gray(v, w); g.beginPath(); const L = [0.42, 0.7, 0.95, 1.12, 0.95, 0.7, 0.42]; for (let k = 0; k < 7; k++) { const q = (k - 3) * 0.66; g.lineTo(Math.cos(q - 0.33) * s * 0.36, Math.sin(q - 0.33) * s * 0.36); g.lineTo(Math.cos(q - 0.09) * s * L[k] * 0.66, Math.sin(q - 0.09) * s * L[k] * 0.66); g.lineTo(Math.cos(q) * s * L[k], Math.sin(q) * s * L[k]); g.lineTo(Math.cos(q + 0.09) * s * L[k] * 0.66, Math.sin(q + 0.09) * s * L[k] * 0.66); } g.lineTo(-s * 0.3, 0); g.fill(); g.strokeStyle = gray(v * 0.78, w); g.lineWidth = 0.8; g.beginPath(); for (let k = 1; k < 6; k++) { const q = (k - 3) * 0.66; g.moveTo(0, 0); g.lineTo(Math.cos(q) * s * 0.85, Math.sin(q) * s * 0.85); } g.stroke(); },
    petal: (s, v) => { for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; g.save(); g.rotate(q); const gr = g.createLinearGradient(0, 0, s, 0); gr.addColorStop(0, `rgb(${v * 0.95 | 0},${v * 0.55 | 0},${v * 0.66 | 0})`); gr.addColorStop(0.35, gray(v * 0.98, 1.02)); gr.addColorStop(1, gray(Math.min(255, v * 1.06), 1)); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 0.3, -s * 0.62, s * 0.95, -s * 0.5, s * 0.88, -s * 0.06); g.lineTo(s * 0.76, 0); g.lineTo(s * 0.88, s * 0.06); g.bezierCurveTo(s * 0.95, s * 0.5, s * 0.3, s * 0.62, 0, 0); g.fill(); g.restore(); } g.fillStyle = `rgb(${v * 0.85 | 0},${v * 0.42 | 0},${v * 0.42 | 0})`; g.beginPath(); g.arc(0, 0, s * 0.13, 0, 7); g.fill(); },
  }[kind];
  if (leaf) {
    const P = []; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + R() * 0.5; P.push(...twig(S / 2, S / 2, a, S * (0.34 + R() * 0.13), 5, kind === 'petal' ? '#5a4640' : '#6b5a45').slice(1)); }
    const n = { leaf: 560, maple: 430, petal: 520 }[kind], sz = { leaf: 14, maple: 18, petal: 11.5 }[kind], L = []; for (let i = 0; i < n; i++) { const p = P[R() * P.length | 0], q = R() * TAU, r = R() * (kind === 'petal' ? 36 : 30); L.push([p[0] + Math.cos(q) * r, p[1] + Math.sin(q) * r, p[2] + (R() - 0.5) * 2.4, i / n]); }
    for (const [x, y, a, d] of L) { if (Math.hypot(x - S / 2, y - S / 2) > S * 0.465) continue; const v = kind === 'petal' ? 176 + d * 62 + R() * 18 : 92 + d * 108 + R() * 46, s = sz * (0.72 + R() * 0.55); g.save(); g.translate(x + 2, y + 3); g.rotate(a); g.scale(1, 0.62 + R() * 0.38); leaf(s, v); g.restore(); }
  } else if (kind === 'fir' || kind === 'firsnow') { // 枝先に向かう針葉の枝。左=幹側
    const y0 = S / 2, bough = (x, y, a, l, w) => { const n = Math.floor(l / 2.1); for (let i = 0; i < n; i++) { const t = i / n, px = x + Math.cos(a) * l * t, py = y + Math.sin(a) * l * t; for (const s of [-1, 1]) for (let q = 0; q < 2; q++) { const v = 78 + t * 76 + R() * 76, L = w * (1 - t * 0.55) * (0.65 + R() * 0.5), b = a + s * (0.62 + R() * 0.55); g.strokeStyle = gray(v, 0.93 + R() * 0.1); g.lineWidth = 1.7 + R(); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * L, py + Math.sin(b) * L); g.stroke(); } } };
    g.strokeStyle = '#5b4a3a'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, y0); g.lineTo(S * 0.86, y0); g.stroke();
    const subs = []; for (let i = 0; i < 17; i++) { const t = i / 17; for (const s of [-1, 1]) subs.push([S * (0.03 + t * 0.8), s, S * 0.42 * Math.pow(1 - t * 0.86, 0.8) * (0.8 + R() * 0.3)]); }
    subs.sort(() => R() - 0.5); for (const [x, s, l] of subs) bough(x, y0, s * (0.72 + R() * 0.3), l, 17); bough(S * 0.05, y0, 0, S * 0.9, 19);
    if (kind === 'firsnow') { g.globalCompositeOperation = 'source-atop'; for (const [x, s, l] of subs) { const a = s * 0.85; for (let i = 0; i < 26; i++) { const t = R(), px = x + Math.cos(a) * l * t, py = y0 + Math.sin(a) * l * t, r = 5 + R() * 15 * (1 - t * 0.4), gr = g.createRadialGradient(px, py - 3, 0, px, py, r); gr.addColorStop(0, 'rgba(248,251,255,.95)'); gr.addColorStop(0.6, 'rgba(232,239,252,.8)'); gr.addColorStop(1, 'rgba(215,226,246,0)'); g.fillStyle = gr; g.fillRect(px - r, py - r, r * 2, r * 2); } } g.globalCompositeOperation = 'source-over'; }
  } else if (kind === 'palm') {
    for (let i = 0; i < 120; i++) { const t = i / 120, x = S * (0.02 + t * 0.9), l = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.12)), 0.7) * S * 0.45; for (const s of [-1, 1]) { const v = 96 + R() * 110, a = 0.95 - t * 0.55, ex = x + Math.cos(a) * l * 0.95, ey = S / 2 + s * Math.sin(a) * l * 1.15; g.fillStyle = gray(v, 1 + R() * 0.06); g.beginPath(); g.moveTo(x, S / 2); g.quadraticCurveTo(lerp(x, ex, 0.5) - 5, lerp(S / 2, ey, 0.5) + s * 9, ex, ey); g.quadraticCurveTo(lerp(x, ex, 0.5) + 6, lerp(S / 2, ey, 0.5) - s * 1, x + 5, S / 2); g.fill(); } }
    g.strokeStyle = '#c9bd84'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S * 0.93, S / 2); g.stroke();
  } else if (kind === 'grass') {
    for (let i = 0; i < 150; i++) { const x = S * (0.12 + 0.76 * R()), v = 78 + i / 150 * 90 + R() * 60, h = S * (0.3 + R() * 0.62), b = (R() - 0.5) * 190, w = 5 + R() * 6; const gr = g.createLinearGradient(0, S, 0, S - h); gr.addColorStop(0, gray(v * 0.5)); gr.addColorStop(0.5, gray(v)); gr.addColorStop(1, gray(v * 1.25, 1.07)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - w / 2, S); g.quadraticCurveTo(x - w * 0.3, S - h * 0.6, x + b, S - h); g.quadraticCurveTo(x + w * 0.7, S - h * 0.55, x + w / 2, S); g.fill(); if (i % 11 === 0) { g.fillStyle = gray(210, 1.12); for (let k = 0; k < 9; k++) g.fillRect(x + b * (0.8 + k * 0.02) + (k % 2) * 4 - 2, S - h * (0.86 + k * 0.016), 4, 6); } }
  }
  // 透明部の色を周囲の平均色で埋める(縁の白にじみ防止)
  const im = g.getImageData(0, 0, S, S), a = im.data; let sr = 0, sg = 0, sb = 0, n = 0; for (let i = 0; i < a.length; i += 16) if (a[i + 3] > 200) { sr += a[i]; sg += a[i + 1]; sb += a[i + 2]; n++; } sr = sr / n * 0.92; sg = sg / n * 0.92; sb = sb / n * 0.92; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 12) { a[i] = sr; a[i + 1] = sg; a[i + 2] = sb; a[i + 3] = 1; } g.putImageData(im, 0, 0);
  const t = canvasTex(c, { repeat: false, aniso: 4 }); t.keep = false; return t;
}
function barkTex(kind) {
  const c = makeCanvas(128, 256), g = c.getContext('2d'), R = makeRng(kind.length + 3), pal = { palm: ['#a58e6c', '#6d5a42'], petal: ['#5e4c46', '#33272a'], fir: ['#74543c', '#3b2a1f'], firsnow: ['#5d4a40', '#2f2521'] }[kind] || ['#6d5b48', '#372c22'];
  g.fillStyle = pal[0]; g.fillRect(0, 0, 128, 256); if (kind === 'palm') for (let y = 0; y < 256; y += 16) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, pal[1]); gr.addColorStop(0.3, pal[0]); gr.addColorStop(1, '#c0ab88'); g.fillStyle = gr; g.fillRect(0, y, 128, 16); } else for (let i = 0; i < 260; i++) { g.strokeStyle = i % 3 ? pal[1] : 'rgba(180,165,145,.35)'; g.globalAlpha = 0.5; g.lineWidth = 1 + R() * 3; const x = R() * 128, y = R() * 256, l = 14 + R() * 50; g.beginPath(); if (kind === 'petal' && i % 2) { g.moveTo(x, y); g.lineTo(x + l * 0.5, y + R() * 3); } else { g.moveTo(x, y); g.bezierCurveTo(x + 4, y + l * 0.3, x - 4, y + l * 0.7, x + (R() - 0.5) * 5, y + l); } g.stroke(); }
  g.globalAlpha = 1; return canvasTex(c, { aniso: 4 });
}

// 樹木1本ぶんの形。葉はカード、幹は管。法線は樹冠の外向きに揃え、奥ほど暗くする
function growTree(kind, seed, dens) {
  const R = makeRng(seed), P = [], N = [], C = [], U = [], I = [], tr = new Geo(), v = new V3();
  const card = (c, ax, ay, w, h, nf, u0 = 0, bend = 0) => { const seg = bend ? 3 : 1, b = P.length / 3; for (let i = 0; i <= seg; i++) for (const s of [0, 1]) { const t = i / seg; v.copy(c).addScaledVector(ax, (t - u0) * w).addScaledVector(ay, (s - 0.5) * h); v.y -= bend * t * t * w; P.push(v.x, v.y, v.z); const q = nf(v, t); N.push(q[0], q[1], q[2]); C.push(q[3], q[3], q[3]); U.push(t, s); } for (let i = 0; i < seg; i++) { const a = b + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } };
  const tube = (pts, r0, r1, seg = 7) => { const cv = new THREE.CatmullRomCurve3(pts), n = pts.length < 3 ? 1 : pts.length === 3 ? 3 : pts.length * 2 - 1, g = new THREE.TubeGeometry(cv, n, 1, seg, false), a = g.attributes.position, q = new V3(); for (let i = 0; i <= n; i++) { cv.getPointAt(i / n, q); const r = lerp(r0, r1, Math.pow(i / n, 0.8)) * (i === 0 ? 1.35 : 1); for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; a.setXYZ(k, q.x + (a.getX(k) - q.x) * r, q.y + (a.getY(k) - q.y) * r, q.z + (a.getZ(k) - q.z) * r); } } const u = g.attributes.uv; for (let i = 0; i < u.count; i++) { const x = u.getX(i); u.setXY(i, u.getY(i) * 2, x * cv.getLength() * 0.4); } tr.add(g, null, '#fff'); };
  let H, Rm;
  if (kind === 'fir' || kind === 'firsnow') {
    H = 9; Rm = 2.35; tube([new V3(0, -0.4, 0), new V3(0.02, 3, 0.02), new V3(0, 8.7, 0)], 0.2, 0.03, 7);
    const lv = Math.round(17 * Math.max(0.85, dens)); for (let k = 0; k < lv; k++) { const t = k / (lv - 1), y = lerp(1.25, 8.35, t), L = 2.25 * Math.pow(1 - t, 0.78) + 0.3, m = Math.max(4, Math.round(7.5 - t * 3)); for (let j = 0; j < m; j++) { const a = j / m * TAU + k * 1.9 + R() * 0.4, up = lerp(-0.12, 0.42, t) + (R() - 0.5) * 0.16, l = L * (0.82 + R() * 0.3), ax = new V3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)), side = new V3(-Math.sin(a), 0, Math.cos(a)), roll = (R() - 0.5) * 1.1, ay = side.multiplyScalar(Math.cos(roll)).addScaledVector(new V3(0, 1, 0), Math.sin(roll)); card(new V3(0, y, 0), ax, ay, l, l * 0.82, (p, u) => { const d = Math.hypot(p.x, p.z) || 1; v.set(p.x / d, 0.62, p.z / d).normalize(); const o = (0.30 + 0.78 * u) * (0.72 + 0.36 * t); return [v.x, v.y, v.z, o]; }, 0, 0.14); } }
    const top = (a) => card(new V3(0, 8.0, 0), new V3(0, 1, 0), new V3(Math.cos(a), 0, Math.sin(a)), 1.15, 0.5, () => [0, 1, 0, 1]); top(0); top(1.57);
  } else if (kind === 'palm') {
    H = 9.4; Rm = 3.7; const X = y => Math.pow(y / 7.6, 2) * 1.0; tube([0, 1.5, 3, 4.5, 6, 7.6].map(y => new V3(X(y), y - (y ? 0 : 0.4), 0)), 0.2, 0.125, 9);
    for (let k = 0; k < 22; k++) { const a = k * 2.39996, t = k / 22, up = lerp(1.05, -0.45, t), l = 3.0 + R() * 0.6, ax = new V3(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)), sd = new V3(-Math.sin(a), 0, Math.cos(a)); for (const s of [-1, 1]) { const ay = sd.clone().multiplyScalar(0.86).addScaledVector(new V3(0, 1, 0), -s * 0.42); const b = P.length / 3; for (let i = 0; i <= 6; i++) { const q = i / 6, cx = X(7.6) + ax.x * l * q * (1 - q * 0.12), cz = ax.z * l * q * (1 - q * 0.12), cy = 7.6 + ax.y * l * q - (0.62 - up * 0.12) * l * q * q * 0.72; for (const e of [0, 1]) { P.push(cx + ay.x * s * e * 0.72, cy + ay.y * s * e * 0.72, cz + ay.z * s * e * 0.72); const o = (0.45 + 0.6 * q) * (1.05 - t * 0.35); v.set(ax.x * 0.5, 1, ax.z * 0.5).normalize(); N.push(v.x, v.y, v.z); C.push(o, o, o); U.push(q, 0.5 + s * e * 0.5); } } for (let i = 0; i < 6; i++) { const q = b + i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } } }
    for (let k = 0; k < 6; k++) { const a = k * 1.05; tr.add(new THREE.SphereGeometry(0.13, 8, 6), mat4(X(7.6) + Math.cos(a) * 0.24, 7.32, Math.sin(a) * 0.24), '#8a7a4a'); }
  } else if (kind === 'bush') {
    H = 1.35; Rm = 1.25; const n = Math.round(26 * dens); for (let k = 0; k < n; k++) { const a = k * 2.39996, r = Math.sqrt((k + 0.5) / n), c = new V3(Math.cos(a) * r * 0.75, 0.2 + 0.62 * Math.sqrt(Math.max(0, 1 - r * r)) + R() * 0.15, Math.sin(a) * r * 0.75), d = new V3(c.x, 0.55, c.z).normalize(), ax = new V3(R() - 0.5, R() - 0.5, R() - 0.5).cross(d).normalize(), ay = d.clone().cross(ax).addScaledVector(d, 0.5).normalize(); card(c, ax, ay, 0.95, 0.95, p => { v.set(p.x, 0.5 + p.y * 0.5, p.z).normalize(); return [v.x, v.y, v.z, 0.36 + 0.62 * clamp(p.y, 0, 1)]; }, 0.5); }
  } else {
    const pet = kind === 'petal', wide = pet ? 1.28 : 1; H = 6.7; Rm = 2.95 * (pet ? 1.12 : 1); const tips = [], y1 = pet ? 1.5 : 1.9;
    tube([new V3(0, -0.4, 0), new V3(0.06, y1 * 0.5, 0.04), new V3(-0.03, y1, -0.03), new V3(0.1, 3.4, 0.05), new V3(0, 5.0, 0)], 0.24, 0.05, 8);
    const m = 7; for (let k = 0; k < m; k++) { const a = k * 2.39996 + 0.3, t = k / (m - 1), y = lerp(y1 - 0.1, 3.7, t), l = lerp(1.75, 0.85, t) * wide, ex = Math.cos(a) * l, ez = Math.sin(a) * l, ey = y + lerp(pet ? 0.75 : 1.0, 1.35, t); tube([new V3(0.02, y, 0.02), new V3(ex * 0.45, lerp(y, ey, 0.4), ez * 0.45), new V3(ex, ey, ez)], lerp(0.115, 0.06, t), 0.025, 4); tips.push([ex, ey, ez, 0.95 - t * 0.12], [ex * 0.55, lerp(y, ey, 0.75) + 0.25, ez * 0.55, 0.75]); for (const q of [-0.8, 0.8]) { const b = a + q, x2 = ex * 0.75 + Math.cos(b) * 0.75 * wide, z2 = ez * 0.75 + Math.sin(b) * 0.75 * wide, yy = ey + 0.15 + R() * 0.4; tube([new V3(ex * 0.55, lerp(y, ey, 0.6), ez * 0.55), new V3(x2, yy, z2)], 0.04, 0.015, 3); tips.push([x2, yy, z2, 0.8]); } }
    tips.push([0, 5.35, 0, 0.95], [0.3, 4.6, 0.2, 0.9]);
    const n = Math.round((pet ? 128 : 118) * dens); for (let k = 0; k < n; k++) { const T = tips[k % tips.length], q = R() * TAU, z = R() * 2 - 1, r = T[3] * Math.pow(R(), 0.45), s = Math.sqrt(1 - z * z), c = new V3(T[0] + Math.cos(q) * s * r, T[1] + z * r * 0.72, T[2] + Math.sin(q) * s * r), d = new V3(c.x / wide, (c.y - 3.7) * 1.15, c.z / wide), rel = clamp(d.length() / 2.45, 0, 1); d.normalize(); const ax = new V3(R() - 0.5, (R() - 0.5) * 0.7, R() - 0.5).cross(d).normalize(), ay = d.clone().cross(ax).addScaledVector(d, (R() - 0.5) * 1.3).normalize(), sz = (1.25 + R() * 0.6) / Math.sqrt(dens); const loc = new V3(Math.cos(q) * s, z + 0.25, Math.sin(q) * s); card(c, ax, ay, sz, sz, p => { v.set(p.x / wide, (p.y - 3.6) * 1.1, p.z / wide).normalize().multiplyScalar(0.8).addScaledVector(loc, 0.5).normalize(); const o = (pet ? 0.62 : 0.40) + (pet ? 0.42 : 0.64) * rel * rel * (0.68 + 0.32 * clamp((p.y - 1.8) / 3.6, 0, 1)) + 0.06 * z; return [v.x, v.y, v.z, o]; }, 0.5); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  return { leaf: g, trunk: tr.i.length ? tr.build() : null, H, Rm };
}

// 近くは立体の木、遠くは同じ木を焼き付けた看板。境目では両方を重ねて切り替わりを隠す
class Forest {
  constructor(kind, list, th, Q, windT) {
    this.kind = kind; this.group = new THREE.Group(); this.n = list.length; this.R = Q.near; this.last = new V3(1e9, 0, 0); const n = this.n, tk = { conifer: 'fir', snowfir: 'firsnow' }[kind] || kind, tex = foliageTex(tk === 'bush' ? 'leaf' : tk), sun = new V3(...th.sun).normalize(), sc = COL(th.sunC).multiplyScalar(th.sunI * { petal: 0.10, maple: 0.17, palm: 0.12, leaf: 0.10 }[kind] || 0.05);
    this.M = new Float32Array(n * 16); this.C = new Float32Array(n * 3); list.forEach((q, i) => { (q.m || q).toArray(this.M, i * 16); (q.c || COL('#fff')).toArray(this.C, i * 3); });
    const lm = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, alphaTest: 0.38, side: THREE.DoubleSide }), bark = new THREE.MeshLambertMaterial({ map: barkTex(tk) }), RN = this.R.toFixed(1), uS = { value: sun }, uC = { value: sc };
    const vary = s => { s.uniforms.uT = windT; s.uniforms.uSun = uS; s.uniforms.uSc = uC; s.vertexShader = 'uniform float uT;varying float vNd;varying vec3 vW_;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\n vec3 ip_=instanceMatrix[3].xyz;vNd=distance(ip_.xz,cameraPosition.xz);float ph_=ip_.x*.13+ip_.z*.17,hh_=max(0.,position.y-1.);float gst=sin(uT*1.1+ph_)*.6+sin(uT*2.7+ph_*2.+position.x)*.25;transformed.x+=gst*.022*hh_;transformed.z+=cos(uT*1.35+ph_)*.016*hh_;transformed+=normal*sin(uT*5.+position.x*7.+position.z*5.+ph_)*.012;vW_=(instanceMatrix*vec4(transformed,1.)).xyz;\n#endif`); s.fragmentShader = `varying float vNd;varying vec3 vW_;uniform vec3 uSun,uSc;\n` + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(vNd>${RN})discard;`); };
    lm.color.setScalar(kind === 'leaf' ? 1.55 : 1.35); lm.onBeforeCompile = s => { vary(s); s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', 'diffuseColor.a*=1.+smoothstep(10.,90.,vNd)*.9;\n#include <alphatest_fragment>').replace('#include <lights_fragment_begin>', 'normal=normalize(vNormal);\n#include <lights_fragment_begin>').replace('#include <opaque_fragment>', `{vec3 vd=normalize(vW_-cameraPosition);float tl=pow(max(dot(vd,uSun),0.),3.)*1.6+.35;outgoingLight+=diffuseColor.rgb*diffuseColor.rgb*uSc*tl*vColor.r*2.2;}\n#include <opaque_fragment>`); };
    bark.onBeforeCompile = vary; lm.customProgramCacheKey = () => 'lf' + RN; bark.customProgramCacheKey = () => 'bk' + RN;
    const G2 = (this.G = growTree(tk, 40 + kind.length * 7, Q.leaf)), cap = (this.cap = Math.min(n, 420)); this.near = [];
    for (const [g, m] of [[G2.leaf, lm], [G2.trunk, bark]]) { if (!g) continue; const q = new THREE.InstancedMesh(g, m, cap); q.count = 0; q.frustumCulled = false; q.castShadow = !!Q.shadow; q.receiveShadow = m === bark; q.onBeforeShadow = () => { q.count = this.ns; }; q.onAfterShadow = () => { q.count = this.k; }; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (m === lm) { q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); q.instanceColor.setUsage(THREE.DynamicDrawUsage); } this.near.push(q); this.group.add(q); }
    // 看板への焼き付け
    const r = GFX.r; if (r) {
      const S = kind === 'bush' ? 128 : 384, rt = (this.rt = new THREE.WebGLRenderTarget(S, S, { type: THREE.HalfFloatType, samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })), sc2 = new THREE.Scene(), cam = new THREE.OrthographicCamera(-G2.Rm, G2.Rm, G2.H, -0.3, -20, 20), bm = new THREE.MeshBasicMaterial({ map: tex, vertexColors: true, alphaTest: 0.38, side: THREE.DoubleSide, fog: false }), tm = new THREE.MeshBasicMaterial({ map: bark.map, fog: false });
      sc2.add(new THREE.Mesh(G2.leaf, bm)); if (G2.trunk) sc2.add(new THREE.Mesh(G2.trunk, tm)); const oc = r.getClearColor(new THREE.Color()).clone(), oa = r.getClearAlpha(), ot = r.getRenderTarget(), to = r.toneMapping; r.toneMapping = THREE.NoToneMapping; r.setClearColor(tk === 'firsnow' ? '#8b97ab' : tk === 'petal' ? '#b5a4a8' : '#5a5a50', 0); r.setRenderTarget(rt); r.clear(); r.render(sc2, cam); r.setRenderTarget(ot); r.setClearColor(oc, oa); r.toneMapping = to; bm.dispose(); tm.dispose();
      const fm = new THREE.MeshLambertMaterial({ map: rt.texture, alphaTest: 0.32, side: THREE.DoubleSide }), fg = new THREE.PlaneGeometry(G2.Rm * 2, G2.H + 0.3); fg.translate(0, (G2.H - 0.3) / 2, 0);
      fm.color.setScalar(kind === 'leaf' ? 2.0 : 1.6); fm.onBeforeCompile = s => { s.uniforms.uSun = uS; s.uniforms.uSc = uC;
        s.vertexShader = 'varying float vNd;varying vec3 vW_;varying vec2 vQ_;\n' + s.vertexShader.replace('#include <project_vertex>', `vec3 ip_=instanceMatrix[3].xyz;float sx_=length(instanceMatrix[0].xyz),sy_=length(instanceMatrix[1].xyz);vec3 tc_=cameraPosition-ip_;tc_.y=0.;vNd=length(tc_);tc_/=max(vNd,.01);vec3 rt_=vec3(tc_.z,0.,-tc_.x);float fl_=fract(ip_.x*.37)>.5?1.:-1.;vec3 wp_=ip_+rt_*position.x*sx_*fl_+vec3(0.,position.y*sy_,0.);vec2 q_=vec2(position.x*fl_/${G2.Rm.toFixed(2)},position.y/${G2.H.toFixed(2)}*2.-1.);vQ_=q_;vNormal=normalize((viewMatrix*vec4(rt_*q_.x*.95+vec3(0.,q_.y*.75+.25,0.)+tc_*.62,0.)).xyz);vW_=wp_;vec4 mvPosition=viewMatrix*vec4(wp_,1.);gl_Position=projectionMatrix*mvPosition;`);
        s.fragmentShader = `varying float vNd;varying vec3 vW_;varying vec2 vQ_;uniform vec3 uSun,uSc;\n` + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\nif(vNd<${RN}-9.)discard;`).replace('#include <alphatest_fragment>', 'float al_=diffuseColor.a;diffuseColor.a*=1.25;\n#include <alphatest_fragment>').replace('#include <lights_fragment_begin>', 'normal=normalize(vNormal);\n#include <lights_fragment_begin>').replace('#include <opaque_fragment>', '{vec3 vd=normalize(vW_-cameraPosition);float tl=pow(max(dot(vd,uSun),0.),3.)*1.6+.35;outgoingLight+=diffuseColor.rgb*diffuseColor.rgb*uSc*tl*1.6;}\n#include <opaque_fragment>'); };
      fm.customProgramCacheKey = () => 'imp' + kind + RN; const f = (this.far = new THREE.InstancedMesh(fg, fm, n)); f.instanceMatrix.array.set(this.M); f.instanceColor = new THREE.InstancedBufferAttribute(this.C.slice(), 3); f.frustumCulled = false; f.renderOrder = 1; this.group.add(f);
    }
  }
  update(p) {
    if ((p.x - this.last.x) ** 2 + (p.z - this.last.z) ** 2 < 9) return; this.last.copy(p); const R2 = (this.R + 4) ** 2, [a, b] = this.near, A = a.instanceMatrix.array, B = b && b.instanceMatrix.array, C = a.instanceColor.array; let k = 0;
    for (const far of [0, 1]) { for (let i = 0; i < this.n && k < this.cap; i++) { const o = i * 16, dx = this.M[o + 12] - p.x, dz = this.M[o + 14] - p.z; const q = dx * dx + dz * dz; if (q > R2 || (q > 3136) !== !!far) continue; for (let j = 0; j < 16; j++) A[k * 16 + j] = this.M[o + j]; C[k * 3] = this.C[i * 3]; C[k * 3 + 1] = this.C[i * 3 + 1]; C[k * 3 + 2] = this.C[i * 3 + 2]; k++; } if (!far) this.ns = k; } this.k = k;
    if (B) { B.set(A.subarray(0, k * 16)); b.count = k; b.instanceMatrix.needsUpdate = true; } a.count = k; a.instanceMatrix.needsUpdate = a.instanceColor.needsUpdate = true;
  }
  dispose() { this.rt?.dispose(); for (const m of this.near) { m.material.map?.dispose(); } }
}

// 道路脇の草むら。車の前後だけに置き、進むにつれて前方へ差し替える
class GrassRing {
  constructor(T, Q, pal, place, windT) {
    this.T = T; this.place = place; this.S = Math.round(56 * Math.sqrt(Q.grass)); this.K = Math.round(11 * Q.grass); this.pal = pal.map(COL); this.base = null;
    const g = new Geo(); for (const a of [0, 1.05, 2.1]) { const p = new THREE.PlaneGeometry(1.0, 0.72); p.translate(0, 0.31, 0); g.add(p, mat4(0, 0, 0.0, a), '#fff'); } for (let i = 0; i < g.n.length; i += 3) { g.n[i] = 0; g.n[i + 1] = 1; g.n[i + 2] = 0; }
    const m = new THREE.MeshLambertMaterial({ map: foliageTex('grass'), alphaTest: 0.36, side: THREE.DoubleSide }), far = (this.S * T.ds - 10).toFixed(1);
    m.onBeforeCompile = s => { s.uniforms.uT = windT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n{vec3 q=instanceMatrix[3].xyz;float d=distance(q,cameraPosition);transformed*=1.-smoothstep(${far}*.62,${far},d);float h=max(0.,position.y);transformed.x+=(sin(uT*2.1+q.x*.7+q.z*.4)*.16+sin(uT*5.3+q.x*2.)*.05)*h;}`); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', 'normal=normalize(vNormal);\n#include <lights_fragment_begin>'); };
    m.customProgramCacheKey = () => 'grass' + far; this.n = this.S * this.K * 2; const q = (this.mesh = new THREE.InstancedMesh(g.build(true), m, this.n)); q.frustumCulled = false; q.receiveShadow = !!Q.shadow; q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.n * 3), 3); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.instanceMatrix.array.fill(0);
  }
  update(idx, dir) {
    const b = idx - Math.round(this.S * (dir > 0 ? 0.12 : 0.88)); if (b === this.base) return; const full = this.base === null || Math.abs(b - this.base) > this.S, from = full ? b : b > this.base ? this.base + this.S : b, to = full ? b + this.S : b > this.base ? b + this.S : this.base; this.base = b; const c = this.c || (this.c = new THREE.Color()), M = this.mesh;
    for (let a = from; a < to; a++) { const i = mod(a, this.T.N), sl = mod(a, this.S); for (let k = 0; k < this.K * 2; k++) { const id = sl * this.K * 2 + k, h = q => hash2(i * 37 + k * 131, q * 977 + 5), m = this.place(i, k & 1 ? 1 : -1, h); if (!m) { M.instanceMatrix.array.fill(0, id * 16, id * 16 + 16); continue; } m.toArray(M.instanceMatrix.array, id * 16); c.copy(this.pal[h(5) * this.pal.length | 0]).multiplyScalar(0.75 + h(6) * 0.5).toArray(M.instanceColor.array, id * 3); } }
    M.instanceMatrix.needsUpdate = M.instanceColor.needsUpdate = true;
  }
}
