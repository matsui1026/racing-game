// ───────── 挑戦状と結果カード ─────────
const PLAY_URL = /github\.io$|^localhost$|^127\./.test(location.hostname) ? location.origin + location.pathname.replace(/index\.html$/, '') : 'https://matsui1026.github.io/racing-game/';
/* 挑戦状:1周分の走りを、0.4秒ごとの「進んだ距離(20cm単位)」と「左右の位置(10cm単位)」の2バイトに詰めてURLに載せる。
   自分でつくった道はコースの番号を 127 とし、後ろに「~道の文字列」を付ける。
   [版, コース<<1|逆走, 車, 改造(2bit×4), 時間ms(3byte), 点数n, (距離, 位置)×n] */
const Challenge = {
  STEP: 0.4,
  encode(T, tid, rev, g) {
    const d = g.d, n = d.length / 4; if (n < 20) return null; const S = [], L = []; let idx = locateGlobal(T, d[1] / 20, d[2] / 20), a = 0, prev = null, lap = 0;
    const cnt = Math.min(255, Math.ceil(g.t / this.STEP) + 1);
    for (let j = 0; j < cnt; j++) {
      const t = Math.min(j * this.STEP * 100, d[(n - 1) * 4]); while (a < n - 2 && d[(a + 1) * 4] <= t) a++;
      const p = a * 4, q = p + 4, f = clamp((t - d[p]) / Math.max(1, d[q] - d[p]), 0, 1), x = lerp(d[p + 1], d[q + 1], f) / 20, z = lerp(d[p + 2], d[q + 2], f) / 20;
      for (let k = 0; k < 6; k++) { const o = idx; idx = locate(T, x, z, idx); if (o === idx) break; }
      let s = idx * T.ds + (x - T.x[idx]) * T.tx[idx] + (z - T.z[idx]) * T.tz[idx] + lap * T.len; if (prev != null && s < prev - T.len / 2) { s += T.len; lap++; } if (j === 0 && s > T.len / 2) { s -= T.len; lap = -1; }
      prev = s; S.push(s); L.push((x - T.x[idx]) * T.nx[idx] + (z - T.z[idx]) * T.nz[idx]);
    }
    const ms = Math.round(g.t * 1000), up = PARTS.reduce((v, p, i) => v | ((g.up?.[p.id] || 0) & 3) << (i * 2), 0), B = [1, (tid[0] === '~' ? 127 : TRACKS.findIndex(t => t.id === tid)) << 1 | (rev ? 1 : 0), CARS.findIndex(c => c.id === g.car), up, ms >> 16 & 255, ms >> 8 & 255, ms & 255, cnt];
    let at = 0; for (let j = 0; j < cnt; j++) { const u = clamp(Math.round((S[j] - at) / 0.2), 0, 255); at += u * 0.2; B.push(u, clamp(Math.round(L[j] / 0.1), -127, 127) & 255); }
    return btoa(String.fromCharCode(...B)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + (tid[0] === '~' ? tid : '');
  },
  parse(s) { // 外から来る値なので、範囲外なら捨てる
    try {
      const [q, road] = String(s).split('~'); s = q; if (!/^[\w-]{20,760}$/.test(s)) return null; const B = Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (B[0] !== 1 || B.length !== 8 + B[7] * 2) return null;
      const track = B[1] >> 1 === 127 ? road && roadDef('~' + road) : TRACKS[B[1] >> 1], car = CARS[B[2]], t = (B[4] << 16 | B[5] << 8 | B[6]) / 1000; if (!track || !car || t < 15 || t > 400 || B[7] < 20) return null; const up = {}; PARTS.forEach((p, i) => (up[p.id] = B[3] >> (i * 2) & 3));
      return { track: track.id, rev: !!(B[1] & 1), car: car.id, up, t, B };
    } catch { return null; }
  },
  ghost(T, c) { // 復元した走行を、通常のゴーストと同じ形にする
    const n = c.B[7], S = [], L = []; let a = 0; for (let j = 0; j < n; j++) { a += c.B[8 + j * 2] * 0.2; S.push(a); L.push((c.B[9 + j * 2] << 24 >> 24) * 0.1); }
    const cr = (A, i, f) => { const p = A[Math.max(0, i - 1)], q = A[i], r = A[Math.min(n - 1, i + 1)], s = A[Math.min(n - 1, i + 2)]; return q + 0.5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))); };
    const at = t => { const u = clamp(t / this.STEP, 0, n - 1.001), i = Math.floor(u), s = cr(S, i, u - i), l = cr(L, i, u - i), e = mod(s, T.len) / T.ds, k = Math.floor(e) % T.N, m = (k + 1) % T.N, f = e - Math.floor(e); return [lerp(T.x[k], T.x[m], f) + lerp(T.nx[k], T.nx[m], f) * l, lerp(T.z[k], T.z[m], f) + lerp(T.nz[k], T.nz[m], f) * l]; };
    const d = [], end = Math.min(c.t, (n - 1) * this.STEP); for (let t = 0; t < end; t += 0.1) { const p = at(t), q = at(Math.min(end, t + 0.12)), o = at(Math.max(0, t - 0.12)); d.push(Math.round(t * 100), Math.round(p[0] * 20), Math.round(p[1] * 20), Math.round(Math.atan2(q[0] - o[0], q[1] - o[1]) * 500)); }
    return { car: c.car, t: c.t, d };
  },
  event(c) { return { id: 'chal', free: true, chal: c, track: c.track, rev: c.rev, mode: 'time', laps: 3, n: 0, loan: c.car, loanUp: c.up, tier: [c.car], up: 1, sk: 0.9, reward: 0, lv: 2 }; },
};
/* 標識を模した 1200×630 の結果カード */
function resultCard(r) {
  const c = makeCanvas(1200, 630), g = c.getContext('2d'), e = r.ev, t = trackOf(e.track), jp = '"M PLUS 1p","Hiragino Sans",sans-serif', nu = 'Overpass,"M PLUS 1p",sans-serif', rr = (x, y, w, h, k) => { g.beginPath(); g.roundRect(x, y, w, h, k); };
  g.fillStyle = '#0b50b0'; g.fillRect(0, 0, 1200, 630); g.strokeStyle = '#fff'; g.lineWidth = 8; rr(26, 26, 1148, 578, 34); g.stroke();
  const p = new Path2D(outline(e.track).d); g.save(); g.translate(905, 318); g.scale(3.5, 3.5); g.lineJoin = 'round'; g.strokeStyle = '#083c86'; g.lineWidth = 13; g.stroke(p); g.strokeStyle = '#fff'; g.lineWidth = 7.5; g.stroke(p); g.strokeStyle = '#ffc400'; g.lineWidth = 1; g.setLineDash([4, 4]); g.stroke(p); g.restore();
  g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = `800 60px ${jp}`; g.fillText(t.name, 78, 134); g.font = `700 32px ${jp}`; g.fillText(`${e.chal ? '挑戦状' : evName(e)}${e.rev ? '、逆走' : ''}`, 80, 186);
  const big = e.mode === 'time' ? fmtTime(r.P.best) : e.mode === 'drift' ? fmtNum(r.P.driftTotal) : r.x?.rush ? String(r.x.rush.k) : r.x?.flee ? String(Math.floor(r.x.flee.t)) : String(r.place), unit = e.mode === 'time' ? '' : e.mode === 'drift' ? '点' : r.x?.rush ? '関門' : r.x?.flee ? '秒' : '位'; g.font = `900 ${e.mode === 'time' ? 142 : e.mode === 'drift' ? 150 : 220}px ${nu}`; g.fillText(big, 74, 392); const w = g.measureText(big).width; g.font = `800 64px ${jp}`; g.fillText(unit, 90 + w, 386);
  if (!(e.free && e.mode === 'race' && !e.fun)) for (let i = 0; i < 3; i++) { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? 15 : 35; g.lineTo(114 + i * 82 + Math.cos(a) * q, 456 + Math.sin(a) * q); } g.closePath(); g.fillStyle = i < r.stars ? '#ffc400' : '#083c86'; g.fill(); }
  g.fillStyle = '#fff'; rr(76, 512, 560, 62, 10); g.fill(); g.fillStyle = '#15181c'; g.font = `800 30px ${jp}`; g.fillText(`${r.P.spec.name || ''}  峠レコード`, 98, 554); return c;
}
