// ───────── 入力 ─────────
class Input {
  constructor(el) {
    this.k = {}; this.steerT = 0; this.brkT = false; this.bstT = false; this.gasT = false; this.btn = { l: false, r: false }; this.kb = 0; this.used = {}; this.pressed = new Set(); this.on = {}; this.tilt = new Tilt();
    addEventListener('keydown', e => { if (e.repeat) return; this.k[e.code] = true; this.on.key?.(e); if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && game?.racing) e.preventDefault(); });
    addEventListener('keyup', e => (this.k[e.code] = false)); addEventListener('blur', () => { this.k = {}; });
    this.el = el; this.ptr = new Map();
  }
  read(dt, opt, out, V) {
    const K = this.k, r = (K.ArrowRight || K.KeyD || this.btn.r ? 1 : 0) - (K.ArrowLeft || K.KeyA || this.btn.l ? 1 : 0);
    this.kb = r ? clamp(this.kb + r * dt * (r * this.kb < 0 ? 9 : 4.2 - Math.min(1.6, V * 0.022)), -1, 1) : damp(this.kb, 0, 12, dt); if (Math.abs(this.kb) < 0.01) this.kb = 0;
    let st = this.kb + this.steerT + (opt.ctl === 'tilt' ? this.tilt.steer(opt) : 0), gas = K.ArrowUp || K.KeyW || this.gasT ? 1 : 0, brk = K.ArrowDown || K.KeyS || this.brkT ? 1 : 0, bst = K.ShiftLeft || K.ShiftRight || K.KeyX || this.bstT, hand = !!K.Space;
    const gp = navigator.getGamepads?.()?.[0]; if (gp?.connected) { const x = gp.axes[0] || 0; if (Math.abs(x) > 0.08) st += Math.sign(x) * Math.pow((Math.abs(x) - 0.08) / 0.92, 1.4); gas = Math.max(gas, gp.buttons[7]?.value || 0, gp.buttons[0]?.pressed ? 1 : 0); brk = Math.max(brk, gp.buttons[6]?.value || 0); bst = bst || gp.buttons[2]?.pressed || gp.buttons[5]?.pressed; hand = hand || gp.buttons[1]?.pressed; }
    out.steer = clamp(st, -1, 1); out.brk = brk; out.thr = opt.accel ? (brk > 0.3 && !hand ? 0 : 1) : gas; out.boost = !!bst; out.hand = hand; return out;
  }
  reset() { this.steerT = 0; this.brkT = this.bstT = this.gasT = this.btn.l = this.btn.r = false; this.kb = 0; this.on.reset?.(); }
}

