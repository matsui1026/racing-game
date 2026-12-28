// ───────── 写真:止まった瞬間を、好きな角度から撮る ─────────
/* 色調は [彩度, コントラスト, 明るさ, セピア]。画面では CSS、書き出しでは画素に同じ計算をかける */
const TONES = [['標準', 1, 1, 1, 0], ['鮮やか', 1.38, 1.08, 1.02, 0], ['夕映え', 1.15, 1.06, 1.04, 0.42], ['白黒', 0, 1.18, 1.04, 0], ['色あせ', 0.62, 0.9, 1.1, 0.24], ['渋め', 0.72, 1.2, 0.94, 0.08]];
const toneCSS = t => (t[0] === '標準' ? '' : `saturate(${t[1]}) sepia(${t[4]}) contrast(${t[2]}) brightness(${t[3]})`);
function toneApply(im, t) {
  const [, s, c, b, p] = t, M = [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s], q = 1 - p, S = [0.393 + 0.607 * q, 0.769 - 0.769 * q, 0.189 - 0.189 * q, 0.349 - 0.349 * q, 0.686 + 0.314 * q, 0.168 - 0.168 * q, 0.272 - 0.272 * q, 0.534 - 0.534 * q, 0.131 + 0.869 * q];
  const K = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) K.push((S[i * 3] * M[j] + S[i * 3 + 1] * M[3 + j] + S[i * 3 + 2] * M[6 + j]) * c * b); const o = 127.5 * (1 - c) * b, d = im.data;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], u = d[i + 2]; d[i] = K[0] * r + K[1] * g + K[2] * u + o; d[i + 1] = K[3] * r + K[4] * g + K[5] * u + o; d[i + 2] = K[6] * r + K[7] * g + K[8] * u + o; } return im;
}
Object.assign(Game.prototype, {
  photoCar() { return this.R ? this.R.player : this.show; },
  photoStart() { // いま見えている角度から始める
    const c = this.photoCar(); if (!c) return false; const dx = this.cam.position.x - c.x, dz = this.cam.position.z - c.z, dy = this.cam.position.y - c.y - 0.6, r = Math.hypot(dx, dz);
    this.ph = { yaw: Math.atan2(dx, dz), pitch: clamp(Math.atan2(dy, r), 0.03, 1.2), dist: clamp(Math.hypot(r, dy), 3.4, 16), fov: this.port ? 50 : 36, roll: 0, up: 0, side: 0, tone: 0, blur: 0, txt: 1 }; this.shake = 0; this.lineA.mesh.visible = false; return true;
  },
  photoStop() { this.ph = null; this.canvas.style.filter = ''; this.snapCam = true; },
  photoStep(dt) {
    const p = this.ph, c = this.photoCar(), T = this.T, a = p.yaw, y = c.y + 0.62 + p.up * 0.9, cx = Math.sin(a) * Math.cos(p.pitch), cz = Math.cos(a) * Math.cos(p.pitch); this.cl.set(c.x, y, c.z); this.cp.set(c.x + cx * p.dist, y + Math.sin(p.pitch) * p.dist, c.z + cz * p.dist);
    const i = locate(T, this.cp.x, this.cp.z, c.idx); this.cp.y = Math.max(this.cp.y, (Math.abs((this.cp.x - T.x[i]) * T.nx[i] + (this.cp.z - T.z[i]) * T.nz[i]) < T.hw + 4 ? surfaceY(T, i, this.cp.x, this.cp.z) : c.y - 0.6) + 0.24);
    this.apply(dt, p.fov); if (p.roll) { this.cam.rotation.z += p.roll; this.cam.updateMatrixWorld(); }
    const v = new V3(c.x, c.y + 0.55, c.z).project(this.cam), k = 2.5 / (this.cp.distanceTo(this.cl) * Math.tan(p.fov * Math.PI / 360)); p.fx = (v.x + 1) / 2; p.fy = (1 - v.y) / 2; p.fr = clamp(k * 0.5, 0.12, 0.9); // ぼかしの中心と、車が収まる大きさ
  },
  /* 画面より細かく描き直し、色調・ぼかし・文字を重ねて画像にする */
  photoShot(caption) {
    const p = this.ph, r = this.r, w = this.w, h = this.h, k = clamp(1920 / Math.max(w, h), 1, 3), W = Math.round(w * k), H = Math.round(h * k), cv = makeCanvas(W, H), g = cv.getContext('2d'); this.lightsUpdate();
    r.setPixelRatio(k); r.setSize(w, h, false); this.post?.size(W, H); if (this.post?.main) this.post.render(this.scene, this.cam, this.th, 0); else { r.setRenderTarget(null); r.render(this.scene, this.cam); } g.drawImage(r.domElement, 0, 0, W, H); this.resize();
    if (p.blur) { let s = cv; for (const q of [2, 4, 8]) { const m = makeCanvas(W / q | 0, H / q | 0), n = m.getContext('2d'); n.imageSmoothingQuality = 'high'; n.drawImage(s, 0, 0, m.width, m.height); s = m; } const b = makeCanvas(W, H), n = b.getContext('2d'); n.imageSmoothingQuality = 'high'; n.drawImage(s, 0, 0, W, H); n.globalAlpha = 0.5; for (const o of [-3, 3]) n.drawImage(s, o * k, o * k, W, H); n.globalAlpha = 1; n.globalCompositeOperation = 'destination-out'; const R = p.fr * H, m = n.createRadialGradient(0, 0, R * 0.8, 0, 0, R * 1.7); m.addColorStop(0, '#000'); m.addColorStop(1, 'rgba(0,0,0,0)'); n.translate(p.fx * W, p.fy * H); n.scale(1.35, 0.85); n.fillStyle = m; n.fillRect(-W * 2, -H * 2, W * 4, H * 4); g.drawImage(b, 0, 0); }
    if (p.tone) g.putImageData(toneApply(g.getImageData(0, 0, W, H), TONES[p.tone]), 0, 0);
    if (p.txt) { const u = Math.min(W, H) / 1000, jp = '"M PLUS 1p","Hiragino Sans",sans-serif', x = 44 * u, y = H - 46 * u; const G = g.createLinearGradient(0, H - 230 * u, 0, H); G.addColorStop(0, 'rgba(6,16,36,0)'); G.addColorStop(1, 'rgba(6,16,36,.62)'); g.fillStyle = G; g.fillRect(0, H - 230 * u, W, 230 * u); g.fillStyle = '#fff'; g.font = `800 ${46 * u}px ${jp}`; g.fillText(caption[0], x, y - 42 * u); g.font = `700 ${28 * u}px ${jp}`; g.fillText(caption[1], x, y); g.textAlign = 'right'; g.font = `800 ${34 * u}px ${jp}`; g.fillText('峠レコード', W - x, y); }
    return cv;
  },
});
