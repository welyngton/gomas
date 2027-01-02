// Os docinhos em 3D, todos modelados por código. Eixo "para cima" do doce = +z (virado para quem joga).
import { THREE, Builder, geo } from './gfx.js';
import { rng } from './engine.js';
import { regional, REGIONAL_INFO, REGIONAL_ROT } from './regionais.js';

const TILT = [-0.5, 0, 0]; // inclina para aparecer a lateral da forminha
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Z = V(0, 0, 1), Y = V(0, 1, 0);

// curva suave por pontos de perfil, para os doces torneados não ficarem facetados
export const smoothLathe = (pts, s = 36, n = 26) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n).map((p) => p.setX(Math.max(0, p.x))), s);

function cup(b, color, color2, r0 = 0.27, r1 = 0.435, h = 0.25, z = -0.21) { // forminha de papel com pregas arredondadas e a beirada clara
  const n = 22, A = n * 6, R = [[0, 0], [0.35, 0.3], [0.7, 0.68], [0.93, 0.94], [1, 1]], pos = [], ix = [], m = R.length, edge = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.72), c1 = new THREE.Color(color), c2 = new THREE.Color(color2), c = new THREE.Color();
  for (let k = 0; k <= A; k++) { const a = (k / A) * Math.PI * 2, w = Math.cos(a * n); for (const [t, q] of R) { const r = r0 + (r1 - r0) * q, f = 1 + w * (0.018 + 0.05 * t); pos.push(Math.cos(a) * r * f, Math.sin(a) * r * f, z + h * t + w * 0.012 * t); } }
  for (let k = 0; k < A; k++) for (let j = 0; j < m - 1; j++) { const q = k * m + j; ix.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  b.add(g, (x, y, zz, i) => { const t = R[i % m][0], w = Math.cos(Math.atan2(y, x) * n); c.copy(c2).lerp(c1, Math.min(1, t * 1.25)).multiplyScalar(0.84 + 0.16 * w); if (i % m === m - 1) c.lerp(edge, 0.85); return '#' + c.getHexString(); }, { r: 0.42 });
  b.add(new THREE.CircleGeometry(r0, 22), color2, { r: 0.6, at: [0, 0, z + 0.01] });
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
const clove = (b, z) => { // cravo-da-índia
  b.add(geo.cyl(0.018, 0.028, 0.1, 8), '#4b2414', { r: 0.5, at: [0, 0, z + 0.03], rot: [Math.PI / 2, 0, 0] }); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78; b.add(geo.cone(0.021, 0.075, 6), '#3d1c0e', { r: 0.5, at: [Math.cos(a) * 0.046, Math.sin(a) * 0.046, z + 0.085], rot: [0, 0, a - 1.571] }); } b.add(geo.ball(0.038, 10), '#7a4224', { r: 0.35, at: [0, 0, z + 0.1] });
};
const SW = {
  brigadeiro(b, lo) {
    cup(b, '#ffcf3f', '#d98a0a');
    b.add(geo.ball(0.315, 30), '#3a180a', { r: 0.3, at: [0, 0, 0.06] });
    scatter(b, lo ? 80 : 125, 0.321, R0, (p, q, r) => { const g = geo.cap(0.0195, 0.05 + r() * 0.022, 6); g.rotateZ(Math.PI / 2); b.add(g, choc[(r() * 4) | 0], { r: 0.16, at: p.toArray(), rot: q }); }, 3);
  },
  beijinho(b, lo) {
    cup(b, '#3f8cff', '#1a4fb8');
    b.add(geo.ball(0.318, 30), '#fff3d6', { r: 0.5, sugar: 0.35, at: [0, 0, 0.06] });
    scatter(b, lo ? 70 : 120, 0.324, R0, (p, q, r) => { const g = geo.box(0.07 + r() * 0.06, 0.017, 0.014); b.add(g, ['#ffffff', '#fffaf0', '#f4e3bd'][(r() * 2.5) | 0], { r: 0.4, at: p.toArray(), rot: q }); }, 5);
    clove(b, 0.385);
  },
  casadinho(b) {
    cup(b, '#ff4f9a', '#b81a5c');
    for (const [s, c, su] of [[0, '#fff0d2', 0.7], [Math.PI, '#4a200c', 0.45]]) b.add(new THREE.SphereGeometry(0.325, 20, 22, s + Math.PI / 2, Math.PI), c, { r: 0.35, sugar: su, rot: [Math.PI / 2, 0, 0.6], at: [0, 0, 0.06] });
    const t = geo.torus(0.322, 0.012, 8, 40); t.rotateY(Math.PI / 2); b.add(t, '#8a5230', { r: 0.25, rot: [Math.PI / 2, 0, 0.6], at: [0, 0, 0.06] });
  },
  bicho(b) {
    cup(b, '#fff7ef', '#dcb9a8');
    b.add(geo.ball(0.325, 32), '#ff3f8c', { r: 0.34, glass: 0.15, sugar: 0.85, at: [0, 0, 0.06] });
    clove(b, 0.385);
  },
  cajuzinho(b) { // formato de caju, com a castanha em cima
    cup(b, '#fffaf0', '#d9bf94');
    b.add(smoothLathe([[0, -0.33], [0.1, -0.315], [0.19, -0.22], [0.265, -0.04], [0.285, 0.12], [0.22, 0.25], [0.1, 0.3], [0, 0.305]]), '#a8642c', { r: 0.45, sugar: 0.6, at: [0, -0.04, 0.12] });
    const g = geo.ball(0.135, 20), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, P.getY(i) * 0.62 - x * x * 3.4 + 0.03); P.setX(i, x * 1.25); } g.computeVertexNormals(); b.add(g, (x, y, z) => (z > 0.0 ? '#ffe2a8' : '#eec27c'), { r: 0.25, at: [0, 0.27, 0.27], rot: [-0.35, 0, 0.15] });
  },
  pacoca(b, lo) {
    b.add(geo.lathe([[0, -0.22], [0.33, -0.22], [0.37, -0.18], [0.37, 0.17], [0.33, 0.22], [0, 0.225]], 26), (x, y, z) => (z > 0.2 ? '#edc98c' : '#d9ab66'), { r: 0.9, sugar: 0.25, rot: [Math.PI / 2, 0, 0] });
    const r = rng(8);
    for (let k = 0; k < (lo ? 14 : 30); k++) { const a = r() * 6.28, s = Math.sqrt(r()) * 0.31; b.add(geo.ball(0.016 + r() * 0.024, 7), ['#c98f48', '#f7e0b2', '#a86f32'][(r() * 3) | 0], { r: 0.8, at: [Math.cos(a) * s, Math.sin(a) * s, 0.22] }); }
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
    b.add(smoothLathe([[0.055, -0.02], [0.075, 0.1], [0.14, 0.195], [0.235, 0.205], [0.325, 0.11], [0.375, -0.03], [0.39, -0.12]], 44, 34), (x, y, z) => (z > 0.12 ? '#ffd21a' : '#ffb400'), { r: 0.05, glass: 0.5, rot: [Math.PI / 2, 0, 0] });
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
    b.add(smoothLathe([[0, -0.24], [0.2, -0.245], [0.36, -0.22], [0.385, -0.12], [0.35, 0.03], [0.27, 0.2], [0.15, 0.3], [0, 0.325]], 44, 34), '#12a312', { r: 0.3, glass: 0.4, sugar: 0.9, rot: [Math.PI / 2, 0, 0] });
  },
  uva(b) { // cachinho de goma de uva
    const pts = [[-0.22, 0.17], [0, 0.2], [0.22, 0.17], [-0.12, -0.02], [0.12, -0.02], [0, -0.21]];
    pts.forEach(([x, y], k) => b.add(geo.ball(0.16, 22), k % 2 ? '#8a35d6' : '#7426c4', { r: 0.1, glass: 0.5, at: [x, y, k % 2 ? 0.08 : 0.03] }));
    b.add(geo.cyl(0.022, 0.028, 0.14, 7), '#7a5a2a', { at: [0, 0.38, 0.03] });
    const leaf = geo.ball(0.1, 10); b.add(leaf, '#4fc24a', { r: 0.35, scale: [1.3, 0.75, 0.25], at: [0.12, 0.35, 0.1], rot: [0.2, 0, 0.35] });
  },
  maca(b) { // maçã do amor
    b.add(smoothLathe([[0, -0.3], [0.1, -0.33], [0.22, -0.29], [0.34, -0.1], [0.37, 0.07], [0.31, 0.24], [0.18, 0.31], [0.06, 0.27], [0, 0.22]], 44, 40), (x, y) => (y < -0.2 ? '#b80016' : '#ea0a24'), { r: 0.03, glass: 0.25, at: [0, -0.05, 0], rot: [0.35, 0, 0] });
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
Object.assign(SW, regional(cup, smoothLathe));
export const SWEETS = {
  ...REGIONAL_INFO,
  brigadeiro: ['Brigadeiro', '#4a2413'], beijinho: ['Beijinho', '#ffffff'], casadinho: ['Casadinho', '#ffb3d1'], bicho: ['Bicho-de-pé', '#ff5c9e'], cajuzinho: ['Cajuzinho', '#b9763a'],
  pacoca: ['Paçoca', '#e0b36c'], banana: ['Bala de banana', '#ffdc2b'], quindim: ['Quindim', '#ffc400'], baiana: ['Bala baiana', '#f58a1f'], abobora: ['Doce de abóbora', '#ff7a1a'],
  goma: ['Goma', '#35c02c'], uva: ['Goma de uva', '#8a35d6'], maca: ['Maçã do amor', '#e3081f'], brigadeirao: ['Brigadeirão', '#4a1f0e'], coco: ['Coco', '#8a5730'],
};
const cache = {};
export function sweetGeo(k, lo) {
  if (!cache[k]) { const b = new Builder(); SW[k](b, lo); cache[k] = b.shade(0.62).build(ROT[k] || TILT, k === 'banana' ? 0.94 : 1.04); }
  return cache[k];
}

export function shellGeo(k) { if (!SHELL[k]) return null; const key = 'shell' + k; if (!cache[key]) { const b = new Builder(); SHELL[k](b); cache[key] = b.build(ROT[k] || TILT, 1.04); } return cache[key]; }

// enfeites e obstáculos
const DEC = {
  row(b) { // seta dupla de glacê abraçando o doce: limpa a linha
    arrow(b, 0.06, 0, 0.455, '#a80f4e', 0.25); arrow(b, 0, 0.014, 0.47, '#ffffff', 0.1);
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) chevron(b, s * (0.2 + k * 0.2), s, 0.518, k ? '#ff2f7e' : '#ff8ab8');
  },
  bomb(b) { // laço de cetim: explode em volta
    bow(b, 0.8, [0, 0.04, 0.44]);
  },
  wrap(b) { // papel celofane torcido nas pontas, sobre a bolha transparente
    for (const s of [-1, 1]) { const n = 11, R = [[0.44, 0.07, 0], [0.475, 0.05, 0.05], [0.53, 0.1, 0.18], [0.62, 0.19, 0.3]], m = R.length, pos = [], ix = []; for (let k = 0; k <= n * 2; k++) R.forEach(([d, w, z], j) => { const a = ((k / (n * 2)) * 2 - 1) * (0.55 + j * 0.16), q = (k % 2 ? 1 : 0.94), x = d * q * 1, t = Math.sin(a) * w * 1.25; pos.push(s * (x * 0.707 + t * 0.707), s * (x * 0.707 - t * 0.707), 0.13 + (k % 2 ? 0.035 : -0.02) * (j / 2) * 1); }); for (let k = 0; k < n * 2; k++) for (let j = 0; j < m - 1; j++) { const q = k * m + j; ix.push(q, q + 1, q + m, q + 1, q + m + 1, q + m); }
      { const f = 1; let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos.map((v, i) => (i % 3 === 2 ? v : v * f)), 3)); g.setIndex(ix); g = g.toNonIndexed(); g.computeVertexNormals(); b.add(g, (x, y, z, i) => (((i / 18) | 0) % 2 ? (Math.hypot(x, y) < 0.5 ? '#f0468c' : '#ff8fbe') : '#ffffff'), { r: 0.06 }); } }
    for (const a of [0.785, -2.356]) b.add(geo.torus(0.052, 0.016, 7, 16), '#ffc61a', { r: 0.12, at: [Math.cos(a) * 0.47, Math.sin(a) * 0.47, 0.14], rot: [0, Math.PI / 2 - 0.5, a] });
    for (const [a0, a1, R2] of [[2.0, 2.9, 0.4], [5.3, 5.8, 0.43]]) { const pts = []; for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * (k / 8); pts.push(V(Math.cos(a) * R2, Math.sin(a) * R2, 0.32)); } b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 12, 0.014, 6), '#ffffff', { r: -1 }); }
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
// fita curvada na frente do doce; u vai de -1 a 1 ao longo dela e v de um lado ao outro
const bend = (u, v, R, puff) => { return [u * 0.5, v, R * Math.sqrt(Math.max(0.1, 1 - (u * 0.78) ** 2)) + puff]; };
function arrow(b, grow, lift, R, color, r) {
  const W = (u) => { const a = Math.abs(u), L = 1 + grow * 1.3; return a < 0.66 - grow ? 0.072 + grow : Math.max(0, (L - a) / (L - 0.66 + grow)) * (0.19 + grow * 1.15); }, us = []; for (let k = 0; k <= 16; k++) us.push((k / 16 - 0.5) * 2 * (0.6599 - grow)); for (let k = 0; k <= 7; k++) { const a = 0.6601 - grow + (k / 7) * (0.34 + grow * 2.3); us.push(a); us.unshift(-a); } us.sort((a, c) => a - c);
  const pos = [], ix = [], m = 9; for (const u of us) for (let j = 0; j < m; j++) { const q = (j / (m - 1)) * 2 - 1; pos.push(...bend(u, q * W(u), R, lift + 0.05 * Math.sqrt(1 - q * q * 0.98))); }
  for (let k = 0; k < us.length - 1; k++) for (let j = 0; j < m - 1; j++) { const q = k * m + j; ix.push(q, q + m, q + 1, q + 1, q + m, q + m + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); b.add(g, color, { r });
}
function chevron(b, u, s, R, color) { for (const q of [-1, 1]) { const p = [0, 1, 2, 3].map((k) => V(...bend(u - s * k * 0.022, q * k * 0.018, R, 0.0))); b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 6, 0.02, 6), color, { r: 0.2 }); } }

