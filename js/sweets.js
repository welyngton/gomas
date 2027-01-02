// Os docinhos em 3D, todos modelados por código. Eixo "para cima" do doce = +z (virado para quem joga).
import { THREE, Builder, geo } from './gfx.js';
import { rng } from './engine.js';
import { regional, REGIONAL_INFO, REGIONAL_ROT } from './regionais.js';

const TILT = [-0.5, 0, 0]; // inclina para aparecer a lateral da forminha
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Z = V(0, 0, 1), Y = V(0, 1, 0);

function cup(b, color, color2, r0 = 0.27, r1 = 0.43, h = 0.24, z = -0.2) { // forminha plissada de papel
  const n = 26, pos = [], ix = [];
  for (let k = 0; k <= n * 2; k++) {
    const a = (k / (n * 2)) * Math.PI * 2, f = k % 2 ? 1 : 0.9;
    pos.push(Math.cos(a) * r0 * f, Math.sin(a) * r0 * f, z, Math.cos(a) * r1 * f, Math.sin(a) * r1 * f, z + h);
    if (k < n * 2) { const q = k * 2; ix.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals();
  b.add(g, (x, y, zz) => (zz > z + h * 0.5 ? color : color2), { r: 0.5 });
  b.add(new THREE.CircleGeometry(r0, 20), color2, { r: 0.6, at: [0, 0, z + 0.01] });
}

// espalha granulado, coco ou amendoim sobre a parte visível de uma esfera
function scatter(b, n, R, center, make, seed, minZ = -0.25) {
  const r = rng(seed), q = new THREE.Quaternion(), t = new THREE.Quaternion();
  for (let k = 0, i = 0; k < n && i < n * 4; i++) {
    const y = 1 - 2 * ((i + 0.5) / (n * 1.45)), a = i * 2.39996 + r() * 0.5, s = Math.sqrt(Math.max(0, 1 - y * y));
    if (y < -1) break; if (y < minZ) continue;
    const d = V(Math.cos(a) * s, Math.sin(a) * s, y);
    q.setFromUnitVectors(Z, d); t.setFromAxisAngle(Z, r() * 6.28); q.multiply(t);
    make(d.clone().multiplyScalar(R).add(center), q.clone(), r); k++;
  }
}

const R0 = V(0, 0, 0.06);
const choc = ['#2a1209', '#4a2413', '#6d3b1e', '#8c5430'];
const SW = {
  brigadeiro(b, lo) {
    cup(b, '#ffcf3f', '#e79f12');
    b.add(geo.ball(0.315), '#3d1b0d', { r: 0.35, at: [0, 0, 0.06] });
    scatter(b, lo ? 60 : 95, 0.318, R0, (p, q, r) => { const g = geo.cap(0.021, 0.075, 5); g.rotateZ(Math.PI / 2); b.add(g, choc[(r() * 4) | 0], { r: 0.25, at: p.toArray(), rot: q }); }, 3);
  },
  beijinho(b, lo) {
    cup(b, '#3f8cff', '#1f5fd0');
    b.add(geo.ball(0.315), '#fff6e2', { r: 0.55, sugar: 0.5, at: [0, 0, 0.06] });
    scatter(b, lo ? 45 : 75, 0.32, R0, (p, q, r) => { const g = geo.box(0.1 + r() * 0.06, 0.018, 0.012); b.add(g, r() < 0.3 ? '#f3e6c8' : '#ffffff', { r: 0.5, at: p.toArray(), rot: q }); }, 5);
    b.add(geo.cyl(0.018, 0.026, 0.12, 7), '#4b2a17', { r: 0.6, at: [0, 0, 0.41], rot: [Math.PI / 2, 0, 0] });
    b.add(geo.ball(0.042, 8), '#5d341c', { r: 0.5, at: [0, 0, 0.475] });
    for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78; b.add(geo.cone(0.022, 0.08, 5), '#3d2112', { at: [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.455], rot: [0, 0, a - 1.571] }); }
  },
  casadinho(b) {
    cup(b, '#ff4f9a', '#d92874');
    for (const [s, c, su] of [[0, '#fff3dc', 0.55], [Math.PI, '#54280f', 0.22]]) {
      b.add(new THREE.SphereGeometry(0.325, 18, 16, s + Math.PI / 2, Math.PI), c, { r: 0.45, sugar: su, rot: [Math.PI / 2, 0, 0.6], at: [0, 0, 0.06] });
    }
  },
  bicho(b) {
    cup(b, '#fff7ef', '#e9d3c2');
    b.add(geo.ball(0.325), '#ff5c9e', { r: 0.42, sugar: 0.6, at: [0, 0, 0.06] });
    b.add(geo.cyl(0.016, 0.022, 0.1, 7), '#4b2a17', { at: [0, 0, 0.42], rot: [Math.PI / 2, 0, 0] }); b.add(geo.ball(0.036, 8), '#5d341c', { at: [0, 0, 0.475] });
  },
  cajuzinho(b) {
    cup(b, '#fffaf0', '#e8d9bd');
    const g = geo.ball(0.3, 24), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) * (0.9 + y * 0.9)); P.setY(i, y * 1.3); } g.computeVertexNormals();
    b.add(g, '#b9763a', { r: 0.55, sugar: 0.35, at: [0, -0.02, 0.1] });
    const n = geo.ball(0.12, 14); b.add(n, '#f0cf95', { r: 0.4, scale: [0.85, 1.35, 0.7], at: [0, 0.33, 0.24], rot: [-0.4, 0, 0] });
    b.add(geo.ball(0.03, 8), '#8d5527', { at: [0, 0.47, 0.25] });
  },
  pacoca(b, lo) {
    b.add(geo.lathe([[0, -0.22], [0.33, -0.22], [0.37, -0.18], [0.37, 0.17], [0.33, 0.22], [0, 0.225]], 26), (x, y, z) => (z > 0.2 ? '#edc98c' : '#d9ab66'), { r: 0.9, sugar: 0.25, rot: [Math.PI / 2, 0, 0] });
    const r = rng(8);
    for (let k = 0; k < (lo ? 14 : 30); k++) { const a = r() * 6.28, s = Math.sqrt(r()) * 0.31; b.add(new THREE.IcosahedronGeometry(0.02 + r() * 0.025), ['#c98f48', '#f7e0b2', '#a86f32'][(r() * 3) | 0], { r: 0.8, at: [Math.cos(a) * s, Math.sin(a) * s, 0.22] }); }
  },
  banana(b) { // papel amarelo torcido, com a bananinha no rótulo
    const body = geo.lathe([[0, -0.3], [0.1, -0.295], [0.19, -0.25], [0.245, -0.13], [0.255, 0], [0.245, 0.13], [0.19, 0.25], [0.1, 0.295], [0, 0.3]], 30), P = body.attributes.position; body.rotateZ(Math.PI / 2);
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), a = Math.atan2(P.getZ(i), P.getY(i)), k = Math.max(0, Math.abs(x) - 0.13) * 0.45, f = 1 + k * Math.cos(a * 9); P.setY(i, P.getY(i) * f); P.setZ(i, P.getZ(i) * f); } body.computeVertexNormals();
    b.add(body, '#ffc800', { r: 0.14 });
    for (const s of [-1, 1]) { // pontas em leque
      const n = 9, pos = [], ix = [], R = [[0.285, 0.06, 0], [0.34, 0.075, 0.1], [0.43, 0.17, 0.22], [0.5, 0.25, 0.3]];
      for (let k = 0; k <= n * 2; k++) R.forEach(([x, q, w], j) => { const a = (k / (n * 2)) * 6.2832 + s * j * 0.12, f = 1 - (k % 2) * w; pos.push(s * (x + (k % 2) * 0.02 * j), Math.cos(a) * q * f, Math.sin(a) * q * f * 0.75); });
      const m = R.length; for (let k = 0; k < n * 2; k++) for (let j = 0; j < m - 1; j++) { const q = k * m + j; ix.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals();
      b.add(g, (x) => (Math.abs(x) > 0.4 ? '#ffe04a' : '#e89b00'), { r: 0.2 });
    }
    for (const s of [-1, 1]) { const t = geo.torus(0.232, 0.014, 6, 30); t.rotateY(Math.PI / 2); b.add(t, '#1f9d4d', { r: 0.2, at: [s * 0.175, 0, 0] }); }
    // rótulo que acompanha a curva do papel
    const at = (u, w, k) => { const R = (0.255 - Math.abs(u) ** 2.4 * 0.9) * k, a = w / 0.255; return [u, Math.sin(a) * R, Math.cos(a) * R]; };
    const oval = (rx, ry, k, c) => { const pos = [...at(0, 0, k)], ix = [], A = 28, B = 5; for (let j = 1; j <= B; j++) for (let q = 0; q < A; q++) { const a = (q / A) * 6.2832; pos.push(...at(Math.cos(a) * rx * j / B, Math.sin(a) * ry * j / B, k)); const c0 = 1 + (j - 1) * A, n = (q + 1) % A; if (j === 1) ix.push(0, 1 + q, 1 + n); else ix.push(c0 - A + q, c0 + q, c0 + n, c0 - A + q, c0 + n, c0 - A + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); b.add(g, c, { r: 0.2 }); };
    oval(0.155, 0.235, 1.015, '#1f9d4d'); oval(0.135, 0.21, 1.03, '#fffdf2');
    // banana de verdade, com pontinhas escuras
    for (let k = 0; k <= 12; k++) { const t = k / 12, a = 3.55 + t * 2.3, p = at(Math.cos(a) * 0.115, Math.sin(a) * 0.15 + 0.1, 1.05), q = 0.055 * Math.sin(Math.PI * (0.15 + t * 0.7)); b.add(geo.ball(q, 9), k < 1 || k > 11 ? '#5a3a12' : '#ffab00', { r: 0.25, at: p, scale: [1.1, 1.1, 0.5] }); }
  },
  quindim(b, lo) {
    b.add(geo.lathe([[0.07, 0.0], [0.09, 0.12], [0.16, 0.2], [0.24, 0.2], [0.33, 0.1], [0.385, -0.06], [0.39, -0.12]], 30), '#ffc400', { r: 0.08, glass: 0.45, rot: [Math.PI / 2, 0, 0] });
    b.add(geo.lathe([[0, -0.22], [0.39, -0.22], [0.42, -0.16], [0.39, -0.1]], 26), '#e0a040', { r: 0.8, sugar: 0.5, rot: [Math.PI / 2, 0, 0] });
    b.add(new THREE.CircleGeometry(0.1, 16), '#d98e00', { r: 0.2, at: [0, 0, 0.0] });
    const r = rng(4); for (let k = 0; k < (lo ? 14 : 26); k++) { const a = r() * 6.28; b.add(geo.box(0.08, 0.018, 0.014), '#fff0c9', { at: [Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.15 + r() * 0.05], rot: [r() * 3, r() * 3, a] }); }
  },
  baiana(b, lo) { // o beijinho de coco dentro do caramelo; a frente transparente vem em SHELL
    b.add(new THREE.SphereGeometry(0.36, 30, 14, 0, 6.2832, 1.12, 2.03), (x, y, z) => (z > -0.02 ? '#ffb02e' : '#ff9410'), { r: 0.3, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.06] });
    const g = geo.lathe([[0.2, -0.235], [0.4, -0.235], [0.445, -0.205], [0.41, -0.16], [0.3, -0.13], [0.27, -0.16]], 34), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), f = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.045 * Math.sin(a * 5); P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } g.computeVertexNormals();
    b.add(g, '#f58a0a', { r: 0.03, glass: 0.5, rot: [Math.PI / 2, 0, 0] });
    b.add(geo.ball(0.25, 20), '#fff1cf', { r: 0.6, at: [0, 0, 0.05] });
    scatter(b, lo ? 22 : 36, 0.262, V(0, 0, 0.05), (p, q, r) => b.add(geo.box(0.11, 0.02, 0.014), r() < 0.4 ? '#f6dca0' : '#ffffff', { at: p.toArray(), rot: q }), 9);
  },
  abobora(b) { // coração de doce de abóbora
    const s = new THREE.Shape(); s.moveTo(0, -0.34); s.bezierCurveTo(-0.5, 0.0, -0.38, 0.38, -0.17, 0.34); s.bezierCurveTo(-0.06, 0.33, 0, 0.24, 0, 0.18); s.bezierCurveTo(0, 0.24, 0.06, 0.33, 0.17, 0.34); s.bezierCurveTo(0.38, 0.38, 0.5, 0.0, 0, -0.34);
    b.add(new THREE.ExtrudeGeometry(s, { depth: 0.14, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.09, bevelSegments: 5, curveSegments: 14 }), '#ff7a1a', { r: 0.45, sugar: 0.5, at: [0, -0.01, -0.07] });
  },
  goma(b) { // goma açucarada
    b.add(geo.lathe([[0, -0.24], [0.33, -0.24], [0.385, -0.18], [0.36, -0.02], [0.29, 0.17], [0.19, 0.28], [0.08, 0.32], [0, 0.325]], 28), '#1fae1a', { r: 0.4, glass: 0.35, sugar: 0.75, rot: [Math.PI / 2, 0, 0] });
  },
  uva(b) { // cachinho de goma de uva
    const pts = [[-0.22, 0.17], [0, 0.2], [0.22, 0.17], [-0.12, -0.02], [0.12, -0.02], [0, -0.21]];
    pts.forEach(([x, y], k) => b.add(geo.ball(0.155, 16), k % 2 ? '#8a35d6' : '#7426c4', { r: 0.1, glass: 0.5, at: [x, y, k % 2 ? 0.08 : 0.03] }));
    b.add(geo.cyl(0.022, 0.028, 0.14, 7), '#7a5a2a', { at: [0, 0.38, 0.03] });
    const leaf = geo.ball(0.1, 10); b.add(leaf, '#4fc24a', { r: 0.35, scale: [1.3, 0.75, 0.25], at: [0.12, 0.35, 0.1], rot: [0.2, 0, 0.35] });
  },
  maca(b) { // maçã do amor
    b.add(geo.lathe([[0, -0.3], [0.1, -0.33], [0.22, -0.29], [0.34, -0.1], [0.37, 0.07], [0.31, 0.24], [0.18, 0.31], [0.06, 0.27], [0, 0.22]], 28), '#e3081f', { r: 0.04, glass: 0.18, at: [0, -0.05, 0], rot: [0.35, 0, 0] });
    b.add(geo.cyl(0.032, 0.032, 0.34, 9), '#f0cf95', { r: 0.6, at: [0, 0.3, 0.1], rot: [0.35, 0, 0] });
    b.add(geo.ball(0.06, 10), '#ffffff', { r: 0.05, at: [-0.15, 0.06, 0.32], scale: [0.7, 1.5, 0.3], rot: [0, -0.3, -0.3] });
  },
  coco(b, lo) { // coco aberto: precisa chegar até a saída
    b.add(new THREE.SphereGeometry(0.44, 26, 12, 0, 6.2832, Math.PI / 2, Math.PI / 2), '#6b3f1f', { r: 0.9, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.14] });
    b.add(geo.torus(0.405, 0.04, 8, 30), '#8a5730', { r: 0.9, at: [0, 0, 0.14] });
    b.add(new THREE.SphereGeometry(0.385, 24, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2), '#ffffff', { r: 0.25, rot: [Math.PI / 2, 0, 0], at: [0, 0, 0.16], scale: [1, 0.55, 1] });
    b.add(new THREE.CircleGeometry(0.27, 24), '#d8f4ff', { r: 0.03, at: [0, 0, 0.03] });
    b.add(geo.cyl(0.032, 0.032, 0.52, 9), (x, y) => (Math.round(y * 14) % 2 ? '#ff3d6e' : '#ffffff'), { r: 0.3, at: [0.12, 0.17, 0.3], rot: [0.7, 0, -0.45] });
  },
  brigadeirao(b, lo) { // pudim de chocolate com confeitos: a bomba de cor
    const g = geo.torus(0.25, 0.17, 14, 40), P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getY(i), P.getX(i)), f = 1 + 0.045 * Math.cos(a * 10); P.setX(i, P.getX(i) * f); P.setY(i, P.getY(i) * f); } g.computeVertexNormals();
    b.add(g, '#4a1f0e', { r: 0.1 });
    const cs = ['#ff3d6e', '#ffd21f', '#2bb8ff', '#45d14a', '#ff8a1f', '#ffffff', '#a04be8'], r = rng(11);
    for (let k = 0; k < (lo ? 26 : 40); k++) { const a = k * 2.39996, u = 0.5 + r() * 2.1, rr = 0.25 + Math.cos(u) * 0.172, z = Math.sin(u) * 0.172; b.add(geo.ball(0.033, 7), cs[k % 7], { r: 0.15, at: [Math.cos(a) * rr, Math.sin(a) * rr, z] }); }
    b.add(geo.ball(0.12, 14), '#e3081f', { r: 0.05, at: [0, 0, 0.1] }); b.add(geo.cyl(0.01, 0.014, 0.16, 6), '#3c7a2a', { at: [0.03, 0.06, 0.25], rot: [1.0, 0, -0.3] });
  },
};

