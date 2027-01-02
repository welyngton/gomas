// Base gráfica: renderizador, luz, material de doce e montagem de geometrias.
import * as THREE from '../vendor/three.module.min.js';
export { THREE };

export const gfx = { renderer: null, env: null, ratio: 1, low: false };

export function initGfx(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.toneMapping = THREE.NeutralToneMapping;
  r.toneMappingExposure = 1.0;
  gfx.low = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 3;
  gfx.maxRatio = Math.min(window.devicePixelRatio || 1, gfx.low ? 1.5 : 2);
  gfx.ratio = gfx.maxRatio;
  r.setPixelRatio(gfx.ratio);
  gfx.renderer = r;
  // estúdio de luz para os reflexos dos doces
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const lamp = (c, i, x, y, z, a, b, d) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.set(a, b, d); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 16, 12), new THREE.MeshBasicMaterial({ color: '#8fa3ad', side: THREE.BackSide })));
  lamp('#ffffff', 9, -3, 7, 7, 5, 1.2, 3); lamp('#fff0d8', 5, 8, 3, 4, 0.6, 6, 4); lamp('#cfeaff', 3, -9, 0, 3, 0.6, 7, 4); lamp('#ffd9b0', 1.2, 0, -9, 2, 9, 0.5, 9);
  const pm = new THREE.PMREMGenerator(r); gfx.env = pm.fromScene(s, 0.02).texture; pm.dispose();
  return r;
}

// Se o aparelho engasga, baixa a resolução aos poucos em vez de travar.
let acc = 0, cnt = 0;
export function adapt(dt) {
  if (dt > 0.25) return; acc += dt; cnt++;
  if (cnt < 70) return;
  const ms = (acc / cnt) * 1000; acc = cnt = 0;
  let q = gfx.ratio;
  if (ms > 23) q = Math.max(0.8, q * 0.82); else if (ms < 17.2 && q < gfx.maxRatio * 0.99 && !gfx.dropped) q = Math.min(gfx.maxRatio, q * 1.1);
  if (ms > 23) gfx.dropped = true;
  if (q !== gfx.ratio) { gfx.ratio = q; gfx.renderer.setPixelRatio(q); }
}

