// ───────── エフェクト ─────────
class Particles { // CPU制御のビルボード(煙・火花・炎)
  constructor(max, tex, additive) {
    this.max = max; this.n = 0; this.p = Array.from({ length: max }, () => ({ l: 0 })); this.k = 0;
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.v = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); for (const x of [this.a, this.b, this.v]) x.setUsage(THREE.DynamicDrawUsage); g.setAttribute('a', this.a); g.setAttribute('b', this.b); g.setAttribute('vel', this.v); g.instanceCount = 0; this.g = g;
    const m = new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: 'attribute vec4 a,b;attribute vec3 vel;varying vec2 v;varying vec4 c;void main(){v=uv;c=b;vec4 m=modelViewMatrix*vec4(a.xyz,1.);vec3 s=(viewMatrix*vec4(vel,0.)).xyz;float L=length(s.xy);if(L>.001){vec2 d=s.xy/L;m.xy+=d*position.y*(a.w+L)+vec2(-d.y,d.x)*position.x*a.w;}else m.xy+=position.xy*a.w;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform sampler2D t;varying vec2 v;varying vec4 c;void main(){float k=texture2D(t,v).a*c.a;if(k<.004)discard;gl_FragColor=vec4(c.rgb,k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  emit(o) { const p = this.p[this.k]; this.k = (this.k + 1) % this.max; Object.assign(p, { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, l: 1, L: 1, s: 1, gs: 0, r: 1, g: 1, b: 1, al: 1, gr: 0, st: 0, drag: 0 }, o); p.L = p.l; }
  update(dt) {
    let n = 0; const A = this.a.array, B = this.b.array, V = this.v.array;
    for (const p of this.p) { if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) continue; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const t = p.l / p.L; A.set([p.x, p.y, p.z, p.s + p.gs * (1 - t)], n * 4); B.set([p.r, p.g, p.b, p.L === 9 ? p.al : p.al * Math.min(1, t * 1.6) * Math.min(1, (1 - t) * 9 + 0.2)], n * 4); V.set([p.vx * p.st, p.vy * p.st, p.vz * p.st], n * 3); n++; }
    this.g.instanceCount = n; this.a.needsUpdate = this.b.needsUpdate = this.v.needsUpdate = true;
  }
  clear() { for (const p of this.p) p.l = 0; }
  dispose() { this.g.dispose(); this.mesh.material.dispose(); }
}
class Skids {
  constructor(max = 700) {
    this.max = max; this.k = 0; this.last = new Map(); const g = new THREE.BufferGeometry(); this.P = new Float32Array(max * 12); this.C = new Float32Array(max * 16); const I = []; for (let i = 0; i < max; i++) I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3);
    this.pa = new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage); this.ca = new THREE.BufferAttribute(this.C, 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', this.pa); g.setAttribute('color', this.ca); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.snow = false;
  }
  mark(key, x, y, z, nx, nz, w, a) { // nx,nz:横方向
    const l = this.last.get(key); if (a <= 0.02) { if (l) this.last.delete(key); return; }
    const e = [x - nx * w, y, z - nz * w, x + nx * w, y, z + nz * w, a]; if (!l) { this.last.set(key, e); return; }
    if ((l[0] - e[0]) ** 2 + (l[2] - e[2]) ** 2 < 0.2) return;
    const k = this.k; this.k = (k + 1) % this.max; this.P.set([l[0], l[1], l[2], l[3], l[4], l[5], e[0], e[1], e[2], e[3], e[4], e[5]], k * 12); const c = this.col || (this.snow ? [0.36, 0.42, 0.55] : [0.012, 0.012, 0.014]); for (let j = 0; j < 4; j++) this.C.set([...c, (j < 2 ? l[6] : a) * 0.62], k * 16 + j * 4);
    this.pa.addUpdateRange(k * 12, 12); this.ca.addUpdateRange(k * 16, 16); this.pa.needsUpdate = this.ca.needsUpdate = true; this.last.set(key, e);
  }
  clear() { this.P.fill(0); this.C.fill(0); this.pa.clearUpdateRanges(); this.ca.clearUpdateRanges(); this.pa.needsUpdate = this.ca.needsUpdate = true; this.last.clear(); }
}
function weather(theme, Q, lum = 0.95) { // 花びら・紅葉・雪・霧雨。頂点シェーダだけで動く
  const conf = { take: { n: 150, s: 0.07, v: [0.5, -0.8, 0.3], c: ['#b8c85a', '#9cb048', '#d8d07a'], flut: 1.1 }, keikoku: { n: 260, s: 0.028, v: [3.4, 0.05, 1.8], c: ['#e0a878', '#d8946a'], flut: 0.5 }, sakura: { n: 420, s: 0.085, v: [1.3, -1.0, 0.8], c: ['#ffd9e4', '#ffc2d4', '#fff0f4'], flut: 1 }, maple: { n: 260, s: 0.13, v: [1.6, -1.3, 1.0], c: ['#e2521f', '#f09a2a', '#c93a22'], flut: 1 }, yuki: { n: 900, s: 0.05, v: [1.2, -2.2, 0.6], c: ['#ffffff'], flut: 0.25 }, drizzle: { n: 520, s: 0.012, v: [0.6, -13, 0.4], c: ['#9db4e8'], flut: 0, rain: 1 }, rain: { n: 1100, s: 0.012, v: [1.4, -15, 0.8], c: ['#c8d4e4'], flut: 0, rain: 1 }, mori: { n: 150, s: 0.022, v: [0.4, -0.12, 0.3], c: ['#fff6d8', '#e8f0d0'], flut: 1 }, tanada: { n: 70, s: 0.03, v: [0.9, 0.1, 0.5], c: ['#ffffff', '#fff6c8'], flut: 1.4 }, sakyu: { n: 620, s: 0.03, v: [9.5, -0.3, 5.5], c: ['#e8cc98', '#d8b67c'], flut: 0.3 }, ember: { n: 320, s: 0.03, v: [1.1, 1.3, 0.6], c: ['#ff8a2a', '#ff5a1a', '#6a5a58'], flut: 0.8, lum: 2.6 } }[theme]; if (!conf) return null;
  const n = conf.n * Q.parts | 0, g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), R = makeRng(8); g.index = q.index; g.setAttribute('position', q.attributes.position); const s = new Float32Array(n * 4), c = new Float32Array(n * 3), cs = conf.c.map(COL); for (let i = 0; i < n; i++) { s.set([R(), R(), R(), R()], i * 4); const k = cs[R() * cs.length | 0]; c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('sd', new THREE.InstancedBufferAttribute(s, 4)); g.setAttribute('cl', new THREE.InstancedBufferAttribute(c, 3)); g.instanceCount = n;
  const m = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, cam: { value: new V3() }, rel: { value: new V3() }, light: { value: conf.lum || lum } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 sd;attribute vec3 cl;uniform float t,light;uniform vec3 cam,rel;varying vec4 c;varying vec2 u;void main(){u=position.xy;vec3 B=vec3(34.,15.,34.);vec3 V=vec3(${conf.v.map(x => x.toFixed(2)).join(',')});float a=t*(1.5+sd.w*2.)+sd.x*40.;vec3 p=sd.xyz*B+V*t*(.7+sd.w*.6)+vec3(sin(a),sin(a*.7)*.4,cos(a*.8))*${(conf.flut * 0.8).toFixed(2)};p=mod(p-cam+B*.5,B)-B*.5;float d=length(p);vec3 w=p+cam;
      vec3 q;${conf.rain ? 'vec3 vr=V-rel;vec3 dir=normalize(vr);vec3 sdv=normalize(cross(dir,normalize(p+vec3(.001))));q=dir*position.y*length(vr)*.028+sdv*position.x*.014;' : `float s=${conf.s.toFixed(3)}*(.6+sd.w*.8);vec3 k1=vec3(cos(a),sin(a*1.3)*.6,sin(a)),k2=normalize(vec3(sin(a*.9),1.,cos(a*1.1)));q=(k1*position.x+k2*position.y)*s*2.${theme === 'yuki' ? '-rel*position.y*.012' : '-rel*position.y*.004'};`}
      c=vec4(cl*light,smoothstep(17.,11.,d)*smoothstep(.6,2.2,d)*${conf.rain ? '.28' : '.95'});gl_Position=projectionMatrix*viewMatrix*vec4(w+q,1.);}`,
    fragmentShader: `varying vec4 c;varying vec2 u;void main(){float k=${conf.rain ? '1.' : '1.-smoothstep(.32,.5,length(u*vec2(1.,1.25)))'};if(k*c.a<.01)discard;gl_FragColor=vec4(c.rgb,c.a*k);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 7; return { mesh, set(t, cam, rel) { m.uniforms.t.value = t; m.uniforms.cam.value.copy(cam); m.uniforms.rel.value.copy(rel); } };
}
class LineAssist { // 走行ライン表示:青=全開 黄=注意 赤=減速
  constructor() { const s = new THREE.Shape(); [[-0.34, -0.7], [0, -0.36], [0.34, -0.7], [0.34, 0.1], [0, 0.44], [-0.34, 0.1]].forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](...p)); const g = new THREE.ShapeGeometry(s); g.rotateX(Math.PI / 2); this.N = 34; this.mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), this.N); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.c = new THREE.Color(); this.cb = COL('#38a8ff'); this.cy = COL('#ffc400'); this.cr = COL('#ff2a1a'); }
  update(c, T, prof) { const V = carSpeed(c), st = 2, base = Math.floor((c.idx + 5) / st) * st; let v = V; for (let k = 0; k < this.N; k++) { const i = mod(base + k * st, T.N), d = T.line[i], over = V - prof[i], need = over > 0 ? (V * V - prof[i] ** 2) / (2 * Math.max(4, (k * st + 5) * T.ds)) : 0; const m = mat4(T.x[i] + T.nx[i] * d, T.y[i] + T.bank[i] * d + 0.03, T.z[i] + T.nz[i] * d, T.psi[i], 1, 1, 1, -Math.atan(T.grade[i]), 0); this.mesh.setMatrixAt(k, m); const q = clamp(need / (c.spec.grip * T.mu[i] * 8.2), 0, 1); q < 0.45 ? this.c.copy(this.cb).lerp(this.cy, q / 0.45) : this.c.copy(this.cy).lerp(this.cr, (q - 0.45) / 0.4 > 1 ? 1 : (q - 0.45) / 0.4); this.mesh.setColorAt(k, this.c); } this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true; void v; }
}
