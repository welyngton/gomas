// Gerador procedural das 999 fases. A mesma fase sai igual em qualquer aparelho.
import { rng, buildLanes } from './engine.js';
import { STATES, stateOf, posOf, cityOf, isCapital } from './states.js';
import { TUNING } from './tuning.js';

export const TOTAL = 999;

// Grupos de doces parecidos: cada fase usa no máximo um de cada grupo, para ninguém confundir as peças.
// Em cada grupo, os doces do estado têm preferência sobre os comuns.
const GROUPS = [
  ['brigadeiro', 'cajuzinho', 'pacoca', 'pedemoleque', 'rapadura', 'docedeleite', 'dadinho', 'cuca', 'castanha'],
  ['beijinho', 'camafeu', 'cocada', 'amorperfeito', 'alfenim'],
  ['banana', 'quindim', 'chuvisco', 'queijadinha'],
  ['baiana', 'abobora', 'buriti', 'caju'],
  ['casadinho', 'bicho', 'cupuacu'],
  ['goma'],
  ['maca', 'romeu', 'bolorolo'],
  ['uva', 'acai', 'sagu'],
];
const COMMON = ['brigadeiro', 'pacoca', 'beijinho', 'banana', 'baiana', 'casadinho', 'goma', 'maca', 'uva'];

function chooseSweets(r, n, types) {
  const local = STATES[stateOf(n)].doces, mix = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const own = [], rest = [];
  for (const g of GROUPS) { const l = g.filter((k) => local.includes(k)); if (l.length) own.push(pick(r, l)); else rest.push(pick(r, g.filter((k) => COMMON.includes(k)))); }
  const first = mix(own).slice(0, types - 1); return { sweets: [...first, ...mix(rest)].slice(0, types), own: first.length };
}

// Quando cada novidade estreia
export const INTRO = {
  jelly: 6, U: 10, crate: 14, L: 18, R: 20, lock: 25, SIDES: 30, coco: 36, SKYGROUND: 44, ant: 52, TURN: 62, ZIPPER: 75, PINWHEEL: 95,
};
const INTRO_AT = Object.fromEntries(Object.entries(INTRO).map(([k, v]) => [v, k]));

const pick = (r, a) => a[(r() * a.length) | 0];
const ri = (r, a, b) => a + ((r() * (b - a + 1)) | 0);

// Ritmo em dente de serra: alivia depois de cada fase difícil. 0 fácil, 1 normal, 2 difícil, 3 super difícil
export function tier(n) {
  if (isCapital(n)) return 3;
  if (n === TOTAL) return 3;
  if (n <= 12) return 0;
  if (cityOf(n)) return 2;
  if (INTRO_AT[n]) return 0;
  const p = posOf(n);
  if (p === 1) return 0;
  return [1, 1, 2, 0, 1, 2, 0, 1, 3, 0][p % 10];
}

function shapeMask(r, W, H, n) {
  const m = new Uint8Array(W * H).fill(1);
  const off = (rr, c) => { for (const [a, b] of [[rr, c], [rr, W - 1 - c], [H - 1 - rr, c], [H - 1 - rr, W - 1 - c]]) m[a * W + b] = 0; };
  if (n < 8) return m;
  const cx = (W - 1) / 2, cy = (H - 1) / 2;
  const kind = pick(r, ['cheio', 'cheio', 'cantos', 'cantos2', 'losango', 'furo', 'furos', 'ampulheta', 'cruz', 'dentes', 'cintura', 'janela']);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = Math.abs(x - cx), dy = Math.abs(y - cy), ex = Math.min(x, W - 1 - x), ey = Math.min(y, H - 1 - y);
    let cut = false;
    if (kind === 'cantos') cut = ex + ey < 1;
    if (kind === 'cantos2') cut = ex + ey < 2;
    if (kind === 'losango') cut = ex + ey < 3;
    if (kind === 'furo') cut = dx <= 0.5 && dy <= 0.5;
    if (kind === 'ampulheta') cut = ex === 0 && dy <= 1;
    if (kind === 'cruz') cut = ex < 2 && ey < 2;
    if (kind === 'dentes') cut = ey === 0 && ex % 2 === 1 && ex < cx;
    if (kind === 'cintura') cut = ex < 2 && dy <= 0.5;
    if (cut) m[y * W + x] = 0;
  }
  if (kind === 'furos') off(2, 2);
  if (kind === 'janela') { off(2, 2); off(Math.round(cy), 2); }
  return m;
}