// Um material só para tudo: cor por vértice + aMat (aspereza, vidro, açúcar) + aFx por peça (brilho, apagado).
export function candyMaterial({ bend = false, transparent = false, opacity = 1, side = THREE.DoubleSide, env = 0.75, shell = false } = {}) {
  if (shell) { transparent = true; side = THREE.FrontSide; env = 1.3; }
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, envMap: gfx.env, envMapIntensity: env, metalness: 0, roughness: 0.5, side, transparent, opacity });
  if (shell) m.depthWrite = false;
  m.customProgramCacheKey = () => (shell ? 'shell' : 'doce');
  m.uBend = { value: bend ? 0.0062 : 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = m.uBend;
    sh.vertexShader = 'attribute vec3 aMat;\n#ifdef USE_INSTANCING\nattribute vec2 aFx;\n#endif\nvarying vec3 vMat; varying vec3 vObj; varying vec2 vFx; uniform float uBend;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMat=aMat; vObj=position;\n#ifdef USE_INSTANCING\nvFx=aFx;\n#else\nvFx=vec2(0.);\n#endif')
      .replace('#include <project_vertex>', '#include <project_vertex>\nif(uBend>0.){ mvPosition.y-=uBend*mvPosition.z*mvPosition.z; gl_Position=projectionMatrix*mvPosition; }');
    sh.fragmentShader = `varying vec3 vMat; varying vec3 vObj; varying vec2 vFx;
      float h3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 Vn=normalize(vViewPosition); vec3 Nn=normalize(vNormal); if(dot(Nn,Vn)<0.) Nn=-Nn;
        float ndv=clamp(dot(Nn,Vn),0.,1.);
        float fr=pow(1.-ndv,1.4);
        if(vMat.y>0.){ vec3 inner=diffuseColor.rgb*1.12+vec3(.07,.045,.0); diffuseColor.rgb=mix(diffuseColor.rgb,mix(inner,diffuseColor.rgb*.55,smoothstep(.0,.75,fr)),vMat.y); }
        float grain=0.; vec3 cry=vec3(0.);
        if(vMat.z>0.){ for(int l=0;l<2;l++){ vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vObj*(l==0?31.:54.); q+=.35*sin(q.yzx*1.7+float(l)*3.); vec3 c=floor(q); vec3 h=vec3(h3(c),h3(c+5.1),h3(c+9.7)); float d=length(q-c-.3-.4*h), m=smoothstep(.46,.3,d)*step(h.x,.12+vMat.z*.55); cry+=(h-.5)*m; grain=max(grain,m*(.45+.55*h.y)); }
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*1.25,vec3(1.),.6),grain*min(1.,vMat.z*1.15)*.75); }
        diffuseColor.rgb*=1.-.6*vFx.y;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vMat.x; if(grain>.3) roughnessFactor=min(roughnessFactor,.22);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(vMat.z>0.) normal=normalize(normal+cry*1.5*min(1.,vMat.z*1.6));')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*(vMat.y*.1*(1.-fr)+vMat.z*.05)+diffuseColor.rgb*pow(1.-ndv,3.)*.25;
        if(vMat.x<0.) totalEmissiveRadiance+=diffuseColor.rgb*1.1;
        totalEmissiveRadiance+=vec3(1.,.93,.8)*vFx.x;${shell ? 'totalEmissiveRadiance+=diffuseColor.rgb*.45; diffuseColor.rgb*=mix(1.,.5,fr);' : ''}`)
      // casca de vidro: clara no meio, densa na borda, e o brilho aparece inteiro
      .replace('#include <opaque_fragment>', (shell ? 'diffuseColor.a=clamp(.12+.8*pow(1.-ndv,1.7)+dot(reflectedLight.directSpecular+reflectedLight.indirectSpecular,vec3(.5)),0.,1.);\n' : '') + '#include <opaque_fragment>');
  };
  return m;
}

const C = new THREE.Color();
export const rough = { gloss: 0.16, satin: 0.38, matte: 0.75 };

