// O tabuleiro em 3D: desenha o estado do jogo e anima os eventos que o motor devolve.
import { THREE, Builder, geo, Batch, candyMaterial, gfx, rrect } from './gfx.js';
import { sweetGeo, decoGeo, SWEETS } from './sweets.js';
import { DIRS, S } from './engine.js';
import { BIOMES } from './states.js';

const U = 0.05; // segundos por unidade de atraso do motor
const ease = { out: (t) => 1 - (1 - t) ** 3, in: (t) => t * t, io: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3(), COL = new THREE.Color();
const mat4 = (x, y, z, rx, ry, rz, sx, sy, sz) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), K.set(sx, sy, sz));

export class Board3D {
  constructor() {
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(26, 1, 0.5, 120);
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#a58a7c', 1.15));
    const d = new THREE.DirectionalLight('#fff3df', 2.1); d.position.set(-4, 7, 9); this.scene.add(d);
    this.mat = candyMaterial(); this.batches = {}; this.fx = (() => {})();
    this.glass = new THREE.MeshStandardMaterial({ color: '#dff6ff', transparent: true, opacity: 0.34, roughness: 0.04, envMap: gfx.env, envMapIntensity: 2.2, depthWrite: false });
    this.tweens = []; this.pieces = new Map(); this.crumbs = []; this.glows = []; this.birds = []; this.speed = 1; this.shake = 0; this.time = 0;
    this.root = new THREE.Group(); this.scene.add(this.root);
    this.makeBackground(); this.makeFx();
    this.hooks = { sound() {}, popup() {}, goals() {} };
  }