// laço de cetim com duas alças cheias, nó e pontas em V, tudo com a beirada dourada
function bow(b, s, at, c1 = '#2160ff', c2 = '#0a2a9a', gold = '#ffd84a') {
  const C1 = new THREE.Color(c1), C2 = new THREE.Color(c2), HI = new THREE.Color('#9cc2ff'), c = new THREE.Color(), put = (pos, ix, col, r) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); g.scale(s, s, s); b.add(g, col, { r, at }); };
  const grid = (nu, nv, f, col, r, edge) => { const pos = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...f(i / nu, j / nv)); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; ix.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); } put(pos, ix, (x, y, z, k) => col(((k / (nv + 1)) | 0) / nu, (k % (nv + 1)) / nv), r);
    if (edge) for (const v of [0, 1]) { const pts = []; for (let i = 0; i <= nu; i++) pts.push(V(...f(i / nu, v))); const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), nu * 2, 0.0135, 6); g.scale(s, s, s); b.add(g, gold, { r: 0.12, at }); } };
  for (const d of [-1, 1]) {
    // pontas
    grid(9, 6, (u, v) => { const w = 0.05 + 0.085 * u, q = v * 2 - 1, L = 0.36 * (u - (u > 0.99 ? 0.2 * (1 - Math.abs(q)) : 0)); return [d * (0.03 + L * 0.62 + q * w * 0.8), -0.02 - L * 0.95 + q * d * d * w * 0.5, 0.0 - u * 0.1 + Math.sin(u * 5) * 0.022 + 0.02 * Math.cos(q * 3)]; }, (u, v) => '#' + c.copy(C2).lerp(C1, 0.25 + 0.75 * Math.sin(Math.PI * v)).getHexString(), 0.22, true);
    // alças: a fita sai do nó por trás, dá a volta e retorna pela frente
    grid(26, 8, (u, v) => { const a = u * Math.PI * 2, q = v * 2 - 1, e = (1 - Math.cos(a)) / 2, w = 0.045 + 0.15 * Math.sin(Math.min(1, e * 1.15) * Math.PI / 2), pl = 0.012 * Math.cos(q * 9) * (1 - e); return [d * (0.02 + 0.37 * e ** 0.82), 0.055 * e + q * w * (1 + 0.1 * e) + e * 0.05, 0.05 + 0.105 * Math.sin(-a) * (0.55 + 0.6 * e) + pl + 0.03 * e * (1 - q * q)]; }, (u, v) => { const back = Math.sin(-u * Math.PI * 2) < 0, q = v * 2 - 1, e = (1 - Math.cos(u * Math.PI * 2)) / 2; c.copy(C2).lerp(C1, back ? 0.12 : 0.35 + 0.65 * Math.min(1, e * 1.5)); if (!back) c.lerp(HI, 0.45 * Math.max(0, 1 - Math.abs(q - 0.35) * 2.6) * Math.sin(Math.PI * e)); return '#' + c.getHexString(); }, 0.2, true);
  }
  const k = geo.ball(0.085, 18); k.scale(0.95 * s, 1.15 * s, 0.85 * s); b.add(k, c1, { r: 0.16, at: [at[0], at[1] + 0.012 * s, at[2] + 0.12 * s] });
  for (const x of [-0.035, 0.035]) { const t = geo.torus(0.088, 0.01, 6, 20); t.rotateY(Math.PI / 2); t.scale(s, s * 1.15, s * 0.9); b.add(t, gold, { r: 0.12, at: [at[0] + x * s, at[1] + 0.012 * s, at[2] + 0.115 * s] }); }
}
function crate(b, c1, c2) {
  b.add(geo.box(0.86, 0.86, 0.42), '#6a3d1c', { r: 0.9, at: [0, 0, 0] });
  for (let k = 0; k < 4; k++) b.add(geo.box(0.88, 0.19, 0.06), k % 2 ? c1 : c2, { r: 0.7, at: [0, -0.33 + k * 0.22, 0.22] });
  for (const x of [-0.4, 0.4]) b.add(geo.box(0.12, 0.92, 0.08), c1, { r: 0.65, at: [x, 0, 0.25] });
  for (const y of [-0.41, 0.41]) b.add(geo.box(0.92, 0.1, 0.08), c1, { r: 0.65, at: [0, y, 0.25] });
}
export function decoGeo(k) { const key = '_' + k; if (!cache[key]) { const b = new Builder(); DEC[k](b); cache[key] = b.shade(k === 'row' ? 0 : 0.5).build(k.startsWith('crate') ? [-0.12, 0, 0] : undefined); } return cache[key]; }