// ───────── ゲーム本体 ─────────
let game;
class Game {
  constructor(canvas, save) {
    this.save = save; this.canvas = canvas; this.audio = new GameAudio(); this.audio.vol = { bgm: save.opt.bgm, sfx: save.opt.sfx };
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.debug.checkShaderErrors = false; r.shadowMap.type = THREE.PCFSoftShadowMap; r.info.autoReset = false; r.setClearColor('#0b1a33');
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(60, 1, 0.25, 3400); this.cp = new V3(); this.cl = new V3(); this.cy = 0; this.shake = 0; this.fov = 60;
    this.input = new Input(canvas); this.inp = { steer: 0, thr: 0, brk: 0, boost: false, hand: false }; this.time = 0; this.scale = 1; this.ft = []; this.cars = []; this.state = 'boot'; this.shot = 'home';
    this.pickQuality(); addEventListener('resize', () => this.resize()); this.resize();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.racing && !this.paused && !this.ev?.net) ui.pause(); this.audio.ctx?.suspend?.(); } else this.audio.ctx?.resume?.(); });
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); ui.fatal('描画が中断されました', 'ほかのアプリを閉じてから、ページを読み込み直してください。'); });
    this.last = performance.now(); r.setAnimationLoop(t => this.frame(t));
  }
  get racing() { return ['intro', 'grid', 'run', 'rewind'].includes(this.state); }
  pickQuality() {
    const o = this.save.opt.q; if (o !== 'auto') { this.q = o; } else {
      const mob = matchMedia('(pointer:coarse)').matches; let gpu = ''; try { const g = this.r.getContext(), e = g.getExtension('WEBGL_debug_renderer_info'); gpu = String(e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER)); } catch {}
      const weak = /SwiftShader|llvmpipe|Mali-(4|G3|G5|T)|Adreno \(TM\) [345]|PowerVR/i.test(gpu) || (navigator.deviceMemory && navigator.deviceMemory <= 3), strong = /Apple (GPU|M|A1[5-9])|Adreno \(TM\) (7[3-9]|8)|Immortalis|RTX|RX [67]/i.test(gpu);
      this.q = weak ? 'low' : strong || !mob ? 'high' : 'mid';
    }
    GFX.r = this.r; this.Q = QUAL[this.q]; this.cube = !!this.Q.cube; this.cubeN = 0; carLight.uCubeI.value = 0; this.r.shadowMap.enabled = !!this.Q.shadow; this.scale = 1;
    if (this.Q.post && !this.post) { try { this.post = new Post(this.r); } catch { this.post = null; } } if (!this.Q.post && this.post) { this.post.dispose(); this.post = null; }
  }
  resize() {
    const p = this.canvas.parentElement, w = (this.w = Math.max(1, p.clientWidth)), h = (this.h = Math.max(1, p.clientHeight)), dpr = Math.min(devicePixelRatio || 1, this.Q.dpr) * this.scale;
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.port = h > w; this.post?.size(Math.round(w * dpr), Math.round(h * dpr)); this.cam.updateProjectionMatrix(); ui?.layout?.();
  }
  adapt(ms) { // 実測フレーム時間から解像度を自動調整
    if (ms > 120) return; this.ft.push(ms); if (this.ft.length < 50) return; const a = this.ft.slice().sort((x, y) => x - y)[30]; this.ft.length = 0; this.fps = 1000 / a;
    if (this.lock) return;
    if (this.scale === 1) this.base = a; else if (a > 30 && Math.abs(a - 33.3) < 1.6 && Math.abs(a - this.base) < 1.2 && this.scale < 0.8) { this.lock = true; this.scale = 1; this.resize(); return; } // 30fps固定(省電力モードなど)なら解像度を下げても無駄なので戻す
    const au = this.save.opt.q === 'auto', lower = k => { this.scale = Math.max(k, this.scale * 0.9); this.good = 0; this.resize(); }; // まず少しだけ解像度、次に映り込み→効果→影の順に省き、最後にもう一段下げる
    if (a > 20.5) { if (this.scale > 0.79) lower(0.78); else if (this.cube) { this.cube = false; } else if (au && this.post) { this.post.dispose(); this.post = null; this.resize(); } else if (au && a > 24 && this.sun?.castShadow) { this.sun.castShadow = false; } else if (this.scale > 0.61) lower(0.6); }
    else if (a < 17.4 && this.scale < 1) { this.good = (this.good || 0) + 1; if (this.good > 5) { this.scale = Math.min(1, this.scale * 1.06); this.good = 0; this.resize(); } }
  }

  // ── コース読み込み
  async loadTrack(id, rev, prog = () => {}, { cond, free } = {}) {
    const key = id + (rev ? '_r' : '') + (cond && cond !== 'std' ? '_' + cond : '') + (free ? '_free' : '') + this.q; if (this.key === key) return; const step = async (p, t) => { prog(p, t); await new Promise(r => setTimeout(r, 24)); };
    this.busy = true; await step(0.08, '測量しています'); this.unloadTrack(); let def = trackDef(id, cond); if (free) def = { ...def, tunnels: [], wet: [] }; const th = themeFor(def), T = (this.T = buildTrack(def, rev)); this.th = th;
    if (free) { await step(0.16, '山と野を起こしています'); const g = makeTerrain(T); T.free = new FreeGround(T, g, terrainGrid(g, 330, 7)); await step(0.22, '目印を立てています'); T.free.drive = makeDrive(T, T.free); }
    await step(0.28, '空を描いています'); patchFog(th); const S = this.scene, r = this.r;
    { const ss = new THREE.Scene(), sm = new THREE.Mesh(new THREE.SphereGeometry(50, 40, 28), skyMaterial(th, this.Q.steps, this.Q.sky)); ss.add(sm); const rt = (this.skyRT = new THREE.WebGLCubeRenderTarget(this.Q.sky, { type: THREE.HalfFloatType })), cc = new THREE.CubeCamera(0.1, 100, rt), tm = r.toneMapping; r.toneMapping = THREE.NoToneMapping; cc.update(r, ss); const pm = new THREE.PMREMGenerator(r); this.envRT = pm.fromCubemap(rt.texture); pm.dispose(); r.toneMapping = tm; sm.geometry.dispose(); sm.material.dispose(); }
    S.background = this.skyRT.texture; S.environment = this.envRT.texture; S.environmentIntensity = th.env; S.fog = new THREE.FogExp2(COL(th.fog), th.fogD); r.toneMappingExposure = th.expo;
    await step(0.45, '道を敷いています'); this.world = buildWorld(T, this.Q); S.add(this.world.group);
    await step(0.8, '照明を合わせています'); this.lights = [new THREE.HemisphereLight(th.hemiS, th.hemiG, th.hemiI)]; const sun = (this.sun = new THREE.DirectionalLight(th.sunC, th.sunI)); this.lights.push(sun, sun.target); this.sunV = new V3(...th.sun).normalize();
    if (this.Q.shadow) { sun.castShadow = true; sun.shadow.mapSize.set(this.Q.shadow, this.Q.shadow); Object.assign(sun.shadow.camera, { left: -44, right: 44, top: 44, bottom: -44, near: 1, far: 260 }); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.05; }
    if (th.night) { const s = (this.spot = new THREE.SpotLight('#eef2ff', def.cond === 'night' ? 1900 : 620, def.cond === 'night' ? 130 : 95, 0.46, 0.75, 1.55)); this.lights.push(s, s.target); } this.lights.forEach(l => S.add(l)); carLight.uNight.value = th.night ? 1 : 0;
    this.gt = this.gt || glowTexture(); this.smt = this.smt || smokeTexture(); this.smoke = new Particles(Math.round((T.surf.some(Boolean) || free ? 260 : 150) * this.Q.parts), this.smt, false); this.spark = new Particles(90, this.gt, true); this.glow = new Particles(70, this.gt, true); this.skids = new Skids(); this.skids.snow = id === 'yuki'; this.wx = weather(th.wx || id, this.Q, th.night ? 0.5 : 0.95); this.lineA = new LineAssist(); this.lineA.mesh.visible = false; this.fx = [this.smoke.mesh, this.spark.mesh, this.glow.mesh, this.skids.mesh, this.lineA.mesh]; if (this.wx) this.fx.push(this.wx.mesh); this.fx.forEach(m => S.add(m));
    { const q = COL(th.grav || '#8a7a62'), k = th.night ? 0.5 : 0.92; this.dust = [q.r, q.g, q.b].map(v => Math.pow(v, 0.72) * k); }
    this.key = key; this.busy = false; await step(0.92, '最終確認');
  }
  unloadTrack() {
    this.clearCars(); this.key = null; if (this.world) { this.scene.remove(this.world.group); this.world.dispose(); this.world = null; } for (const l of this.lights || []) { this.scene.remove(l); l.dispose?.(); } this.lights = []; this.spot = null;
    for (const m of this.fx || []) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); } this.fx = []; this.skyRT?.dispose(); this.envRT?.dispose(); this.scene.background = this.scene.environment = null;
  }
  clearCars() { for (const v of this.cars) { this.scene.remove(v.root); v.dispose(); } this.cars = []; if (this.ghostV) { this.scene.remove(this.ghostV.root); this.ghostV.dispose(); this.ghostV = null; } }

  // ── メニュー背景:車を道端で見せる
  showcase(carId, color) {
    if (!this.T) return; this.state = 'menu'; this.R = null; this.lineA.mesh.visible = false; this.skids.clear(); this.smoke.clear(); if (this.cars.length !== 1 || this.cars[0].id !== carId) { this.clearCars(); const v = new CarVisual(carId, color, this.Q, true); v.id = carId; this.scene.add(v.root); this.cars = [v]; trimCars([carId], 2); } this.cars[0].setColor(color);
    const T = this.T; let bi = 0, b = 1e9; for (let i = 0; i < T.N; i += 4) { let k = T.tunnel[i] ? 9 : 0; for (let o = -20; o < 40; o += 5) k += Math.abs(T.k[mod(i + o, T.N)]) * 40 + (T.tunnel[mod(i + o, T.N)] ? 3 : 0); k += Math.abs(i / T.N - (T.def.id === 'coast' ? 0.03 : T.def.id === 'wangan' ? 0.985 : 0.06)) * 1.2; if (k < b) { b = k; bi = i; } } const c = (this.show = makeCar(carSpec(carById(carId)))); placeCar(c, T, bi, -T.hw * 0.25); c.st = 0.55; this.showT = this.showT || 0;
  }

  // ── レース準備
  async startEvent(ev, prog) {
    const rally = ev.mode === 'rally', drive = ev.mode === 'drive'; await this.loadTrack(ev.track, ev.rev, prog, { cond: ev.cond, free: drive }); const s = this.save, T = this.T, d = DIFFS[s.opt.diff], pid = (this.pid = pidOf(s, ev)), nf = ev.net ? netField(ev) : null, spec = nf ? nf.spec : playSpec(s, ev), field = nf ? [] : makeField(s, ev), specs = nf ? [] : fieldSpecs(s, ev, T, field, spec), rule = (this.rule = ruleOf(s, ev)), back = rule === 'handi' ? handicaps(T, ev.laps, [spec, ...specs]) : null, rivals = nf ? nf.rivals : drive ? this.traffic() : field.map((f, k) => ({ spec: specs[k], skill: ev.sk + d.skill + f.ds, name: f.name, boss: !!f.boss, color: f.color })); if (!ev.loan) myCar(s, pid);
    this.ev = ev; const R = (this.R = makeRace({ T, mode: ev.mode, laps: ev.laps, playerSpec: spec, rivals, assist: { steer: d.steer, brake: d.brake }, net: !!nf, hit: ev.hit, gridPos: nf ? nf.pos : ev.boss ? 1 : ev.mode === 'elim' ? 3 : ev.n, catchup: nf || rally || drive || ev.mode === 'time' ? 0 : d.catchup * (back ? 0.4 : 1), back, elimEvery: ev.every, seed: s.races + 3 })); if (drive) this.driveInit(R);
    this.targets = ev.chal ? [ev.chal.t, ev.chal.t * 1.03, ev.chal.t * 1.1] : ev.mode === 'time' ? timeTargets(T, refSpec(s, ev)) : ev.mode === 'drift' ? driftTargets(T, spec) : null;
    this.clearCars(); for (const c of R.cars) { const v = new CarVisual(c.spec.id, c === R.player ? (nf ? nf.color : ev.loan ? carById(pid).color : s.cars[pid].color) : c.color, c === R.player ? this.Q : { ...this.Q, clear: false, far: true }); v.c = c; this.scene.add(v.root); this.cars.push(v); c.vis = v; }
    trimCars([...new Set([...R.cars.map(c => c.spec.id), s.cur])], 1); const wet = ev.cond === 'rain'; this.gk = ev.track + (ev.rev ? '_r' : '') + (wet ? '_w' : ''); this.rk = recKey(ev.track, ev.rev, pid, ev.cond); this.bestLap = null; this.kmark = 0; this.recReset(); this.ghost = ev.chal ? Challenge.ghost(T, ev.chal) : ev.mode === 'time' ? ghostOf([ev.track, ev.rev], pid, ev.cond) : null; if (this.ghost && carById(this.ghost.car)) { const v = (this.ghostV = new CarVisual(this.ghost.car, '#8fd0ff', { ...QUAL.low, shadow: 1, clear: false, far: true })); v.root.traverse(m => { if (m.isMesh) { m.castShadow = false; m.material = v.gm = v.gm || new THREE.MeshBasicMaterial({ color: '#7cc8ff', transparent: true, opacity: 0.26, depthWrite: false }); } }); v.root.visible = false; this.scene.add(v.root); }
    this.skids.clear(); this.smoke.clear(); this.spark.clear(); this.hist = []; this.histT = 0; this.rewinds = nf || drive || ev.mode === 'time' ? 0 : s.opt.diff === 'pro' ? 1 : 3; this.acc = 0; this.ts = 1; this.state = 'intro'; this.introT = 0; this.cdT = 0; this.cd = 4; this.paused = false; this.input.reset(); this.rocket = null; this.shot = 'race'; this.finT = 0; this.driveT = 0; this.gy = null; this.notes = null; if (rally) this.rallyInit(R); prog?.(0.95, '最終確認'); await this.warm();
    this.audio.setTrack(drive ? 'drive' : ev.track); this.audio.duck(0.55); this.audio.startEngine(spec.id); this.audio.warm(R.cars.map(c => c.spec.id)); ui.raceStart(ev, R);
  }
  beginCountdown() { if (this.state !== 'intro' || this.ev.net && !net.canGo()) return; if (this.ev.mode === 'drive') { this.state = this.R.state = 'run'; this.goT = this.time - 9; this.snapCam = true; this.input.tilt.center(); this.audio.duck(1); return ui.introEnd(true); } this.state = 'grid'; this.cdT = 0; this.cd = 4; this.snapCam = true; ui.introEnd(); }
  doRewind() {
    if (this.ev?.mode === 'drive') { if (this.state !== 'run') return; toRoad(this.R); this.snapCam = true; this.skids.last.clear(); this.audio.play('rewind'); ui.msg('道に戻りました'); return; }
    if (this.state !== 'run' || this.rewinds <= 0 || this.hist.length < 12 || this.R.player.done) { this.audio.play('no'); return; } this.rewinds--; this.state = 'rewind'; this.rwN = Math.min(this.hist.length - 1, 38); this.recCut(this.R.time - this.hist[this.hist.length - 1 - this.rwN].time); this.rwT = 0; this.audio.play('rewind'); ui.rewinding(true);
  }
  endRace() { if (this.R?.drive) this.driveSave(); this.audio.stopEngine(); this.audio.duck(1); this.state = 'menu'; this.R = null; this.clearCars(); }

  frame(now) {
    const raw = Math.min(100, now - this.last); this.last = now; const dt = Math.min(0.05, raw / 1000); if (!this.world || this.busy) return;
    if (!this.R && !ui.starting && ui.covered()) { if ((this.covT = (this.covT || 0) + dt) > 0.5) { this.input.tilt.step(dt); this.audio.demoStep(dt); return ui.frame?.(dt); } } else this.covT = 0; // 一面の画面で隠れている間は描かず、電池を節約する
    if (!document.hidden) this.adapt(raw);
    if (!this.paused) { this.time += dt; this.input.tilt.step(dt); this.audio.demoStep(dt); if (this.state === 'replay') this.tickReplay(dt); else if (this.R) this.tickRace(dt); else if (this.show) { this.showT += dt; this.cars[0]?.sync(this.show, this.T, dt); this.menuCam(dt); } { const f = this.R ? this.R.player : this.show; this.world.update(dt, this.time, this.cam.position, f?.idx, this.shot === 'race' || !f ? 1 : Math.cos(wrapPi(Math.atan2(this.cl.x - this.cam.position.x, this.cl.z - this.cam.position.z) - this.T.psi[f.idx]))); } this.smoke.update(dt); this.spark.update(dt); }
    this.lightsUpdate(); if (this.wx) { const v = this.R?.player, f = v ? v.vx : 0; this.rv = this.rv || new V3(); if (v) this.rv.set(Math.sin(v.psi) * f, 0, Math.cos(v.psi) * f); else this.rv.set(0, 0, 0); this.wx.mesh.visible = !(v && this.T.tunnel[v.idx]); this.wx.set(this.time, this.cam.position, this.rv); }
    this.r.info.reset(); if (this.post && this.post.main) this.post.render(this.scene, this.cam, this.th, this.R && this.state === 'run' ? clamp((this.R.player.vx - 34) / 60, 0, 0.7) * 0.05 + (this.R.player.boosting ? 0.07 : 0) : 0); else { this.r.setRenderTarget(null); this.r.render(this.scene, this.cam); }
    if (this.cube) this.cubeStep(); else carLight.uCubeI.value = damp(carLight.uCubeI.value, 0, 3, dt);
    if (this.sv) { for (const [c, x, y, z, p] of this.sv) { c.x = x; c.y = y; c.z = z; c.psi = p; } this.sv = null; }
    ui.frame?.(dt);
  }

  async warm() { // 描画プログラムを読込画面のうちに用意し、走り出しの引っかかりを防ぐ
    const r = this.r, tm = r.toneMapping; this.busy = true; try { if (this.post?.main) { r.setRenderTarget(this.post.main); r.toneMapping = THREE.NoToneMapping; } const p = r.compileAsync(this.scene, this.cam); r.setRenderTarget(null); r.toneMapping = tm; await Promise.race([p, new Promise(q => setTimeout(q, 9000))]); } catch (e) { console.warn(e); } r.setRenderTarget(null); r.toneMapping = tm; this.busy = false;
    const n = r.info.render.frame; await new Promise(q => { const t = performance.now(), f = () => (r.info.render.frame > n + 1 || performance.now() - t > 1500 ? q() : setTimeout(f, 30)); f(); }); this.last = performance.now(); this.ft.length = 0;
  }
  cubeStep() { // 自車のまわりを1フレームに1面ずつ撮り、塗装に映り込ませる
    const f = this.R ? this.R.player : this.show; if (!f || !this.cars.length) return; const r = this.r, S = this.scene;
    if (!this.cubeRT) { this.cubeRT = new THREE.WebGLCubeRenderTarget(this.Q.cube, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.cubeC = new THREE.CubeCamera(0.6, 700, this.cubeRT); this.cubeC.coordinateSystem = r.coordinateSystem; this.cubeC.updateCoordinateSystem(); carLight.uCube.value = this.cubeRT.texture; }
    const hid = []; for (const o of [...this.cars.map(v => v.root), this.ghostV?.root, ...this.fx]) if (o?.visible) { o.visible = false; hid.push(o); }
    const C = this.cubeC, n = this.cubeN++; C.position.set(f.x, f.y + 0.95, f.z); C.updateMatrixWorld(); const au = r.shadowMap.autoUpdate, tm = r.toneMapping; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(this.cubeRT, n % 6); r.clear(); r.render(S, C.children[n % 6]); r.setRenderTarget(null); r.shadowMap.autoUpdate = au; r.toneMapping = tm;
    for (const o of hid) o.visible = true; carLight.uCubeI.value = n < 8 ? 0 : Math.min(1, carLight.uCubeI.value + 0.05);
  }
  tickRace(dt) {
    const R = this.R, P = R.player, T = this.T;
    if (this.state === 'intro') { this.introT += dt; if (this.ev.net) { if (this.introT > 4.59) this.introT = 0; this.beginCountdown(); } else if (this.introT > (this.ev.mode === 'drive' ? 3.2 : 4.6)) this.beginCountdown(); }
    if (this.state === 'grid') {
      if (this.ev.net) this.cdT = net.raceT() + NET.CD; else this.cdT += dt; const n = 4 - Math.floor(this.cdT / 0.85 + 0.35); this.input.read(dt, this.save.opt, this.inp, 0); if (this.save.opt.ctl === 'tilt') this.input.tilt.settle(dt); P.rpm = damp(P.rpm, P.spec.rl * (0.4 + 0.32 * (0.5 + 0.5 * Math.sin(this.time * 9))), 8, dt); P.thr = 0.6; if (this.inp.boost && !this.pb) this.rocket = this.cdT; this.pb = this.inp.boost;
      if (n < this.cd && n > 0) { this.cd = n; ui.count(n); this.audio.play('count'); } if (n <= 0) { this.state = 'run'; R.state = 'run'; this.goT = this.time; ui.count(0); this.audio.play('go'); this.audio.duck(1); this.vib(40); if (this.rocket != null && this.cdT - this.rocket < 0.32) this.rocketStart(); }
    }
    if (this.state === 'rewind') {
      this.rwT += dt * 42; while (this.rwT > 1 && this.rwN > 0) { this.rwT--; this.rwN--; this.hist.pop(); } restoreRace(R, this.hist[this.hist.length - 1]); this.skids.last.clear(); if (this.rwN <= 0) { this.state = 'run'; this.ts = 0.25; R.events.length = 0; ui.rewinding(false); }
    }
    if (this.state === 'run' || this.state === 'fin') {
      this.ts = damp(this.ts, this.state === 'fin' && this.finT < 1.1 ? 0.35 : 1, 3, dt); this.input.read(dt, this.save.opt, this.inp, P.vx); if (this.state === 'run' && this.inp.boost && !this.pb && this.time - this.goT < 0.28 && !this.rkt) this.rocketStart(); if (this.inp.boost && !this.pb && P.boost > 0.02 && this.state === 'run') { this.audio.play('boost'); this.vib(25); } this.pb = this.inp.boost;
      if (this.ev.net) { this.ts = 1; const e = net.raceT() - R.time - this.acc - dt; this.acc += e > 0.25 ? dt + e : e < -0.25 ? 0 : dt * (1 + clamp(e * 2, -0.06, 0.06)); if (this.acc > 1.2) { R.time += this.acc - 1.2; this.acc = 1.2; } } else this.acc += dt * this.ts; // 通信対戦では、全員の時計に合わせて進める
      let n = 0; while (this.acc >= DT && n++ < (this.ev.net ? 150 : 14)) { this.acc -= DT; stepRace(R, this.inp, DT); if (!R.drive) this.recStep(R); this.driveT += DT; }
      if (this.state === 'run' && !R.drive) { this.histT += dt * this.ts; if (this.histT > 0.1) { this.histT = 0; this.hist.push(snapRace(R)); if (this.hist.length > 90) this.hist.shift(); } if (this.ev.mode === 'time') { this.gT = (this.gT || 0) + dt * this.ts; if (this.gT > 0.1) { this.gT = 0; R.ghostRec.push(Math.round(P.lapT * 100), Math.round(P.x * 20), Math.round(P.z * 20), Math.round(P.psi * 500)); } } }
      this.events(R); if (this.notes) this.rallyStep(R); if (R.drive) this.driveStep(R, dt);
      if (this.state === 'fin') { this.finT += dt; if (this.finT > 2.9 && !this.shown) { this.shown = true; if (this.ev.net) ui.netRes(); else ui.results(this.finish()); } }
      if (this.ev.net) net.sendState(dt);
    }
    const lead = this.state === 'run' || this.state === 'fin' ? this.acc : 0; this.sv = []; if (lead) for (const c of R.cars) { this.sv.push([c, c.x, c.y, c.z, c.psi]); const fs = Math.sin(c.psi), fc = Math.cos(c.psi), dx = (fs * c.vx - fc * c.vy) * lead, dz = (fc * c.vx + fs * c.vy) * lead; if (!c.air) c.y += T.free ? c.vx * lead * (c.sf || 0) : (dx * T.tx[c.idx] + dz * T.tz[c.idx]) * T.grade[c.idx]; c.x += dx; c.z += dz; c.psi -= (c.r || 0) * lead; } // 物理の刻みの端数を補い、車もカメラも同じ時刻で描く
    for (const v of this.cars) { const c = v.c; if (c.gone) { v.root.visible = false; continue; } v.root.visible = true; v.sync(c, T, dt); this.carFx(c, dt); }
    this.ghostUpdate(P, dt); if (this.save.opt.line && !R.drive && !P.done && this.state !== 'intro') { this.lineA.mesh.visible = true; this.lineA.update(P, T, P.prof); } else this.lineA.mesh.visible = false;
    this.raceCam(dt); if (this.save.opt.ctl === 'tilt' && this.save.opt.level && this.state !== 'intro' && this.state !== 'fin') { this.cam.rotation.z -= this.input.tilt.roll() * 0.8; this.cam.updateMatrixWorld(); } let nr = null, nd = 40; for (const c of R.cars) if (c !== P && !c.gone) { const dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz); if (d < nd) { nd = d; nr = { dist: d, id: c.spec.id, u: c.rpm / c.spec.rl, rpm: c.rpm, rel: (P.vx - c.vx) * (c.prog > P.prog ? 1 : -1) * 3, side: -(dx * Math.cos(P.psi) - dz * Math.sin(P.psi)) }; } } this.audio.update(P, T, nr);
  }
  rocketStart() { this.rkt = true; const P = this.R.player; P.vx += 6; P.boost = Math.min(1, P.boost + 0.15); ui.msg('ロケットスタート', 'good'); this.audio.play('boost'); this.shake = 0.35; setTimeout(() => (this.rkt = false), 1500); }
  vib(ms) { if (this.save.opt.vib) try { navigator.vibrate?.(ms); } catch {} }
  events(R) {
    const A = this.audio, P = R.player; for (const e of R.events.splice(0)) {
      if (R.drive && this.driveEvent(e, R)) continue;
      if (e.t === 'lap') { const k = this.rk, s = this.save, old = s.rec[k]?.t, rec = old == null || e.v < old; if (this.ev.mode === 'time' && e.rec.length > 80 && (!this.bestLap || e.v < this.bestLap.t)) this.bestLap = { car: P.spec.id, up: this.ev.loan ? this.ev.loanUp || LOAN_UP : { ...s.cars[this.pid].up }, t: e.v, d: e.rec.slice() }; ui.lap(e, this.ev.chal ? e.v < this.ev.chal.t : rec); A.play('lap'); if (this.ev.mode === 'time' && !this.ev.loan) { if (s.best[this.gk] == null || e.v < s.best[this.gk]) s.best[this.gk] = e.v; if (rec) { s.rec[k] = { t: e.v, car: this.pid }; if (e.rec.length > 40) { this.ghost = { car: P.spec.id, up: { ...s.cars[this.pid].up }, t: e.v, d: e.rec.slice() }; Store.ghost(k, this.ghost); } Store.save(s); this.newRec = true; } } }
      else if (e.t === 'pos') { ui.pos(e); A.play(e.up ? 'up' : 'down'); } else if (e.t === 'bump') { A.play('hit', clamp(e.v / 9, 0.25, 1)); this.shake = Math.max(this.shake, clamp(e.v / 14, 0.1, 0.6)); this.vib(30); }
      else if (e.t === 'reset') { ui.msg('コースに復帰'); this.snapCam = true; this.skids.last.clear(); } else if (e.t === 'drift') { ui.drift(e.v); A.play('drift'); } else if (e.t === 'elim') { ui.msg(e.c === P ? '脱落' : `${e.c.name} 脱落`, e.c === P ? 'bad' : ''); A.play('down'); }
      else if (e.t === 'finish') { if (this.notes) e.place = this.rallyPlace(P.best); this.state = 'fin'; this.finT = 0; this.shown = false; this.finPlace = e.place; const good = this.ev.mode === 'time' || this.ev.mode === 'drift' || e.place <= (this.ev.boss ? 1 : 3); ui.finish(e.place, good); A.play(good ? 'win' : 'lose'); A.duck(0.5); this.vib(120); }
    }
    if ((P.wall > 0.97 && P.hit > 0.2 || P.bang > 2.5) && !this.wh) { P.bang = 0; this.wh = true; A.play('hit', clamp(P.hit * 1.3, 0.3, 1)); this.shake = Math.max(this.shake, P.hit * 0.7); this.vib(P.hit * 80); } if (P.hit < 0.1) this.wh = false; if (P.land) { if (P.land > 2) { A.play('land', clamp(P.land / 8, 0.3, 1)); this.shake = Math.max(this.shake, 0.25); } P.land = 0; }
  }
  finish() { // 結果と報酬
    const ev = this.ev, R = this.R, P = R.player, s = this.save, d = DIFFS[s.opt.diff], place = this.finPlace; if (ev.rally) return this.rallyFinish(P, place); let stars = 0;
    if (ev.mode === 'time') { const b = P.best, t = this.targets; stars = b <= t[0] ? 3 : b <= t[1] ? 2 : b <= t[2] ? 1 : 0; } else if (ev.mode === 'drift') { const v = P.driftTotal, t = this.targets; stars = v >= t[0] ? 3 : v >= t[1] ? 2 : v >= t[2] ? 1 : 0; } else if (ev.boss) stars = place === 1 ? 3 : 0; else stars = place <= 3 ? 4 - place : 0;
    const rows = [], base = Math.round(ev.free ? (ev.mode === 'race' ? [1500, 1000, 700, 500][place - 1] || 300 : 300 + stars * 300) : ev.reward * [0.15, 0.5, 0.75, 1][stars]); const first = !ev.free && !ev.daily && !(s.stars[ev.id] >= stars) && stars > 0, repeat = !ev.free && !ev.daily && !first, b0 = Math.round((repeat ? base * 0.45 : base) / 10) * 10; rows.push([stars || ev.free ? '結果' : '参加', b0]);
    const dr = Math.min(1500 + ev.lv * 300, Math.round(P.driftTotal * 0.09 / 10) * 10); if (dr > 0) rows.push(['ドリフト', dr]); if (P.passes > 0 && ev.mode === 'race') rows.push([`追い抜き ${P.passes} 回`, P.passes * 40 * (1 + (ev.lv || 0) * 0.3) | 0]); if (P.hits === 0 && ev.mode !== 'drift') rows.push(['無接触', Math.round(300 * (1 + (ev.lv || 0) * 0.4))]);
    const medal = ev.loan || ev.chal ? null : ev.mode === 'time' ? (stars === 3 && P.best <= timeTargets(this.T, refSpec(s, { ...ev, up: 0 }))[0] ? 't' : null) : ev.mode === 'race' && place === 1 && ev.n > 1 ? { one: 'o', bop: 'b' }[this.rule] : null; let got = null; if (medal && !s.medals[this.pid]?.[medal]) { (s.medals[this.pid] = s.medals[this.pid] || {})[medal] = 1; got = { k: medal, all: medalN(s, this.pid) === 3 }; }
    let sum = rows.reduce((a, r) => a + r[1], 0); if (d.bonus > 1) { rows.push([`${d.name} 倍率 ×${d.bonus}`, Math.round(sum * (d.bonus - 1))]); sum += rows[rows.length - 1][1]; }
    if (got) { rows.push([`${MEDALS[medal][0]}のメダル`, 3000]); sum += 3000; if (got.all) { rows.push(['この車を制覇', 6000]); sum += 6000; } } const old = s.stars[ev.id] || 0; if (ev.daily) { if (s.daily.key !== ev.key) s.daily = { key: ev.key, stars: 0 }; if (stars <= s.daily.stars && s.daily.stars > 0) { rows.length = 0; rows.push(['本日は受取済み', 0]); sum = 0; } s.daily.stars = Math.max(s.daily.stars, stars); } else if (!ev.free) s.stars[ev.id] = Math.max(old, stars);
    const ls = ev.mode === 'elim' ? R.cars.slice().sort((a, b) => (a.out ? a.place : a === P ? 1 : 1.5 - a.prog * 1e-6) - (b.out ? b.place : b === P ? 1 : 1.5 - b.prog * 1e-6)) : R.order; let cup = null; if (ev.cup && s.cup) { const c = s.cup; ls.forEach((q, i) => { const p = CUP_PT[i] || 0; q === P ? (c.me += p) : (c.pts[q.name] = (c.pts[q.name] || 0) + p); }); c.res.push(place); c.i++; const tb = cupTable(c), rank = tb.findIndex(q => q.me) + 1, over = c.i >= c.len; if (over) { const pay = Math.round((CUP_PAY[c.len][rank - 1] || 2500) * d.bonus); rows.push([`選手権 ${rank} 位`, pay]); sum += pay; if (rank === 1) s.cups++; } cup = { tb, rank, over, i: c.i, len: c.len, rule: c.rule, last: ls.map((q, i) => [q === P ? 'あなた' : q.name, CUP_PT[i] || 0]) }; if (over) s.cup = null; }
    s.cr += sum; s.races++; if (place === 1 && ev.n) s.wins++; s.drift = Math.max(s.drift, Math.round(P.driftBest)); Store.save(s); const nx = nextEvent(s), un = !ev.free && !ev.daily && ev.i === 2 && old === 0 && stars > 0 ? (q => (q && !q.first ? q : null))(CHAPTERS[CHAPTERS.findIndex(c => c.id === ev.ch) + 1]) : null;
    const order = ls.map((c, i) => ({ n: c.name, me: c === P, car: c.spec.name, cid: c.spec.id, col: c.color, t: c.done ? c.finishT : null, out: c.out, gap: c === P ? 0 : (c.prog - P.prog) / Math.max(15, P.vx), i: i + 1 })); const nr = this.newRec; this.newRec = false; return { ev, place, stars, rows, sum, order, P, targets: this.targets, next: nx, unlocked: un, newRec: nr, medal: got, cup, rule: this.rule, pid: this.pid };
  }

  carFx(c, dt) {
    const T = this.T, Q = this.Q, P = this.R.player, near = c === P || Math.hypot(c.x - P.x, c.z - P.z) < 60; if (!near || c.air) { this.skids.mark(c.spec.id + c.name + 'l', 0, 0, 0, 0, 0, 0, 0); this.skids.mark(c.spec.id + c.name + 'r', 0, 0, 0, 0, 0, 0, 0); return; }
    const B = BODY[c.spec.id], fs = Math.sin(c.psi), fc = Math.cos(c.psi), rx = -fc, rz = fs, bz = -B.wb / 2, hw = B.W / 2 - 0.12, F = T.free, k0 = c.off && F ? F.surf || 1 : T.surf[c.idx], snow = T.def.theme === 'yuki', ls = !snow && (k0 > 0), wet = !!this.th.wet && !ls, sl = clamp(c.slip * 1.25 - 0.22, 0, 1), V = carSpeed(c), a = V > 3 ? Math.max(sl, snow || ls ? 0.24 : 0) * (ls ? 0.8 : 1) : 0, y = c.y + 0.022;
    for (const s of [-1, 1]) { const x = c.x + fs * bz + rx * hw * s, z = c.z + fc * bz + rz * hw * s, i = c.idx, yy = (F ? F.y(x, z, i, c.y + 0.4) : surfaceY(T, i, x, z)) + 0.02; this.skids.col = ls ? this.dust.map(v => v * 0.2) : null; this.skids.mark(c.spec.id + c.name + (s < 0 ? 'l' : 'r'), x, yy, z, rx, rz, 0.115, a); if ((sl > 0.25 || (c.off && V > 12) || (snow && V > 14) || ((ls || wet) && V > 7)) && Math.random() < dt * (ls ? 10 + Math.min(26, V * 0.8) + sl * 30 : 18 + sl * 34) * (c === P ? 1 : 0.6) * Q.parts) { const damp_ = this.th.wet, g = snow ? [0.93, 0.95, 1] : c.water || wet ? [0.7, 0.76, 0.84] : ls ? this.dust : c.off ? [0.55, 0.47, 0.36] : this.th.night ? [0.42, 0.44, 0.55] : [0.82, 0.82, 0.84]; this.smoke.emit({ x, y: y + 0.15, z, vx: fs * c.vx * 0.22 + (Math.random() - 0.5) * 1.6, vy: (wet ? 1.1 : 0.5) + Math.random() * 0.9, vz: fc * c.vx * 0.22 + (Math.random() - 0.5) * 1.6, l: (0.7 + Math.random() * 0.7) * (ls ? 1.35 : wet ? 0.6 : 1), s: 0.5, gs: (2.6 + sl * 2.2) * (ls ? 1.3 : wet ? 0.7 : 1), r: g[0], g: g[1], b: g[2], al: snow ? 0.42 : ls ? (damp_ ? 0.18 : 0.2 + Math.min(0.24, V * 0.009) + sl * 0.12) : wet ? 0.2 : 0.16 + sl * 0.3, drag: 1.2 }); } }
    if (ls && V > 9 && Math.random() < dt * (6 + sl * 26) * Q.parts && c === P) { const s = Math.random() < 0.5 ? -1 : 1, q = this.dust; this.smoke.emit({ x: c.x + fs * bz + rx * hw * s, y: c.y + 0.12, z: c.z + fc * bz + rz * hw * s, vx: fs * c.vx * 0.35 + (Math.random() - 0.5) * 5, vy: 2 + Math.random() * 3.4, vz: fc * c.vx * 0.35 + (Math.random() - 0.5) * 5, l: 0.5 + Math.random() * 0.3, s: 0.07 + Math.random() * 0.07, gr: 9.8, r: q[0] * 0.4, g: q[1] * 0.38, b: q[2] * 0.36, al: 1 }); } // 跳ね石
    const pd = c.water || (T.puddles.length && T.puddles.some(q => Math.abs(wrapPi((c.idx - q.i) / T.N * TAU)) * T.len / TAU < q.r * 1.8 && Math.abs(c.d - q.d) < q.r * 0.8 + 0.9)); if (pd && V > 6) { if (!c.spl && c === P && !c.water) { this.audio.play('splash'); this.shake = Math.max(this.shake, 0.15); } c.spl = true; for (let k = 0; k < 3; k++) { const s = Math.random() < 0.5 ? -1 : 1; this.smoke.emit({ x: c.x + rx * hw * s, y: c.y + 0.1, z: c.z + rz * hw * s, vx: fs * c.vx * 0.5 + rx * s * (2 + Math.random() * 4), vy: 2.4 + Math.random() * 3, vz: fc * c.vx * 0.5 + rz * s * (2 + Math.random() * 4), l: 0.5 + Math.random() * 0.3, s: 0.3, gs: 1.5, gr: 9, r: 0.72, g: 0.76, b: 0.8, al: 0.5, st: 0.04 }); } } else c.spl = false;
    if (c.wall > 0.55 && V > 8) { const s = c.wallSide || 1; for (let k = 0; k < 2; k++) if (Math.random() < 0.7) this.spark.emit({ x: c.x + rx * s * 0.95 + fs * (Math.random() * 3 - 1.5), y: c.y + 0.35 + Math.random() * 0.3, z: c.z + rz * s * 0.95 + fc * (Math.random() * 3 - 1.5), vx: fs * c.vx * 0.55 - rx * s * Math.random() * 4, vy: 1 + Math.random() * 3.4, vz: fc * c.vx * 0.55 - rz * s * Math.random() * 4, l: 0.25 + Math.random() * 0.35, s: 0.05, gr: 9, r: 6, g: 3, b: 0.9, st: 0.03 }); }
    const pp = c.pop > 0; if (pp) c.pop -= dt; if (c.boosting || pp) { const xs = exhOf(B), ex = xs.length ? xs : [-0.4, 0.4], ey = xs.y; for (const e of ex) for (let k = 0; k < 2; k++) this.spark.emit({ x: c.x - fs * (B.L / 2 + 0.1) - rx * e, y: c.y + B.bot + ey, z: c.z - fc * (B.L / 2 + 0.1) - rz * e, vx: fs * (c.vx - 9) + (Math.random() - 0.5), vy: 0.2, vz: fc * (c.vx - 9) + (Math.random() - 0.5), l: 0.09 + Math.random() * 0.06, s: ex.length > 2 ? 0.26 : 0.34, gs: -0.24, r: c.boosting ? 0.9 : 6, g: c.boosting ? 2.2 : 2.6, b: c.boosting ? 6 : 0.7, st: 0 }); }
  }
  lightsUpdate() { // 影カメラの追従と灯火のにじみ
    const f = this.R ? this.R.player : this.show; if (!f || !this.sun) return; const tx = 88 / (this.Q.shadow || 1024), F = this.R ? 14 : 0, x = Math.round((f.x + Math.sin(f.psi) * F) / tx) * tx, z = Math.round((f.z + Math.cos(f.psi) * F) / tx) * tx; this.sun.target.position.set(x, f.y, z); this.sun.position.set(x, f.y, z).addScaledVector(this.sunV, 120);
    if (this.spot) { const s = Math.sin(f.psi), c = Math.cos(f.psi); this.spot.position.set(f.x + s * 1.6, f.y + 0.95, f.z + c * 1.6); this.spot.target.position.set(f.x + s * 26, f.y - 0.4, f.z + c * 26); }
    const g = this.glow; g.clear(); const list = this.R ? this.R.cars : [f], dim = this.th.night ? 1 : this.th.sun[1] < 0.3 ? 0.5 : 0.16; for (const c of list) { if (c.gone) continue; const B = BODY[c.spec.id], s = Math.sin(c.psi), k = Math.cos(c.psi), rx = -k, rz = s, L = B.L / 2 + 0.06, b = c.brk > 0.1; for (const q of [-1, 1]) { const y = c.y + lerp(B.bot, curve(B.top, -B.L / 2), 0.68); g.emit({ x: c.x - s * L + rx * q * B.W * 0.36, y, z: c.z - k * L + rz * q * B.W * 0.36, l: 9, s: b ? 1.5 : 0.8, r: b ? 3 : 1.3, g: 0.12, b: 0.08, al: dim * (b ? 0.95 : 0.6) }); if (dim > 0.3) g.emit({ x: c.x + s * L + rx * q * B.W * 0.36, y: c.y + 0.62, z: c.z + k * L + rz * q * B.W * 0.36, l: 9, s: 1.3, r: 1.5, g: 1.6, b: 1.9, al: dim * 0.55 }); } if (this.th.night) g.emit({ x: c.x - s * 3.4, y: c.y + 0.06, z: c.z - k * 3.4, l: 9, s: b ? 3 : 2, r: b ? 1.4 : 0.6, g: 0.03, b: 0.03, al: 0.4 }); } g.update(1e-6);
  }
  ghostUpdate(P, dt) {
    const v = this.ghostV, G2 = this.ghost; if (!v || !G2) return; const d = G2.d, n = d.length / 4, t = P.lapT * 100; if (P.lap < 0 || P.done || t > d[(n - 1) * 4]) { v.root.visible = false; this.gi = 0; return; } let i = this.gi || 0; if (d[i * 4] > t) i = 0; while (i < n - 2 && d[(i + 1) * 4] <= t) i++; this.gi = i; const a = i * 4, b = a + 4, f = clamp((t - d[a]) / Math.max(1, d[b] - d[a]), 0, 1), c = (this.gc = this.gc || makeCar(P.spec)); c.x = lerp(d[a + 1], d[b + 1], f) / 20; c.z = lerp(d[a + 2], d[b + 2], f) / 20; c.psi = d[a + 3] / 500 + wrapPi((d[b + 3] - d[a + 3]) / 500) * f; c.idx = locateGlobal(this.T, c.x, c.z); c.y = surfaceY(this.T, c.idx, c.x, c.z); v.sync(c, this.T, dt); v.root.visible = Math.hypot(c.x - P.x, c.z - P.z) > 3.2; const pg = c.idx * this.T.ds, me = P.prog - P.lap * this.T.len; this.gGap = (me - pg) / Math.max(12, P.vx);
  }

  // ── カメラ
  apply(dt, fov, shiftX = 0, shiftY = 0) { const c = this.cam; this.fov = fov; c.fov = fov; if (shiftX || shiftY) c.setViewOffset(this.w, this.h, shiftX * this.w, shiftY * this.h, this.w, this.h); else c.clearViewOffset(); c.position.copy(this.cp); c.lookAt(this.cl); if (this.shake > 0.002) { const s = this.shake; c.position.x += (Math.random() - 0.5) * s * 0.3; c.position.y += (Math.random() - 0.5) * s * 0.3; c.rotation.z += (Math.random() - 0.5) * s * 0.03; this.shake = damp(this.shake, 0, 7, dt); } c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  menuCam(dt) {
    const c = this.show, g = this.shot === 'garage', t = this.showT, a0 = g ? 0.62 + Math.sin(t * 0.22) * 0.75 + (this.spin || 0) : 2.55 + Math.sin(t * 0.11) * 0.42 + (this.spin || 0), a = c.psi + a0, d = this.port ? clamp((g ? 5.3 : 4.7) / (0.976 * this.w / this.h), 6.500, 13) : g ? 7.4 : 6.6, h = g ? 1.35 : 1.15 + 0.25 * Math.sin(t * 0.16), k = this.ct ? 1 - Math.exp(-3.2 * dt) : 1; this.ct = 1; const p = new V3(c.x + Math.sin(a) * d, c.y + h, c.z + Math.cos(a) * d), l = new V3(c.x, c.y + 0.62, c.z);
    this.cp.lerp(p, this.snapCam ? 1 : k); this.cl.lerp(l, this.snapCam ? 1 : k); this.snapCam = false; const sx = this.port ? 0 : g ? 0.235 : -0.18, sy = this.port ? (g ? 0.2 : 0.05) : 0.02; this.sx = damp(this.sx ?? sx, sx, 5, dt); this.sy = damp(this.sy ?? sy, sy, 5, dt); this.apply(dt, this.port ? 52 : 37, this.sx, this.sy); if (this.spin) this.spin = damp(this.spin, 0, this.dragging ? 0 : 0.6, dt);
  }
  raceCam(dt) {
    const P = this.R.player, port = this.port, T = this.T, fs = Math.sin(P.psi), fc = Math.cos(P.psi);
    if (this.state === 'intro') { const u = this.introT / 4.6, q = Math.floor(u * 2.999), v = (u * 3) % 1; let p, l; if (q === 0) { const i = mod(P.idx + 60 - Math.round(v * 30), T.N); p = new V3(T.x[i] + T.nx[i] * 4, T.y[i] + 5 - v * 2, T.z[i] + T.nz[i] * 4); l = new V3(P.x, P.y + 2.6, P.z); } else if (q === 1) { const a = P.psi + 0.5 + v * 0.35; p = new V3(P.x + Math.sin(a) * 5, P.y + 0.6, P.z + Math.cos(a) * 5); l = new V3(P.x, P.y + 0.6, P.z); } else { const a = P.psi + 2.0 + v * 0.9, d = 7 - v * 1; p = new V3(P.x + Math.sin(a) * d, P.y + 1.2 + v * 0.8, P.z + Math.cos(a) * d); l = new V3(P.x, P.y + 0.8, P.z); } this.cp.copy(p); this.cl.copy(l); this.apply(dt, port ? 66 : 48, 0, port ? 0.05 : 0); this.cy = P.psi; return; }
    if (this.state === 'fin') { const a = P.psi + 2.4 + this.finT * 0.35, d = 6.4, k = 1 - Math.exp(-4 * dt); this.cp.lerp(new V3(P.x + Math.sin(a) * d, P.y + 1.2, P.z + Math.cos(a) * d), this.finT < 0.05 ? 1 : k * 3 > 1 ? 1 : k * 3); this.cl.set(P.x, P.y + 0.7, P.z); this.apply(dt, port ? 62 : 46, this.shown && !port ? 0.14 : 0, this.shown && port ? 0.24 : 0); return; }
    if (T.free) this.sl = this.snapCam ? P.sf || 0 : damp(this.sl || 0, P.air ? 0 : P.sf || 0, 5, dt); const mode = this.save.opt.cam, V = clamp(P.vx, 0, 100), sp = V / 90, boost = P.boosting ? 1 : 0; this.bk = damp(this.bk || 0, boost, 4, dt); this.sf = damp(this.sf || 0, P.ax * 0.02, 3, dt);
    if (mode === 2) { const B = BODY[P.spec.id], rr = this.cars.find(v => v.c === P); void rr; this.cp.set(P.x + fs * (B.zc + 1.0), P.y + curve(B.top, 1.0) + 0.34, P.z + fc * (B.zc + 1.0)); const gd = T.free ? this.sl : T.grade[P.idx]; this.cl.set(this.cp.x + fs * 12, this.cp.y + gd * 12 - 0.35 + P.pitch * -4, this.cp.z + fc * 12); this.apply(dt, (port ? 80 : 60) + sp * 12 + this.bk * 6, 0, port ? 0.06 : 0); this.cam.rotation.z += P.roll * 0.5; this.cam.updateMatrixWorld(); return; }
    const beta = P.beta || 0, course = P.psi - beta * (P.drift ? 0.62 : 0.3); this.cy = this.snapCam ? P.psi : this.cy + wrapPi(course - this.cy) * (1 - Math.exp(-(P.drift ? 5.2 : 8.5) * dt)); const far = mode === 1 ? 1.32 : 1, dist = ((port ? 6.0 : 5.0) + sp * 1.0 + this.bk * 0.9 + this.sf * 2) * far, hgt = ((port ? 2.25 : 1.72) + sp * 0.1) * (mode === 1 ? 1.35 : 1), cs = Math.sin(this.cy), cc = Math.cos(this.cy);
    this.gy = this.snapCam || this.gy == null ? P.y : damp(this.gy, P.y, 13, dt); const bi = mod(P.idx - Math.round(dist / T.ds), T.N), gr = T.free ? this.sl : T.grade[P.idx], by = Math.max(this.gy + hgt - gr * dist * 0.55, T.free ? T.free.y(P.x - cs * dist, P.z - cc * dist, P.idx) + 0.9 : T.y[bi] + 0.9); this.cp.set(P.x - cs * dist, by, P.z - cc * dist);
    if (!T.free) { const i = locate(T, this.cp.x, this.cp.z, bi), dd = (this.cp.x - T.x[i]) * T.nx[i] + (this.cp.z - T.z[i]) * T.nz[i], m = dd > 0 ? T.wallR[i] - 0.35 : T.wallL[i] - 0.35; if (Math.abs(dd) > m && (T.tunnel[i] || T.def.theme === 'yuki' || T.def.theme === 'wangan')) { const o = (Math.abs(dd) - m) * Math.sign(dd); this.cp.x -= T.nx[i] * o; this.cp.z -= T.nz[i] * o; } }
    const la = port ? 7 : 9; this.cl.set(P.x + cs * la, this.gy + (port ? 0.55 : 0.85) + gr * la * 0.8, P.z + cc * la); this.snapCam = false; if (V > 55) this.shake = Math.max(this.shake, (V - 55) * 0.0011 + this.bk * 0.035); if (P.off && V > 10) this.shake = Math.max(this.shake, 0.1);
    this.apply(dt, (port ? 74 : 56) + sp * 15 + this.bk * 9, 0, port ? (this.h < 720 ? 0.11 : 0.07) : 0.06); this.cam.rotation.z += clamp(P.ay / G, -1.3, 1.3) * -0.012; this.cam.updateMatrixWorld();
  }
}
