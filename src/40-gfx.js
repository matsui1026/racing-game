// ───────── 描画基盤:テーマ、空、フォグ、テクスチャ ─────────
const V3 = THREE.Vector3, COL = (c) => new THREE.Color(c);
const QUAL = { // 画質プリセット
  low: { dpr: 1, shadow: 0, trees: 0.45, grass: 0, post: false, sky: 512, parts: 0.5, aniso: 2, clear: false },
  mid: { dpr: 1.5, shadow: 1024, trees: 0.8, grass: 0.6, post: false, sky: 768, parts: 0.8, aniso: 4, clear: false },
  high: { dpr: 2, shadow: 1536, trees: 1, grass: 1, post: true, sky: 1024, parts: 1, aniso: 8, clear: true },
};

const THEMES = {
  coast: { sun: [0.45, 0.72, -0.5], sunC: '#fff3dc', sunI: 3.3, hemiS: '#a9d4ff', hemiG: '#8a8f6a', hemiI: 1.15, env: 0.75, top: '#1262c4', mid: '#5fb0ee', hor: '#d6eefa', fog: '#bfe0f0', fogSun: '#fff2d8', fogD: 0.00125, cloud: 0.42, cloudC: '#ffffff', cloudS: '#9fbcd6', expo: 0.92, ridge: '#7fa6b8', fuji: 1.0, fujiAz: 2.6, bloom: 0.25,
    ground: ['#5c8a35', '#7ba046', '#a3a05c'], rock: '#8d8168', hill: 34, asphalt: '#5b5b5a', wall: 'guard', center: 'yellow' },
  sakura: { sun: [-0.5, 0.55, -0.45], sunC: '#fff0e0', sunI: 2.7, hemiS: '#dfe6ff', hemiG: '#a99a86', hemiI: 1.35, env: 0.85, top: '#3f86d2', mid: '#93c0ea', hor: '#fbe3e6', fog: '#f0dfe4', fogSun: '#fff0dc', fogD: 0.0016, cloud: 0.44, cloudC: '#ffffff', cloudS: '#cfc6da', expo: 0.9, ridge: '#b2b5cc', fuji: 1.25, fujiAz: 3.1, bloom: 0.3,
    ground: ['#6d9440', '#86a84c', '#9aac58'], rock: '#958b7c', hill: 22, asphalt: '#525255', wall: 'circuit', center: 'none' },
  maple: { sun: [-0.72, 0.235, -0.42], sunC: '#ffb066', sunI: 4.1, hemiS: '#a89ad0', hemiG: '#8a5a38', hemiI: 1.45, env: 0.75, top: '#33508f', mid: '#c98a86', hor: '#ffc583', fog: '#d8a184', fogSun: '#ffc97c', fogD: 0.0019, cloud: 0.5, cloudC: '#ffb98a', cloudS: '#74608e', expo: 0.95, ridge: '#7f6788', fuji: 0, fujiAz: 0, bloom: 0.45,
    ground: ['#8a6a30', '#a57834', '#6d6b34'], rock: '#7b6a5a', hill: 66, asphalt: '#494a4e', wall: 'guard', center: 'yellow' },
  yuki: { sun: [0.62, 0.27, 0.5], sunC: '#ffc9ae', sunI: 3.0, hemiS: '#a8bdf0', hemiG: '#b9c0dc', hemiI: 1.25, env: 0.75, top: '#2f56a5', mid: '#97a9dc', hor: '#ffd9cc', fog: '#cfcfe4', fogSun: '#efc0ac', fogD: 0.0015, cloud: 0.4, cloudC: '#ffd9cf', cloudS: '#8f98c4', expo: 0.86, ridge: '#a5aed4', fuji: 0.0, fujiAz: 0, bloom: 0.35,
    ground: ['#eef2fb', '#e2e9f6', '#d8e1f2'], rock: '#7e8296', hill: 60, asphalt: '#c3cbd9', wall: 'snow', center: 'none' },
  wangan: { sun: [0.3, 0.7, 0.4], sunC: '#9fb4ff', sunI: 0.55, hemiS: '#5a6cae', hemiG: '#5a4650', hemiI: 1.9, env: 0.9, top: '#04060f', mid: '#0d1430', hor: '#3b2c4c', fog: '#1a1a33', fogSun: '#1d1d38', fogD: 0.0017, cloud: 0.25, cloudC: '#2c2744', cloudS: '#0b0d1c', expo: 1.1, ridge: '#141631', fuji: 0, fujiAz: 0, night: 1, bloom: 0.95,
    ground: ['#14161d', '#171a22', '#12141a'], rock: '#20222c', hill: 0, asphalt: '#50525b', wall: 'city', center: 'dash' },
};