// casquinha de caramelo vidrada e transparente, com o pezinho que escorreu
const SHELL = {
  baiana(b) {
    b.add(geo.ball(0.365, 30), '#ff8400', { r: 0.02, at: [0, 0, 0.06] });
  },
};
const ROT = { ...REGIONAL_ROT, banana: [-0.25, 0.1, 0.42], uva: [-0.15, 0.1, 0], maca: [-0.05, 0, 0.16], abobora: [-0.3, 0.16, 0], brigadeirao: [-0.42, 0, 0], coco: [-0.3, 0, 0] };
Object.assign(SW, regional(cup));
export const SWEETS = {
  ...REGIONAL_INFO,
  brigadeiro: ['Brigadeiro', '#4a2413'], beijinho: ['Beijinho', '#ffffff'], casadinho: ['Casadinho', '#ffb3d1'], bicho: ['Bicho-de-pé', '#ff5c9e'], cajuzinho: ['Cajuzinho', '#b9763a'],
  pacoca: ['Paçoca', '#e0b36c'], banana: ['Bala de banana', '#ffdc2b'], quindim: ['Quindim', '#ffc400'], baiana: ['Bala baiana', '#f58a1f'], abobora: ['Doce de abóbora', '#ff7a1a'],
  goma: ['Goma', '#35c02c'], uva: ['Goma de uva', '#8a35d6'], maca: ['Maçã do amor', '#e3081f'], brigadeirao: ['Brigadeirão', '#4a1f0e'], coco: ['Coco', '#8a5730'],
};
const cache = {};
export function sweetGeo(k, lo) {
  if (!cache[k]) { const b = new Builder(); SW[k](b, lo); cache[k] = b.build(ROT[k] || TILT, k === 'banana' ? 0.94 : 1.04); }
  return cache[k];
}

