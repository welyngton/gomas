// Calibra as 999 fases: um robô joga cada fase várias vezes e os lances saem da distribuição.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writeFileSync, existsSync } from 'node:fs';
import os from 'node:os';
const out = new URL('../js/tuning.js', import.meta.url);
if (isMainThread) {
  if (!existsSync(out)) writeFileSync(out, 'export const TUNING = [];\n');
  const res = new Array(999), K = os.cpus().length; let done = 0;
  for (let w = 0; w < K; w++) {
    const wk = new Worker(new URL(import.meta.url), { workerData: { w, K } });
    wk.on('message', (m) => { res[m.n - 1] = m.row; if (++done === 999) {
      writeFileSync(out, '// Gerado por tools/tune.mjs: [variante, lances, 2 estrelas ÷100, 3 estrelas ÷100] por fase.\nexport const TUNING = ' + JSON.stringify(res) + ';\n');
      const mv = res.map((r) => r[1]); console.log('lances min/méd/máx', Math.min(...mv), mv.reduce((a, b) => a + b) / 999, Math.max(...mv), 'variantes máx', Math.max(...res.map((r) => r[0])));
    } });
  }
} else {
  const { rawLevel, tier } = await import('../js/levels.js');
  const { play } = await import('../js/bot.js');
  const G = 24;
  for (let n = 1 + workerData.w; n <= 999; n += workerData.K) {
    let best = null;
    for (let v = 0; v < 40; v++) {
      const L = rawLevel(n, v), rs = [];
      for (let s = 0; s < G; s++) { rs.push(play(L, n * 100 + s)); if (s === 5 && rs.filter((x) => !x.won).length > 3) break; }
      const ok = rs.filter((x) => x.won).length;
      rs.sort((a, b) => (a.won ? a.moves : 999) - (b.won ? b.moves : 999));
      const q = [0.92, 0.75, 0.55, 0.4][tier(n)];
      const m = rs[Math.min(rs.length - 1, Math.floor(q * rs.length))];
      const need = m.won ? m.moves : 999, lo = n <= 5 ? 5 : 11, hi = 38;
      const miss = need < lo ? lo - need : need > hi ? need - hi : 0;
      if (ok >= G * 0.8 && (!best || miss < best.miss)) best = { miss, v, need, rs };
      if (best && best.miss === 0) break;
    }
    if (!best) throw new Error('sem variante boa na fase ' + n);
    const moves = Math.max(n <= 5 ? 12 : 14, best.need + [3, 1, 0, 0][tier(n)]);
    // estrelas: pontos de uma partida mediana mais o bônus dos lances que sobram
    const sc = best.rs.filter((x) => x.won).map((x) => x.score + Math.max(0, moves - x.moves) * 700).sort((a, b) => a - b);
    const at = (p) => Math.round(sc[Math.floor(p * (sc.length - 1))] / 500) * 5;
    parentPort.postMessage({ n, row: [best.v, moves, at(0.35), Math.max(at(0.35) + 10, at(0.75))] });
  }
}