// Montador: junta várias formas numa geometria só
export class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.ix = []; }
  add(g, color, { r = 0.45, glass = 0, sugar = 0, at, rot, scale } = {}) {
    if (at || rot || scale) {
      const M = new THREE.Matrix4().compose(new THREE.Vector3(...(at || [0, 0, 0])), rot && rot.isQuaternion ? rot : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot || [0, 0, 0]))), typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...(scale || [1, 1, 1])));
      g.applyMatrix4(M);
    }
    const base = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      C.set(typeof color === 'function' ? color(P.getX(i), P.getY(i), P.getZ(i), i) : color); this.c.push(C.r, C.g, C.b);
      this.m.push(r, glass, sugar);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.ix.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.ix.push(base + i);
    g.dispose(); return this;
  }
  // escurece cantos e encaixes: cada vértice olha em volta e vê quanto da própria peça o encobre
  shade(k = 0.6, N = 22) {
    const P = this.p, n = P.length / 3, lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < P.length; i++) { const a = i % 3; lo[a] = Math.min(lo[a], P[i]); hi[a] = Math.max(hi[a], P[i]); }
    const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / (N - 3), g = new Uint8Array(N * N * N), at = (x, y, z) => { const a = Math.floor((x - lo[0]) / s + 1), b = Math.floor((y - lo[1]) / s + 1), c = Math.floor((z - lo[2]) / s + 1); return a < 0 || b < 0 || c < 0 || a >= N || b >= N || c >= N ? -1 : (a * N + b) * N + c; };
    for (let t = 0; t < this.ix.length; t += 3) { const [a, b, c] = [this.ix[t] * 3, this.ix[t + 1] * 3, this.ix[t + 2] * 3], e = Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2])), m = Math.min(8, Math.ceil(e / s) + 1); for (let i = 0; i <= m; i++) for (let j = 0; j <= m - i; j++) { const u = i / m, v = j / m, w = 1 - u - v, q = at(P[a] * w + P[b] * u + P[c] * v, P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v); if (q >= 0) g[q] = 1; } }
    const D = []; for (let i = 0; i < 20; i++) { const z = 1 - (2 * i + 1) / 20, r = Math.sqrt(1 - z * z), a = i * 2.39996; D.push([Math.cos(a) * r, Math.sin(a) * r, z]); }
    for (let i = 0; i < n; i++) { const q = i * 3; if (this.m[q] < 0) continue; const nx = this.n[q], ny = this.n[q + 1], nz = this.n[q + 2]; let o = 0, t = 0; for (const d of D) { const c = d[0] * nx + d[1] * ny + d[2] * nz; if (c < 0.25) continue; t += c; for (let r = 2; r < 7; r++) { const j = at(P[q] + nx * s * 0.8 + d[0] * s * r, P[q + 1] + ny * s * 0.8 + d[1] * s * r, P[q + 2] + nz * s * 0.8 + d[2] * s * r); if (j < 0) break; if (g[j]) { o += c * (1 - (r - 2) / 7); break; } } } const f = 1 - k * Math.min(1, (o / (t || 1)) * 1.15); this.c[q] *= f; this.c[q + 1] *= f * (0.94 + 0.06 * f); this.c[q + 2] *= f * (0.9 + 0.1 * f); }
    return this;
  }
  build(rot, scale = 1) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aMat', new THREE.Float32BufferAttribute(this.m, 3));
    g.setIndex(this.ix);
    if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
    if (scale !== 1) g.scale(scale, scale, scale);
    return g;
  }
}

export const geo = {
  ball: (r, s = 22) => new THREE.SphereGeometry(r, s, Math.round(s * 0.7)),
  box: (a, b, c) => new THREE.BoxGeometry(a, b, c),
  cyl: (a, b, h, s = 20, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open),
  cone: (r, h, s = 12) => new THREE.ConeGeometry(r, h, s),
  torus: (r, t, a = 12, b = 28, arc) => new THREE.TorusGeometry(r, t, a, b, arc),
  lathe: (pts, s = 26) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), s),
  cap: (r, h, s = 6) => new THREE.CapsuleGeometry(r, h, 2, s),
  rbox(w, h, d, r = 0.1) { // caixa de cantos redondos
    const e = new THREE.ExtrudeGeometry(rrect(w - 2 * r * 0.5, h - 2 * r * 0.5, r), { depth: Math.max(0.001, d - r), bevelEnabled: true, bevelSize: r * 0.5, bevelThickness: r * 0.5, bevelSegments: 3, curveSegments: 5 });
    e.translate(0, 0, -(d - r) / 2); return e;
  },
};
export function rrect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s;
}

// Lote de peças iguais, desenhado de uma vez só
export class Batch {
  constructor(geom, mat, max, parent) {
    this.g = geom.clone();
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); this.fx.setUsage(THREE.DynamicDrawUsage); this.g.setAttribute('aFx', this.fx);
    this.mesh = new THREE.InstancedMesh(this.g, mat, max); this.mesh.frustumCulled = false; this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.max = max; this.k = 0; parent.add(this.mesh);
  }
  begin() { this.k = 0; }
  push(M, glow = 0, dim = 0) { if (this.k >= this.max) return; this.mesh.setMatrixAt(this.k, M); this.fx.setXY(this.k, glow, dim); this.k++; }
  end() { this.mesh.count = this.k; this.mesh.visible = this.k > 0; this.mesh.instanceMatrix.needsUpdate = true; this.fx.needsUpdate = true; }
  dispose() { this.mesh.removeFromParent(); this.mesh.dispose(); this.g.dispose(); }
}