export function shellGeo(k) { if (!SHELL[k]) return null; const key = 'shell' + k; if (!cache[key]) { const b = new Builder(); SHELL[k](b); cache[key] = b.build(ROT[k] || TILT, 1.04); } return cache[key]; }

// enfeites e obstáculos
const DEC = {
  row(b) { // faixa de açúcar com setas: limpa a linha
    b.add(geo.cyl(0.438, 0.438, 0.16, 30, true), '#8a0f45', { r: 0.3, rot: [0.28, 0, 0] });
    b.add(geo.cyl(0.45, 0.45, 0.085, 30, true), '#ffffff', { r: -1, rot: [0.28, 0, 0] });
    for (const s of [-1, 1]) b.add(geo.cone(0.165, 0.22, 4), '#8a0f45', { r: 0.3, at: [s * 0.47, 0, 0.09], rot: [0, 0, -s * 1.571], scale: [1, 1, 0.5] });
    for (const s of [-1, 1]) b.add(geo.cone(0.115, 0.15, 4), '#ffffff', { r: -1, at: [s * 0.47, 0, 0.12], rot: [0, 0, -s * 1.571], scale: [1, 1, 0.5] });
  },
  bomb(b) { // laço de presente: explode em volta
    for (const a of [0, Math.PI / 2]) { const g = geo.torus(0.43, 0.034, 6, 30); g.scale(1, 1, 1.9); g.rotateY(Math.PI / 2); g.rotateZ(a); b.add(g, '#ffe14a', { r: 0.1 }); }
    for (const s of [-1, 1]) { const g = geo.torus(0.1, 0.04, 7, 16); g.scale(1.25, 0.8, 1); b.add(g, '#ffe14a', { r: 0.1, at: [s * 0.13, 0.03, 0.44], rot: [0, 0, s * 0.35] }); }
    b.add(geo.ball(0.062, 10), '#ffb800', { r: 0.1, at: [0, 0, 0.47] });
  },
  crate1(b) { crate(b, '#e0a25a', '#c5843c'); },
  crate2(b) { crate(b, '#c98445', '#a5642c'); for (const y of [-0.2, 0.2]) b.add(geo.box(0.96, 0.1, 0.04), '#dfe7ea', { r: 0.2, at: [0, y, 0.285] }); },
  crate3(b) { crate(b, '#93552c', '#743f1d'); for (const y of [-0.2, 0.2]) b.add(geo.box(0.96, 0.11, 0.04), '#8fa1a8', { r: 0.2, at: [0, y, 0.285] }); for (const x of [-0.2, 0.2]) b.add(geo.box(0.11, 0.96, 0.04), '#8fa1a8', { r: 0.2, at: [x, 0, 0.295] }); for (const x of [-0.2, 0.2]) for (const y of [-0.2, 0.2]) b.add(geo.ball(0.045, 8), '#ffd54a', { r: 0.15, at: [x, y, 0.32] }); },
  ant(b) { // formigueiro com três formigas
    const g = geo.lathe([[0.45, -0.25], [0.42, -0.1], [0.3, 0.06], [0.15, 0.17], [0.09, 0.13]], 18), P = g.attributes.position, r = rng(2);
    for (let i = 0; i < P.count; i++) P.setX(i, P.getX(i) * (0.97 + r() * 0.06)); g.computeVertexNormals();
    b.add(g, '#a5502a', { r: 0.95, rot: [Math.PI / 2, 0, 0] }); b.add(new THREE.CircleGeometry(0.1, 12), '#2c110a', { at: [0, 0, 0.14] });
    for (const [x, y, a] of [[-0.2, 0.17, 0.6], [0.22, 0.05, 2.4], [-0.05, -0.25, 4.4]]) {
      const c = Math.cos(a), s = Math.sin(a), z = 0.15, put = (d, rr) => b.add(geo.ball(rr, 9), '#1c0d0a', { r: 0.12, at: [x + c * d, y + s * d, z] });
      put(-0.1, 0.075); put(0, 0.048); put(0.085, 0.06);
      for (const k of [-0.05, 0, 0.05]) b.add(geo.box(0.015, 0.22, 0.015), '#1c0d0a', { at: [x + c * k, y + s * k, z - 0.02], rot: [0, 0, a + k * 5] });
    }
  },
};
function crate(b, c1, c2) {
  b.add(geo.box(0.86, 0.86, 0.42), '#6a3d1c', { r: 0.9, at: [0, 0, 0] });
  for (let k = 0; k < 4; k++) b.add(geo.box(0.88, 0.19, 0.06), k % 2 ? c1 : c2, { r: 0.7, at: [0, -0.33 + k * 0.22, 0.22] });
  for (const x of [-0.4, 0.4]) b.add(geo.box(0.12, 0.92, 0.08), c1, { r: 0.65, at: [x, 0, 0.25] });
  for (const y of [-0.41, 0.41]) b.add(geo.box(0.92, 0.1, 0.08), c1, { r: 0.65, at: [0, y, 0.25] });
}
export function decoGeo(k) { const key = '_' + k; if (!cache[key]) { const b = new Builder(); DEC[k](b); cache[key] = b.build(k.startsWith('crate') ? [-0.12, 0, 0] : undefined); } return cache[key]; }
