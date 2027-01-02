// Doces regionais em 3D. Mesma convenção de sweets.js: o "para cima" do doce é +z.
import { THREE, geo, rrect } from './gfx.js';
import { rng } from './engine.js';

const UP = [Math.PI / 2, 0, 0];
const slab = (w, h, d, r = 0.08, bev = 0.04) => { const g = new THREE.ExtrudeGeometry(rrect(w - bev * 2, h - bev * 2, r), { depth: d - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -d / 2 + bev); return g; };
// amassa de leve uma forma para ela parecer feita à mão
const lumpy = (g, k, f = 7) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = 1 + k * (Math.sin(x * f * 2 + 1) + Math.sin(y * f * 2.3) + Math.sin(z * f * 1.9 + 2)); P.setXYZ(i, x * q, y * q, z * q); } g.computeVertexNormals(); return g; };
const crumb = (b, x, y, z, q, c, seed) => b.add(lumpy(geo.ball(q, 9), 0.05, 18 + seed), c, { r: 0.75, scale: [1, 0.85, 0.8], rot: [0, 0, seed], at: [x, y, z] });
const peanut = (b, x, y, z, a = 0, s = 1, c = '#f2d196') => { b.add(geo.ball(0.075 * s, 9), c, { r: 0.35, scale: [1.45, 0.95, 0.75], rot: [0, 0, a], at: [x, y, z] }); };

