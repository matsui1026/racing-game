// ───────── 走りの途中で現れる目印:関門、ゴール、停止線 ─────────
/* 道をまたぐ門。at(i) で、道のり上の好きな場所へ動かせる */
function makeGate(T, th, label, o = {}) {
  const G = new THREE.Group(), g = new Geo(), w = T.hw + 1.5, h = 5.4, e = th.night ? 0.95 : 0.4; for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) g.cyl(0.17, 0.17, 0.76, s * w, k * 0.76, 0, k % 2 ? '#f4f5f6' : o.pole || '#d7261b', 12); g.box(0.9, 0.6, 0.9, s * w, 0.1, 0, '#6a6e74'); } g.box(w * 2, 0.16, 0.16, 0, h + 0.62, -0.04, '#e8eaec'); g.box(w * 2, 0.16, 0.16, 0, h - 1.5, -0.04, '#e8eaec');
  const pm = new THREE.MeshLambertMaterial({ vertexColors: true }), poles = new THREE.Mesh(g.build(), pm); G.add(poles); const bw = Math.min(w * 2 - 1, 7.6), mk = t => { const b = signBoard(t, bw, 2.1, { bg: o.bg || '#0b50b0', border: true, emis: e }); b.position.set(0, h - 0.44, -0.14); b.rotation.y = Math.PI; const c = b.clone(); c.rotation.y = 0; c.position.z = 0.14; return [b, c]; }; G.add(...mk(label));
  // 路面の帯。遠くからでも場所がわかる
  const n = 14, P = new Float32Array((n + 1) * 6), I = []; for (let k = 0; k < n; k++) I.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 2, k * 2 + 1, k * 2 + 3); const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(P, 3)); sg.setIndex(I); const sm = new THREE.MeshBasicMaterial({ color: o.line || '#ffc400', transparent: true, opacity: th.night ? 0.75 : 0.9, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), strip = new THREE.Mesh(sg, sm); strip.frustumCulled = false; const root = new THREE.Group(); root.add(G, strip);
  return {
    root, at(i, lw = 0.8) { i = mod(Math.round(i), T.N); G.position.set(T.x[i], T.y[i], T.z[i]); G.rotation.y = T.psi[i]; G.scale.y = T.tunnel[i] ? 0.86 : 1; for (let k = 0; k <= n; k++) { const d = lerp(-T.hw, T.hw, k / n), x = T.x[i] + T.nx[i] * d, z = T.z[i] + T.nz[i] * d; for (const s of [0, 1]) { const o = (k * 2 + s) * 3, q = (s - 0.5) * lw; P[o] = x + T.tx[i] * q; P[o + 1] = surfaceY(T, i, x, z) + 0.03; P[o + 2] = z + T.tz[i] * q; } } sg.attributes.position.needsUpdate = true; return this; },
    post(v) { G.visible = v; return this; }, dispose() { root.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); } }); },
  };
}
