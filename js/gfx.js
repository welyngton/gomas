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
        float grain=0.; if(vMat.z>0.){ float a=h3(floor(vObj*52.)); float b=h3(floor(vObj*52.)+7.3); grain=a*vMat.z; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.),vMat.z*(.04+.55*smoothstep(.7,1.,a))); grain=step(.9,b)*vMat.z*pow(abs(sin(b*80.+dot(Vn,vec3(9.,13.,3.)))),6.); }
        diffuseColor.rgb*=1.-.6*vFx.y;`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=vMat.x;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*(vMat.y*.1*(1.-fr)+vMat.z*.05)+vec3(grain*.9)+diffuseColor.rgb*pow(1.-ndv,3.)*.25;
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
