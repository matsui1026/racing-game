// ───────── 描画基盤:テーマ、空、フォグ、テクスチャ ─────────
const V3 = THREE.Vector3, COL = (c) => new THREE.Color(c);
const QUAL = { // 画質プリセット
  low: { dpr: 1.3, shadow: 0, trees: 0.6, near: 42, leaf: 0.5, grass: 0.25, post: false, sky: 512, steps: 14, parts: 0.5, aniso: 4, clear: false },
  mid: { dpr: 1.8, shadow: 1024, trees: 0.85, near: 72, leaf: 0.75, grass: 0.6, post: false, sky: 768, steps: 22, parts: 0.8, aniso: 8, clear: false },
  high: { dpr: 2.25, shadow: 2048, trees: 1, near: 92, leaf: 1, grass: 1, post: true, sky: 1024, steps: 32, parts: 1, aniso: 12, clear: true, cube: 128 },
};

const THEMES = {
  coast: { sun: [0.45, 0.72, -0.5], sunC: '#fff3dc', sunI: 3.3, hemiS: '#a9d4ff', hemiG: '#8a8f6a', hemiI: 1.15, env: 0.75, top: '#1262c4', mid: '#5fb0ee', hor: '#d6eefa', fog: '#bfe0f0', fogSun: '#fff2d8', fogD: 0.00125, cloud: 0.27, cloudC: '#ffffff', cloudS: '#b9cbe0', expo: 0.92, ridge: '#7fa6b8', fuji: 1.0, fujiAz: 2.6, bloom: 0.25,
    ground: ['#66783c', '#7f8a4c', '#9c9562'], rock: '#8d8168', hill: 34, asphalt: '#5b5b5a', wall: 'guard', center: 'yellow' },
  sakura: { sun: [-0.5, 0.55, -0.45], sunC: '#fff0e0', sunI: 2.7, hemiS: '#dfe6ff', hemiG: '#a99a86', hemiI: 1.35, env: 0.85, top: '#3f86d2', mid: '#93c0ea', hor: '#fbe3e6', fog: '#f0dfe4', fogSun: '#fff0dc', fogD: 0.0016, cloud: 0.33, cloudC: '#ffffff', cloudS: '#d6d0e0', expo: 0.9, ridge: '#b2b5cc', fuji: 1.25, fujiAz: 3.1, bloom: 0.3,
    ground: ['#71834a', '#879356', '#9a9b62'], rock: '#958b7c', hill: 22, asphalt: '#525255', wall: 'circuit', center: 'none' },
  maple: { sun: [-0.72, 0.235, -0.42], sunC: '#ffbe80', sunI: 4.3, hemiS: '#b6bad4', hemiG: '#8f7050', hemiI: 1.55, env: 0.8, top: '#3f64a4', mid: '#b9a3ae', hor: '#ffd29c', fog: '#d9b298', fogSun: '#ffc97c', fogD: 0.0019, cloud: 0.36, cloudC: '#ffcba4', cloudS: '#968ca6', expo: 1.0, ridge: '#7d7084', fuji: 0, fujiAz: 0, bloom: 0.45,
    ground: ['#7d6638', '#927044', '#69663c'], litter: 1, rock: '#7b6a5a', hill: 66, asphalt: '#494a4e', wall: 'guard', center: 'yellow' },
  yuki: { sun: [0.62, 0.27, 0.5], sunC: '#ffd8c0', sunI: 3.1, hemiS: '#b9cbe8', hemiG: '#b9c0dc', hemiI: 1.25, env: 0.75, top: '#2f60a8', mid: '#9ab4dc', hor: '#ffe0d2', fog: '#d2d6e4', fogSun: '#efc0ac', fogD: 0.0015, cloud: 0.36, cloudC: '#ffe6da', cloudS: '#a9b6cf', expo: 0.86, ridge: '#a5aed4', fuji: 0.0, fujiAz: 0, bloom: 0.35,
    ground: ['#eef2fb', '#e2e9f6', '#d8e1f2'], rock: '#7e8296', hill: 60, asphalt: '#c3cbd9', wall: 'snow', center: 'none' },
  wangan: { sun: [0.3, 0.7, 0.4], sunC: '#ffe9cf', sunI: 1.0, hemiS: '#7c86a6', hemiG: '#6a5a50', hemiI: 1.8, env: 0.9, top: '#04060f', mid: '#10162c', hor: '#544250', fog: '#221f2e', fogSun: '#262332', fogD: 0.0017, cloud: 0.25, cloudC: '#2c2744', cloudS: '#0b0d1c', expo: 1.1, ridge: '#141631', fuji: 0, fujiAz: 0, night: 1, city: 1, wet: 1, wx: 'drizzle', bloom: 0.75,
    ground: ['#14161d', '#171a22', '#12141a'], rock: '#20222c', hill: 0, asphalt: '#424348', wall: 'city', center: 'dash' },
  mori: { sun: [-0.55, 0.42, 0.5], sunC: '#ffe2b8', sunI: 3.2, hemiS: '#c6d8de', hemiG: '#6b6a4c', hemiI: 1.35, env: 0.75, top: '#5a8ab6', mid: '#a6c2cc', hor: '#e6e8da', fog: '#bccabf', fogSun: '#fff0c8', fogD: 0.0036, cloud: 0.3, cloudC: '#ffffff', cloudS: '#b8c4cc', expo: 0.98, ridge: '#7c968e', fuji: 0, fujiAz: 0, bloom: 0.35,
    ground: ['#5c6c38', '#6b773e', '#7a7046'], rock: '#6f675a', asphalt: '#4c4d4f', grav: '#8a7459', shoulder: '#85714f', wall: 'bank', center: 'none' },
  tanada: { sun: [0.38, 0.78, 0.45], sunC: '#fff4de', sunI: 3.4, hemiS: '#b4dcff', hemiG: '#80904e', hemiI: 1.25, env: 0.8, top: '#1766c8', mid: '#66b2ec', hor: '#dcf0f6', fog: '#c4e2e4', fogSun: '#fbf6de', fogD: 0.0014, cloud: 0.36, cloudC: '#ffffff', cloudS: '#b4c8dc', expo: 0.92, ridge: '#6d9a8c', fuji: 0, fujiAz: 0, bloom: 0.25,
    ground: ['#5f7c36', '#74903f', '#8c9650'], rock: '#8a8068', asphalt: '#5d5d5b', shoulder: '#7c8450', wall: 'stone', center: 'none' },
  sakyu: { sun: [0.55, 0.42, -0.45], sunC: '#ffe8c4', sunI: 4.0, hemiS: '#bcd6f2', hemiG: '#d0a870', hemiI: 1.15, env: 0.7, top: '#2468bc', mid: '#88badf', hor: '#f8e4c0', fog: '#eed9b4', fogSun: '#fff0cc', fogD: 0.0016, cloud: 0.1, cloudC: '#ffffff', cloudS: '#d8cdb8', expo: 0.86, ridge: '#c8a67c', fuji: 0, fujiAz: 0, bloom: 0.3,
    ground: ['#d8b67c', '#cda76c', '#e2c48e'], sand: 1, rock: '#b48c5c', asphalt: '#6a6660', grav: '#c49f6c', shoulder: '#d0ac74', wall: 'berm', center: 'none' },
  kazan: { sun: [-0.62, 0.15, -0.5], sunC: '#ff8a4c', sunI: 2.9, hemiS: '#a898bc', hemiG: '#8a5a44', hemiI: 2.5, env: 1.0, top: '#1c2446', mid: '#5c4260', hor: '#ee8450', fog: '#785456', fogSun: '#e87c42', fogD: 0.0021, cloud: 0.4, cloudC: '#ee9670', cloudS: '#3c3246', expo: 1.18, ridge: '#40344a', fuji: 0, fujiAz: 0, bloom: 0.65,
    ground: ['#5c5450', '#6b625c', '#4a4544'], lava: 1, rock: '#3e393a', asphalt: '#55565a', grav: '#6c6462', shoulder: '#5a5452', wall: 'guard', center: 'yellow', wx: 'ember' },
  oval: { sun: [0.7, 0.17, -0.45], sunC: '#ffbe88', sunI: 3.0, hemiS: '#a4b4e0', hemiG: '#7c766a', hemiI: 1.6, env: 0.85, top: '#22407e', mid: '#8a88b8', hor: '#ffcaa0', fog: '#b8aab8', fogSun: '#ffd09c', fogD: 0.0011, cloud: 0.32, cloudC: '#ffd2b6', cloudS: '#7f7f9e', expo: 1.0, ridge: '#6a6c8c', fuji: 1.1, fujiAz: 0.4, bloom: 0.5,
    ground: ['#6a7e44', '#7a8a4c', '#8a8a56'], rock: '#8a8272', asphalt: '#4b4c50', shoulder: '#6a7a48', wall: 'oval', center: 'none' },
  minato: { sun: [0.35, 0.5, 0.6], sunC: '#bccbff', sunI: 0.75, hemiS: '#5e6a96', hemiG: '#7a543c', hemiI: 1.9, env: 0.85, top: '#060a1e', mid: '#141d40', hor: '#443a58', fog: '#24233a', fogSun: '#2c2c48', fogD: 0.0017, cloud: 0.18, cloudC: '#30304f', cloudS: '#0e1024', expo: 1.18, ridge: '#10152c', fuji: 0, fujiAz: 0, night: 1, wet: 1, wx: 'none', bloom: 0.75, lamp: [1.6, 1.0, 0.52, 1.0, 4.2, 12],
    ground: ['#464e3a', '#50563e', '#565040'], rock: '#4c4844', asphalt: '#4c4c4f', shoulder: '#77726a', wall: 'stone', center: 'none' },
  kuko: { sun: [0.5, 0.66, 0.42], sunC: '#fff4e2', sunI: 3.4, hemiS: '#b4d8ff', hemiG: '#94967f', hemiI: 1.2, env: 0.8, top: '#1259c0', mid: '#5aa8ec', hor: '#dff0f8', fog: '#cae2ee', fogSun: '#fff6e2', fogD: 0.0008, rh: 0.6, cloud: 0.38, cloudC: '#ffffff', cloudS: '#b4c8de', expo: 0.9, ridge: '#86a6b8', fuji: 0.9, fujiAz: 1.1, bloom: 0.25,
    ground: ['#6f8348', '#80915a', '#8f9a68'], rock: '#8d8a80', asphalt: '#55585c', shoulder: '#8a8c8e', wall: 'jersey', center: 'dash' },
  shima: { sun: [0.3, 0.86, -0.32], sunC: '#fff6e0', sunI: 3.5, hemiS: '#a8dcff', hemiG: '#9fb89a', hemiI: 1.3, env: 0.85, top: '#0a62cc', mid: '#3fa6ee', hor: '#cdf0f6', fog: '#bfe8ee', fogSun: '#fbfdf0', fogD: 0.0006, rh: 0.2, cloud: 0.3, cloudC: '#ffffff', cloudS: '#b0cde2', expo: 0.9, ridge: '#6fb4bc', fuji: 0, fujiAz: 0, bloom: 0.28,
    ground: ['#5f8a3e', '#79a04a', '#a8b068'], rock: '#a39c86', asphalt: '#666866', shoulder: '#b9b4a2', wall: 'guard', center: 'yellow' },
  take: { sun: [-0.42, 0.52, 0.5], sunC: '#fff0c2', sunI: 3.0, hemiS: '#cfe6c4', hemiG: '#5f7044', hemiI: 1.5, env: 0.75, top: '#4f8fae', mid: '#a4cdb8', hor: '#eaf2d2', fog: '#bfd3a6', fogSun: '#fdf6cc', fogD: 0.0030, cloud: 0.28, cloudC: '#ffffff', cloudS: '#bccbbf', expo: 0.98, ridge: '#7ba488', fuji: 0, fujiAz: 0, bloom: 0.4,
    ground: ['#5d7a32', '#6e8a3a', '#7d7c42'], rock: '#76766a', asphalt: '#565752', shoulder: '#6f7450', wall: 'bamboo', center: 'none' },
  koen: { sun: [0.4, 0.5, 0.45], sunC: '#c4b4ff', sunI: 0.9, hemiS: '#6a5ca8', hemiG: '#5a3a5c', hemiI: 1.7, env: 0.75, top: '#070822', mid: '#1c1244', hor: '#5a2a64', fog: '#2c1a44', fogSun: '#3a2252', fogD: 0.0015, cloud: 0.2, cloudC: '#4a2f6e', cloudS: '#120c2a', expo: 1.2, ridge: '#170f34', fuji: 0, fujiAz: 0, night: 1, bloom: 0.85,
    ground: ['#3a4a3c', '#44543e', '#4c4a44'], rock: '#4c4858', asphalt: '#4a4a52', shoulder: '#5c5860', wall: 'neon', center: 'dash', lamp: [1.35, 1.0, 1.25, 0.95, 1.5, 18] },
  keikoku: { sun: [-0.62, 0.40, 0.38], sunC: '#ffd09a', sunI: 4.3, hemiS: '#b8cdec', hemiG: '#b8714a', hemiI: 1.2, env: 0.7, top: '#1f5cb0', mid: '#7fb0dc', hor: '#f6dcb8', fog: '#e6bd96', fogSun: '#ffdca4', fogD: 0.0014, cloud: 0.14, cloudC: '#fff2e2', cloudS: '#c4b0a8', expo: 0.92, ridge: '#b87858', fuji: 0, fujiAz: 0, bloom: 0.35,
    ground: ['#b57a52', '#a56a46', '#c69468'], rock: '#a0603e', strata: 1, asphalt: '#5a5452', grav: '#b08058', shoulder: '#ae7a54', wall: 'bank', center: 'yellow' },
  tsuki: { sun: [-0.55, 0.42, -0.5], sunC: '#fffaf0', sunI: 5.2, hemiS: '#4a5a78', hemiG: '#3a3a3c', hemiI: 0.9, env: 0.45, top: '#000003', mid: '#010208', hor: '#04060e', fog: '#05070d', fogSun: '#0a0b10', fogD: 0.00022, cloud: -3, cloudC: '#000000', cloudS: '#000000', expo: 1.0, ridge: '#3f4146', fuji: 0, fujiAz: 0, night: 1, bloom: 0.45,
    ground: ['#8c8c8e', '#7e7f82', '#9a9a9a'], sand: 1, space: 1, rock: '#6c6d70', asphalt: '#77787a', grav: '#8e8e90', shoulder: '#848587', wall: 'berm', center: 'none' },
};
/* 時刻と天気。もとの光を差し替えて、同じ道の別の顔をつくる */
function themeFor(def) {
  const th = THEMES[def.theme], c = def.fix ? 'std' : def.cond; if (!c || c === 'std' || !COND[c]) return th;
  if (c === 'eve' && !th.night) return { ...th, sun: [-0.72, 0.2, -0.42], sunC: '#ffb070', sunI: 3.9, hemiS: '#a8acd0', hemiG: th.hemiG, hemiI: 1.35, env: 0.8, top: '#334f92', mid: '#ab8fa4', hor: '#ffc48c', fog: '#cfa694', fogSun: '#ffc074', fogD: th.fogD * 1.15, cloud: 0.36, cloudC: '#ffc4a0', cloudS: '#8a8098', expo: 1.02, ridge: '#74687e', bloom: 0.5 };
  if (c === 'night' && !th.night) return { ...th, sun: [0.42, 0.55, -0.5], sunC: '#b6c6ff', sunI: 0.85, hemiS: '#5c6c9c', hemiG: '#34343c', hemiI: th.wall === 'snow' ? 0.8 : 1.35, env: 0.6, top: '#050916', mid: '#101935', hor: '#29304e', fog: '#161c30', fogSun: '#1e2640', fogD: th.fogD * 1.1, cloud: 0.2, cloudC: '#2a2f4a', cloudS: '#0c0f20', expo: 1.25, ridge: '#0e1326', fuji: 0, night: 1, bloom: 0.65 };
  if (c === 'rain') return th.night ? { ...th, wet: 1, wx: 'rain', fogD: th.fogD * 1.35 } : { ...th, sunC: '#dfe6ee', sunI: 0.7, hemiS: '#c4ced8', hemiG: '#7c7c72', hemiI: 2.1, env: 1.0, top: '#66727f', mid: '#8a96a1', hor: '#a9b3ba', fog: '#9ba6ad', fogSun: '#a6b0b6', fogD: th.fogD * 1.8 + 0.0006, cloud: 0.62, cloudC: '#aeb7bf', cloudS: '#626b77', expo: 0.95, ridge: '#6e7a84', fuji: 0, wet: 1, wx: 'rain', bloom: 0.3 };
  return th;
}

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

