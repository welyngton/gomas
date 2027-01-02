// Doces regionais em 3D. Mesma convenção de sweets.js: o "para cima" do doce é +z.
import { THREE, geo, rrect } from './gfx.js';
import { rng } from './engine.js';

const UP = [Math.PI / 2, 0, 0];
const slab = (w, h, d, r = 0.08, bev = 0.04) => { const g = new THREE.ExtrudeGeometry(rrect(w - bev * 2, h - bev * 2, r), { depth: d - bev * 2, bevelEnabled: true, bevelSize: bev, bevelThickness: bev, bevelSegments: 3, curveSegments: 4 }); g.translate(0, 0, -d / 2 + bev); return g; };
// amassa de leve uma forma para ela parecer feita à mão
const lumpy = (g, k, f = 7) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = 1 + k * (Math.sin(x * f * 2 + 1) + Math.sin(y * f * 2.3) + Math.sin(z * f * 1.9 + 2)); P.setXYZ(i, x * q, y * q, z * q); } g.computeVertexNormals(); return g; };
const peanut = (b, x, y, z, a = 0, s = 1, c = '#f2d196') => { b.add(geo.ball(0.075 * s, 9), c, { r: 0.35, scale: [1.45, 0.95, 0.75], rot: [0, 0, a], at: [x, y, z] }); };