export function regional(cup, smoothLathe) {
  return {
    acai(b, lo) { // cuia de açaí com banana, granola e castanha
      b.add(geo.lathe([[0, -0.24], [0.2, -0.23], [0.34, -0.12], [0.43, 0.06], [0.45, 0.12], [0.4, 0.13], [0.38, 0.05]], 28), (x, y, z) => (z > 0.08 ? '#c98a4b' : '#7a4320'), { r: 0.35, rot: UP });
      b.add(lumpy(geo.ball(0.39, 22), 0.012), '#4b1154', { r: 0.14, scale: [1, 1, 0.42], at: [0, 0, 0.08] });
      for (const [x, y, a] of [[-0.19, 0.1, 0.3], [-0.06, 0.2, -0.2], [0.1, 0.19, 0.2]]) { b.add(geo.cyl(0.1, 0.1, 0.05, 16), '#ffe9a6', { r: 0.4, at: [x, y, 0.235], rot: [Math.PI / 2 + 0.25, a, 0] }); b.add(geo.cyl(0.04, 0.04, 0.056, 8), '#e0b65c', { r: 0.5, at: [x, y, 0.236], rot: [Math.PI / 2 + 0.25, a, 0] }); }
      const r = rng(6); for (let k = 0; k < (lo ? 12 : 22); k++) { const a = -0.3 - r() * 2.5, s = 0.06 + r() * 0.2; b.add(new THREE.DodecahedronGeometry(0.028 + r() * 0.02), ['#e0a552', '#f4d28d', '#b97832'][(r() * 3) | 0], { r: 0.7, at: [Math.cos(a) * s, Math.sin(a) * s, 0.24 - s * 0.12] }); }
    },
    cupuacu(b) { // bombom partido, com o creme de cupuaçu à mostra
      b.add(new THREE.SphereGeometry(0.385, 34, 18, 0, 6.2832, 0, 1.62), '#4a1f0c', { r: 0.1, rot: [-Math.PI / 2, 0, 0], at: [0, 0, 0.1] });
      b.add(geo.torus(0.345, 0.047, 12, 44), '#70351a', { r: 0.1, at: [0, 0, 0.1] });
      b.add(lumpy(geo.ball(0.315, 30), 0.012), '#fff0c4', { r: 0.2, scale: [1, 1, 0.6], at: [0, 0, 0.09] });
      const pts = []; for (let k = 0; k <= 30; k++) { const x = -0.24 + (k / 30) * 0.48, y = Math.sin(k * 1.05) * 0.17 * Math.sqrt(1 - (x / 0.33) ** 2); pts.push(new THREE.Vector3(x, y, 0.108 + 0.19 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 0.1)))); }
      b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.021, 7), '#4a1f0c', { r: 0.1, rot: [0, 0, 0.5] });
    },
    castanha(b) { // bombom com castanha-do-pará
      cup(b, '#2fae57', '#156b32');
      b.add(smoothLathe([[0, -0.17], [0.27, -0.17], [0.335, -0.06], [0.31, 0.1], [0.2, 0.21], [0, 0.24]], 40), '#4f210d', { r: 0.1, rot: UP, at: [0, 0, 0.08] });
      const w = geo.torus(0.2, 0.022, 8, 40), P = w.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, P.getZ(i) + Math.sin(Math.atan2(P.getY(i), P.getX(i)) * 6) * 0.018); b.add(w, '#8a4a24', { r: 0.12, at: [0, 0, 0.275] });
      const g = geo.ball(0.17, 22), G = g.attributes.position; for (let i = 0; i < G.count; i++) { const x = G.getX(i); G.setY(i, G.getY(i) * 0.5 + x * x * 1.7 - 0.02); G.setX(i, x * 1.15); } g.computeVertexNormals();
      b.add(g, (x, y, z) => (z < 0.33 ? '#a8703c' : '#fff0cc'), { r: 0.25, at: [0, -0.01, 0.35], rot: [0, 0, 0.5] });
    },
    pedemoleque(b, lo) { // caramelo escuro cheio de amendoim
      b.add(lumpy(slab(0.74, 0.66, 0.24, 0.07), 0.01), '#a8480f', { r: 0.08, glass: 0.55, rot: [0, 0, 0.1] });
      const r = rng(21); for (let k = 0; k < (lo ? 11 : 16); k++) { const x = -0.26 + (k % 4) * 0.175 + r() * 0.05, y = -0.22 + ((k / 4) | 0) * 0.15 + r() * 0.04; peanut(b, x, y, 0.12 + r() * 0.03, r() * 3, 0.95, r() < 0.3 ? '#d99a4e' : '#f2d196'); }
    },
    dadinho(b, lo) { // doce de amendoim em cubo, sobre o papel aberto
      const n = 16, pos = [], ix = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const u = (i / n) * 2 - 1, v = (j / n) * 2 - 1, d = Math.max(Math.abs(u), Math.abs(v)), q = Math.abs(u * v); pos.push(u * 0.43, v * 0.43, -0.2 + Math.max(0, d - 0.55) ** 1.5 * 0.75 + q * 0.12 + 0.018 * Math.sin(u * 15) * Math.sin(v * 15) * d); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = i * (n + 1) + j; ix.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); b.add(g, (x, y) => (Math.max(Math.abs(x), Math.abs(y)) > 0.375 ? '#ffd23c' : '#e01f2b'), { r: 0.16 });
      b.add(lumpy(slab(0.5, 0.5, 0.46, 0.04, 0.045), 0.006, 9), '#dca055', { r: 0.6, sugar: 0.5, at: [0, 0, 0.07] });
      const r = rng(5); for (let k = 0; k < (lo ? 9 : 16); k++) crumb(b, (r() - 0.5) * 0.42, (r() - 0.5) * 0.42, 0.295, 0.016 + r() * 0.02, ['#b9763a', '#f7dfae', '#8f5526'][(r() * 3) | 0], k);
      peanut(b, -0.07, 0.06, 0.32, 0.5, 1.25, '#f4cf8c'); peanut(b, 0.1, -0.08, 0.32, 2, 1.15, '#eec27c');
    },
    camafeu(b) { // fondant branco com meia noz em cima
      cup(b, '#ffd257', '#c98510');
      b.add(smoothLathe([[0, -0.18], [0.26, -0.18], [0.335, -0.07], [0.325, 0.08], [0.24, 0.2], [0, 0.245]], 40), '#fffaf0', { r: 0.1, at: [0, 0, 0.06], rot: UP });
      const g = new THREE.SphereGeometry(0.17, 40, 30), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) / 0.17, y = P.getY(i) / 0.17, z = P.getZ(i) / 0.17, q = 1 - 0.3 * Math.exp(-((x / 0.13) ** 2)) + 0.1 * Math.sin(y * 9 + Math.abs(x) * 7) * Math.min(1, Math.abs(x) * 3) + 0.05 * Math.sin(x * 17 + y * 5); P.setXYZ(i, x * 0.17 * q * 1.0, y * 0.17 * q * 1.22, z * 0.17 * q * 0.72); } g.computeVertexNormals();
      b.add(g, (x, y, z) => (Math.abs(x) < 0.022 ? '#7a3f16' : (Math.sin(y * 52 + Math.abs(x) * 41) > 0 ? '#c98544' : '#a8632c')), { r: 0.38, at: [0, 0, 0.33] });
    },
    cocada(b, lo) { // montinho de coco, com a base queimada
      b.add(lumpy(geo.ball(0.35, 20), 0.03), (x, y, z) => (z < -0.08 ? '#d99a4e' : '#fff8e8'), { r: 0.6, sugar: 0.3, scale: [1.08, 1.02, 0.72] });
      const r = rng(31); for (let k = 0; k < (lo ? 40 : 66); k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 66), x = Math.cos(a) * q * 0.36, y = Math.sin(a) * q * 0.34; b.add(geo.box(0.15 + r() * 0.08, 0.03, 0.02), ['#ffffff', '#fff1d2', '#ffffff', '#ecc27f'][(r() * 4) | 0], { r: 0.5, at: [x, y, 0.25 * Math.sqrt(1 - q * q * 0.9) + 0.01], rot: [r() - 0.5, r() - 0.5, r() * 6.3] }); }
    },
    rapadura(b, lo) { // tijolinho com a ponta quebrada e farelos
      b.add(lumpy(slab(0.76, 0.52, 0.36, 0.05, 0.06), 0.009, 9), (x, y, z) => (z > 0.1 ? '#b06a2a' : '#7d410f'), { r: 0.38, glass: 0.2, sugar: 0.45 });
      for (const x of [-0.125, 0.125]) b.add(geo.cap(0.014, 0.4, 6), '#6a3409', { r: 0.5, at: [x, 0, 0.172] });
      const r = rng(4); for (let k = 0; k < (lo ? 7 : 12); k++) crumb(b, 0.14 + r() * 0.28, -0.2 - r() * 0.16, -0.02 + r() * 0.1, 0.025 + r() * 0.055, r() < 0.5 ? '#b8743a' : '#96561f', k);
    },
    docedeleite(b) { // barrinhas em quadrado com açúcar
      b.add(slab(0.68, 0.68, 0.28, 0.07, 0.06), '#c9772c', { r: 0.28, sugar: 0.3, rot: [0, 0, 0.12] });
      for (let k = -1; k <= 1; k++) b.add(geo.cap(0.03, 0.46, 7), '#e39a4d', { r: 0.25, at: [k * 0.16, 0, 0.14], rot: [0, 0, 0.12] });
    },
    cuca(b, lo) { // fatia alta com farofa e banana
      b.add(slab(0.72, 0.64, 0.24, 0.07, 0.04), '#f2cf86', { r: 0.8, at: [0, 0, -0.06] }); b.add(slab(0.7, 0.62, 0.08, 0.07, 0.03), '#9b3550', { r: 0.25, at: [0, 0, 0.08] });
      const r = rng(17); for (let k = 0; k < (lo ? 34 : 56); k++) { const x = (r() - 0.5) * 0.66, y = (r() - 0.5) * 0.58; crumb(b, x, y, 0.135 + r() * 0.035, 0.045 + r() * 0.04, ['#e8bd6b', '#f9e2a8', '#d99f45'][(r() * 3) | 0], k); }
    },
    amorperfeito(b) { // biscoito de polvilho em flor
      for (let k = 0; k < 6; k++) { const a = k * 1.0472; b.add(geo.ball(0.175, 14), '#fff3d9', { r: 0.7, sugar: 0.25, scale: [1, 1, 0.62], at: [Math.cos(a) * 0.235, Math.sin(a) * 0.235, 0] }); }
      b.add(geo.ball(0.15, 14), '#f0cd8c', { r: 0.7, scale: [1, 1, 0.7], at: [0, 0, 0.07] }); for (let k = 0; k < 6; k++) { const a = k * 1.0472; b.add(geo.cap(0.014, 0.12, 5), '#d9ab66', { at: [Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0.108], rot: [0, 0, a - 1.571] }); }
    },
    alfenim(b) { // florzinha de açúcar puxado
      for (let j = 0; j < 2; j++) for (let k = 0; k < 7; k++) { const a = k * 0.8976 + j * 0.45, q = 0.25 - j * 0.1; b.add(geo.ball(0.15 - j * 0.035, 12), j ? '#ffffff' : '#eef3ff', { r: 0.2, sugar: 0.3, scale: [1.35, 0.72, 0.4], at: [Math.cos(a) * q, Math.sin(a) * q, j * 0.1], rot: [0, -0.35, a] }); }
      b.add(geo.ball(0.085, 12), '#ffd84a', { r: 0.25, at: [0, 0, 0.16] }); for (const a of [-0.9, 0.3]) b.add(geo.ball(0.13, 10), '#8fd6a2', { r: 0.3, scale: [1.3, 0.55, 0.2], at: [Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.06], rot: [0, 0, a] });
    },
    chuvisco(b) { // gotas de ovos em calda
      cup(b, '#ffffff', '#c9d6de'); b.add(geo.cyl(0.33, 0.3, 0.08, 30), '#ff9a00', { r: 0.03, glass: 0.5, rot: UP, at: [0, 0, -0.06] });
      const drop = (x, y, z, s, a, t = 0.35) => b.add(smoothLathe([[0, -0.165], [0.09, -0.15], [0.158, -0.06], [0.15, 0.05], [0.075, 0.15], [0.022, 0.215], [0, 0.235]], 18, 14), (px, py, pz) => (pz > 0.16 ? '#ffc21a' : '#ffa000'), { r: 0.04, glass: 0.5, scale: s, at: [x, y, z], rot: [t, 0, a] });
      for (let k = 0; k < 5; k++) { const a = k * 1.2566 + 0.3; drop(Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.09, 0.82, a - 1.571, 0.15); } drop(0, -0.02, 0.24, 0.95, 0.15, 0.7);
    },
    queijadinha(b) { // tortinha dourada na forminha de massa
      const n = 14, g = smoothLathe([[0.26, -0.2], [0.34, -0.08], [0.41, 0.07], [0.4, 0.105], [0.36, 0.085]], n * 6, 12), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), f = 1 + 0.05 * Math.cos(a * n); P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } g.computeVertexNormals();
      b.add(g, '#c9853a', { r: 0.7, rot: UP }); b.add(geo.ball(0.37, 36), (x, y, z) => { const q = Math.hypot(x, y); return q < 0.1 ? '#d97a14' : q < 0.17 ? '#eda024' : q > 0.3 ? '#f2b02c' : '#ffcf3c'; }, { r: 0.35, sugar: 0.25, scale: [1, 1, 0.48], at: [0, 0, 0.06] });
      const r = rng(12); for (let k = 0; k < 14; k++) { const a = r() * 6.3, q = r() * 0.27; b.add(geo.box(0.1, 0.02, 0.014), '#fff3cf', { at: [Math.cos(a) * q, Math.sin(a) * q, 0.24 - q * 0.22], rot: [0, 0, r() * 3] }); }
    },
    buriti(b, lo) { // o fruto de escamas do buriti
      b.add(geo.ball(0.3, 20), '#8f2f0c', { r: 0.3, scale: [1, 1.18, 0.95] });
      const rows = lo ? 6 : 8; for (let j = 0; j < rows; j++) { const v = -1.15 + (j / (rows - 1)) * 2.3, n = 11; for (let k = 0; k < n; k++) { const a = ((k + (j % 2) / 2) / n) * 3.5 - 0.18, c = Math.cos(v), x = Math.cos(a) * c, z = Math.sin(a) * c, y = Math.sin(v); if (z < -0.1) continue; b.add(geo.ball(0.064, 6), j % 2 ? '#e8591a' : '#d1480f', { r: 0.15, scale: [0.95, 1.1, 0.6], at: [x * 0.305, y * 0.36, z * 0.29], rot: [-v, 0, 0] }); } }
      b.add(geo.cyl(0.05, 0.08, 0.1, 8), '#7a5a2a', { at: [0, 0.39, 0] });
    },
    caju(b) { // caju com a castanha
      { const A = new THREE.Color('#ffc62e'), B = new THREE.Color('#f5330f'), C = new THREE.Color(); b.add(smoothLathe([[0, -0.25], [0.15, -0.24], [0.25, -0.12], [0.27, 0.02], [0.21, 0.2], [0.13, 0.3], [0.05, 0.315], [0, 0.29]], 40, 34), (x, y) => '#' + C.copy(B).lerp(A, Math.max(0, Math.min(1, (y + 0.2) * 1.9))).getHexString(), { r: 0.08, glass: 0.25, at: [0, 0.07, 0], scale: [1.18, 1, 1.05] }); }
      const g = geo.torus(0.1, 0.078, 14, 24, 3.3); b.add(g, '#8f7f4f', { r: 0.35, at: [0.02, -0.25, 0.02], rot: [0, 0, 2.6], scale: [1, 1.05, 1] }); for (const s of [-1, 1]) b.add(geo.ball(0.077, 14), '#8f7f4f', { r: 0.35, at: [0.02 + s * 0.095, -0.25 + s * -0.045, 0.02] });
      b.add(geo.cyl(0.02, 0.03, 0.12, 6), '#5c8a33', { at: [0, 0.42, 0] }); b.add(geo.ball(0.11, 9), '#3fae45', { r: 0.35, scale: [1.5, 0.65, 0.25], at: [0.15, 0.41, 0], rot: [0, 0, 0.3] });
    },
    romeu(b) { // goiabada com queijo
      b.add(slab(0.7, 0.62, 0.2, 0.05, 0.04), '#fffbe6', { r: 0.4, at: [0, -0.02, -0.08] }); b.add(slab(0.62, 0.54, 0.2, 0.05, 0.05), '#c00d2c', { r: 0.06, glass: 0.4, at: [0, 0.03, 0.11] });
      for (const [x, y] of [[-0.24, -0.325], [0.2, -0.328], [0.02, -0.327]]) b.add(geo.ball(0.026, 7), '#e6dca8', { at: [x, y, -0.08] });
    },
    bolorolo(b, lo) { // fatia com as voltas finas de goiabada
      b.add(geo.cyl(0.38, 0.38, 0.2, 32), '#f2c469', { r: 0.7, rot: UP });
      const ring = (c, w, off) => { const pos = [], ix = [], N = lo ? 90 : 140; for (let k = 0; k <= N; k++) { const t = k / N, a = t * 6.2832 * 4.6, R = 0.03 + t * 0.33 + off; for (const e of [0, w]) pos.push(Math.cos(a) * (R + e), Math.sin(a) * (R + e), 0.106); if (k < N) { const q = k * 2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); b.add(g, c, { r: 0.2 }); };
      ring('#c4122f', 0.034, 0); b.add(geo.torus(0.378, 0.016, 6, 34), '#ffe3a0', { r: 0.8, sugar: 0.6, at: [0, 0, 0.09] });
    },
    sagu(b, lo) { // tacinha de sagu de vinho com creme
      b.add(geo.lathe([[0, -0.24], [0.24, -0.24], [0.34, -0.06], [0.42, 0.1], [0.4, 0.11], [0.36, 0.06]], 26), '#f3f7fa', { r: 0.05, rot: UP }); b.add(geo.ball(0.37, 18), '#5c0a2c', { r: 0.1, scale: [1, 1, 0.3], at: [0, 0, 0.07] });
      const n = lo ? 26 : 40; for (let k = 0; k < n; k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / n) * 0.32; b.add(geo.ball(0.06, 6), k % 3 ? '#8a1244' : '#a81c58', { r: 0.05, glass: 0.5, at: [Math.cos(a) * q, Math.sin(a) * q, 0.18 - q * 0.16] }); }
      b.add(lumpy(geo.ball(0.13, 14), 0.03), '#fff4d6', { r: 0.25, scale: [1.2, 1, 0.5], at: [0, 0.02, 0.23] });
    },
  };
}