function skyMaterial(th, steps = 24, size = 1024) {
  const c = k => COL(th[k]);
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
    uniforms: { top: { value: c('top') }, mid: { value: c('mid') }, hor: { value: c('hor') }, fogC: { value: c('fog') }, fogS: { value: c('fogSun') }, sunC: { value: c('sunC') }, sun: { value: new V3(...th.sun).normalize() }, cc: { value: c('cloudC') }, cs: { value: c('cloudS') }, rid: { value: c('ridge') }, cloud: { value: th.cloud }, fuji: { value: th.fuji }, faz: { value: th.fujiAz }, night: { value: th.night || 0 }, city: { value: th.city || 0 }, rh: { value: th.rh ?? 1 }, px: { value: 1.7 / size } }, defines: th.space ? { STEPS: 1, SPACE: 1 } : { STEPS: steps },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;uniform vec3 top,mid,hor,fogC,fogS,sunC,sun,cc,cs,rid;uniform float cloud,fuji,faz,night,city,px,rh;${GLSL_NOISE}
    float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
    float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float den(vec3 p,int o){float hy=clamp((p.y-1.)/.62,0.,1.);float cv=smoothstep(.30,.72,vn(p.xz*.33+4.))*.5+cloud*.62;float a=.5,s=0.;vec3 q=p*1.55;for(int i=0;i<5;i++){if(i>=o)break;s+=a*n3(q);q=q*2.13+vec3(1.7,9.2,3.1);a*=.5;}s/=1.-pow(.5,float(o));
      float shape=smoothstep(0.,.10,hy)*(1.-smoothstep(.35+.5*cv,1.,hy)*.75);return clamp((s-(1.02-cv*.82)-(1.-shape)*.34)*7.,0.,1.);}
    vec4 cloudMarch(vec3 v){float ds=.62/float(STEPS)/v.y;float t=1./v.y+ds*h21(v.xz*931.);float T=1.;vec3 C=vec3(0.);float sd=dot(v,sun);float hg=.55+.9*pow(max(sd,0.),7.)+.25*pow(max(-sd,0.),2.);
      for(int i=0;i<STEPS;i++){vec3 p=v*t;float d=den(p,5);if(d>.01){float o=0.;for(int k=1;k<4;k++)o+=den(p+sun*(.05*float(k*k)),3)*.05*float(k*2-1);float li=exp(-o*9.)*.92+exp(-o*2.2)*.24;float pw=1.-exp(-d*3.5);float hy=(p.y-1.)/.62;vec3 amb=mix(cs*.78,mix(cs,cc,.55),hy);vec3 c=amb*.62+cc*sunC*li*hg*mix(.75,1.,pw)*(1.-night*.8);float a=1.-exp(-d*ds*30.*v.y*1.35);C+=T*a*c;T*=1.-a;if(T<.02)break;}t+=ds;}return vec4(C,1.-T);}
    float rg(float az,float f){vec2 q=vec2(cos(az),sin(az))*(3.+f*2.3)+f*7.;float a=.5,s=0.;for(int i=0;i<7;i++){float n=vn(q);s+=a*(i<3?n:1.-abs(n*2.-1.));q=q*2.07+vec2(17.1,9.7);a*=.47;}return s;}
    #ifdef SPACE
    void main(){vec3 v=normalize(d);float sd=dot(v,sun);vec3 col=vec3(.0006,.0008,.0018);vec3 a=abs(v);vec2 g=a.y>max(a.x,a.z)?v.xz/a.y:a.x>a.z?v.yz/a.x:v.xy/a.z;float f=a.y>max(a.x,a.z)?1.:a.x>a.z?2.:3.;
      for(int i=0;i<2;i++){vec2 q=g*(i==0?70.:150.)+f*31.;vec2 c=floor(q),p=fract(q)-.5;float h=h21(c+float(i)*9.);if(h>.93){vec2 o=(vec2(h21(c+3.),h21(c+5.))-.5)*.6;float b=pow(fract(h*91.7),3.);col+=mix(vec3(.75,.85,1.),vec3(1.,.85,.65),h21(c+8.))*smoothstep(.11,.0,length(p-o))*(.2+2.6*b);}}
      float mw=exp(-pow(dot(v,normalize(vec3(.35,.55,-.75)))*3.4,2.));col+=vec3(.05,.055,.075)*mw*(.35+.9*fb(g*4.+f*5.));
      col+=sunC*(smoothstep(.99955,.99972,sd)*40.+pow(max(sd,0.),1400.)*5.+pow(max(sd,0.),160.)*.35);
      vec3 E=normalize(vec3(.46,.29,.82));float ce=dot(v,E),R=.15;float r=acos(clamp(ce,-1.,1.))/R;
      if(r<1.){vec3 X=normalize(cross(vec3(0.,1.,0.),E)),Y=cross(E,X);vec2 u=vec2(dot(v,X),dot(v,Y))/sin(R);float z=sqrt(max(0.,1.-dot(u,u)));vec3 n=normalize(X*u.x+Y*u.y-E*z);vec2 m=vec2(atan(u.x,z)*1.5+.6,asin(clamp(u.y,-1.,1.))*1.9);
        float ld=smoothstep(.50,.57,fb(m*1.9+4.));vec3 c=mix(vec3(.015,.09,.30),mix(vec3(.08,.22,.07),vec3(.42,.32,.16),vn(m*4.)),ld);float cl=smoothstep(.46,.72,fb(m*vec2(2.6,4.2)+fb(m*3.)*1.6));c=mix(c,vec3(.92),cl*.9);c=mix(c,vec3(.9,.95,1.),smoothstep(1.25,1.5,abs(m.y)));float l=clamp(dot(n,sun)*1.15+.12,0.,1.);c*=l*1.5+.015;float rim=pow(1.-z,2.6);c+=vec3(.22,.50,1.)*rim*(l*1.2+.05);col=mix(col,c,smoothstep(1.,.985,r));}
      col+=vec3(.12,.32,.85)*exp(-max(r-1.,0.)*16.)*step(1.,r)*.55;
      gl_FragColor=vec4(col,1.);}
    #else
    void main(){vec3 v=normalize(d);float y=v.y;float sd=max(dot(v,sun),0.);
      vec3 col=mix(hor,mid,smoothstep(0.,.22,y));col=mix(col,top,smoothstep(.12,.75,y));
      col+=sunC*(pow(sd,6.)*.14+pow(sd,48.)*.32)*(1.-night*.85);
      if(night<.5) col+=sunC*(smoothstep(.99945,.9997,sd)*26.+pow(sd,900.)*3.);
      else {vec2 sp=vec2(atan(v.x,v.z)*90.,y*140.);float st=step(.985,h21(floor(sp)))*smoothstep(.16,.0,length(fract(sp)-.5));col+=st*vec3(.7,.8,1.)*smoothstep(.12,.6,y)*1.6;
        col+=vec3(1.,.93,.8)*smoothstep(.9988,.9992,sd)*2.2;}
      if(y>.015){vec2 p=v.xz/(y+.10);float ci=fb(vec2(p.x*.55+p.y*.22,p.y*1.9)*.9+fb(p*.6)*1.4);col=mix(col,mix(cs,cc,.75)+sunC*pow(sd,8.)*.35*(1.-night),smoothstep(.52,.86,ci)*.42*smoothstep(.02,.25,y)*(1.-night*.7));
        vec4 k=cloudMarch(v);float hz=smoothstep(.015,.17,y);vec3 far_=mix(hor,mid,.25);k.rgb=mix(far_*k.a,k.rgb,smoothstep(.02,.30,y)*.72+.28);col=mix(col,k.rgb/max(k.a,.001),k.a*hz);}
      float az=atan(v.x,v.z);vec3 fg=mix(fogC,fogS,pow(sd,5.));
      if(fuji>.0){float da=az-faz;da=mod(da+3.14159,6.28318)-3.14159;float a=abs(da)/.40;float hh=.165*fuji*(1.-pow(clamp(a,0.,1.),.52));hh=min(hh,.118*fuji+.0035*vn(vec2(da*120.,2.)));hh+=.0022*fb(vec2(da*60.,0.));
        float k=smoothstep(hh+px,hh-px,y)*step(a,1.);if(k>0.){float rid1=vn(vec2(da*46.+sign(da)*y*70.,y*16.)),rid2=vn(vec2(da*150.+sign(da)*y*190.,y*30.));float gul=rid1*.65+rid2*.35;float line=.058*fuji+.045*(gul-.45);float side=smoothstep(-.09,.09,da*sign(sun.x+.001)+(gul-.5)*.10);
          vec3 sn=mix(cs*.80,mix(cc,vec3(1.),.5)*1.02,side*.85+gul*.2),rk=mix(rid*.55,rid*.88,side*.7+gul*.35);vec3 mt=mix(rk,sn,smoothstep(line-.006,line+.010,y));col=mix(col,mix(mt,fg,(1.-smoothstep(-.01,.115,y))*.72+.16),k);}}
      for(int i=0;i<3;i++){float f=float(i);float n=rg(az,f),n2=rg(az+.006*sign(sun.x*cos(az)-sun.z*sin(az)+.0001),f);float r=(.082-.021*f)*(.28+1.15*n)*(1.-city*.75)*rh;float k=smoothstep(r+px,r-px,y);
        if(k>0.){float dp=(r-y);float sh=clamp(.5+(n-n2)*16.,0.,1.);float tx=fb(vec2(az*(90.+f*60.),y*(260.+f*120.)+f*5.));float rv=smoothstep(.35,.65,vn(vec2(az*38.+dp*60.*(tx-.3),dp*42.+f*3.)));sh=mix(sh,rv,.45);vec3 m=mix(rid,rid*.62,f/2.)*(.62+.62*sh)*(.86+.28*tx);col=mix(col,mix(m,fg,clamp(.60-.17*f+smoothstep(.03,.0,y)*.25,0.,1.)),k);}}
      if(city>.5){for(int i=0;i<2;i++){float f=float(i);float w=150.-f*60.;float b=floor(az*w);float r=(.035+.075*h21(vec2(b,f+2.))*h21(vec2(b,9.)))*(1.+f*.5);
        if(y<r){vec2 g=vec2(fract(az*w)*6.,y*(420.-f*140.));float on=step(.62,h21(floor(g)+b*13.7+f));vec3 wc=mix(vec3(1.,.78,.45),vec3(.6,.8,1.),step(.6,h21(vec2(b,1.))));col=mix(vec3(.03,.034,.07),vec3(.09,.08,.15),1.-y/r)+wc*on*(.28+f*.3)*step(.004,y);}}}
      col=mix(col,mix(fogC,fogS,pow(sd,5.)*.8),1.-smoothstep(-.03,.02,y));
      gl_FragColor=vec4(col,1.);}
    #endif`,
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
function roadTexture(th, def, aniso, big, kind = 'tar') {
  if (kind === 'gravel' || kind === 'sand') return looseTexture(th, def, aniso, big, kind);
  const W = big ? 1024 : 512, H = big ? 2048 : 1024, z = W / 512, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(def.seed);
  const mpx = W / (def.hw * 2), snow = def.theme === 'yuki';
  g.fillStyle = th.asphalt; g.fillRect(0, 0, W, H);
  const wrapBlob = (x, y, rx, ry, col) => { for (const o of [-H, 0, H]) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(x, y + o); g.scale(rx, ry); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); } };
  for (let i = 0; i < 46; i++) wrapBlob(rng() * W, rng() * H, (20 + rng() * 90) * z, (40 + rng() * 190) * z, rng() < 0.5 ? `rgba(0,0,0,${snow ? 0.05 : 0.10})` : `rgba(255,255,255,${snow ? 0.22 : 0.06})`);
  // 走行ラインの擦れ
  for (const u of [0.18, 0.33, 0.67, 0.82]) {
    const gr = g.createLinearGradient((u - 0.055) * W, 0, (u + 0.055) * W, 0), k = snow ? 'rgba(96,112,146,.34)' : 'rgba(10,10,14,.15)';
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, k); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect((u - 0.055) * W, 0, 0.11 * W, H);
  }
  if (!snow) {
    // ひび割れと、それを埋めた樹脂の筋
    const crack = (x, y, a, n, w, col) => { g.strokeStyle = col; g.lineCap = 'round'; for (let j = 0; j < n; j++) { g.lineWidth = w * (0.6 + rng() * 0.8); g.beginPath(); g.moveTo(x, y); a += (rng() - 0.5) * 0.9; a = lerp(a, Math.PI / 2, 0.12); x += Math.cos(a) * 9 * z; y += Math.sin(a) * 9 * z; g.lineTo(x, y); g.stroke(); if (w > 0.6 * z && rng() < 0.09) crack(x, y, a + (rng() < 0.5 ? 1 : -1), 8, w * 0.55, col); } };
    const cr = def.theme === 'maple' ? 7 : def.theme === 'coast' ? 4 : 1; for (let i = 0; i < cr; i++) crack(rng() * W, rng() * H * 0.8, Math.PI / 2 + (rng() - 0.5), 8 + rng() * 14, 0.7 * z, 'rgba(16,16,18,.34)');
    if (cr > 2) crack(W * (0.3 + rng() * 0.1), rng() * H * 0.6, Math.PI / 2, 14 + rng() * 8, 2.2 * z, 'rgba(22,22,24,.42)');
    { const x = W * (0.5 + (def.center === 'none' ? 0.02 : 0)); g.fillStyle = 'rgba(10,10,12,.30)'; g.fillRect(x - 0.8 * z, 0, 1.6 * z, H); } // 舗装の継ぎ目
    for (let i = 0; i < 16; i++) { const x = (rng() < 0.5 ? 0.25 : 0.75) * W + (rng() - 0.5) * 60 * z; wrapBlob(x, rng() * H, (3 + rng() * 9) * z, (4 + rng() * 14) * z, 'rgba(8,8,10,.28)'); } // 油染み
    for (const e2 of [0, W]) { const gr = g.createLinearGradient(e2, 0, e2 ? W - 0.4 * mpx : 0.4 * mpx, 0); gr.addColorStop(0, 'rgba(120,112,98,.55)'); gr.addColorStop(1, 'rgba(120,112,98,0)'); g.fillStyle = gr; g.fillRect(e2 ? W - 0.4 * mpx : 0, 0, 0.4 * mpx, H); }
  }
  const lineW = Math.max(5, 0.17 * mpx), e = 0.42 * mpx, paint = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  if (!snow) {
    paint(e, 0, lineW, H, 'rgba(238,238,232,.93)'); paint(W - e - lineW, 0, lineW, H, 'rgba(238,238,232,.93)');
    if (th.center === 'yellow') paint(W / 2 - lineW / 2, 0, lineW, H, 'rgba(244,178,30,.95)');
    if (th.center === 'dash') for (const u of [1 / 3, 2 / 3]) for (let i = 0; i < 2; i++) paint(u * W - lineW / 2, i * H / 2, lineW, H * 0.22, 'rgba(232,234,240,.9)');
    // 擦れたペイント
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 5200 * z; i++) { g.fillStyle = `rgba(74,75,78,${0.10 + rng() * 0.32})`; const x = [e, W - e - lineW, W / 2 - lineW / 2][i % 3], q = 0.4 + rng() * rng() * 1.7; g.beginPath(); g.ellipse(x + rng() * lineW, rng() * H, q, q * (0.6 + rng()), 0, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  } else for (let i = 0; i < 260; i++) wrapBlob(rng() < 0.5 ? rng() * W * 0.13 : W - rng() * W * 0.13, rng() * H, 10 + rng() * 26, 14 + rng() * 34, 'rgba(246,249,255,.75)');
  grain(g, W, H, snow ? 12 : 26, rng, 1);
  return canvasTex(c, { aniso });
}
// 砂利道と砂の道:轍、中央の浮き石、にじむ縁
function looseTexture(th, def, aniso, big, kind) {
  const W = big ? 1024 : 512, H = big ? 2048 : 1024, z = W / 512, c = makeCanvas(W, H), g = c.getContext('2d'), rng = makeRng(def.seed + 9), sand = kind === 'sand', base = COL(th.grav || '#8a7a62'), css = (k, a) => { const q = base.clone().multiplyScalar(k); return `rgba(${[q.r, q.g, q.b].map(v => Math.min(255, Math.pow(Math.min(1, v), 1 / 2.2) * 255) | 0).join(',')},${a})`; };
  g.fillStyle = css(1, 1); g.fillRect(0, 0, W, H);
  const blob = (x, y, rx, ry, col) => { for (const o of [-H, 0, H]) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, col); gr.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.save(); g.translate(x, y + o); g.scale(rx, ry); g.fillStyle = gr; g.fillRect(-1, -1, 2, 2); g.restore(); } };
  for (let i = 0; i < 70; i++) blob(rng() * W, rng() * H, (16 + rng() * 70) * z, (30 + rng() * 150) * z, css(rng() < 0.5 ? 0.62 : 1.5, 0.16 + rng() * 0.14));
  // 轍は少しずつ左右に揺れる(縦の継ぎ目が合うように整数周期)
  const sway = (y, k) => (Math.sin(y / H * TAU + k) * 7 + Math.sin(y / H * TAU * 3 + k * 2) * 3.5) * z;
  for (const [u, k, w, a] of [[0.29, 1, 0.075, 0.5], [0.71, 1, 0.075, 0.5], [0.23, 2.4, 0.05, 0.3], [0.65, 2.4, 0.05, 0.3], [0.36, 4, 0.045, 0.26], [0.78, 4, 0.045, 0.26]]) for (let y = 0; y < H; y += 8) { const x = u * W + sway(y, k), q = g.createLinearGradient(x - w * W, 0, x + w * W, 0); q.addColorStop(0, css(0.6, 0)); q.addColorStop(0.5, css(sand ? 0.74 : 0.58, a)); q.addColorStop(1, css(0.6, 0)); g.fillStyle = q; g.fillRect(x - w * W, y, w * W * 2, 8.5); }
  for (const [u, w] of [[0.5, 0.09], [0.07, 0.08], [0.93, 0.08]]) for (let i = 0; i < (sand ? 60 : 150); i++) blob(u * W + (rng() - 0.5) * w * 2 * W, rng() * H, (5 + rng() * 16) * z, (8 + rng() * 26) * z, css(1.55, 0.22)); // 掃き寄せられた浮き石
  if (!sand) for (let i = 0; i < 2600 * z; i++) { const r = (0.7 + rng() * rng() * 2.6) * z, e = Math.abs(rng() - 0.5) * 2; g.fillStyle = css(0.5 + rng() * 1.7, 0.55); g.beginPath(); g.ellipse((rng() < 0.5 ? 0.5 + (rng() - 0.5) * 0.22 : rng() < 0.5 ? e * 0.16 : 1 - e * 0.16) * W, rng() * H, r, r * (0.7 + rng() * 0.5), rng() * 3, 0, 7); g.fill(); }
  grain(g, W, H, sand ? 14 : 30, rng, 1); return canvasTex(c, { aniso });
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
  o.traverse(m => { m.geometry?.dispose(); for (const k of [].concat(m.material || [])) { for (const q of ['map', 'emissiveMap', 'roughnessMap', 'alphaMap']) if (k[q] && !k[q].keep) k[q].dispose(); k.userData.det?.dispose(); k.dispose(); } if (m.isInstancedMesh) m.dispose(); });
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