  makeBackground() {
    this.bg = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, h: { value: new THREE.Color() }, g: { value: new THREE.Color() }, t: { value: 0 }, r: { value: 1 } },
      vertexShader: 'varying vec2 v; void main(){ v=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }',
      fragmentShader: `varying vec2 v; uniform vec3 a,b,h,g; uniform float t,r;
        float hill(float x,float k){ return sin(x*1.7+k)*.5+sin(x*3.1+k*2.)*.28+sin(x*6.3+k*3.)*.1; }
        void main(){ float x=(v.x-.5)*r*3.; vec3 c=mix(b,a,smoothstep(.2,1.,v.y));
          vec2 s=vec2((v.x-.72)*r,v.y-.8); float an=atan(s.y,s.x); c+=vec3(1.,.9,.6)*(.12*smoothstep(.0,1.,sin(an*14.+t*.12))*smoothstep(.9,.05,length(s))+.3*smoothstep(.16,.0,length(s)-.03));
          for(int i=0;i<3;i++){ float f=float(i); float y=.34-f*.1+hill(x*(.5+f*.25)+f*7.,f*2.)*.055; c=mix(c,mix(mix(h,b,.45-f*.2),g,f*.5),smoothstep(y+.003,y-.003,v.y)); }
          c*=mix(.72,1.,smoothstep(0.,.5,v.y)); gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bg); m.frustumCulled = false; m.renderOrder = -10; this.scene.add(m);
    // bandeirinhas de festa junina
    const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, -1.25); s.lineTo(0, -0.8); s.lineTo(-0.5, -1.25); s.lineTo(-0.5, 0);
    this.flags = new THREE.InstancedMesh(new THREE.ShapeGeometry(s), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), 90);
    this.flags.frustumCulled = false; this.flags.count = 0; this.scene.add(this.flags); this.flagPos = [];
  }

  makeFx() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, '#fff'); g.addColorStop(0.25, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    this.glowMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }), 260);
    this.glowMesh.renderOrder = 20; this.glowMesh.frustumCulled = false; this.glowMesh.count = 0; this.scene.add(this.glowMesh);
    this.ringMesh = new THREE.InstancedMesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }), 24);
    this.ringMesh.renderOrder = 19; this.ringMesh.frustumCulled = false; this.ringMesh.count = 0; this.scene.add(this.ringMesh); this.rings = [];
    this.crumbMesh = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), new THREE.MeshStandardMaterial({ roughness: 0.35, envMap: gfx.env, envMapIntensity: 0.8 }), 320);
    this.crumbMesh.frustumCulled = false; this.crumbMesh.count = 0; this.scene.add(this.crumbMesh);
    COL.set('#fff'); for (const m of [this.glowMesh, this.ringMesh, this.crumbMesh, this.flags]) m.setColorAt(0, COL);
  }

  batch(key) {
    if (this.batches[key]) return this.batches[key];
    const g = SWEETS[key] ? sweetGeo(key, gfx.low) : decoGeo(key);
    return (this.batches[key] = new Batch(g, this.mat, 100, this.root));
  }

  load(game, uf) {
    for (const k in this.batches) this.batches[k].dispose();
    this.batches = {}; this.root.clear(); this.pieces.clear(); this.tweens = []; this.crumbs = []; this.glows = []; this.rings = []; this.birds = [];
    this.g = game; this.W = game.W; this.H = game.H; this.keys = game.level.sweets; this.sel = -1; this.hint = null;
    this.jelly = Uint8Array.from(game.jelly); this.crate = Uint8Array.from(game.crate); this.lock = Uint8Array.from(game.lock); this.ant = Uint8Array.from(game.ant);
    const b = BIOMES[uf.bioma], u = this.bg.uniforms; u.a.value.set(b.sky[0]); u.b.value.set(b.sky[1]); u.h.value.set(b.hill); u.g.value.set(b.leaf);
    this.buildTray();
    for (let i = 0; i < game.N; i++) if (game.p[i]) this.addPiece(game.p[i], i);
    this.setFlow(game.lanes);
  }

  xy(i) { return [(i % this.W) - (this.W - 1) / 2, (this.H - 1) / 2 - ((i / this.W) | 0)]; }

  buildTray() {
    const b = new Builder(), g = this.g, flat = (w, d) => { const e = new THREE.ExtrudeGeometry(rrect(w, w, 0.2), { depth: d, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2, curveSegments: 4 }); return e; };
    for (let i = 0; i < g.N; i++) if (g.mask[i]) {
      const [x, y] = this.xy(i), odd = ((i % this.W) + ((i / this.W) | 0)) % 2;
      b.add(flat(1.3, 0.22), '#fff0d2', { r: 0.25, at: [x, y, -0.72] });
      b.add(flat(1.16, 0.06), '#0d5560', { r: 0.5, at: [x, y, -0.51] });
      b.add(flat(0.9, 0.03), odd ? '#1d7f8a' : '#23909a', { r: 0.28, at: [x, y, -0.44] });
    }
    const m = new THREE.Mesh(b.build(), this.mat); this.root.add(m);
    // leite condensado: uma camada é creme puro, duas têm borda de doce de leite
    const slab = (b2, w, d, c, z) => b2.add(new THREE.ExtrudeGeometry(rrect(w, w, 0.26), { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.05, bevelSegments: 4, curveSegments: 6 }), c, { r: 0.08, at: [0, 0, z] });
    const j1 = new Builder(), j2 = new Builder(); slab(j1, 0.8, 0.04, '#ffeec2', 0); slab(j2, 0.84, 0.03, '#8f4a17', 0); slab(j2, 0.6, 0.06, '#ffeec2', 0.02);
    this.batches.jelly1 = new Batch(j1.build(), this.mat, 81, this.root); this.batches.jelly2 = new Batch(j2.build(), this.mat, 81, this.root);
    const ex = new Builder(), frame = rrect(0.97, 0.97, 0.22); frame.holes.push(rrect(0.8, 0.8, 0.16)); ex.add(new THREE.ShapeGeometry(frame, 6), '#ffffff', { r: -1 }); this.batches.exit = new Batch(ex.build(), this.mat, 81, this.root);
    const ar = new Builder(); ar.add(geo.cone(0.24, 0.32, 3), '#ffb800', { r: -1, scale: [1, 1, 0.35] }); this.batches.arrow = new Batch(ar.build(), this.mat, 60, this.root);
    this.shadow = new THREE.InstancedMesh(new THREE.CircleGeometry(0.42, 18), new THREE.MeshBasicMaterial({ color: '#052a31', transparent: true, opacity: 0.38, depthWrite: false }), 100); this.shadow.frustumCulled = false; this.root.add(this.shadow);
    this.bubble = new THREE.InstancedMesh(new THREE.SphereGeometry(0.49, 18, 12), this.glass, 81); this.bubble.frustumCulled = false; this.bubble.renderOrder = 5; this.root.add(this.bubble);
    const tie = new Builder(); for (const a of [0.785, -0.785]) { const t = geo.torus(0.475, 0.022, 6, 26); t.rotateY(Math.PI / 2); t.rotateZ(a); tie.add(t, '#ffffff', { r: 0.2 }); } tie.add(geo.ball(0.07, 8), '#ff3d6e', { r: 0.2, at: [0, 0, 0.48] });
    this.batches.tie = new Batch(tie.build(), this.mat, 81, this.root);
  }

  setFlow(lanes, pop) {
    this.lanes = lanes; this.arrows = []; this.exits = [];
    const coco = this.g.cocoTotal > 0;
    for (const l of lanes) {
      const d = DIRS[l.dir], a = Math.atan2(-d[1], d[0]) - Math.PI / 2, [ex, ey] = this.xy(l.cells[l.cells.length - 1]);
      this.arrows.push({ x: ex - d[0] * 0.82, y: ey + d[1] * 0.82, dx: d[0], dy: -d[1], a });
      if (coco) { const [ox, oy] = this.xy(l.cells[0]); this.exits.push([ox, oy]); }
    }
    this.arrowPop = pop ? 1 : 0;
  }

  addPiece(p, i) {
    const [x, y] = this.xy(i);
    const o = { id: p.id, key: p.coco ? 'coco' : p.s === S.COLOR ? 'brigadeirao' : this.keys[p.t], s: p.s || 0, x, y, z: 0, k: 1, sx: 1, sy: 1, rz: 0, ry: 0, glow: 0, seed: (p.id * 2.399) % 6.28 };
    this.pieces.set(p.id, o); return o;
  }

  // ---------- câmera ----------
  layout(rect, W, H) {
    if (!this.g) return;
    const c = this.cam; c.aspect = W / H; c.clearViewOffset(); c.updateProjectionMatrix();
    const hw = this.W / 2 + 0.55, hh = this.H / 2 + 0.55, v = new THREE.Vector3(), tilt = 0.2;
    const box = (d) => { c.position.set(0, -Math.sin(tilt) * d, Math.cos(tilt) * d); c.lookAt(0, 0, 0); c.updateMatrixWorld(); let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const z of [-0.6, 0.35]) { v.set(sx * hw, sy * hh, z).project(c); const px = (v.x + 1) * W / 2, py = (1 - v.y) * H / 2; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } return [x0, x1, y0, y1]; };
    let lo = 4, hi = 110;
    for (let k = 0; k < 26; k++) { const d = (lo + hi) / 2, [x0, x1, y0, y1] = box(d); if (x1 - x0 > rect.width || y1 - y0 > rect.height) lo = d; else hi = d; }
    const [x0, x1, y0, y1] = box(hi); this.dist = hi; this.camPos = c.position.clone();
    c.setViewOffset(W, H, (x0 + x1) / 2 - (rect.left + rect.width / 2), (y0 + y1) / 2 - (rect.top + rect.height / 2), W, H); c.updateProjectionMatrix();
    this.vw = W; this.vh = H; this.bg.uniforms.r.value = W / H;
    // bandeirinhas em varais, atrás do tabuleiro
    this.flagPos = []; const ray = new THREE.Raycaster(), D = this.dist + 6, size = Math.max(20, Math.min(W, H) * 0.045), cols = ['#ff3d7f', '#ffd21f', '#22b8c9', '#ff7a1a', '#3fbf4a', '#ffffff'];
    const one = (px, py) => { ray.setFromCamera(new THREE.Vector2((px / W) * 2 - 1, 1 - (py / H) * 2), c); return ray.ray.origin.clone().addScaledVector(ray.ray.direction, D); };
    const unit = one(W / 2, H / 2).distanceTo(one(W / 2 + 1, H / 2)); let n = 0;
    for (let s = 0; s < 3; s++) { const y0f = H * (0.005 + s * 0.055), sag = H * (0.05 + s * 0.02), step = size * 1.25, cnt = Math.min(30, Math.ceil(W / step) + 1); for (let k = 0; k < cnt && n < 90; k++, n++) { const t = k / (cnt - 1); this.flagPos.push({ p: one(t * W, y0f + Math.sin(t * Math.PI * (s === 1 ? 2 : 1)) * sag * (s === 1 ? 0.5 : 1) + (s === 1 ? sag * 0.5 : 0)), s: unit * size, k: k + s * 5 }); COL.set(cols[(k * 5 + s * 2) % 6]); this.flags.setColorAt(n, COL); } }
    this.flags.count = n; this.flags.instanceColor.needsUpdate = true;
  }

  toScreen(x, y, z = 0.2) { const v = new THREE.Vector3(x, y, z).project(this.cam); return [(v.x + 1) / 2 * this.vw, (1 - v.y) / 2 * this.vh]; }
  cellScreen(i) { return this.toScreen(...this.xy(i)); }
  pick(px, py) {
    const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((px / this.vw) * 2 - 1, 1 - (py / this.vh) * 2), this.cam);
    const o = r.ray.origin, d = r.ray.direction, t = (0.05 - o.z) / d.z, x = o.x + d.x * t + (this.W - 1) / 2, y = (this.H - 1) / 2 - (o.y + d.y * t);
    const c = Math.round(x), rr = Math.round(y); if (c < 0 || rr < 0 || c >= this.W || rr >= this.H) return -1;
    const i = rr * this.W + c; return this.g.mask[i] ? i : -1;
  }

  // ---------- animação ----------
  tween(dur, fn, { delay = 0, e = ease.out } = {}) { return new Promise((res) => this.tweens.push({ t: -delay, dur, fn, e, res })); }
  wait(s) { return this.tween(s, () => {}); }
  crumb(x, y, color, n = 7, pow = 1) { for (let k = 0; k < n && this.crumbs.length < 320; k++) { const a = Math.random() * 6.28, v = (1.2 + Math.random() * 3) * pow; this.crumbs.push({ x, y, z: 0.25, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 1.5, vz: 1 + Math.random() * 3, r: 0.035 + Math.random() * 0.06, l: 0, m: 0.5 + Math.random() * 0.35, c: color, a }); } }
  glow(x, y, sx, sy, color, life = 0.4, grow = 0.4, rot = 0) { if (this.glows.length < 250) this.glows.push({ x, y, sx, sy, c: color, l: 0, m: life, grow, rot }); }
  ring(x, y, size, color, life = 0.45) { if (this.rings.length < 24) this.rings.push({ x, y, s: size, c: color, l: 0, m: life }); }

  async swap(a, b, back) {
    const A = this.at(a), B = this.at(b), [ax, ay] = this.xy(a), [bx, by] = this.xy(b);
    const go = (t) => { const z = Math.sin(t * Math.PI) * 0.5; if (A) { A.x = ax + (bx - ax) * t; A.y = ay + (by - ay) * t; A.z = z; } if (B) { B.x = bx + (ax - bx) * t; B.y = by + (ay - by) * t; B.z = -z * 0.3; } };
    await this.tween(0.17, go, { e: ease.io }); if (back) await this.tween(0.17, (t) => go(1 - t), { e: ease.io });
  }
  at(i) { const [x, y] = this.xy(i); for (const p of this.pieces.values()) if (Math.abs(p.x - x) < 0.3 && Math.abs(p.y - y) < 0.3 && !p.dead) return p; return null; }

  async play(events) {
    for (const e of events) {
      if (this.g.aborted) return;
      if (e.type === 'swap') { this.hooks.sound('swap'); await this.swap(e.a, e.b); }
      else if (e.type === 'clear') await this.aClear(e);
      else if (e.type === 'fall') await this.aFall(e);
      else if (e.type === 'exit') await this.aExit(e);
      else if (e.type === 'ants') await this.aAnts(e);
      else if (e.type === 'flow') { this.setFlow(this.g.lanes, true); this.hooks.flow?.(e.flow); await this.wait(0.45); }
      else if (e.type === 'shuffle') await this.aShuffle(e);
      else if (e.type === 'plant') await this.aPlant(e);
    }
  }

  color(key) { return SWEETS[key] ? SWEETS[key][1] : '#fff'; }

  pop(p, delay, into) {
    if (!p || p.dead) return; p.dead = true;
    const x0 = p.x, y0 = p.y, c = this.color(p.key);
    if (into) { const [tx, ty] = into; this.tween(0.2, (t) => { p.x = x0 + (tx - x0) * t; p.y = y0 + (ty - y0) * t; p.k = 1 - t * 0.6; p.glow = t; }, { delay, e: ease.in }).then(() => this.pieces.delete(p.id)); return; }
    this.tween(0.24, (t) => { if (!p.burst) { p.burst = 1; this.crumb(x0, y0, c, gfx.low ? 4 : 7); this.glow(x0, y0, 0.9, 0.9, c, 0.25, 0.7); } p.k = t < 0.3 ? 1 + t * 0.9 : Math.max(0.001, 1.27 * (1 - (t - 0.3) / 0.7)); p.rz += 0.05; p.glow = t * 0.8; }, { delay, e: (t) => t }).then(() => this.pieces.delete(p.id));
  }

  async aClear(e) {
    let end = 0.24; const sp = this.speed;
    const at = (d) => d * U; end = Math.max(end, ...e.cells.map((c) => at(c.d) + 0.2), ...e.hits.map((c) => at(c.d) + 0.15), ...e.blasts.map((b) => at(b.d) + 0.25));
    const into = new Map(); for (const c of e.created) for (const f of c.from) into.set(f, this.xy(c.i));
    this.hooks.sound('match', { chain: e.chain, n: e.cells.length });
    for (const b of e.blasts) this.tween(0.01, () => { }, { delay: at(b.d) }).then(() => this.blast(b));
    for (const c of e.cells) this.pop(this.pieces.get(c.id), at(c.d), c.d === 0 && !c.s ? into.get(c.i) : null);
    for (const h of e.hits) this.tween(0.01, () => {}, { delay: at(h.d) }).then(() => {
      const [x, y] = this.xy(h.i);
      if (h.k === 'crate') { this.crate[h.i] = h.left; this.crumb(x, y, '#c5843c', 10, 1.1); this.hooks.sound('crate', { left: h.left }); }
      if (h.k === 'ant') { this.ant[h.i] = 0; this.crumb(x, y, '#a5502a', 10); this.hooks.sound('ant'); }
      if (h.k === 'jelly') { this.jelly[h.i] = h.left; this.crumb(x, y, '#ffeec2', 6, 0.8); this.hooks.sound('jelly'); }
    });
    for (const u of e.unlocks) this.tween(0.01, () => {}, { delay: at(u.d) }).then(() => { this.lock[u.i] = 0; const [x, y] = this.xy(u.i); this.crumb(x, y, '#e8fbff', 9); this.ring(x, y, 0.7, '#ffffff'); this.hooks.sound('unlock'); });
    for (const c of e.created) this.tween(0.01, () => {}, { delay: 0.17 }).then(() => {
      const p = this.addPiece({ id: c.id, t: c.t, s: c.s }, c.i); p.k = 0.2; this.hooks.sound('special', { s: c.s }); this.glow(p.x, p.y, 2, 2, '#fff2b0', 0.5, 0.6); this.ring(p.x, p.y, 1, '#ffe14a');
      this.tween(0.32, (t) => { p.k = 0.2 + 0.8 * t; p.glow = (1 - t) * 0.9; }, { e: ease.back });
    });
    if (e.pts) { const c = e.created[0] ? e.created[0].i : e.cells.length ? e.cells[(e.cells.length / 2) | 0].i : e.hits[0]?.i ?? 0; this.hooks.popup(c, e.pts, e.chain); }
    await this.wait(end + 0.05); this.hooks.goals(e);
  }

  blast(b) {
    const [x, y] = this.xy(b.i), W = this.W, H = this.H;
    if (b.kind === 'row' || b.kind === 'col') {
      this.hooks.sound('line'); const h = b.kind === 'row'; this.shake = Math.max(this.shake, b.big ? 0.14 : 0.07);
      this.glow(h ? 0 : x, h ? y : 0, h ? W * 1.5 : 0.95, h ? 0.95 : H * 1.5, '#ffe9a8', 0.42, 0.15); this.glow(h ? 0 : x, h ? y : 0, h ? W * 1.5 : 0.3, h ? 0.3 : H * 1.5, '#ffffff', 0.35, 0.1);
      for (const s of [-1, 1]) { const o = { x, y, sx: h ? 1.5 : 0.8, sy: h ? 0.8 : 1.5, c: '#ffffff', l: 0, m: 0.4, grow: 0, rot: 0 }; this.glows.push(o); this.tween(0.32, (t) => { if (h) o.x = x + s * t * W; else o.y = y + s * t * H; }, { e: ease.in }); }
    } else if (b.kind === 'bomb' || b.kind === 'bigbomb') { const R = b.kind === 'bomb' ? 2.1 : 3.6; this.hooks.sound('bomb'); this.shake = Math.max(this.shake, R * 0.07); this.ring(x, y, R, '#ffd21f'); this.ring(x, y, R * 0.7, '#ff7a1a', 0.35); this.glow(x, y, R * 1.9, R * 1.9, '#ffb347', 0.4, 0.5); this.crumb(x, y, '#ffe14a', 14, 1.7); }
    else if (b.kind === 'color') { this.hooks.sound('color'); this.ring(x, y, 1.6, '#ff8ae2', 0.6); this.glow(x, y, 3, 3, '#ff9df0', 0.7, 0.3); for (const t of b.targets) { const [tx, ty] = this.xy(t), L = Math.hypot(tx - x, ty - y); this.glow((x + tx) / 2, (y + ty) / 2, L * 1.25, 0.22, ['#a88a14', '#a8467a', '#4a96a8'][t % 3], 0.5, 0, Math.atan2(ty - y, tx - x)); } }
    else if (b.kind === 'all') { this.hooks.sound('color'); this.hooks.sound('bomb'); this.shake = 0.3; for (let k = 1; k < 4; k++) this.ring(x, y, k * 2.6, ['#ffd21f', '#ff6ab0', '#6fe3ff'][k - 1], 0.4 + k * 0.15); this.glow(x, y, 14, 14, '#fff2c0', 0.8, 0.2); }
    else if (b.kind === 'turn') { const p = this.at(b.i); if (p) { p.s = b.s; this.glow(x, y, 1.3, 1.3, '#ffffff', 0.3); } }
    else if (b.kind === 'spoon') { this.hooks.sound('crate', { left: 0 }); this.ring(x, y, 1, '#ffffff'); }
    else if (b.kind === 'bird') {
      this.hooks.sound('bird'); const [tx, ty] = this.xy(b.to), o = { x, y, z: 0.8, a: 0, k: 1.5 }; this.birds.push(o); const L = Math.hypot(tx - x, ty - y), bx = (x + tx) / 2 + (ty - y) * 0.45, by = (y + ty) / 2 - (tx - x) * 0.45 + 0.8;
      this.tween(5 * U + 0.08, (t) => { const u = 1 - t, nx = u * u * x + 2 * u * t * bx + t * t * tx, ny = u * u * y + 2 * u * t * by + t * t * ty; o.flip = nx < o.x ? -1 : 1; o.x = nx; o.y = ny; o.z = 0.8 + Math.sin(t * 3.14) * (0.6 + L * 0.1); if (Math.random() < 0.6) this.glow(nx, ny, 0.35, 0.35, '#8ff5ff', 0.35, 0); }, { e: ease.io }).then(() => { this.birds.splice(this.birds.indexOf(o), 1); this.ring(tx, ty, 0.9, '#8ff5ff'); });
    }
  }

  async aFall(e) {
    let end = 0; const big = e.spawns.length > 2;
    const land = (p, dx, dy, dur) => { this.tween(0.26, (t) => { const q = Math.sin(t * Math.PI) * 0.16 * (1 - t * 0.4); p.sx = dy ? 1 + q : 1 - q; p.sy = dy ? 1 - q : 1 + q; }, { delay: dur, e: (t) => t }).then(() => { p.sx = p.sy = 1; }); };
    const go = (p, x0, y0, x1, y1, delay, hop) => {
      const L = Math.hypot(x1 - x0, y1 - y0), dur = 0.1 + Math.sqrt(L) * 0.125; p.x = x0; p.y = y0;
      this.tween(dur, (t) => { p.x = x0 + (x1 - x0) * t; p.y = y0 + (y1 - y0) * t; if (hop) p.z = Math.sin(t * Math.PI) * 0.9; }, { delay, e: (t) => t * (0.45 + 0.55 * t) }).then(() => { p.z = 0; });
      land(p, x1 - x0, y1 - y0, delay + dur); end = Math.max(end, delay + dur);
    };
    const blocked = (a, b) => { const s = Math.abs(a - b) % this.W === 0 && a !== b && ((a / this.W) | 0) !== ((b / this.W) | 0) ? this.W : 1; for (let i = Math.min(a, b) + s; i < Math.max(a, b); i += s) if (!this.g.mask[i] || this.crate[i] || this.ant[i] || this.lock[i]) return true; return false; };
    for (const m of e.moves) { const p = this.pieces.get(m.id); if (p) go(p, ...this.xy(m.from), ...this.xy(m.to), 0, blocked(m.from, m.to)); }
    for (const s of e.spawns) {
      const d = DIRS[s.dir], [ex, ey] = this.xy(s.entry), [tx, ty] = this.xy(s.to), p = this.addPiece({ id: s.id, t: s.t, s: 0, coco: s.coco }, s.to), k = s.order + 1;
      p.k = 0; const dl = s.order * 0.045; this.tween(0.14, (t) => { p.k = Math.max(0.01, t); }, { delay: dl + 0.01 }); p.x = ex; go(p, ex - d[0] * k, ey + d[1] * k, tx, ty, dl, s.to !== s.entry && blocked(s.to, s.entry));
    }
    if (e.moves.length || e.spawns.length) { await this.wait(end + 0.05); this.hooks.sound('land', { big }); }
  }

  async aExit(e) { this.hooks.sound('coco'); for (const o of e.out) { const p = this.pieces.get(o.id); if (!p) continue; p.dead = true; const d = DIRS[o.dir], x = p.x, y = p.y; this.ring(x, y, 1.2, '#ffe14a'); this.crumb(x, y, '#ffffff', 10); this.tween(0.5, (t) => { p.x = x + d[0] * t * 1.6; p.y = y - d[1] * t * 1.6; p.z = Math.sin(t * 3.14) * 1.5; p.k = 1 + 0.3 * Math.sin(t * 3.14) - t * 0.95; p.rz = t * 4; }, { e: (t) => t }).then(() => this.pieces.delete(o.id)); } await this.wait(0.45); this.hooks.goals(e); }
  async aAnts(e) { this.hooks.sound('ants'); this.pop(this.pieces.get(e.id), 0); await this.wait(0.18); this.ant[e.to] = 1; const [x, y] = this.xy(e.to); this.crumb(x, y, '#a5502a', 8); await this.wait(0.12); this.hooks.goals(e); }
  async aShuffle(e) {
    this.hooks.sound('shuffle'); this.hooks.say?.('Misturando!'); const ps = e.moves.map((m) => [this.pieces.get(m.id), m]).filter((x) => x[0]);
    const s = ps.map(([p]) => [p.x, p.y]); await this.tween(0.35, (t) => ps.forEach(([p], k) => { const a = t * 2.5, r = 1 - t * 0.75; p.x = (s[k][0] * Math.cos(a) - s[k][1] * Math.sin(a)) * r; p.y = (s[k][0] * Math.sin(a) + s[k][1] * Math.cos(a)) * r; p.z = t * 1.2; }), { e: ease.io });
    ps.forEach(([p, m]) => { p.key = m.s === S.COLOR ? 'brigadeirao' : this.keys[m.t]; p.s = m.s; }); const q = ps.map(([p]) => [p.x, p.y]);
    await this.tween(0.4, (t) => ps.forEach(([p, m], k) => { const [x, y] = this.xy(m.to); p.x = q[k][0] + (x - q[k][0]) * t; p.y = q[k][1] + (y - q[k][1]) * t; p.z = 1.2 * (1 - t); }), { e: ease.back }); ps.forEach(([p]) => { p.z = 0; });
  }
  async aPlant(e) { const p = this.pieces.get(e.id); if (!p) return; p.s = e.s; if (e.s === S.COLOR) p.key = 'brigadeirao'; this.hooks.sound('plant'); this.hooks.plant?.(e); this.glow(p.x, p.y, 2, 2, '#fff2b0', 0.45); this.ring(p.x, p.y, 0.9, '#ffe14a'); this.tween(0.25, (t) => { p.k = 1 + 0.35 * Math.sin(t * 3.14); }); await this.wait(0.12); }

  async intro() { // os doces chegam pelas faixas
    let mx = 0; for (const l of this.lanes) { const d = DIRS[l.dir]; l.cells.forEach((c, k) => { const p = this.at(c); if (!p) return; const x = p.x, y = p.y, dl = k * 0.035 + Math.random() * 0.05; p.k = 0.001; mx = Math.max(mx, dl); p.sx = 1; this.tween(0.42, (t) => { const u = 1 - t; p.k = Math.min(1, 0.001 + t * 2.2); p.x = x - d[0] * u * 5; p.y = y + d[1] * u * 5; }, { delay: dl, e: ease.back }); }); }
    await this.wait(mx + 0.45);
  }

  setHint(mv) { this.hint = mv ? mv.map((i) => this.at(i)).filter(Boolean) : null; this.hintT = this.time; }

  update(dt) {
    this.time += dt; const T = this.time, sp = dt * this.speed;
    const list = this.tweens; this.tweens = [];
    for (const w of list) { w.t += sp; if (w.t >= 0) w.fn(w.e(Math.min(1, w.t / w.dur))); if (w.t >= w.dur) w.res(); else this.tweens.push(w); }
    if (!this.g) return;
    this.bg.uniforms.t.value = T;
    const c = this.cam; if (this.camPos) { c.position.copy(this.camPos); c.position.x += Math.sin(T * 0.35) * this.dist * 0.008; if (this.shake > 0.002) { c.position.x += (Math.random() - 0.5) * this.shake; c.position.y += (Math.random() - 0.5) * this.shake; this.shake *= Math.exp(-dt * 9); } c.lookAt(0, 0, 0); }
    for (const k in this.batches) this.batches[k].begin();
    let sh = 0, bu = 0; const selP = this.sel >= 0 ? this.at(this.sel) : null;
    for (const p of this.pieces.values()) {
      let rx = Math.sin(T * 1.3 + p.seed) * 0.05, ry = Math.cos(T * 1.1 + p.seed) * 0.09 + p.ry, rz = p.rz, k = p.k, z = p.z, glow = p.glow, x = p.x, y = p.y;
      if (p === selP) { k *= 1.1 + Math.sin(T * 9) * 0.03; z += 0.25; glow += 0.1; rz += Math.sin(T * 9) * 0.08; }
      if (this.hint && this.hint.includes(p)) { const q = Math.max(0, Math.sin((T - this.hintT) * 5)); k *= 1 + q * 0.09; glow += q * 0.14; rz += Math.sin((T - this.hintT) * 10) * 0.06; }
      if (p.s) { k *= 1 + Math.sin(T * 4 + p.seed) * 0.025; glow += 0.05 + 0.05 * Math.sin(T * 4 + p.seed); }
      if (p.key === 'brigadeirao') rz += T * 0.9;
      const ks = p.s === S.BIRD ? 0.88 : 1;
      this.batch(p.key).push(mat4(x, y, z, rx, ry, rz, k * p.sx * ks, k * p.sy * ks, k * ks), glow);
      if (p.s === S.ROW) this.batch('row').push(mat4(x, y, z + 0.02, 0, 0, 0, k, k, k), 0);
      if (p.s === S.COL) this.batch('row').push(mat4(x, y, z + 0.02, 0, 0, Math.PI / 2, k, k, k), 0);
      if (p.s === S.BOMB) this.batch('bomb').push(mat4(x, y, z, rx, ry, rz, k, k, k), glow);
      if (p.s === S.BIRD) this.batch('bird').push(mat4(x + 0.02, y + 0.04 + Math.sin(T * 5 + p.seed) * 0.03, z + 0.42, 0, 0, 0, k * 1.35, k * 1.35, k * 1.35), 0.04);
      if (sh < 100) this.shadow.setMatrixAt(sh++, mat4(x + 0.05 + z * 0.12, y - 0.1 - z * 0.15, -0.37, 0, 0, 0, k, k * 0.92, 1));
    }
    for (const o of this.birds) this.batch('bird').push(mat4(o.x, o.y, o.z, 0, 0, Math.sin(T * 30) * 0.12, o.k * (o.flip || 1), o.k, o.k), 0.1);
    for (let i = 0; i < this.g.N; i++) {
      const j = this.jelly[i], cr = this.crate[i]; if (!j && !cr && !this.ant[i] && !this.lock[i]) continue; const [x, y] = this.xy(i);
      if (j) this.batches['jelly' + j].push(mat4(x, y, -0.41, 0, 0, 0, 1, 1, 1), 0.02 + 0.02 * Math.sin(T * 2 + i));
      if (cr) this.batch('crate' + cr).push(mat4(x, y, -0.1, 0, 0, 0, 1, 1, 1));
      if (this.ant[i]) this.batch('ant').push(mat4(x, y, -0.12, -0.15, 0, T * 0.5 + i, 1, 1, 1));
      if (this.lock[i]) { this.bubble.setMatrixAt(bu++, mat4(x, y, 0.03, 0, 0, 0, 1, 1, 1)); this.batches.tie.push(mat4(x, y, 0.03, 0, 0, 0, 1, 1, 1)); }
    }
    this.arrowPop *= Math.exp(-dt * 2.5);
    for (const a of this.arrows) { const q = ((T * 0.9) % 1), o = (q - 0.5) * 0.22, s = (0.5 + Math.sin(q * 3.14) * 0.35) * (1 + this.arrowPop * 1.6); this.batches.arrow.push(mat4(a.x + a.dx * o, a.y + a.dy * o, -0.3 + this.arrowPop, 0, 0, a.a, s, s, s)); }
    for (const [x, y] of this.exits) this.batches.exit.push(mat4(x, y, -0.33, 0, 0, 0, 1, 1, 1), 0, 0.5 + 0.5 * Math.sin(T * 4));
    for (const k in this.batches) this.batches[k].end();
    const fin = (m, n) => { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; };
    fin(this.shadow, sh); fin(this.bubble, bu);
    let n = 0;
    this.crumbs = this.crumbs.filter((q) => { q.l += sp; if (q.l > q.m) return false; q.vy -= 13 * sp; q.x += q.vx * sp; q.y += q.vy * sp; q.z += q.vz * sp; const s = q.r * (1 - (q.l / q.m) ** 3); this.crumbMesh.setMatrixAt(n, mat4(q.x, q.y, q.z, q.a + T * 9, q.a, T * 7, s, s, s)); this.crumbMesh.setColorAt(n++, COL.set(q.c)); return true; }); fin(this.crumbMesh, n);
    n = 0; this.glows = this.glows.filter((q) => { q.l += sp; if (q.l > q.m) return false; const t = q.l / q.m, g = 1 + q.grow * t; this.glowMesh.setMatrixAt(n, mat4(q.x, q.y, 0.5, 0, 0, q.rot, q.sx * g, q.sy * g, 1)); this.glowMesh.setColorAt(n++, COL.set(q.c).multiplyScalar((1 - t) * 0.9)); return true; }); fin(this.glowMesh, n);
    n = 0; this.rings = this.rings.filter((q) => { q.l += sp; if (q.l > q.m) return false; const t = q.l / q.m, s = q.s * ease.out(t); this.ringMesh.setMatrixAt(n, mat4(q.x, q.y, 0.45, 0, 0, 0, s, s, 1)); this.ringMesh.setColorAt(n++, COL.set(q.c).multiplyScalar(1 - t)); return true; }); fin(this.ringMesh, n);
    this.flagPos.forEach((f, k) => { const w = Math.sin(T * 1.8 + f.k * 0.5); this.flags.setMatrixAt(k, mat4(f.p.x, f.p.y, f.p.z, w * 0.35 + 0.1, w * 0.3, w * 0.06, f.s, f.s, f.s)); }); this.flags.instanceMatrix.needsUpdate = true;
  }
}
