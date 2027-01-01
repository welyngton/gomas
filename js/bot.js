// Jogador automático usado só para calibrar e testar as fases.
import { Game, S, rng } from './engine.js';

export function botMove(g, r) {
  const moves = g.findMoves();
  let best = null, bs = -1;
  const val = (s) => [0, 5, 5, 7, 14, 4][s];
  for (const [a, b] of moves) {
    let v = r() * 3;
    if (g.isCombo(a, b)) v += 8 + val(g.p[a].s) + val(g.p[b].s);
    else {
      [g.p[a], g.p[b]] = [g.p[b], g.p[a]];
      for (const i of [a, b]) {
        const m = g.localMatch(i); if (!m) continue;
        const t = g.typeAt(i); v += m + (m >= 4 ? 3 : 0) + (m >= 5 ? 4 : 0);
        if (g.p[i].s) v += val(g.p[i].s) * 0.6;
        for (const q of g.goals) {
          if (q.left <= 0) continue;
          if (q.k === 'sweet' && q.t === t) v += 4;
          if (q.k === 'jelly' && g.jelly[i]) v += 3;
        }
        for (const j of g.nb[i]) { if (g.crate[j]) v += g.goal('crate') ? 4 : 1; if (g.ant[j]) v += 4; if (g.lock[j]) v += 1; }
      }
      [g.p[a], g.p[b]] = [g.p[b], g.p[a]];
      if (g.goal('coco')) for (const l of g.lanes) { const k = l.cells.findIndex((i) => g.p[i] && g.p[i].coco); if (k > 0 && (l.cells.indexOf(a) >= 0 && l.cells.indexOf(a) < k || l.cells.indexOf(b) >= 0 && l.cells.indexOf(b) < k)) v += 4; }
    }
    if (v > bs) { bs = v; best = [a, b]; }
  }
  return best;
}

export function play(level, seed, cap = 70) {
  const g = new Game(level, seed), r = rng(seed ^ 0x5bd1e995);
  while (!g.won() && g.movesMade < cap) { const m = botMove(g, r); if (!m) break; g.swap(m[0], m[1]); }
  return { won: g.won(), moves: g.movesMade, score: g.score, game: g };
}
