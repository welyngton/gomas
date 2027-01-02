import assert from 'node:assert/strict';
import { Game, S, buildLanes, rng } from '../js/engine.js';
import { getLevel, tier, TOTAL } from '../js/levels.js';
import { botMove, play } from '../js/bot.js';
import { STATES, PER_STATE, CITY_POS } from '../js/states.js';
import { lugarOf } from '../js/lugares.js';

const t0 = Date.now();
const check = (g, tag) => {
  const ids = new Set();
  for (let i = 0; i < g.N; i++) {
    if (!g.open(i)) { assert(!g.p[i], tag + ' peça dentro de obstáculo'); continue; }
    assert(g.p[i], `${tag} casa vazia ${i}`); assert(!ids.has(g.p[i].id), tag + ' peça repetida'); ids.add(g.p[i].id);
  }
  if (!g.won()) { assert.equal(g.findGroups().length, 0, tag + ' sobrou combinação'); assert(g.findMoves(1).length, tag + ' sem jogada'); }
};

// 1. tabuleiros montados à mão: base sem combinações e um tipo extra (5) nas casas pedidas
const make = (xs) => {
  const g = new Game({ W: 6, H: 6, mask: new Uint8Array(36).fill(1), flow: ['D'], types: 6, moves: 50, goals: [{ k: 'score', n: 1e9 }] }, 5);
  for (let i = 0; i < 36; i++) g.p[i] = g.piece(((i % 6) + 2 * ((i / 6) | 0)) % 5);
  for (const i of xs) g.p[i].t = 5;
  assert.equal(g.findGroups().length, 0);
  return g;
};
const first = (ev) => ev.find((e) => e.type === 'clear');
const made = (xs, a, b) => first(make(xs).swap(a, b)).created.map((c) => c.s);
assert.equal(make([]).swap(0, 1), null, 'troca sem combinação não vale');
assert.deepEqual(made([6, 7, 14], 14, 8), [], 'três em linha só limpa');
assert.deepEqual(made([6, 7, 9, 14], 14, 8), [S.COL], 'quatro em linha');
assert.deepEqual(made([1, 7, 19, 14], 14, 13), [S.ROW], 'quatro em coluna');
assert.deepEqual(made([6, 7, 9, 10, 14], 14, 8), [S.COLOR], 'cinco em linha');
assert.deepEqual(made([6, 7, 9, 14, 20], 9, 8), [S.BOMB], 'L');
assert.equal(make([0, 7, 12, 13]).swap(0, 6), null, 'quadrado não conta como combinação');
const combo = (s1, s2) => { const g = make([]); g.p[14].s = s1; g.p[15].s = s2; if (s1 === S.COLOR) g.p[14].t = -1; if (s2 === S.COLOR) g.p[15].t = -1; return first(g.swap(14, 15)); };
assert.equal(combo(S.COLOR, S.COLOR).cells.length, 36, 'dois brigadeirões limpam tudo');
assert.equal(combo(S.ROW, S.COL).cells.length, 11, 'linha + coluna');
assert.equal(combo(S.ROW, S.BOMB).cells.length, 27, 'três linhas e três colunas');
assert(combo(S.BOMB, S.BOMB).cells.length >= 25, 'explosão 5×5');
assert(combo(S.COLOR, S.NONE).cells.length >= 6, 'brigadeirão limpa uma cor');

// lugares: um nome por parada, sem repetir dentro do estado, e as cidades de states.js nos seus postos
for (let i = 0; i < STATES.length; i++) {
  const nomes = Array.from({ length: PER_STATE }, (_, k) => lugarOf(i * PER_STATE + k + 1)), uf = STATES[i].uf;
  assert(nomes.every((x) => x && x === x.trim() && x.length <= 25), uf + ' lugar vazio ou longo'); assert.equal(new Set(nomes).size, PER_STATE, uf + ' lugar repetido');
  assert.equal(nomes[0], STATES[i].inicio); CITY_POS.forEach((q, k) => assert.equal(nomes[q - 1], STATES[i].cidades[k]));
}
assert.equal(lugarOf(1), 'Oiapoque'); assert.equal(lugarOf(TOTAL), 'Chuí');

// 2. as 999 fases: estrutura, igualdade entre execuções e partidas completas
const modes = {}, goals = {}, wins = [[0, 0], [0, 0], [0, 0], [0, 0]];
for (let n = 1; n <= TOTAL; n++) {
  const L = getLevel(n), tag = 'fase ' + n;
  assert.deepEqual(getLevel(n), L);
  assert(L.goals.length && L.goals.every((q) => q.n > 0), tag + ' objetivo vazio');
  assert(L.moves >= 12 && L.moves <= 45, tag); assert(L.stars[2] > L.stars[1]);
  for (const f of L.flow) {
    modes[f] = (modes[f] || 0) + 1;
    const cs = buildLanes(L.W, L.H, L.mask, f).flatMap((l) => l.cells).sort((a, b) => a - b);
    assert.deepEqual(cs, [...L.mask.keys()].filter((i) => L.mask[i]), tag + ' faixas não cobrem o tabuleiro');
  }
  L.goals.forEach((q) => { goals[q.k] = (goals[q.k] || 0) + 1; });
  const g = new Game(L, n), r = rng(n); check(g, tag);
  for (let k = 0; k < L.moves && !g.won(); k++) { const m = botMove(g, r); assert(g.swap(...m)); check(g, `${tag} lance ${k}`); if (k === 3) { const c = g.p.findIndex((p) => p && !p.coco); g.spoon(c); check(g, tag + ' colher'); } }
  if (g.won()) { g.movesLeft = 5; g.party(); }
  const T = wins[tier(n)];
  for (let s = 0; s < 6; s++) { T[1]++; if (play(L, 900000 + n * 10 + s, L.moves).won) T[0]++; }
}
assert.equal(STATES.length * 37, TOTAL);
console.log('direções', modes); console.log('objetivos', goals);
console.log('vitórias do robô: fácil, normal, difícil, super', wins.map(([a, b]) => Math.round(a / b * 100) + '%').join(' '));
console.log('tudo certo em', Date.now() - t0, 'ms');
