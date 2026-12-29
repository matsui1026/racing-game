// ───────── コースごとの見どころ ─────────
function worldExtras(w) {
  const { T, def, th, Q, N, W, G2, rng, group, add, inst, chunked, at, wOf, near, height, plane, matVC, matVC2, glows, refl, upd, night, dark, snow, shore, x0, x1, z0, z1, F, pads, inPad, ppl } = w, em = dark ? 0.95 : 0.15;
  const free = (x, z, r) => near(x, z).d > W + r;
  const place = (mesh, x, y, z, ry = 0, s = 1) => { mesh.position.set(x, y, z); mesh.rotation.y = ry; mesh.scale.setScalar(s); mesh.traverse(o => { if (o.isMesh) o.castShadow = true; }); group.add(mesh); return mesh; };
  // 道路脇の開けた場所を探す
  const spot = (frac, off, r) => { for (let k = 0; k < 60; k++) { const i = mod(Math.round((frac + k * 0.011) * N), N), s = k % 2 ? 1 : -1, d = (W + off) * s, x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d; if (T.tunnel[i] || !free(x, z, r)) continue; const y = height(x, z); if (((shore || G2.bridge) && y < 2.5) || inPad(x, z) || (th.strata && w.steep(x, z, y)) || (F && !F.clear(x, z, r * 0.8))) continue; pads.push([x, z, (r + 2) ** 2]); if (F) F.solid(x, z, r * 0.7, y, 6); return { x, y, z, i, s, face: Math.atan2(T.x[i] - x, T.z[i] - z) }; } return null; };

  // 案内標識(全コース共通・青看板)
  const guides = { coast: [['潮見岬', '灯台入口'], ['港町', '次の信号右']], sakura: [['城下町', '桜坂'], ['第一コーナー', 'この先']], maple: [['楓峠 頂上', '標高 70 m'], ['九十九折り', '急カーブ連続']], yuki: [['白峰高原', '路面凍結注意'], ['スキー場', '3 km']], wangan: [['有明', '臨海副都心'], ['大井', '羽田方面']], mori: [['霧ヶ森', '落石注意'], ['林道 分岐', '水たまり注意']], tanada: [['千枚田', '農耕車優先'], ['道の駅', '1 km']], sakyu: [['鳴神砂丘', '砂の吹きだまり'], ['馬の背', 'この先 視界なし']], kazan: [['火ノ岳 火口', '火山ガス注意'], ['降灰区間', 'スリップ注意']], oval: [['雷鳥スピードウェイ', '観客席 入口'], ['第一ターン', '高速走行']], minato: [['灯火の港', '花火大会 会場'], ['旧街道', '歩行者注意']], kuko: [['国際線ターミナル', '出発'], ['整備地区', '航空機 横断注意']], shima: [['珊瑚大橋', '横風注意'], ['白浜', '海水浴場']], take: [['翠竹寺', '千本鳥居'], ['竹の小径', '道幅減少']], koen: [['観覧車のりば', 'この先'], ['大回転コースター', '頭上注意']], keikoku: [['赤岩大峡谷', '落石注意'], ['展望台', '2 km']], tsuki: [['静かの海', '重力 0.4 倍'], ['月面基地', '地球まで 38 万 km']] }[def.theme];
  [0.18, 0.52, 0.82].forEach((f, n) => {
    let i = Math.round(f * N); while (T.tunnel[i % N] || Math.abs(T.k[i % N]) > 0.006) { i++; if (i > f * N + 200) return; } i %= N;
    const [a, b] = guides[n % guides.length], g = new Geo(), over = night || (n === 1 && !['mori', 'sakyu', 'tanada', 'take', 'shima', 'tsuki', 'keikoku'].includes(def.theme)), G2 = new THREE.Group();
    if (over) { const hw = W + 0.5; g.cyl(0.17, 0.2, 7, -hw, 3.5, 0, '#9aa1a8', 8).cyl(0.17, 0.2, 7, hw, 3.5, 0, '#9aa1a8', 8); for (const y of [6.2, 7]) g.cyl(0.09, 0.09, hw * 2, 0, y, 0, '#9aa1a8', 6, 0, Math.PI / 2); for (const [q, x] of [[a, -W * 0.46], [b, W * 0.46]]) { const m = signBoard(q, 5.4, 2, { bg: night ? '#0a6b46' : '#0b50b0', border: true, emis: em, sub: night ? '出口 500 m' : null }); m.position.set(-x, 6.6, -0.16); m.rotation.y = Math.PI; G2.add(m); } }
    else { const d = -(W + 2.2); g.cyl(0.1, 0.12, 4.6, 0, 2.0, 0.1, '#c9ccd0', 8); const m = signBoard(a, 4, 1.7, { border: true, shield: def.no, emis: em, sub: b }); m.position.set(0, 4.1, 0); m.rotation.y = Math.PI; G2.add(m); G2.userData.d = d; }
    G2.add(new THREE.Mesh(g.build(), matVC)); const d = G2.userData.d || 0; place(G2, T.x[i] + T.nx[i] * d, plane(i, d), T.z[i] + T.nz[i] * d, T.psi[i]);
  });

  // 観客・スタンド(スタート付近)
  if (!night && def.theme !== 'tsuki') {
    const pal = ['#d8232a', '#0b50b0', '#ffc400', '#f4f4f4', '#2f3338', '#e88aa8', '#4a90c2'].map(COL), stand = def.theme === 'sakura' ? 3 : def.theme === 'oval' ? 9 : 1, G2 = new Geo();
    for (let k = 0; k < stand; k++) for (const s of def.theme === 'sakura' ? [1, -1] : def.theme === 'oval' ? [w.outS] : [1]) {
      const i = mod(def.theme === 'oval' ? Math.round((k - 4.4) * 17.2 * 2 / T.ds) : 8 + k * 17 - 18, N), off = W + 5 + (def.theme === 'oval' ? 3 : 0), x = T.x[i] + T.nx[i] * off * s, z = T.z[i] + T.nz[i] * off * s; if (!free(x, z, 3) || inPad(x, z)) continue; if (F) for (let u = -13; u <= 13; u += 6.5) F.solid(x + T.tx[i] * u + T.nx[i] * s * 3, z + T.tz[i] * u + T.nz[i] * s * 3, 3.4, T.y[i], 7);
      const y = plane(i, W * s) - 0.4, M = mat4(x, y, z, T.psi[i] + (s > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI);
      const L = new Geo(); for (let r = 0; r < 6; r++) L.box(30, 0.5 + r * 0.62, 1.05, 0, (0.5 + r * 0.62) / 2, r * 1.05, r % 2 ? '#c9ccd2' : '#b7bbc3');
      L.box(31, 0.18, 8.4, 0, 7.6, 3.2, '#0b50b0', 0, -0.06); for (const px of [-15, -5, 5, 15]) L.box(0.25, 7.6, 0.25, px, 3.8, 6.4, '#8d949c'); L.box(30, 0.7, 0.12, 0, 0.9, -0.6, '#f4f4f0');
      G2.add(L.build(), M);
      for (let r = 0; r < 6; r++) for (let q = 0; q < 34; q++) if (rng() < 0.8) ppl.push({ m: M.clone().multiply(mat4(-14.4 + q * 0.86 + rng() * 0.2, 0.55 + r * 0.62, r * 1.05 + 0.1, rng() * 0.6, 0.9 + rng() * 0.2)), c: pal[rng() * 7 | 0] });
    }
    add(G2.build(), matVC, { castShadow: true, receiveShadow: true });
  }
  sceneExtras(w, { free, place, spot, em });
  if (ppl.length) {
    const p = new Geo().cyl(0.17, 0.22, 0.62, 0, 0.42, 0, '#ffffff', 6).add(new THREE.IcosahedronGeometry(0.16, 0), mat4(0, 0.9, 0), '#f0c8a8').build(), cm = new THREE.MeshLambertMaterial({ vertexColors: true });
    const tU = { value: 0 }; cm.onBeforeCompile = s => { s.uniforms.uT = tU; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.y+=.16*max(0.,sin(uT*7.+instanceMatrix[3].x*9.+instanceMatrix[3].z*5.));\n#endif'); }; upd.push((d, t) => (tU.value = t)); chunked(p, cm, ppl);
  }

  if (shore) {
    const g = new THREE.PlaneGeometry(5200, 5200, 1, 1), sun = new V3(...th.sun).normalize();
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, sun: { value: sun }, hor: { value: dark ? COL(th.hor) : COL('#a9d6ea') }, dk: { value: dark ? 0.12 : def.cond === 'rain' ? 0.6 : 1 }, top: { value: COL(th.top) }, sc: { value: COL(th.sunC) }, fogC: { value: COL(th.fog) } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform float t,dk;uniform vec3 sun,hor,top,sc,fogC;${GLSL_NOISE}
      vec2 wv(vec2 p){float e=.12;float a=vn(p),b=vn(p+vec2(e,0.)),c=vn(p+vec2(0.,e));return vec2(a-b,a-c)/e;}
      void main(){vec3 v=w-cameraPosition;float d=length(v);v/=d;float k=1./(1.+d*.004);vec2 p=w.xz;vec2 n2=wv(p*.18+vec2(t*.5,t*.3))*.5+wv(p*.55-vec2(t*.6,-t*.4))*.3+wv(p*1.7+t*.9)*.2*k;vec3 n=normalize(vec3(n2.x*.42*k,1.,n2.y*.42*k));
      float f=.03+.97*pow(1.-max(dot(-v,n),0.),5.);vec3 r=reflect(v,n);vec3 sky=mix(hor,top,smoothstep(0.,.7,abs(r.y)));
      vec3 deep=mix(vec3(.004,.105,.17),vec3(.02,.33,.38),smoothstep(.35,.75,vn(p*.006+3.)))*dk;vec3 c=mix(deep,sky,clamp(f,0.,1.));
      float sp=pow(max(dot(r,sun),0.),260.)*9.+pow(max(dot(r,sun),0.),30.)*.22;c+=sc*sp;float foam=smoothstep(.72,.8,vn(p*.09+vec2(t*.12,0.))*vn(p*.5+t*.2)*1.7);c=mix(c,vec3(.9,.96,1.)*(.25+.75*dk),foam*.55*k);
      c=mix(c,fogC,1.-exp(-d*.00062));gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    const s = add(g, m); s.rotation.x = -Math.PI / 2; s.position.set(x0 - 1200 - (def.theme === 'kuko' ? 150 : 0), 0.15, (z0 + z1) / 2); upd.push((d, t) => (m.uniforms.t.value = t));
    // 灯台
    const lz = lerp(z0, z1, 0.3), lx = shore(lz) - 34, L = new Geo(); for (let k = 0; k < 6; k++) L.cyl(2.5 - k * 0.22, 2.7 - k * 0.22, 4, 0, 2 + k * 4, 0, k % 2 ? '#d8232a' : '#f6f6f2', 18); L.cyl(2.2, 2.2, 0.4, 0, 24.2, 0, '#2d3238', 18).cyl(1.1, 1.1, 2.4, 0, 25.6, 0, '#fff3c4', 12).cyl(0.1, 1.6, 1.6, 0, 27.6, 0, '#d8232a', 14); L.add(new THREE.IcosahedronGeometry(11, 2), mat4(0, -4, 0, 0, 1, 0.55, 1.2), '#8d8168');
    place(new THREE.Mesh(L.build(), matVC), lx, 2.5, lz);
    if (dark) glows.push({ p: [lx, 28, lz], c: COL('#fff0c0'), s: 26, i: 1.1 });
    // 風車
    if (def.theme === 'coast') {
    const tw = new Geo().cyl(0.7, 1.4, 52, 0, 26, 0, '#f3f4f5', 12).box(2, 2, 5, 0, 52.5, 0.6, '#f3f4f5').build(), bl = new Geo(); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; bl.add(new THREE.CylinderGeometry(0.18, 0.95, 25, 5), mat4(-Math.sin(a) * 12.5, Math.cos(a) * 12.5, 0, 0, 1, 1, 0.3, 0, a), '#f7f8f8'); } const bg = bl.build(), rot = [];
    [[0.35, 170], [0.5, 230], [0.62, 200], [0.76, 260]].forEach(([f, o]) => { const i = Math.round(f * N) % N; let x = T.x[i] + 150, z = T.z[i] - o * 0.3; if (!free(x, z, 25)) { x += 90; z += 60; } if (!free(x, z, 25)) return; const y = height(x, z) - 2, g3 = new THREE.Group(), b = new THREE.Mesh(bg, matVC); g3.add(new THREE.Mesh(tw, matVC), b); b.position.set(0, 52.5, 3.4); place(g3, x, y, z, -1.9); rot.push(b); });
    upd.push((d, t) => rot.forEach((b, k) => { b.rotation.z = t * 0.9 + k; b.updateMatrix(); }));
    }
    // 船
    const bo = new Geo().box(4, 2.4, 15, 0, 0.9, 0, '#f2f4f5').box(4.1, 0.7, 15.1, 0, 0.5, 0, '#0b50b0').box(3, 2.6, 4, 0, 3, -2, '#ffffff').box(2.4, 0.9, 0.1, 0, 3.4, 0.05, '#2f4a5c').cyl(0.08, 0.08, 6, 0, 6, -3, '#8d949c', 5).build(), ships = [];
    for (let k = 0; k < 5; k++) { const z = lerp(z0, z1, k / 4) + 60, m2 = place(new THREE.Mesh(bo, matVC), shore(z) - 150 - k * 47 % 160, 0, z, k * 1.3, 1.2); ships.push(m2); if (dark) glows.push({ p: [m2.position.x, 4.6, m2.position.z], c: COL('#ffd08a'), s: 8, i: 0.9 }); } upd.push((d, t) => ships.forEach((s2, k) => { s2.position.y = Math.sin(t * 0.8 + k) * 0.3; s2.rotation.z = Math.sin(t * 0.7 + k * 2) * 0.04; s2.updateMatrix(); }));
  }

  if (def.theme === 'sakura' || def.theme === 'maple') { // 鳥居
    const red = '#cf2f1d', f = def.theme === 'sakura' ? [0.37, 0.71] : [0.36, 0.78];
    for (const q of f) { let i = Math.round(q * N), k = 0; while (Math.abs(T.k[i % N]) > 0.004 && k++ < 160) i++; i %= N; if (T.tunnel[i]) continue; const hw = W + 1, g = new Geo(); for (const s of [-1, 1]) g.cyl(0.42, 0.5, 9, s * hw, 4.3, 0, red, 12, 0, s * 0.03).cyl(0.62, 0.7, 0.9, s * hw, 0.2, 0, '#2b2b2e', 12); g.box(hw * 2 + 1.6, 0.55, 0.45, 0, 7.1, 0, red).box(hw * 2 + 3.6, 0.6, 0.8, 0, 9, 0, red).box(hw * 2 + 4.4, 0.36, 1.1, 0, 9.45, 0, '#26272b'); const G2 = new THREE.Group(); G2.add(new THREE.Mesh(g.build(), matVC)); const b = signBoard(def.theme === 'sakura' ? '桜坂' : '楓峠', 1.5, 1.2, { bg: '#26272b', fg: '#f0c456' }); b.position.set(0, 8.05, -0.35); b.rotation.y = Math.PI; G2.add(b); place(G2, T.x[i], T.y[i], T.z[i], T.psi[i]); }
  }
  if (def.theme === 'sakura') { // 天守閣
    let bx = 0, bz = 0, bd = 0; for (let k = 0; k < 400; k++) { const x = lerp(x0, x1, rng()), z = lerp(z0, z1, rng()), d = near(x, z, 9).d; if (d > bd) { bd = d; bx = x; bz = z; } }
    const g = new Geo(), wall = '#f5f3ee', roof = '#46525c', y = 9; g.add(new THREE.CylinderGeometry(17, 23, y, 4, 1), mat4(0, y / 2 - 1, 0, Math.PI / 4), '#8f897d');
    [[21, 5.4], [17, 5], [13, 4.6], [9, 4.4]].reduce((h, [s, t], k) => { g.box(s, t, s * 0.86, 0, h + t / 2, 0, wall); for (let q = -2; q <= 2; q++) g.box(0.9, 1.4, s * 0.86 + 0.1, q * s * 0.17, h + t * 0.55, 0, '#33363b'); g.add(new THREE.CylinderGeometry(s * 0.42, s * 0.86, 2.3, 4, 1), mat4(0, h + t + 0.9, 0, Math.PI / 4, 1, 1, 0.92), roof); g.add(new THREE.CylinderGeometry(0.01, 2.6, 2.4, 3, 1), mat4(0, h + t + 1.2, s * 0.43, 0, 1, 1, 0.5), roof); return h + t + 1.5; }, y - 1); g.box(9, 0.7, 0.7, 0, y + 25.6, 0, '#c9a24a');
    place(new THREE.Mesh(g.build(), matVC), bx, height(bx, bz) - 1, bz, 0.5, clamp(bd / 60, 0.8, 1.35));
    const lan = [], cols = ['#ff5a3c', '#ffd28a']; for (const s of [-1, 1]) for (let i = N - 80; i < N + 120; i += 3) { const q = i % N; lan.push({ m: at(q, (wOf(q, s) + 1.9) * s, 3.5 + Math.sin(i * 0.52) * 0.3), c: COL(cols[(i / 3 | 0) % 2]) }); } inst(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshLambertMaterial({ emissive: 0x662200 }), lan);
    const po = []; for (const s of [-1, 1]) for (let i = N - 80; i < N + 120; i += 6) { const q = i % N; po.push(at(q, (wOf(q, s) + 1.9) * s)); } inst(new Geo().cyl(0.06, 0.07, 4.4, 0, 1.9, 0, '#5b4a3f', 6).build(), matVC, po);
  }
  if (['maple', 'coast', 'yuki', 'mori', 'tanada', 'kazan'].includes(def.theme)) { // 自販機・茶屋・山小屋
    const v = new Geo().box(1.15, 1.95, 0.8, -0.65, 0.97, 0, '#d8232a').box(1.15, 1.95, 0.8, 0.65, 0.97, 0, '#f4f4f2').build();
    [0.13, 0.44, 0.88].forEach((f, k) => { const s = spot(f, snow ? 7 : 4.6, 2); if (!s) return; const G2 = new THREE.Group(); G2.add(new THREE.Mesh(v, matVC)); for (const x of [-0.65, 0.65]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.0), new THREE.MeshBasicMaterial({ map: vendTexture(x > 0) })); p.position.set(x, 1.3, 0.41); G2.add(p); } place(G2, s.x, s.y + 0.4, s.z, s.face); glows.push({ p: [s.x + Math.sin(s.face), s.y + 1.7, s.z + Math.cos(s.face)], c: COL('#dfeaff'), s: 4, i: 0.35 }); });
    const h = new Geo(), wall = snow ? '#6b4a34' : '#7a5a3e', roof = snow ? '#f1f5ff' : def.theme === 'coast' ? '#4a7fb0' : '#3f4448'; h.box(9, 3.2, 6, 0, 1.6, 0, wall).box(9.1, 0.3, 6.1, 0, 0.15, 0, '#8b8579'); for (const s of [-1, 1]) h.box(10.4, 0.35, 4.6, 0, 4.25, s * 1.9, roof, 0, s * 0.62); h.box(9, 1.6, 0.5, 0, 3.6, 0, wall); for (const x of [-2.8, 0, 2.8]) h.box(1.5, 1.3, 0.1, x, 1.8, 3.02, '#ffd58a'); const hg = h.build();
    [0.07, 0.3, 0.48, 0.73, 0.92].forEach((f, k) => { const s = spot(f, 15 + k * 3, 9); if (s) { place(new THREE.Mesh(hg, matVC), s.x, s.y - 0.2, s.z, s.face); if (th.sun[1] < 0.3 || dark) glows.push({ p: [s.x + Math.sin(s.face) * 3.6, s.y + 1.7, s.z + Math.cos(s.face) * 3.6], c: COL('#ffb45a'), s: 9, i: 0.4 }); } });
  }
  if (snow) { // ロープウェイ
    const a = [x0 + 60, z0 - 60], b = [x1 - 40, z1 + 50], n = 5, P = []; for (let k = 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n), y = height(x, z); P.push([x, Math.max(y + 24, 70), z, y]); }
    const g = new Geo(); P.forEach(p => { if (free(p[0], p[2], 3)) g.box(1.2, p[1] - p[3] + 3, 1.2, p[0], (p[1] + p[3]) / 2 - 1, p[2], '#7b8496'); g.box(7, 0.6, 0.8, p[0], p[1] + 0.3, p[2], '#7b8496', Math.atan2(b[0] - a[0], b[1] - a[1])); }); add(g.build(), matVC, { castShadow: true });
    const cg = new Geo().box(2.4, 2.4, 3.2, 0, -3.4, 0, '#d8232a').box(2.44, 1.0, 2.7, 0, -3.1, 0, '#33465e').box(0.12, 2.6, 0.12, 0, -1.1, 0, '#555').build(), cabs = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(cg, matVC); group.add(m); cabs.push(m); }
    const lp = (u) => { const q = clamp(u, 0, 0.9999) * n, i = Math.floor(q), f = q - i, A = P[i], B = P[i + 1]; return [lerp(A[0], B[0], f), lerp(A[1], B[1], f) - Math.sin(f * Math.PI) * 4, lerp(A[2], B[2], f)]; }, ry = Math.atan2(b[0] - a[0], b[1] - a[1]);
    upd.push((d, t) => cabs.forEach((m, k) => { const u = mod(k / 10 + t * 0.006, 1), s = k % 2 ? 1 : -1, p = lp(s > 0 ? u : 1 - u); m.position.set(p[0] + Math.cos(ry) * 3 * s, p[1], p[2] - Math.sin(ry) * 3 * s); m.rotation.y = ry; m.updateMatrix(); }));
    const pts = []; for (const s of [-1, 1]) for (let k = 0; k < n * 12; k++) for (const u of [k / (n * 12), (k + 1) / (n * 12)]) { const p = lp(u); pts.push(p[0] + Math.cos(ry) * 3 * s, p[1], p[2] - Math.sin(ry) * 3 * s); } const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#4b5468' })));
  }

  if (night) cityWorld(w, free, place);
}
function vendTexture(alt) {
  const c = makeCanvas(96, 100), g = c.getContext('2d'); g.fillStyle = '#f2f7ff'; g.fillRect(0, 0, 96, 100); const p = ['#d8232a', '#0b50b0', '#ffc400', '#3a9a4a', '#e8762a', '#7a4a2a'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { g.fillStyle = p[(i * 5 + r * 3 + (alt ? 2 : 0)) % 6]; g.fillRect(6 + i * 12.5, 8 + r * 31, 8.5, 20); g.fillStyle = '#fff'; g.fillRect(6 + i * 12.5, 15 + r * 31, 8.5, 5); } return canvasTex(c, { repeat: false });
}
function cityWorld(w, free, place) {
  const { T, def, Q, N, W, rng, group, add, inst, chunked, at, wOf, near, plane, matVC, glows, refl, upd, x0, x1, z0, z1 } = w;
  // 街の地面(街路の灯り)
  const gc = makeCanvas(512, 512), g = gc.getContext('2d'); g.fillStyle = '#0c0e15'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#15171f'; for (const q of [0, 256]) { g.fillRect(q, 0, 46, 512); g.fillRect(0, q, 512, 46); }
  const r2 = makeRng(5); for (let k = 0; k < 420; k++) { const v = r2() < 0.5, l = [0, 256][r2() * 2 | 0] + (r2() < 0.5 ? 15 : 31), p = r2() * 512; g.fillStyle = l % 256 < 20 ? `rgba(255,70,50,${0.4 + r2() * 0.5})` : `rgba(255,236,200,${0.4 + r2() * 0.6})`; v ? g.fillRect(l, p, 3, 4) : g.fillRect(p, l, 4, 3); }
  for (const a of [0, 256]) for (let p = 24; p < 512; p += 48) for (const o of [2, 44]) for (const [x, y] of [[a + o, p], [p, a + o]]) { const q = g.createRadialGradient(x, y, 0, x, y, 15); q.addColorStop(0, 'rgba(255,190,110,.75)'); q.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = q; g.fillRect(x - 15, y - 15, 30, 30); }
  const gt = canvasTex(gc); gt.repeat.set(26, 26); const gr = add(new THREE.PlaneGeometry(4200, 4200), new THREE.MeshBasicMaterial({ map: gt, color: new THREE.Color(1.25, 1.2, 1.25) })); gr.rotation.x = -Math.PI / 2; gr.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  // 橋脚
  const pl = []; for (let i = 0; i < N; i += 18) if (!T.tunnel[i]) pl.push(at(i, 0, -8.6)); inst(new Geo().box(W * 1.7, 1.6, 2.2, 0, 5.4, 0, '#343743').box(4.2, 14, 2, 0, -1.5, 0, '#2b2e39').build(), matVC, pl);
  // ビル群
  // 夜のビルの壁面:階ごとの灯り、柱と梁、室内の奥行き
  const wt = [], wf = []; for (let v = 0; v < 3; v++) { const S = 512, c = makeCanvas(S, S), q = c.getContext('2d'), f = makeCanvas(S, S), a = f.getContext('2d'), rr = makeRng(v + 70); q.fillStyle = '#000'; q.fillRect(0, 0, S, S); a.fillStyle = ['#8f8a84', '#5f6670', '#9a8f80'][v]; a.fillRect(0, 0, S, S); const nx = [16, 32, 10][v], ny = [16, 16, 20][v], cw = S / nx, ch = S / ny, mx = [0.14, 0.05, 0.10][v], my = [0.30, 0.16, 0.34][v];
    for (let y = 0; y < ny; y++) { const row = rr(), warm = rr() < 0.45, off = row < 0.16 ? 0.12 : row < 0.62 ? 0.80 : 0.58; for (let x = 0; x < nx; x++) { const X = x * cw + cw * mx, Y = y * ch + ch * my * 0.5, w = cw * (1 - mx * 2), h = ch * (1 - my); a.fillStyle = `rgb(${18 + rr() * 14 | 0},${24 + rr() * 16 | 0},${34 + rr() * 20 | 0})`; a.fillRect(X, Y, w, h); if (rr() < off) { if (rr() < 0.3) { q.fillStyle = `rgba(90,110,150,${rr() * 0.10})`; q.fillRect(X, Y, w, h); } continue; } const b = 0.16 + Math.pow(rr(), 2.2) * 0.72, k = warm ? [255, 206 + rr() * 26, 150 + rr() * 40] : [214 + rr() * 30, 232 + rr() * 16, 255], gr = q.createLinearGradient(0, Y, 0, Y + h); gr.addColorStop(0, `rgba(${k.map(z => z | 0).join(',')},${b})`); gr.addColorStop(0.3, `rgba(${k.map(z => z | 0).join(',')},${b * 0.72})`); gr.addColorStop(1, `rgba(${k.map(z => z | 0).join(',')},${b * 0.30})`); q.fillStyle = gr; q.fillRect(X, Y, w, h); if (rr() < 0.35) { q.fillStyle = `rgba(0,0,0,${0.3 + rr() * 0.5})`; q.fillRect(X, Y, w, h * rr() * 0.6); } q.fillStyle = 'rgba(0,0,0,.35)'; for (let z = 0; z < 2; z++) q.fillRect(X + rr() * w, Y + h * (0.55 + rr() * 0.2), w * 0.14, h * 0.4); if (v !== 1) { q.fillStyle = 'rgba(0,0,0,.7)'; q.fillRect(X + w / 2 - 0.8, Y, 1.6, h); } } }
    wt.push(canvasTex(c, { aniso: Q.aniso })); wf.push(canvasTex(f, { aniso: Q.aniso })); }
  const bs = [new Geo(), new Geo(), new Geo()], caps = new Geo(), red = [], used = [];
  const build = (x, z, sx, sz, h, ry, v) => { const b = new THREE.BoxGeometry(sx, h, sz), u = b.attributes.uv, k = [23, 19, 25][v], ox = Math.floor(rng() * 8) / 8, oy = Math.floor(rng() * 8) / 8; for (let i = 0; i < 24; i++) { const f = i / 4 | 0, L = f < 2 ? sz : sx; if (f === 2 || f === 3) u.setXY(i, 0.001, 0.001); else u.setXY(i, ox + u.getX(i) * Math.round(L / k * 16) / 16, oy + u.getY(i) * Math.round(h / k * 16) / 16); } const m = mat4(x, h / 2, z, ry); bs[v].add(b, m, new THREE.Color(0.8 + rng() * 0.4, 0.8 + rng() * 0.35, 0.85 + rng() * 0.4)); caps.box(sx + 0.6, 1.2, sz + 0.6, x, h + 0.5, z, '#262a37', ry); if (rng() < 0.6) caps.box(sx * 0.4, 5, sz * 0.4, x, h + 2.6, z, '#20232e', ry); if (h > 62) red.push({ p: [x, h + 6, z], c: COL('#ff2a1a'), s: 5, i: 1.6 }); };
  for (let k = 0, t = 0; k < 330 && t < 4000; t++) {
    const i = rng() * N | 0, s = rng() < 0.5 ? -1 : 1, d = (W + 20 + Math.pow(rng(), 1.4) * 230) * s, x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d, sx = 16 + rng() * 22, sz = 16 + rng() * 22, r = Math.hypot(sx, sz) / 2; const nd = near(x, z, 8).d; if (nd < W + r + 5) continue;
    if (used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + r - 5)) continue; used.push([x, z, r]); build(x, z, sx, sz, 22 + Math.pow(rng(), 2.1) * 125 * sstep(10, 90, nd - W) + rng() * 24, T.psi[i], k % 3); k++;
  }
  bs.forEach((b, v) => add(b.build(), (m => { m.onBeforeCompile = s2 => { s2.vertexShader = 'varying float hW_;\n' + s2.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nhW_=position.y;'); s2.fragmentShader = 'varying float hW_;\n' + s2.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*(vec3(1.0,.66,.38)*1.1*exp(-max(hW_,0.)*.055)+vec3(.10,.105,.16));\n#include <opaque_fragment>'); }; return m; })(new THREE.MeshStandardMaterial({ map: wf[v], color: '#5a5c66', vertexColors: true, roughness: 0.35, metalness: 0.1, envMapIntensity: 0.8, emissive: 0xffffff, emissiveMap: wt[v], emissiveIntensity: 2.3 })))); add(caps.build(), matVC);
  // 街灯
  const LAMP = 16, lp = []; const lampC = COL('#ffd9a8');
  for (let i = 0; i < N; i += LAMP) { if (T.tunnel[i]) continue; const s = (i / LAMP) % 2 ? 1 : -1, d = (wOf(i, s) + 0.5) * s; lp.push(at(i, d, 0, s > 0 ? 0 : Math.PI)); const e = d - 2.6 * s, X = T.x[i] + T.nx[i] * e, Z = T.z[i] + T.nz[i] * e, y = plane(i, 0); glows.push({ p: [X, y + 8.9, Z], c: lampC, s: 9, i: 1.3 }); refl.push({ p: [X, y - 8.9, Z], c: lampC, s: 3.4, sy: 17, i: 1.0 }); }
  chunked(new Geo().cyl(0.09, 0.14, 9, 0, 4.5, 0, '#6d7280', 7).box(2.9, 0.1, 0.14, 1.35, 9, 0, '#6d7280').box(0.9, 0.1, 0.3, 2.5, 8.93, 0, '#ffffff').build(), matVC, lp);
  // ネオン看板
  const ads = [['峠コーラ', '#ff2f3f', '#fff'], ['ラーメン 八', '#ffb61e', '#2a0a06'], ['湾岸タイヤ', '#12c2ff', '#03202c'], ['ホテル 夜景', '#ff4fa0', '#fff'], ['カラオケ', '#7a4dff', '#fff'], ['整備 二十四時', '#35e08a', '#04231a']];
  for (let k = 0, i = 24; k < 30 && i < N; i += Math.round(N / 30), k++) { const s = k % 2 ? 1 : -1; let j = i % N; if (T.tunnel[j]) continue; const d = (W + 9) * s, x = T.x[j] + T.nx[j] * d, z = T.z[j] + T.nz[j] * d; if (near(x, z).d < W + 6) continue; const [t, bg, fg] = ads[k % 6], b = signBoard(t, 11, 4.4, { bg, fg, border: true, emis: 1.25 }), y = T.y[j] + 6.5; b.position.set(x, y, z); b.rotation.y = T.psi[j] + Math.PI - s * 0.55; group.add(b); const pg = new Geo().cyl(0.3, 0.3, y - 2, x, (y - 2) / 2, z, '#3a3e4b', 6).box(11.4, 4.8, 0.3, x + Math.sin(T.psi[j] - s * 0.55) * 0.25, y, z + Math.cos(T.psi[j] - s * 0.55) * 0.25, '#1c1f2a', T.psi[j] + Math.PI - s * 0.55); add(pg.build(), matVC); refl.push({ p: [x, T.y[j] - 6.5, z], c: COL(bg), s: 17, sy: 22, i: 0.9 }); glows.push({ p: [x, y, z], c: COL(bg), s: 34, i: 0.5 }); }
  // 主塔のある橋
  { let best = 0, bi = 0; for (let i = 0; i < N; i += 5) { let q = 0; for (let k = -70; k <= 70; k += 5) q = Math.max(q, Math.abs(T.k[mod(i + k, N)]), T.tunnel[mod(i + k, N)] ? 1 : 0); const v = 1 / (q + 0.001); if (v > best) { best = v; bi = i; } }
    for (const o of [-34, 34]) { const i = mod(bi + o, N), hw = W + 1.4, g2 = new Geo(); for (const s of [-1, 1]) g2.box(1.7, 62, 2.4, s * hw, 18, 0, '#e4e6ee', 0, 0, s * 0.02); for (const y of [13, 30, 46]) g2.box(hw * 2, 2, 1.8, 0, y, 0, '#e4e6ee'); const m = new THREE.Mesh(g2.build(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#5b78d8', emissiveIntensity: 0.35 })); place(m, T.x[i], T.y[i], T.z[i], T.psi[i]); for (const s of [-1, 1]) red.push({ p: [T.x[i] + T.nx[i] * hw * s, T.y[i] + 50, T.z[i] + T.nz[i] * hw * s], c: COL('#ff3322'), s: 5, i: 1.6 }); }
    const pts = [], P = (k, s) => { const i = mod(bi + k, N), q = (Math.abs(k) - 34) / 34, y = Math.abs(k) <= 34 ? 8 + 39 * (k / 34) ** 2 : 47 * (1 - q) ** 1.6 + 1; return [T.x[i] + T.nx[i] * (W + 1.4) * s, T.y[i] + y, T.z[i] + T.nz[i] * (W + 1.4) * s]; };
    for (const s of [-1, 1]) for (let k = -66; k < 66; k += 2) { const a = P(k, s), b = P(k + 2, s); pts.push(...a, ...b, ...a, a[0], T.y[mod(bi + k, N)] + 1, a[2]); if (k % 4 === 0) glows.push({ p: a, c: COL('#a8c8ff'), s: 1.7, i: 1.1 }); } const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); group.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#8f9bc4' }))); }
  // 電波塔と観覧車
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; { const g2 = new Geo(), or = '#ff6a2a', H = 150; const hw = y => 24 * Math.pow(1 - y / H, 1.9) + 1.3; for (let y = 0; y < H - 8; y += 9) { const a = hw(y), b = hw(y + 9); for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const A = new V3(sx * a, y, sz * a), B = new V3(sx * b, y + 9, sz * b); beam(g2, A, B, 0.55, y > 90 ? '#fff' : or); beam(g2, A, new V3(-sx * b, y + 9, sz * b), 0.25, or); beam(g2, A, new V3(sx * b, y + 9, -sz * b), 0.25, or); } } g2.box(15, 5, 15, 0, 62, 0, '#fff2dc').box(6, 4, 6, 0, 108, 0, '#fff2dc').cyl(0.2, 0.9, 26, 0, 160, 0, '#fff', 6); const m = new THREE.Mesh(g2.build(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: '#ff7a30', emissiveIntensity: 0.75 })); place(m, cx + 40, 0, cz - 20); red.push({ p: [cx + 40, 172, cz - 20], c: COL('#ff3322'), s: 9, i: 1.8 }, { p: [cx + 40, 62, cz - 20], c: COL('#ff9a50'), s: 90, i: 0.35 }); }
  { const i = Math.round(N * 0.78) % N, s = -1; let x = T.x[i] + T.nx[i] * 95 * s, z = T.z[i] + T.nz[i] * 95 * s; const R = 40, list = [], n = 48, cols = ['#35d0ff', '#ff4fa0', '#ffd24a', '#6dff9a']; for (let k = 0; k < n; k++) for (const r of [1, 0.72, 0.42]) list.push({ p: [Math.cos(k / n * TAU) * R * r, Math.sin(k / n * TAU) * R * r, 0], c: COL(cols[(k / 6 | 0) % 4]), s: 3, i: 1.1 }); const f = new GlowField(list, glowTexture()), h = new THREE.Group(); h.add(f.mesh); h.position.set(x, R + 6, z); h.rotation.y = T.psi[i] + 0.6; group.add(h); const g2 = new Geo(); beam(g2, new V3(-16, -R - 6, 0), new V3(), 1.2, '#cfd6ea'); beam(g2, new V3(16, -R - 6, 0), new V3(), 1.2, '#cfd6ea'); for (let k = 0; k < 16; k++) beam(g2, new V3(), new V3(Math.cos(k / 16 * TAU) * R, Math.sin(k / 16 * TAU) * R, 0), 0.25, '#7f8cb4'); h.add(new THREE.Mesh(g2.build(), matVC)); upd.push((d, t) => { f.mesh.rotation.z = t * 0.08; f.mesh.updateMatrix(); }); }
  glows.push(...red);
}
function beam(g, a, b, r, col) { const d = b.clone().sub(a), l = d.length(), m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize()), new V3(1, 1, 1)); g.add(new THREE.BoxGeometry(r * 2, l, r * 2), m, col); }
