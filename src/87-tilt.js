// ───────── 傾き操作 ─────────
/* 端末の姿勢から「画面の右端がどれだけ下がったか」を求めてハンドル角にする。
   重力方向の単位ベクトルだけを使うため、立てて持っても寝かせて持っても、縦でも横でも同じ式で成り立つ。 */
class Tilt {
  constructor() { this.on = false; this.has = false; this.b = 0; this.g = 0; this.raw = 0; this.f = 0; this.v = 0; this.zero = 0; this.plane = 0; this.flip = 0; this.pend = null; this.perm = null; this.h = e => this.read(e); }
  // iOS は利用者の操作の中で許可を求める必要があるので、クリック処理から直接呼ぶこと
  async prep() { // claude.ai 上で開いたときは、閲覧者の許可をページ側から求める
    if (!window.claude?.use) return; try { const p = await window.claude.use('permissions'); if (p) { this.perm = p; this.ps = await p.state('motion'); } } catch {}
  }
  enable() {
    if (this.on && this.has) return Promise.resolve('ok'); if (this.pend) return this.pend;
    const D = window.DeviceOrientationEvent; if (!D || !window.isSecureContext) return Promise.resolve('none');
    if (this.perm && this.ps !== 'granted') return (this.pend = Promise.resolve(this.ps === 'unavailable' ? 0 : this.perm.request(['motion'])).catch(() => 0).then(async () => { this.pend = null; try { this.ps = await this.perm.state('motion'); } catch {} if (this.ps !== 'granted') return this.ps === 'denied' ? 'denied' : 'none'; return this.enable(); }));
    let ask; try { ask = D.requestPermission ? D.requestPermission() : Promise.resolve('granted'); } catch { ask = Promise.resolve('denied'); }
    return (this.pend = ask.catch(() => 'denied').then(r => { // 返答の値はブラウザで差があるため、実際に値が届くかどうかで判断する
     
      if (!this.on) { this.on = true; addEventListener('deviceorientation', this.h); }
      return new Promise(q => { const t = performance.now(), f = () => (this.has ? q('ok') : performance.now() - t > (r === 'denied' ? 350 : 1500) ? q(r === 'denied' ? 'denied' : 'none') : setTimeout(f, 40)); f(); });
    }).then(r => { this.pend = null; if (r !== 'ok') this.off(); else { this.step(1); this.center(); } return r; }));
  }
  off() { if (this.on) removeEventListener('deviceorientation', this.h); this.on = this.has = false; this.f = this.v = this.raw = 0; }
  read(e) { if (e.beta == null || e.gamma == null) return; this.b = e.beta * Math.PI / 180; this.g = e.gamma * Math.PI / 180; this.has = true; }
  angle() { const a = typeof window.orientation === 'number' ? window.orientation : screen.orientation?.angle || 0; return a * Math.PI / 180 + this.flip; }
  pose() { // 上向きの単位ベクトルを、いまの画面の右・上の成分に直す
    const ux = -Math.cos(this.b) * Math.sin(this.g), uy = Math.sin(this.b), a = this.angle(), c = Math.cos(a), s = Math.sin(a);
    return { r: ux * c - uy * s, u: ux * s + uy * c };
  }
  step(dt) { // ゆっくり動かすときは揺れを抑え、素早く動かすときは遅れをなくす
    if (!this.has) return; const p = this.pose(); this.raw = Math.asin(clamp(-p.r, -1, 1)); this.plane = Math.hypot(p.r, p.u);
    const d = (this.raw - this.f) / Math.max(dt, 0.004); this.v = lerp(this.v, d, 1 - Math.exp(-dt * 8)); this.f += (this.raw - this.f) * (1 - Math.exp(-6.283 * (3.2 + Math.abs(this.v) * 9) * dt));
  }
  center() { const p = this.pose(); if (p.u < -0.5) this.flip = this.flip ? 0 : Math.PI; if (p.u < -0.5) { this.raw = Math.asin(clamp(-this.pose().r, -1, 1)); this.f = this.raw; } this.zero = clamp(this.f, -0.75, 0.75); }
  settle(dt) { if (this.has && Math.abs(this.f) < 0.75) this.zero = damp(this.zero, this.f, 3.5, dt); }
  steer(o) {
    if (!this.has) return 0; const full = 0.47 / o.tsens, dead = 0.018, x = (this.f - this.zero) * (o.tinv ? -1 : 1), m = clamp((Math.abs(x) - dead) / (full - dead), 0, 1);
    return Math.sign(x) * Math.pow(m, 1.18);
  }
  roll() { return this.has ? clamp(this.f - this.zero, -0.6, 0.6) * smooth01((this.plane - 0.3) / 0.45) : 0; } // 画面の水平維持に使う角度
}
const smooth01 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