export const REGIONAL_INFO = {
  acai: ['Açaí na cuia', '#5c1a66'], cupuacu: ['Bombom de cupuaçu', '#fff3cf'], castanha: ['Bombom de castanha', '#5a2a12'], pedemoleque: ['Pé de moleque', '#a8480f'], dadinho: ['Doce de amendoim', '#dba45c'], camafeu: ['Camafeu de nozes', '#fffaf0'],
  cocada: ['Cocada', '#fff8e8'], rapadura: ['Rapadura', '#a3632a'], docedeleite: ['Doce de leite', '#c9772c'], cuca: ['Cuca', '#f2cf86'], amorperfeito: ['Amor-perfeito', '#fff3d9'], alfenim: ['Alfenim', '#eef3ff'], chuvisco: ['Chuvisco', '#ffae00'],
  queijadinha: ['Queijadinha', '#ffcd3a'], buriti: ['Doce de buriti', '#d1480f'], caju: ['Doce de caju', '#ff8a1f'], romeu: ['Romeu e Julieta', '#c00d2c'], bolorolo: ['Bolo de rolo', '#f2c469'], sagu: ['Sagu de vinho', '#8a1244'],
};
export const REGIONAL_ROT = { acai: [-0.55, 0, 0], cupuacu: [-0.3, 0.25, 0], pedemoleque: [-0.45, 0.15, 0], dadinho: [-0.5, 0.3, 0.2], rapadura: [-0.5, 0.25, 0.15], docedeleite: [-0.45, 0.2, 0], cuca: [-0.55, 0.2, 0.05], amorperfeito: [-0.25, 0, 0], alfenim: [-0.3, 0, 0], buriti: [-0.1, 0, 0.15], caju: [-0.1, 0.15, 0.25], romeu: [-0.6, 0.25, 0.05], bolorolo: [-0.3, 0.3, 0], cocada: [-0.35, 0, 0] };