// Padrões simétricos para calda, caixas, embrulhos
function pattern(r, W, H, mask, count, ok = () => true) {
  const cx = (W - 1) / 2, cy = (H - 1) / 2, kind = pick(r, ['centro', 'bordas', 'faixas', 'xadrez', 'colunas', 'anel', 'sorte', 'xis']);
  const noise = new Map();
  const cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x; if (!mask[i] || !ok(i, x, y)) continue;
    const dx = Math.abs(x - cx), dy = Math.abs(y - cy), key = dx * 50 + dy;
    if (!noise.has(key)) noise.set(key, r());
    const z = noise.get(key);
    const v = { centro: dx * dx + dy * dy, bordas: -Math.max(dx / cx, dy / cy) * 10, faixas: (Math.round(dy) % 2) * 9 + dx, xadrez: ((x + y) % 2) * 20 + dx + dy, colunas: (Math.round(dx) % 2) * 9 + dy, anel: Math.abs(Math.hypot(dx, dy) - cx * 0.65) * 6, sorte: z * 30, xis: Math.abs(dx - dy) * 6 }[kind];
    cells.push([v + z * 1.5, i]);
  }
  cells.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return cells.slice(0, count).map((c) => c[1]);
}

function chooseFlow(r, n, t) {
  const intro = INTRO_AT[n];
  if (['U', 'L', 'R', 'SIDES', 'SKYGROUND', 'ZIPPER', 'PINWHEEL'].includes(intro)) return [intro];
  if (intro === 'TURN') return ['D', 'U'];
  if (intro) return ['D'];
  const bag = ['D', 'D', 'D', 'D', 'D'];
  for (const k of ['U', 'L', 'R', 'SIDES', 'SKYGROUND', 'ZIPPER', 'PINWHEEL']) if (n > INTRO[k]) bag.push(k);
  if (n > INTRO.U) bag.push('U');
  if (n > INTRO.SIDES) bag.push('SIDES');
  if (n > INTRO.TURN) bag.push('TURN', 'TURN');
  const f = pick(r, bag);
  if (f !== 'TURN') return [f];
  return pick(r, [['D', 'U'], ['L', 'R'], ['D', 'R', 'U', 'L'], ['D', 'L', 'U', 'R'], ['SIDES', 'SKYGROUND']]);
}

