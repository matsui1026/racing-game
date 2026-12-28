// ───────── 車の装い:質感、模様、部品。見た目だけで、速さは変わらない ─────────
/* cars[id].look に、標準から変えた項目だけを持つ。通信で届いた値も cleanLook を通す。
   f 質感 / p 模様 / c 模様の色 / w ホイール / wc その色 / g 羽根 / h 車高 / k キャリパー / u 車体下の灯り / b ブーストの炎 / n ナンバー */
const FINISH = [{ n: '標準' }, { n: 'ソリッド', p: 1500 }, { n: 'メタリック', p: 3000 }, { n: 'マット', p: 5000 }, { n: 'パール', p: 8000 }, { n: '鏡面', rk: 9 }];
const PATTERN = [{ n: 'なし' }, { n: '二本線', p: 2000 }, { n: '片寄せ帯', p: 2000 }, { n: '斜め分け', p: 3500 }, { n: '市松', p: 4000 }, { n: '稲妻', p: 5000 }, { n: '青海波', p: 6000 }, { n: '桜吹雪', p: 6000 }, { n: '炎', p: 7000 }, { n: '流星', rk: 5 }, { n: '迷彩', p: 4500 }];
const WHEEL_N = ['二股5本', '7本', '網目', '鉄', '6本', '太5本', '12本'], WHEEL_C = ['#c9ced4', '#1b1d20', '#c9a24a', '#f2f2ee', '#8a2a20', '#2a4a8a'];
const WINGS = [['', '標準', 0], ['none', 'なし', 1000], ['lip', '小', 2000], ['duck', '跳ね上げ', 3000], ['gt', '大', 6000], ['swan', '吊り下げ', 9000]];
const HEIGHTS = [{ n: '標準' }, { n: '低め', p: 2500 }, { n: '着地寸前', p: 5000 }], CAL_C = ['#d7261b', '#ffc400', '#0b50b0', '#e9ebee', '#2f7d5b'], GLOW_C = ['#2a7bff', '#ff3a2a', '#ffc400', '#22e0a0', '#ff5ac8', '#ffffff'], FLAME_C = ['#ff8a2a', '#ff4ab0', '#38ff9a', '#b070ff', '#ffffff'];
const LOOK_P = { w: 4000, wc: 1500, k: 1500, u: 8000, b: 4000, n: 3000 };
const HEX = /^#[0-9a-f]{6}$/i;
function cleanLook(o) { // 範囲外の値は捨てて、標準に戻す
  const r = {}; if (!o || typeof o !== 'object') return r; const int = (k, n) => { const v = +o[k]; if (Number.isInteger(v) && v >= 0 && v < n) r[k] = v; }, col = k => { if (typeof o[k] === 'string' && HEX.test(o[k])) r[k] = o[k]; };
  int('f', FINISH.length); int('p', PATTERN.length); int('w', WHEEL_N.length); int('h', HEIGHTS.length); for (const k of ['c', 'wc', 'k', 'u', 'b']) col(k); if (WINGS.some(w => w[0] === o.g && w[0])) r.g = o.g; if (/^\d{1,4}$/.test(o.n)) r.n = String(o.n); return r;
}
const lumOf = c => { const n = parseInt(String(c).slice(1), 16); return ((n >> 16 & 255) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255; }, patC = (l, col) => l.c || (lumOf(col) > 0.62 ? '#17191c' : '#f4f4f0'); // 模様の色を選んでいなければ、車体と見分けのつく色にする
const plateNo = n => { const s = String(n); return s.length === 4 ? s.slice(0, 2) + '-' + s.slice(2) : '・'.repeat(4 - s.length) + s; };
/* 相手の車にも、名前から決まる模様をつける。同じ車種が並んでも見分けやすい */
function rivalLook(name, color) { let h = 7; for (const c of String(name)) h = (h * 31 + c.codePointAt(0)) >>> 0; const r = makeRng(h); r(); if (r() < 0.42) return null; const L = ['#f4f4f0', '#17191c', '#ffc400', '#d7261b', '#0b50b0'].filter(c => c !== color); return { p: [1, 2, 3, 4, 5, 8, 9][r() * 7 | 0], c: L[r() * L.length | 0], f: r() < 0.25 ? 2 : 0 }; }

// 模様は、車体の座標から計算して塗る。両側と上面に矛盾なくつながり、図面を増やさずに済む
const LIVERY_GLSL = `uniform int uPat;uniform vec3 uP2;uniform float uMet,uPrl,uHl,uRg;
  float lvH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
  float lvN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(lvH(i),lvH(i+vec2(1,0)),f.x),mix(lvH(i+vec2(0,1)),lvH(i+vec2(1,1)),f.x),f.y);}
  float lvE(float d){float a=max(fwidth(d),1e-4);return clamp(.5-d/a*.7,0.,1.);}
  float livery(vec3 P,vec3 N){
    float ax=abs(P.x),sd=step(.62,abs(N.x));vec2 q=mix(vec2(P.z,ax+.9),vec2(P.z,P.y),sd);
    if(uPat==1)return lvE(abs(ax-.16)-.075)*(1.-sd);
    if(uPat==2)return max(lvE(abs(P.x-.30)-.13),lvE(abs(P.x-.07)-.025))*(1.-sd);
    if(uPat==3){float d=P.z+.15+(P.y-.6)*.75-ax*(1.-sd)*.25;return max(lvE(d),lvE(abs(d-.13)-.035));}
    if(uPat==4){vec2 c=q/.155;vec2 f=abs(fract(c)-.5)-.5;float k=mod(floor(c.x)+floor(c.y),2.);float fa=1.-smoothstep(-.2*uHl,.55*uHl,P.z);float r=lvH(floor(c)+3.);return k*lvE(max(f.x,f.y)*.155+.004)*step(r*.92+.04,fa);}
    if(uPat==5){float t=P.z*1.55+.2,tr=abs(fract(t)-.5)*2.,y=.50+(tr-.5)*.17+P.z*.035,w=.052*(1.-.72*clamp(P.z/uHl,-.4,1.));float s=lvE(abs(P.y-y)-w)*sd;return max(s,lvE(abs(ax-.05-(tr-.5)*.10)-.045)*(1.-sd));}
    if(uPat==6){float s=.135;vec2 g=q/s;float m=0.,done=0.;for(int k=0;k<3;k++){float row=floor(g.y*2.)-float(k)+1.;vec2 c=vec2((floor(g.x+.5*mod(row,2.))+.5-.5*mod(row,2.)),row*.5);vec2 e=g-c;float r=length(e)*2.;if(e.y<0.&&false)continue;if(done<.5&&r<1.&&e.y>=-.001-.5*float(k)){float b=abs(fract(r*3.)-.5)*2.;float a=max(fwidth(length(q)/s*6.),.02);m=smoothstep(.45-a,.45+a,b);done=1.;}}float fa=1.-smoothstep(.10,.95,mix(.62,P.y,sd)+P.z/uHl*.22);return m*fa;}
    if(uPat==7){float m=0.;for(int k=0;k<2;k++){float s=k==0?.30:.19;vec2 g=q/s+float(k)*7.3,i=floor(g);float r1=lvH(i+1.7),r2=lvH(i+9.1);vec2 e=(fract(g)-.5-(vec2(r1,r2)-.5)*.34)*s;float a=atan(e.y,e.x)+r1*6.28,l=length(e)/(s*(.24+.14*r2));float pt=.62+.38*abs(cos(a*2.5));pt-=.20*smoothstep(.93,1.,abs(cos(a*2.5)));float f=lvE((l-pt)*s*.3)*lvE((.13-l)*s*.3);float dn=.80-.62*smoothstep(-.8*uHl,.9*uHl,P.z);m=max(m,f*step(lvH(i+4.4),dn));}return m;}
    if(uPat==8){float y=q.y*9.,n=lvN(vec2(P.z*1.7,y*1.1));float tg=abs(sin(y*1.15+n*2.2+P.z*1.3));float b=uHl*.62-(.25+.95*tg*tg+.35*n)*uHl*.62*mix(.8,1.,sd);return lvE(b-P.z);}
    if(uPat==9){float y=q.y/.052,r=floor(y),h=lvH(vec2(r,3.)),e=abs(fract(y)-.5)*.052;float z0=uHl*(1.4*h-1.),l=uHl*(.35+.9*lvH(vec2(r,8.)));float t=clamp((P.z-z0)/l,0.,1.);float w=.022*t*step(P.z,z0+l)*step(.42,lvH(vec2(r,5.)));return lvE(e-w)*step(.001,w);}
    if(uPat==10){vec2 c=floor(q/.075);float n=lvN(c*.23+4.)*.65+lvN(c*.61)*.35;return step(.52,n);}
    return 0.;}`;
/* 質感ごとの光り方:[金属感, 粗さ, 上塗りの強さ, 粒子, 真珠の色変わり] */
const FIN_V = [[null, 0.42, 1, 1, 0], [0.0, 0.40, 1, 0, 0], [0.72, 0.34, 1, 1.7, 0], [0.12, 0.66, 0.02, 0, 0], [0.30, 0.36, 1, 1.2, 1], [1.0, 0.07, 1, 0, 0]];
const lookKey = l => (l ? JSON.stringify(cleanLook(l)) : '{}');