export function regional(cup) {
  return {
    acai(b, lo) { // cuia de açaí com banana, granola e castanha
      b.add(geo.lathe([[0, -0.24], [0.2, -0.23], [0.34, -0.12], [0.43, 0.06], [0.45, 0.12], [0.4, 0.13], [0.38, 0.05]], 28), (x, y, z) => (z > 0.08 ? '#c98a4b' : '#7a4320'), { r: 0.35, rot: UP });
      b.add(lumpy(geo.ball(0.39, 22), 0.012), '#4b1154', { r: 0.14, scale: [1, 1, 0.42], at: [0, 0, 0.08] });
      for (const [x, y, a] of [[-0.19, 0.1, 0.3], [-0.06, 0.2, -0.2], [0.1, 0.19, 0.2]]) { b.add(geo.cyl(0.1, 0.1, 0.05, 16), '#ffe9a6', { r: 0.4, at: [x, y, 0.235], rot: [Math.PI / 2 + 0.25, a, 0] }); b.add(geo.cyl(0.04, 0.04, 0.056, 8), '#e0b65c', { r: 0.5, at: [x, y, 0.236], rot: [Math.PI / 2 + 0.25, a, 0] }); }
      const r = rng(6); for (let k = 0; k < (lo ? 12 : 22); k++) { const a = -0.3 - r() * 2.5, s = 0.06 + r() * 0.2; b.add(new THREE.DodecahedronGeometry(0.028 + r() * 0.02), ['#e0a552', '#f4d28d', '#b97832'][(r() * 3) | 0], { r: 0.7, at: [Math.cos(a) * s, Math.sin(a) * s, 0.24 - s * 0.12] }); }
    },
    cupuacu(b) { // bombom partido, com o creme de cupuaçu à mostra
      b.add(new THREE.SphereGeometry(0.37, 26, 14, 0, 6.2832, 0, 1.58), '#4f2410', { r: 0.12, rot: [-Math.PI / 2, 0, 0], at: [0, 0, 0.1] });
      b.add(geo.torus(0.335, 0.045, 9, 30), '#6b3216', { r: 0.12, at: [0, 0, 0.1] });
      b.add(lumpy(geo.ball(0.31, 20), 0.014), '#fff3cf', { r: 0.22, scale: [1, 1, 0.55], at: [0, 0, 0.1] });
      b.add(geo.cap(0.028, 0.5, 7), '#4f2410', { r: 0.12, at: [0.02, 0.07, 0.262], rot: [0, 0, 1.05] }); b.add(geo.cap(0.028, 0.42, 7), '#4f2410', { r: 0.12, at: [-0.02, -0.1, 0.25], rot: [0, 0, 1.05] });
    },
    castanha(b) { // bombom com castanha-do-pará
      cup(b, '#2fae57', '#1c7d3c');
      b.add(geo.lathe([[0, -0.16], [0.28, -0.16], [0.33, -0.08], [0.31, 0.1], [0.22, 0.21], [0, 0.23]], 26), '#5a2a12', { r: 0.13, rot: UP, at: [0, 0, 0.08] });
      const g = geo.ball(0.19, 18), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, P.getY(i) * 0.5 + x * x * 1.6 - 0.03); P.setX(i, x * 1.35); } g.computeVertexNormals();
      b.add(g, (x, y) => (y > 0.06 ? '#c98f55' : '#fbeccb'), { r: 0.3, at: [0, -0.01, 0.36], rot: [0, 0, 0.5] });
    },
    pedemoleque(b, lo) { // caramelo escuro cheio de amendoim
      b.add(lumpy(slab(0.74, 0.66, 0.24, 0.07), 0.01), '#a8480f', { r: 0.08, glass: 0.55, rot: [0, 0, 0.1] });
      const r = rng(21); for (let k = 0; k < (lo ? 11 : 16); k++) { const x = -0.26 + (k % 4) * 0.175 + r() * 0.05, y = -0.22 + ((k / 4) | 0) * 0.15 + r() * 0.04; peanut(b, x, y, 0.12 + r() * 0.03, r() * 3, 0.95, r() < 0.3 ? '#d99a4e' : '#f2d196'); }
    },
    dadinho(b) { // doce de amendoim em cubo, com o papel aberto
      b.add(slab(0.5, 0.5, 0.48, 0.03, 0.03), '#dba45c', { r: 0.7, sugar: 0.35, at: [0, 0, 0.1] });
      for (const a of [0, 1.571, 3.1416, 4.712]) { const s = new THREE.Shape(); s.moveTo(-0.25, 0); s.lineTo(0.25, 0); s.lineTo(0.3, 0.17); s.lineTo(0.15, 0.13); s.lineTo(0, 0.2); s.lineTo(-0.15, 0.13); s.lineTo(-0.3, 0.17); s.lineTo(-0.25, 0); const g = new THREE.ShapeGeometry(s); g.rotateX(0.55); g.translate(0, 0.25, -0.12); g.rotateZ(a); b.add(g, (x, y) => (Math.hypot(x, y) > 0.36 ? '#ffd23c' : '#e8322e'), { r: 0.25 }); }
      peanut(b, -0.06, 0.05, 0.36, 0.5); peanut(b, 0.1, -0.06, 0.36, 2);
    },
    camafeu(b) { // fondant branco com meia noz em cima
      cup(b, '#ffd257', '#d99a1c');
      b.add(geo.ball(0.32, 24), '#fffaf0', { r: 0.12, scale: [1.02, 0.9, 0.8], at: [0, 0, 0.06] });
      const w = '#b97436', d = '#8f5322'; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) b.add(geo.ball(0.072, 9), k % 2 ? w : d, { r: 0.55, scale: [1.15, 0.8, 0.8], at: [s * (0.075 + (k % 2) * 0.025), -0.13 + k * 0.085, 0.325], rot: [0, 0, s * 0.5] });
      b.add(geo.cap(0.018, 0.3, 6), d, { r: 0.6, at: [0, 0, 0.35] });
    },
    cocada(b, lo) { // montinho de coco, com a base queimada
      b.add(lumpy(geo.ball(0.35, 20), 0.03), (x, y, z) => (z < -0.08 ? '#d99a4e' : '#fff8e8'), { r: 0.6, sugar: 0.3, scale: [1.08, 1.02, 0.72] });
      const r = rng(31); for (let k = 0; k < (lo ? 40 : 66); k++) { const a = k * 2.4, q = Math.sqrt((k + 0.5) / 66), x = Math.cos(a) * q * 0.36, y = Math.sin(a) * q * 0.34; b.add(geo.box(0.15 + r() * 0.08, 0.03, 0.02), ['#ffffff', '#fff1d2', '#ffffff', '#ecc27f'][(r() * 4) | 0], { r: 0.5, at: [x, y, 0.25 * Math.sqrt(1 - q * q * 0.9) + 0.01], rot: [r() - 0.5, r() - 0.5, r() * 6.3] }); }
    },
    rapadura(b) { // tijolinho com a ponta quebrada
      b.add(lumpy(slab(0.76, 0.52, 0.34, 0.05, 0.05), 0.008, 9), (x, y, z) => (z > 0.1 ? '#a3632a' : '#84491a'), { r: 0.45, sugar: 0.22 });
      b.add(slab(0.5, 0.05, 0.03, 0.02, 0.012), '#7a3f14', { r: 0.5, at: [0, 0.0, 0.165] }); b.add(new THREE.DodecahedronGeometry(0.11), '#b8743a', { r: 0.5, sugar: 0.3, at: [0.33, -0.27, 0.06] }); b.add(new THREE.DodecahedronGeometry(0.06), '#b8743a', { r: 0.5, at: [0.17, -0.34, 0.02] });
    },
    docedeleite(b) { // barrinhas em quadrado com açúcar
      b.add(slab(0.68, 0.68, 0.28, 0.07, 0.06), '#c9772c', { r: 0.28, sugar: 0.3, rot: [0, 0, 0.12] });
      for (let k = -1; k <= 1; k++) b.add(geo.cap(0.03, 0.46, 7), '#e39a4d', { r: 0.25, at: [k * 0.16, 0, 0.14], rot: [0, 0, 0.12] });
    },
    cuca(b, lo) { // fatia alta com farofa e banana
      b.add(slab(0.72, 0.64, 0.24, 0.07, 0.04), '#f2cf86', { r: 0.8, at: [0, 0, -0.06] }); b.add(slab(0.7, 0.62, 0.08, 0.07, 0.03), '#9b3550', { r: 0.25, at: [0, 0, 0.08] });
      const r = rng(17); for (let k = 0; k < (lo ? 26 : 42); k++) { const x = (r() - 0.5) * 0.66, y = (r() - 0.5) * 0.58; b.add(new THREE.DodecahedronGeometry(0.04 + r() * 0.035), ['#e8bd6b', '#f7dd9f', '#d6a04c'][(r() * 3) | 0], { r: 0.85, at: [x, y, 0.14 + r() * 0.03] }); }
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
      cup(b, '#ffffff', '#dfe6ea'); const drop = (x, y, z, s, a) => b.add(geo.lathe([[0, -0.17], [0.1, -0.15], [0.16, -0.06], [0.155, 0.04], [0.09, 0.15], [0.03, 0.24], [0, 0.27]], 20), '#ffae00', { r: 0.06, glass: 0.45, scale: s, at: [x, y, z], rot: [0.35, 0, a] });
      drop(-0.15, -0.05, 0.1, 1, 0.35); drop(0.15, -0.05, 0.1, 1, -0.35); drop(0, 0.12, 0.14, 1, 0); drop(0, -0.12, 0.25, 0.95, 0.1);
    },
    queijadinha(b) { // tortinha dourada na forminha de massa
      const n = 14, g = geo.lathe([[0.26, -0.2], [0.4, 0.06], [0.42, 0.1], [0.36, 0.09]], n * 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), f = 1 + 0.05 * Math.cos(a * n); P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } g.computeVertexNormals();
      b.add(g, '#c9853a', { r: 0.7, rot: UP }); b.add(geo.ball(0.37, 22), (x, y, z) => (z > 0.17 && Math.hypot(x, y) < 0.17 ? '#e08a1e' : '#ffcd3a'), { r: 0.35, sugar: 0.25, scale: [1, 1, 0.48], at: [0, 0, 0.06] });
      const r = rng(12); for (let k = 0; k < 14; k++) { const a = r() * 6.3, q = r() * 0.27; b.add(geo.box(0.1, 0.02, 0.014), '#fff3cf', { at: [Math.cos(a) * q, Math.sin(a) * q, 0.24 - q * 0.22], rot: [0, 0, r() * 3] }); }
    },
    buriti(b, lo) { // o fruto de escamas do buriti
      b.add(geo.ball(0.3, 20), '#8f2f0c', { r: 0.3, scale: [1, 1.18, 0.95] });
      const rows = lo ? 6 : 8; for (let j = 0; j < rows; j++) { const v = -1.15 + (j / (rows - 1)) * 2.3, n = 11; for (let k = 0; k < n; k++) { const a = ((k + (j % 2) / 2) / n) * 3.5 - 0.18, c = Math.cos(v), x = Math.cos(a) * c, z = Math.sin(a) * c, y = Math.sin(v); if (z < -0.1) continue; b.add(geo.ball(0.064, 6), j % 2 ? '#e8591a' : '#d1480f', { r: 0.15, scale: [0.95, 1.1, 0.6], at: [x * 0.305, y * 0.36, z * 0.29], rot: [-v, 0, 0] }); } }
      b.add(geo.cyl(0.05, 0.08, 0.1, 8), '#7a5a2a', { at: [0, 0.39, 0] });
    },
    caju(b) { // caju com a castanha
      b.add(geo.lathe([[0, -0.25], [0.15, -0.24], [0.25, -0.12], [0.27, 0.02], [0.21, 0.2], [0.13, 0.3], [0, 0.32]], 26), (x, y) => (y > 0.1 ? '#ffc02e' : y > -0.05 ? '#ff8a1f' : '#ff5a1f'), { r: 0.1, glass: 0.2, at: [0, 0.06, 0], scale: [1.1, 1, 1] });
      const g = geo.torus(0.1, 0.07, 9, 14, 3.3); b.add(g, '#7f7a55', { r: 0.35, at: [0.02, -0.25, 0.02], rot: [0, 0, 2.6], scale: [1, 1.05, 1] }); for (const s of [-1, 1]) b.add(geo.ball(0.068, 8), '#7f7a55', { r: 0.35, at: [0.02 + s * 0.095, -0.25 + s * -0.045, 0.02] });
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