// v = variante escolhida pela calibragem quando a primeira tentativa sai fácil ou difícil demais
export function rawLevel(n, v = 0) {
  const r = rng(n * 7919 + v * 104729 + 17);
  const t = tier(n), intro = INTRO_AT[n], prog = Math.min(1, n / 400);
  const capital = isCapital(n);
  let W = n <= 3 ? 7 : ri(r, 7, 9), H = n <= 3 ? 7 : ri(r, 7, 9);
  const flow = chooseFlow(r, n, t);
  if (flow.includes('SKYGROUND') || flow.includes('PINWHEEL')) H = 8;
  if (capital && !flow.includes('SIDES') && !flow.includes('PINWHEEL')) W = 9;
  if (flow.includes('SIDES') || flow.includes('PINWHEEL')) W = 8;
  const N = W * H;
  let mask = shapeMask(r, W, H, n);
  const types = n <= 2 ? 4 : n <= 30 ? 5 : n < 120 ? (r() < 0.2 ? 6 : 5) : (r() < 0.3 + prog * 0.15 ? 6 : 5);

  // doces da fase
  const { sweets, own } = n <= 3 ? { sweets: ['acai', 'beijinho', 'banana', 'cupuacu', 'goma'].slice(0, types), own: 1 } : chooseSweets(r, n, types);

  const L = { n, W, H, mask, flow, flowEvery: flow.length > 1 ? (flow.length > 2 ? 2 : 3) : 0, types, sweets, tier: t, capital, goals: [] };
  const open = mask.reduce((a, b) => a + b, 0);
  const jelly = new Uint8Array(N), crate = new Uint8Array(N), lock = new Uint8Array(N), ant = new Uint8Array(N);

  // objetivo principal
  let main;
  if (['jelly', 'crate', 'coco', 'ant'].includes(intro)) main = intro;
  else {
    const bag = ['sweet', 'sweet', 'sweet'];
    if (n > INTRO.jelly) bag.push('jelly', 'jelly');
    if (n > INTRO.crate) bag.push('crate', 'crate');
    if (n > INTRO.coco && flow.length === 1) bag.push('coco', 'coco');
    if (n > INTRO.ant) bag.push('ant');
    if (n > 3) bag.push('score');
    main = n <= 3 ? 'sweet' : n === 4 ? 'score' : pick(r, bag);
  }
  if (main === 'coco' && flow.length > 1) main = 'sweet';

  const free = (i) => !crate[i] && !lock[i] && !ant[i];
  const hard = 0.5 + prog * 0.5 + t * 0.12;
  const placeCrates = (c, max) => { for (const i of pattern(r, W, H, mask, c, free)) crate[i] = ri(r, 1, max); };
  const crateMax = n < 60 ? 1 : n < 200 ? 2 : 3;

  if (main === 'jelly') {
    const c = Math.round(open * (0.3 + 0.35 * hard * r() + 0.1));
    for (const i of pattern(r, W, H, mask, c)) jelly[i] = n > 40 && r() < 0.25 + prog * 0.3 ? 2 : 1;
  }
  if (main === 'crate') placeCrates(Math.round(open * (0.14 + 0.14 * hard)), crateMax);
  if (main === 'ant') for (const i of pattern(r, W, H, mask, ri(r, 4, 6 + Math.round(6 * prog)))) ant[i] = 1;

  // no máximo um ou dois obstáculos extras, para a fase não virar bagunça
  if (!intro) {
    const ex = [];
    if (n > INTRO.crate && main !== 'crate' && main !== 'ant') ex.push('crate');
    if (n > INTRO.lock) ex.push('lock');
    if (n > INTRO.ant + 20 && main !== 'ant' && main !== 'crate') ex.push('ant');
    const k = t === 0 ? (r() < 0.4 ? 1 : 0) : t >= 2 ? Math.min(2, ex.length) : 1;
    for (let q = 0; q < k && ex.length; q++) {
      const e = ex.splice((r() * ex.length) | 0, 1)[0];
      if (e === 'crate') placeCrates(Math.round(open * (0.06 + 0.07 * hard * r())), Math.min(2, crateMax));
      if (e === 'lock') for (const i of pattern(r, W, H, mask, Math.round(open * (0.06 + 0.1 * hard * r())), free)) lock[i] = 1;
      if (e === 'ant') for (const i of pattern(r, W, H, mask, ri(r, 2, 4), free)) ant[i] = 1;
    }
  }
  if (intro === 'lock') for (const i of pattern(r, W, H, mask, 8, free)) lock[i] = 1;

  const sweetN = (k) => Math.round((16 + 12 * hard + 12 * r()) / (types > 5 ? 1.15 : 1) / (k > 1 ? 1.3 : 1));
  if (main === 'sweet') {
    const k = n < 3 ? n : capital ? 3 : ri(r, 1, n < 30 ? 2 : 3);
    const ts = [...Array(types).keys()];
    for (let q = 0; q < k; q++) { const x = ts.splice(n <= 2 || (q === 0 && r() < 0.7) ? (n <= 2 ? 0 : (r() * own) | 0) : (r() * ts.length) | 0, 1)[0]; L.goals.push({ k: 'sweet', t: x, n: n <= 2 ? 12 : sweetN(k) }); }
  }
  if (main === 'jelly') L.goals.push({ k: 'jelly', n: jelly.filter(Boolean).length });
  if (main === 'crate') L.goals.push({ k: 'crate', n: crate.filter(Boolean).length });
  if (main === 'ant') L.goals.push({ k: 'ant', n: ant.filter(Boolean).length });
  if (main === 'coco') { L.goals.push({ k: 'coco', n: intro ? 2 : ri(r, 2, 3 + Math.round(prog * 2)) }); L.cocoAtOnce = 2; }
  if (main === 'score') L.goals.push({ k: 'score', n: n === 4 ? 3000 : Math.round((5000 + 7000 * hard * r()) / 500) * 500 });
  // segundo objetivo de vez em quando
  if (capital && main === 'score') L.goals.push({ k: 'sweet', t: 0, n: sweetN(2) });
  if (n > 30 && !intro && main !== 'sweet' && main !== 'score' && (capital || r() < 0.3 + 0.1 * t)) L.goals.push({ k: 'sweet', t: (r() * types) | 0, n: Math.round(sweetN(2) * 0.8) });

  Object.assign(L, { jelly, crate, lock, ant, intro, moves: 999 });
  return L;
}

export function getLevel(n) {
  const [v, moves, s2, s3] = TUNING[n - 1];
  const L = rawLevel(n, v);
  L.moves = moves; L.stars = [0, s2 * 100, s3 * 100];
  return L;
}

export function flowSides(mode) { // de que lados os doces chegam
  return { D: 'de cima', U: 'do chão', L: 'da direita', R: 'da esquerda', SIDES: 'dos dois lados', SKYGROUND: 'do céu e do chão', ZIPPER: 'de cima e de baixo, coluna sim, coluna não', PINWHEEL: 'girando como cata-vento' }[mode];
}
export { buildLanes };