// フォグに太陽方向の色を混ぜる(標準シェーダの断片を差し替え)
function patchFog(th) {
  const s = new V3(...th.sun).normalize(), c = COL(th.fogSun), v = (a) => `vec3(${a.map(x => x.toFixed(5)).join(',')})`;
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogDir;\n#endif';
  THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vFogDepth = length(mvPosition.xyz); vFogDir = mvPosition.xyz * mat3(viewMatrix);\n#endif';
  THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogDir;\n uniform float fogDensity;\n#endif';
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    float fogFactor = 1.0 - exp(-fogDensity*fogDensity*vFogDepth*vFogDepth*0.55 - fogDensity*vFogDepth*0.42);
    float fs_ = pow(max(dot(normalize(vFogDir), ${v([s.x, s.y, s.z])}), 0.0), 5.0);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor, ${v([c.r, c.g, c.b])}, fs_), fogFactor);
  #endif`;
}

const GLSL_NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.7);a*=.5;}return s;}`;

function skyMaterial(th) {
  const c = k => COL(th[k]);
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: c('top') }, mid: { value: c('mid') }, hor: { value: c('hor') }, fogC: { value: c('fog') }, fogS: { value: c('fogSun') }, sunC: { value: c('sunC') }, sun: { value: new V3(...th.sun).normalize() }, cc: { value: c('cloudC') }, cs: { value: c('cloudS') }, rid: { value: c('ridge') }, cloud: { value: th.cloud }, fuji: { value: th.fuji }, faz: { value: th.fujiAz }, night: { value: th.night || 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,hor,fogC,fogS,sunC,sun,cc,cs,rid;uniform float cloud,fuji,faz,night;${GLSL_NOISE}
    void main(){vec3 v=normalize(d);float y=v.y;float sd=max(dot(v,sun),0.);
      vec3 col=mix(hor,mid,smoothstep(0.,.22,y));col=mix(col,top,smoothstep(.12,.75,y));
      col+=sunC*(pow(sd,6.)*.14+pow(sd,48.)*.32)*(1.-night*.85);
      if(night<.5) col+=sunC*(smoothstep(.99945,.9997,sd)*26.+pow(sd,900.)*3.);
      else {vec2 sp=vec2(atan(v.x,v.z)*90.,y*140.);float st=step(.985,h21(floor(sp)))*smoothstep(.16,.0,length(fract(sp)-.5));col+=st*vec3(.7,.8,1.)*smoothstep(.12,.6,y)*1.6;
        col+=vec3(1.,.93,.8)*smoothstep(.9988,.9992,sd)*2.2;}
      if(y>.01){vec2 p=v.xz/(y+.12)*1.25;float n=fb(p+fb(p*1.7)*.35);float m=smoothstep(1.-cloud,1.-cloud+.34,n+.28)*smoothstep(.01,.16,y);
        float lit=clamp(fb(p+sun.xz*.22)-n+.55,0.,1.);vec3 k=mix(cc,cs,lit*lit*1.5);k+=sunC*pow(sd,10.)*.45*(1.-night);col=mix(col,k,clamp(m*.9,0.,1.));}
      float az=atan(v.x,v.z);
      if(fuji>.0){float da=az-faz;da=mod(da+3.14159,6.28318)-3.14159;float a=abs(da)/.36;float hh=.15*fuji*(1.-pow(clamp(a,0.,1.),.5));hh=min(hh,.112*fuji+.003*vn(vec2(da*120.,2.)));hh+=.002*vn(vec2(da*60.,0.));
        if(a<1.&&y<hh){float line=.062*fuji+.03*(vn(vec2(da*90.,5.))-.5)+.014*vn(vec2(da*230.,1.));vec3 mt=mix(rid*.82,mix(cc,vec3(1.),.4)*(.8+.25*smoothstep(-.1,.1,da*sign(sun.x+.001))),smoothstep(line-.008,line+.012,y));col=mix(mt,mix(fogC,fogS,pow(sd,5.)),(1.-smoothstep(-.01,.1,y))*.75+.14);}}
      for(int i=0;i<3;i++){float f=float(i);vec2 q=vec2(cos(az),sin(az))*(3.+f*2.3)+f*7.;float r=(.075-.02*f)*(.35+1.2*fb(q))*(1.-night*.75);
        if(y<r){vec3 m=mix(rid,rid*.72,f/2.);col=mix(m,mix(fogC,fogS,pow(sd,5.)),.62-.16*f);}}
      if(night>.5){for(int i=0;i<2;i++){float f=float(i);float w=150.-f*60.;float b=floor(az*w);float r=(.035+.075*h21(vec2(b,f+2.))*h21(vec2(b,9.)))*(1.+f*.5);
        if(y<r){vec2 g=vec2(fract(az*w)*6.,y*(420.-f*140.));float on=step(.62,h21(floor(g)+b*13.7+f));vec3 wc=mix(vec3(1.,.78,.45),vec3(.6,.8,1.),step(.6,h21(vec2(b,1.))));col=mix(vec3(.03,.034,.07),vec3(.09,.08,.15),1.-y/r)+wc*on*(.28+f*.3)*step(.004,y);}}}
      col=mix(col,mix(fogC,fogS,pow(sd,5.)*.8),1.-smoothstep(-.03,.02,y));
      gl_FragColor=vec4(col,1.);}`,
  });
}

function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c, { repeat = true, srgb = true, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t;
}
function grain(ctx, w, h, amt, rng, scale = 1) { // 粒状ノイズを重ねる
  const im = ctx.getImageData(0, 0, w, h), a = im.data;
  for (let y = 0; y < h; y += scale) for (let x = 0; x < w; x += scale) {
    const n = (rng() - 0.5) * amt;
    for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) { const p = ((y + j) * w + x + i) * 4; a[p] += n; a[p + 1] += n; a[p + 2] += n; }
  }
  ctx.putImageData(im, 0, 0);
}

// 路面:横=道幅、縦=24m
function roadTexture(th, def, aniso) {
  const W = 512, H = 1024, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(def.seed);
  const mpx = W / (def.hw * 2), snow = def.theme === 'yuki';
  g.fillStyle = th.asphalt; g.fillRect(0, 0, W, H);
  const wrapBlob = (x, y, rx, ry, col) => { for (const o of [-H, 0, H]) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(x, y + o); g.scale(rx, ry); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); } };
  for (let i = 0; i < 46; i++) wrapBlob(rng() * W, rng() * H, 20 + rng() * 90, 40 + rng() * 190, rng() < 0.5 ? `rgba(0,0,0,${snow ? 0.05 : 0.10})` : `rgba(255,255,255,${snow ? 0.22 : 0.06})`);
  // 走行ラインの擦れ
  for (const u of [0.18, 0.33, 0.67, 0.82]) {
    const gr = g.createLinearGradient((u - 0.055) * W, 0, (u + 0.055) * W, 0), k = snow ? 'rgba(96,112,146,.34)' : 'rgba(10,10,14,.15)';
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, k); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect((u - 0.055) * W, 0, 0.11 * W, H);
  }
  if (!snow) {
    g.strokeStyle = 'rgba(12,12,15,.5)'; g.lineWidth = 1.6; // 補修跡のひび
    for (let i = 0; i < 7; i++) { let x = rng() * W, y = rng() * H; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 14; j++) { x += (rng() - 0.5) * 26; y += rng() * 26; g.lineTo(x, y); } g.stroke(); }
    if (def.theme === 'maple' || def.theme === 'coast') { g.fillStyle = 'rgba(20,20,24,.22)'; g.fillRect(W * 0.56, H * 0.2, W * 0.36, H * 0.17); }
  }
  const lineW = Math.max(5, 0.17 * mpx), e = 0.42 * mpx, paint = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (!snow) {
    paint(e, 0, lineW, H, 'rgba(238,238,232,.93)'); paint(W - e - lineW, 0, lineW, H, 'rgba(238,238,232,.93)');
    if (th.center === 'yellow') paint(W / 2 - lineW / 2, 0, lineW, H, 'rgba(244,178,30,.95)');
    if (th.center === 'dash') for (const u of [1 / 3, 2 / 3]) for (let i = 0; i < 2; i++) paint(u * W - lineW / 2, i * H / 2, lineW, H * 0.22, 'rgba(232,234,240,.9)');
    // 擦れたペイント
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(60,62,66,${rng() * 0.35})`; const x = [e, W - e - lineW, W / 2 - lineW / 2][i % 3]; g.fillRect(x + rng() * lineW, rng() * H, 1 + rng() * 2, 1 + rng() * 5); }
    g.globalCompositeOperation = 'source-over';
  } else for (let i = 0; i < 260; i++) wrapBlob(rng() < 0.5 ? rng() * W * 0.13 : W - rng() * W * 0.13, rng() * H, 10 + rng() * 26, 14 + rng() * 34, 'rgba(246,249,255,.75)');
  grain(g, W, H, snow ? 12 : 26, rng, 1);
  return canvasTex(c, { aniso });
}
function groundTexture(th, snow, aniso) { // 明度のみの地面ディテール(頂点色に乗算)
  const S = 256, c = makeCanvas(S, S), g = c.getContext('2d'), rng = makeRng(99);
  g.fillStyle = snow ? '#f2f2f4' : '#cfcfcf'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < (snow ? 200 : 2600); i++) {
    const v = snow ? 225 + rng() * 30 : 130 + rng() * 125; g.strokeStyle = g.fillStyle = `rgba(${v},${v},${v},${snow ? 0.3 : 0.55})`;
    const x = rng() * S, y = rng() * S; if (snow) { g.beginPath(); g.arc(x, y, 3 + rng() * 10, 0, 7); g.fill(); } else { g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 8, y - 3 - rng() * 8); g.stroke(); }
  }
  grain(g, S, S, snow ? 10 : 30, rng);
  return canvasTex(c, { aniso });
}
// 葉のかたまり(左上8pxは芯用の不透明部分)
function leafTexture(kind) {
  const S = 256, c = makeCanvas(S, S), g = c.getContext('2d'), rng = makeRng(kind.length * 31 + 5);
  if (kind === 'needle') {
    for (let i = 0; i < 1500; i++) { const x = rng() * S, y = Math.pow(rng(), 0.8) * S * 0.86, v = 150 + rng() * 105; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2 + rng() * 2.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 18, y + 14 + rng() * 26); g.stroke(); }
    g.fillStyle = '#bbb'; g.fillRect(0, 0, S, S * 0.55); for (let i = 0; i < 700; i++) { const v = 130 + rng() * 125; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 2; const x = rng() * S, y = rng() * S * 0.55; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rng() - 0.5) * 12, y + 20); g.stroke(); }
  } else if (kind === 'palm') {
    g.strokeStyle = '#ddd'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, S / 2); g.lineTo(S, S / 2); g.stroke();
    for (let i = 0; i < 74; i++) { const x = 6 + i * 3.4, l = Math.sin(Math.PI * Math.min(1, x / S * 0.9 + 0.1)) * S * 0.46; for (const s of [-1, 1]) { const v = 150 + rng() * 100; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 4.4; g.beginPath(); g.moveTo(x, S / 2); g.quadraticCurveTo(x + 16, S / 2 + s * l * 0.6, x + 30, S / 2 + s * l); g.stroke(); } }
  } else if (kind === 'grass') {
    for (let i = 0; i < 90; i++) { const x = S * (0.08 + 0.84 * rng()), v = 140 + rng() * 115, h = S * (0.35 + rng() * 0.6); g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 3 + rng() * 4; g.beginPath(); g.moveTo(x, S); g.quadraticCurveTo(x, S - h * 0.6, x + (rng() - 0.5) * 70, S - h); g.stroke(); }
  } else {
    for (let i = 0; i < 420; i++) {
      const a = rng() * TAU, r = Math.pow(rng(), 0.6) * S * 0.44, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, v = 150 + rng() * 105, sz = (kind === 'maple' ? 10 : kind === 'petal' ? 8 : 9) * (0.7 + rng() * 0.7);
      g.fillStyle = `rgb(${v},${v},${v})`; g.save(); g.translate(x, y); g.rotate(rng() * TAU); g.beginPath();
      if (kind === 'maple') { for (let k = 0; k < 10; k++) { const q = k / 10 * TAU, rr = k % 2 ? sz * 0.45 : sz * 1.25; g[k ? 'lineTo' : 'moveTo'](Math.cos(q) * rr, Math.sin(q) * rr); } }
      else if (kind === 'petal') { for (let k = 0; k < 5; k++) { const q = k / 5 * TAU; g.moveTo(0, 0); g.arc(Math.cos(q) * sz * 0.62, Math.sin(q) * sz * 0.62, sz * 0.5, 0, 7); } }
      else g.ellipse(0, 0, sz * 1.25, sz * 0.7, 0, 0, 7);
      g.fill(); g.restore();
    }
    g.fillStyle = '#9a9a9a'; g.fillRect(0, 0, 10, 10);
  }
  // 縁がにじまないよう透明部の色を埋める
  const im = g.getImageData(0, 0, S, S), a = im.data; for (let i = 0; i < a.length; i += 4) if (a[i + 3] < 8) { a[i] = a[i + 1] = a[i + 2] = 170; } g.putImageData(im, 0, 0);
  return canvasTex(c, { repeat: kind === 'needle' });
}
function glowTexture() {
  const S = 128, c = makeCanvas(S, S), g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.06, 'rgba(255,255,255,.72)'); gr.addColorStop(0.16, 'rgba(255,255,255,.27)'); gr.addColorStop(0.36, 'rgba(255,255,255,.085)'); gr.addColorStop(0.65, 'rgba(255,255,255,.02)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  return canvasTex(c, { repeat: false });
}
function smokeTexture() {
  const S = 128, c = makeCanvas(S, S), g = c.getContext('2d'), rng = makeRng(4);
  for (let i = 0; i < 26; i++) { const a = rng() * TAU, r = rng() * 30, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, R = 14 + rng() * 22, gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, S, S); }
  return canvasTex(c, { repeat: false });
}

// 複数ジオメトリを1つにまとめる
class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  add(g, m, col = '#fff', uvS) {
    const base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, v = new V3(), nm = new THREE.Matrix3(), k = col.isColor ? col : COL(col);
    if (m) nm.getNormalMatrix(m);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); if (m) v.applyMatrix4(m); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(N, i); if (m) v.applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z);
      if (C) this.c.push(C.getX(i) * k.r, C.getY(i) * k.g, C.getZ(i) * k.b); else this.c.push(k.r, k.g, k.b);
      U ? this.u.push(uvS ? uvS[0] + U.getX(i) * uvS[2] : U.getX(i), uvS ? uvS[1] + U.getY(i) * uvS[3] : U.getY(i)) : this.u.push(0, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(base + i);
    return this;
  }
  box(w, h, d, x, y, z, col, ry = 0, rx = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), mat4(x, y, z, ry, 1, 1, 1, rx, rz), col); }
  cyl(r1, r2, h, x, y, z, col, seg = 8, rx = 0, rz = 0, ry = 0) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), mat4(x, y, z, ry, 1, 1, 1, rx, rz), col); }
  build(noC) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    if (!noC) g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g;
  }
}
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
function mat4(x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0) { return new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')).clone(), new V3(sx, sy, sz)); }

function disposeTree(o) {
  o.traverse(m => { m.geometry?.dispose(); for (const k of [].concat(m.material || [])) { for (const q of ['map', 'emissiveMap', 'roughnessMap', 'alphaMap']) if (k[q] && !k[q].keep) k[q].dispose(); k.dispose(); } if (m.isInstancedMesh) m.dispose(); });
}

// ── ポストエフェクト(高画質のみ):ブルーム+周辺減光+加速時の放射ブラー
class Post {
  constructor(r) {
    this.r = r; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 v;' + fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    this.bright = M('uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i/2)*2.-1.)*px;c+=min(texture2D(t,v+o).rgb,vec3(12.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(th,th+1.2,l),1.);}', { t: { value: null }, px: { value: new THREE.Vector2() }, th: { value: 0.9 } });
    this.blur = M('uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+px*1.385).rgb+texture2D(t,v-px*1.385).rgb)*.316;c+=(texture2D(t,v+px*3.231).rgb+texture2D(t,v-px*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.comp = M(`uniform sampler2D t,b1,b2;uniform float amt,ex,vig,rad,asp;
      vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537;vec3 b=v*(.983729*v+.4329510)+.238081;return a/b;}
      vec3 aces(vec3 c){mat3 A=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777),B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c*=ex/.6;return clamp(B*rrt(A*c),0.,1.);}
      void main(){vec2 q=v-.5;vec3 c;if(rad>.002){c=vec3(0.);float w=smoothstep(.12,.55,length(q));for(int i=0;i<6;i++){c+=texture2D(t,.5+q*(1.-rad*w*float(i)/6.)).rgb;}c/=6.;}else c=texture2D(t,v).rgb;
      c+=(texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.75)*amt;c=aces(c);
      c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08);c*=1.-vig*smoothstep(.35,.95,length(q*vec2(1.,1.)));
      gl_FragColor=vec4(mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c)),1.);}`, { t: { value: null }, b1: { value: null }, b2: { value: null }, amt: { value: 0.4 }, ex: { value: 1 }, vig: { value: 0.32 }, rad: { value: 0 }, asp: { value: 1 } });
  }
  size(w, h) {
    this.dispose(); const o = { type: THREE.HalfFloatType, depthBuffer: false }, q = (d) => new THREE.WebGLRenderTarget(Math.max(1, w / d | 0), Math.max(1, h / d | 0), o);
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); this.a1 = q(4); this.b1 = q(4); this.a2 = q(12); this.b2 = q(12);
  }
  dispose() { for (const k of ['main', 'a1', 'b1', 'a2', 'b2']) { this[k]?.dispose(); this[k] = null; } }
  pass(m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam, th, rad) {
    const r = this.r, B = this.blur.uniforms, tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, cam);
    this.bright.uniforms.t.value = this.main.texture; this.bright.uniforms.px.value.set(1.5 / this.main.width, 1.5 / this.main.height); this.bright.uniforms.th.value = th.night ? 0.55 : 1.1; this.pass(this.bright, this.a1);
    const bl = (src, tmp) => { B.t.value = src.texture; B.px.value.set(1 / src.width, 0); this.pass(this.blur, tmp); B.t.value = tmp.texture; B.px.value.set(0, 1 / src.height); this.pass(this.blur, src); };
    bl(this.a1, this.b1); B.t.value = this.a1.texture; B.px.value.set(1 / this.a1.width, 0); this.pass(this.blur, this.a2); bl(this.a2, this.b2); bl(this.a2, this.b2);
    const U = this.comp.uniforms; U.t.value = this.main.texture; U.b1.value = this.a1.texture; U.b2.value = this.a2.texture; U.amt.value = th.bloom; U.ex.value = th.expo; U.rad.value = rad; this.pass(this.comp, null);
    r.toneMapping = tm;
  }
}
