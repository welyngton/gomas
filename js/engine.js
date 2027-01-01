// Regras do jogo, sem nada de tela. Roda igual no navegador e no Node (testes e calibragem das fases).

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tipos de peça especial
export const S = { NONE: 0, ROW: 1, COL: 2, BOMB: 3, COLOR: 4, BIRD: 5 };
export const DIRS = { D: [0, 1], U: [0, -1], L: [-1, 0], R: [1, 0] };

// Uma "faixa" é uma lista de casas da saída (índice 0) até a entrada.
// Toda a queda do jogo acontece por faixas, então os doces podem vir de qualquer lado.
export function buildLanes(W, H, mask, mode) {
  const lanes = [];
  const add = (cells, dir) => {
    const c = cells.filter((i) => mask[i]);
    if (c.length) lanes.push({ cells: c, dir });
  };
  const col = (c, r0, r1) => { const o = []; for (let r = r0; r < r1; r++) o.push(r * W + c); return o; };
  const row = (r, c0, c1) => { const o = []; for (let c = c0; c < c1; c++) o.push(r * W + c); return o; };
  const hw = W >> 1, hh = H >> 1;
  switch (mode) {
    case 'U': for (let c = 0; c < W; c++) add(col(c, 0, H), 'U'); break;
    case 'L': for (let r = 0; r < H; r++) add(row(r, 0, W), 'L'); break;
    case 'R': for (let r = 0; r < H; r++) add(row(r, 0, W).reverse(), 'R'); break;
    case 'SIDES': // dos dois lados para o meio
      for (let r = 0; r < H; r++) { add(row(r, 0, hw).reverse(), 'R'); add(row(r, hw, W), 'L'); }
      break;
    case 'SKYGROUND': // do céu e do chão para o meio
      for (let c = 0; c < W; c++) { add(col(c, 0, hh).reverse(), 'D'); add(col(c, hh, H), 'U'); }
      break;
    case 'ZIPPER': // colunas alternadas: uma cai, outra sobe
      for (let c = 0; c < W; c++) c % 2 ? add(col(c, 0, H), 'U') : add(col(c, 0, H).reverse(), 'D');
      break;
    case 'PINWHEEL': // quatro cantos girando como cata-vento
      for (let r = 0; r < hh; r++) add(row(r, 0, hw).reverse(), 'R');
      for (let c = hw; c < W; c++) add(col(c, 0, hh).reverse(), 'D');
      for (let r = hh; r < H; r++) add(row(r, hw, W), 'L');
      for (let c = 0; c < hw; c++) add(col(c, hh, H), 'U');
      break;
    default: for (let c = 0; c < W; c++) add(col(c, 0, H).reverse(), 'D');
  }
  return lanes;
}

export class Game {
  constructor(level, seed = 1) {
    this.level = level;
    this.W = level.W; this.H = level.H; this.N = this.W * this.H;
    this.mask = level.mask;
    this.rand = rng(seed);
    this.K = level.types;
    this.nextId = 1;
    this.score = 0;
    this.movesLeft = level.moves;
    this.movesMade = 0;
    this.jelly = Uint8Array.from(level.jelly || new Uint8Array(this.N));
    this.crate = Uint8Array.from(level.crate || new Uint8Array(this.N));
    this.lock = Uint8Array.from(level.lock || new Uint8Array(this.N));
    this.ant = Uint8Array.from(level.ant || new Uint8Array(this.N));
    this.p = new Array(this.N).fill(null);
    this.goals = level.goals.map((g) => ({ ...g, left: g.n }));
    this.cocoOut = 0; this.cocoSpawned = 0;
    this.cocoTotal = (this.goals.find((g) => g.k === 'coco') || { n: 0 }).n;
    this.flowIdx = 0;
    this.setFlow(level.flow[0]);
    this.nb = [];
    for (let i = 0; i < this.N; i++) {
      const r = (i / this.W) | 0, c = i % this.W, o = [];
      if (c > 0) o.push(i - 1);
      if (c < this.W - 1) o.push(i + 1);
      if (r > 0) o.push(i - this.W);
      if (r < this.H - 1) o.push(i + this.W);
      this.nb.push(o.filter((j) => this.mask[j]));
    }
    this.fillInitial();
  }

  setFlow(mode) { this.flow = mode; this.lanes = buildLanes(this.W, this.H, this.mask, mode); }
  open(i) { return this.mask[i] && !this.crate[i] && !this.ant[i]; }
  piece(t, s = 0) { return { id: this.nextId++, t, s, coco: false }; }
  randType() { return (this.rand() * this.K) | 0; }

  fillInitial() {
    const W = this.W;
    for (let tries = 0; tries < 200; tries++) {
      for (let i = 0; i < this.N; i++) {
        this.p[i] = null;
        if (!this.open(i)) continue;
        const r = (i / W) | 0, c = i % W;
        let t, k = 0;
        do {
          t = this.randType(); k++;
          const is = (j) => this.p[j] && this.p[j].t === t;
          const h = c > 1 && is(i - 1) && is(i - 2);
          const v = r > 1 && is(i - W) && is(i - 2 * W);
          const q = r > 0 && c > 0 && is(i - 1) && is(i - W) && is(i - W - 1);
          if (!h && !v && !q) break;
        } while (k < 30);
        this.p[i] = this.piece(t);
      }
      if (this.cocoTotal) {
        const want = Math.min(this.level.cocoAtOnce || 2, this.cocoTotal);
        const lanes = this.lanes.filter((l) => l.cells.length > 3);
        this.cocoSpawned = 0;
        for (let k = 0; k < want * 6 && this.cocoSpawned < want; k++) {
          const l = lanes[(this.rand() * lanes.length) | 0];
          const e = l && l.cells[l.cells.length - 1];
          if (l && this.p[e] && !this.p[e].coco && !this.lock[e]) { this.p[e].coco = true; this.p[e].t = -2; this.cocoSpawned++; }
        }
      }
      if (!this.findGroups().length && this.findMoves(1).length) return;
    }
  }

  // ---------- combinações ----------
  typeAt(i) { const p = this.p[i]; return p && p.t >= 0 && p.s !== S.COLOR ? p.t : -1; }

  findGroups(swapCells = []) {
    const { W, H, N } = this, runs = [];
    for (let r = 0; r < H; r++) {
      let c = 0;
      while (c < W) {
        const t = this.typeAt(r * W + c); let e = c + 1;
        if (t >= 0) { while (e < W && this.typeAt(r * W + e) === t) e++; if (e - c >= 3) { const cs = []; for (let x = c; x < e; x++) cs.push(r * W + x); runs.push({ t, cs, o: 'h' }); } }
        c = e;
      }
    }
    for (let c = 0; c < W; c++) {
      let r = 0;
      while (r < H) {
        const t = this.typeAt(r * W + c); let e = r + 1;
        if (t >= 0) { while (e < H && this.typeAt(e * W + c) === t) e++; if (e - r >= 3) { const cs = []; for (let y = r; y < e; y++) cs.push(y * W + c); runs.push({ t, cs, o: 'v' }); } }
        r = e;
      }
    }
    for (let r = 0; r < H - 1; r++) for (let c = 0; c < W - 1; c++) {
      const i = r * W + c, t = this.typeAt(i);
      if (t >= 0 && this.typeAt(i + 1) === t && this.typeAt(i + W) === t && this.typeAt(i + W + 1) === t) runs.push({ t, cs: [i, i + 1, i + W, i + W + 1], o: 'q' });
    }
    if (!runs.length) return [];
    // junta sequências que se cruzam
    const owner = new Int16Array(N).fill(-1), par = runs.map((_, k) => k);
    const root = (k) => { while (par[k] !== k) k = par[k]; return k; };
    runs.forEach((u, k) => u.cs.forEach((i) => { if (owner[i] < 0) owner[i] = k; else par[root(k)] = root(owner[i]); }));
    const map = new Map();
    runs.forEach((u, k) => { const q = root(k); if (!map.has(q)) map.set(q, []); map.get(q).push(u); });
    const out = [];
    for (const g of map.values()) {
      const cells = [...new Set(g.flatMap((u) => u.cs))];
      const hs = g.filter((u) => u.o === 'h'), vs = g.filter((u) => u.o === 'v'), sq = g.some((u) => u.o === 'q');
      const longest = Math.max(0, ...hs.concat(vs).map((u) => u.cs.length));
      let s = S.NONE;
      if (longest >= 5) s = S.COLOR;
      else if (hs.length && vs.length) s = S.BOMB;
      else if (longest === 4) s = hs.some((u) => u.cs.length === 4) ? S.COL : S.ROW;
      else if (sq) s = S.BIRD;
      let at = -1;
      if (s) {
        at = swapCells.find((i) => cells.includes(i) && !this.lock[i]);
        if (at === undefined && s === S.BOMB) { const hset = new Set(hs.flatMap((u) => u.cs)); at = vs.flatMap((u) => u.cs).find((i) => hset.has(i) && !this.lock[i]); }
        if (at === undefined) { const free = cells.filter((i) => !this.lock[i]); at = free[free.length >> 1]; }
        if (at === undefined) { s = S.NONE; at = -1; }
      }
      out.push({ t: g[0].t, cells, s, at });
    }
    return out;
  }

  canMove(i) { return !!this.p[i] && !this.lock[i] && this.open(i); }

  localMatch(i) {
    const t = this.typeAt(i); if (t < 0) return 0;
    const W = this.W, r = (i / W) | 0, c = i % W;
    let l = 0, x = c - 1; while (x >= 0 && this.typeAt(r * W + x) === t) { l++; x--; }
    x = c + 1; while (x < W && this.typeAt(r * W + x) === t) { l++; x++; }
    let v = 0, y = r - 1; while (y >= 0 && this.typeAt(y * W + c) === t) { v++; y--; }
    y = r + 1; while (y < this.H && this.typeAt(y * W + c) === t) { v++; y++; }
    if (l >= 2 || v >= 2) return 1 + Math.max(l, v) + (l >= 2 && v >= 2 ? 2 : 0);
    for (const dr of [-1, 1]) for (const dc of [-1, 1]) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= this.H || cc >= W) continue;
      if (this.typeAt(rr * W + cc) === t && this.typeAt(r * W + cc) === t && this.typeAt(rr * W + c) === t) return 4;
    }
    return 0;
  }

  isCombo(a, b) {
    const A = this.p[a], B = this.p[b];
    if (!A || !B || A.coco || B.coco) return false;
    return A.s === S.COLOR || B.s === S.COLOR || (A.s > 0 && B.s > 0);
  }

  legal(a, b) {
    if (!this.canMove(a) || !this.canMove(b) || !this.nb[a].includes(b)) return false;
    if (this.isCombo(a, b)) return true;
    const P = this.p; [P[a], P[b]] = [P[b], P[a]];
    const ok = this.localMatch(a) || this.localMatch(b);
    [P[a], P[b]] = [P[b], P[a]];
    return !!ok;
  }

  findMoves(limit = Infinity) {
    const out = [];
    for (let i = 0; i < this.N; i++) {
      if (!this.canMove(i)) continue;
      const c = i % this.W;
      if (c < this.W - 1 && this.mask[i + 1] && this.legal(i, i + 1)) out.push([i, i + 1]);
      if (i + this.W < this.N && this.mask[i + this.W] && this.legal(i, i + this.W)) out.push([i, i + this.W]);
      if (out.length >= limit) break;
    }
    return out;
  }

  // ---------- objetivos ----------
  goal(k) { return this.goals.find((g) => g.k === k && g.left > 0); }
  count(k, n = 1, t) { for (const g of this.goals) if (g.k === k && (k !== 'sweet' || g.t === t)) g.left = Math.max(0, g.left - n); }
  addScore(n) { this.score += n; for (const g of this.goals) if (g.k === 'score') g.left = Math.max(0, g.n - this.score); }
  won() { return this.goals.every((g) => g.left <= 0); }

  // ---------- explosões ----------
  birdTarget(avoid) {
    const c = [[], [], []];
    const gs = this.goals.find((g) => g.k === 'sweet' && g.left > 0);
    for (let i = 0; i < this.N; i++) {
      if (!this.mask[i] || avoid.has(i)) continue;
      if ((this.crate[i] && this.goal('crate')) || (this.ant[i] && this.goal('ant')) || (this.jelly[i] && this.goal('jelly'))) c[0].push(i);
      else if (this.crate[i] || this.ant[i] || this.lock[i] || (gs && this.p[i] && this.p[i].t === gs.t)) c[1].push(i);
      else if (this.p[i] && !this.p[i].coco) c[2].push(i);
    }
    const l = c.find((x) => x.length);
    return l ? l[(this.rand() * l.length) | 0] : -1;
  }

  commonType(gone = new Map()) {
    const n = new Array(this.K).fill(0);
    for (let i = 0; i < this.N; i++) { const t = this.typeAt(i); if (t >= 0 && !gone.has(i)) n[t]++; }
    return n.indexOf(Math.max(...n));
  }

  area(kind, i, out) {
    const W = this.W, r = (i / W) | 0, c = i % W;
    const put = (rr, cc, d) => { if (rr >= 0 && cc >= 0 && rr < this.H && cc < W && this.mask[rr * W + cc]) out.push([rr * W + cc, d]); };
    if (kind === 'row') for (let x = 0; x < W; x++) put(r, x, Math.abs(x - c));
    if (kind === 'col') for (let y = 0; y < this.H; y++) put(y, c, Math.abs(y - r));
    if (kind === 'bomb' || kind === 'bigbomb') { const R = kind === 'bomb' ? 1 : 2; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) put(r + y, c + x, Math.hypot(x, y)); }
  }

  // Resolve uma onda: limpa grupos e dispara especiais em cadeia. Devolve um evento para a animação.
  wave(groups, seeds, chain) {
    const ev = { type: 'clear', chain, cells: [], blasts: [], created: [], hits: [], unlocks: [], goals: null, pts: 0 };
    const gone = new Map();   // casa -> atraso
    const matched = new Set();
    const queue = [];
    const hitDone = new Set();
    const make = [];

    const hit = (i, d) => { // dano em caixa, formiga e cadeado
      if (hitDone.has(i)) return false;
      if (this.crate[i]) { hitDone.add(i); this.crate[i]--; ev.hits.push({ i, k: 'crate', left: this.crate[i], d }); ev.pts += 40; if (!this.crate[i]) this.count('crate'); return true; }
      if (this.ant[i]) { hitDone.add(i); this.ant[i] = 0; this.antHit = true; ev.hits.push({ i, k: 'ant', left: 0, d }); ev.pts += 60; return true; }
      return false;
    };
    const kill = (i, d) => {
      if (!this.mask[i]) return;
      if (hit(i, d)) return;
      if (hitDone.has(i) || gone.has(i)) return;
      const p = this.p[i];
      if (!p || p.coco) return;
      if (this.lock[i]) { hitDone.add(i); this.lock[i] = 0; ev.unlocks.push({ i, d }); ev.pts += 30; this.soak(i, d, ev); return; }
      gone.set(i, d);
      if (p.s) queue.push({ i, p, d });
    };
    const fire = (kind, i, d, extra = {}) => {
      const out = []; this.area(kind, i, out);
      ev.blasts.push({ kind, i, d, ...extra });
      for (const [j, k] of out) kill(j, d + k * (kind === 'row' || kind === 'col' ? 0.5 : 0.35));
    };
    const colorClear = (t, i, d, turn) => {
      const targets = [];
      for (let j = 0; j < this.N; j++) if (this.typeAt(j) === t && !gone.has(j) && j !== i) targets.push(j);
      ev.blasts.push({ kind: 'color', i, d, targets, t, turn });
      targets.forEach((j, k) => {
        const dd = d + 2 + k * 0.25;
        if (turn && !this.lock[j]) {
          const s = turn === S.ROW || turn === S.COL ? (this.rand() < 0.5 ? S.ROW : S.COL) : turn;
          if (!this.p[j].s) { this.p[j].s = s; ev.blasts.push({ kind: 'turn', i: j, s, d: dd - 1 }); }
          kill(j, dd + 3);
        } else kill(j, dd);
      });
    };
    const bird = (i, d, carry) => {
      const to = this.birdTarget(new Set([...gone.keys(), ...hitDone, i]));
      if (to < 0) return;
      const dd = d + 5;
      ev.blasts.push({ kind: 'bird', i, to, d, carry });
      if (carry === S.ROW) fire('row', to, dd); else if (carry === S.COL) fire('col', to, dd);
      else if (carry === S.BOMB) fire('bomb', to, dd); else kill(to, dd);
    };

    for (const g of groups) {
      for (const i of g.cells) matched.add(i);
      ev.pts += g.cells.length * 20 + Math.max(0, g.cells.length - 3) * 30;
      if (g.s) make.push(g);
    }
    const reserved = new Set(make.map((g) => g.at));
    for (const g of groups) for (const i of g.cells) {
      if (reserved.has(i)) { // a casa que vira especial: se já era especial, dispara antes
        const p = this.p[i];
        gone.set(i, 0); if (p.s) queue.push({ i, p, d: 0 });
      } else kill(i, 0);
    }
    for (const i of matched) for (const j of this.nb[i]) if (this.crate[j] || this.ant[j]) hit(j, 0.5);

    for (const s of seeds) { // combinações de especiais feitas pela troca
      const { a, b } = s, A = s.A, B = s.B;
      gone.set(a, 0); gone.set(b, 0);
      const one = (x) => A.s === x ? B : A, has = (x) => A.s === x || B.s === x;
      const isLine = (x) => x === S.ROW || x === S.COL;
      if (A.s === S.COLOR && B.s === S.COLOR) {
        ev.blasts.push({ kind: 'all', i: b, d: 0 });
        const r = (b / this.W) | 0, c = b % this.W;
        for (let j = 0; j < this.N; j++) if (this.mask[j]) kill(j, 1 + Math.hypot(((j / this.W) | 0) - r, (j % this.W) - c) * 0.7);
      } else if (has(S.COLOR)) { const o = one(S.COLOR); colorClear(o.t, b, 0, o.s); }
      else if (A.s === S.BIRD && B.s === S.BIRD) { bird(b, 0); bird(b, 0.5); bird(b, 1); }
      else if (has(S.BIRD)) { bird(b, 0, one(S.BIRD).s); }
      else if (A.s === S.BOMB && B.s === S.BOMB) fire('bigbomb', b, 0);
      else if (has(S.BOMB) && isLine(one(S.BOMB).s)) {
        const W = this.W, r = (b / W) | 0, c = b % W;
        for (const k of [-1, 0, 1]) { if (r + k >= 0 && r + k < this.H) fire('row', (r + k) * W + c, 0, { big: 1 }); if (c + k >= 0 && c + k < W) fire('col', r * W + c + k, 0, { big: 1 }); }
      } else { fire('row', b, 0); fire('col', b, 0); }
    }

    for (let q = 0; q < queue.length; q++) {
      const { i, p, d } = queue[q];
      if (p.s === S.ROW) fire('row', i, d); else if (p.s === S.COL) fire('col', i, d);
      else if (p.s === S.BOMB) fire('bomb', i, d);
      else if (p.s === S.BIRD) bird(i, d);
      else if (p.s === S.COLOR) colorClear(this.commonType(gone), i, d);
    }

    for (const [i, d] of gone) {
      const p = this.p[i];
      if (!p) continue;
      ev.cells.push({ i, id: p.id, t: p.t, s: p.s, d });
      if (p.s !== S.COLOR) this.count('sweet', 1, p.t);
      if (!matched.has(i)) ev.pts += 20;
      this.soak(i, d, ev);
      this.p[i] = null;
    }
    for (const g of make) {
      const np = this.piece(g.s === S.COLOR ? -1 : g.t, g.s);
      this.p[g.at] = np;
      ev.created.push({ i: g.at, id: np.id, t: np.t, s: np.s, from: g.cells });
      ev.pts += 60;
    }
    ev.pts = Math.round(ev.pts * (1 + (chain - 1) * 0.5));
    this.addScore(ev.pts);
    this.syncAnts();
    ev.goals = this.goals.map((g) => g.left);
    ev.score = this.score;
    return ev;
  }

  soak(i, d, ev) { if (this.jelly[i]) { this.jelly[i]--; ev.hits.push({ i, k: 'jelly', left: this.jelly[i], d }); ev.pts += 30; if (!this.jelly[i]) this.count('jelly'); } }
  syncAnts() { const g = this.goals.find((x) => x.k === 'ant'); if (g) { g.left = 0; for (const a of this.ant) g.left += a; } }

  // ---------- queda por faixas ----------
  fall() {
    const ev = { type: 'fall', moves: [], spawns: [] };
    for (const lane of this.lanes) {
      const cs = lane.cells.filter((i) => this.open(i) && !this.lock[i]);
      let w = 0;
      for (let k = 0; k < cs.length; k++) {
        const p = this.p[cs[k]];
        if (!p) continue;
        if (k !== w) { this.p[cs[w]] = p; this.p[cs[k]] = null; ev.moves.push({ id: p.id, from: cs[k], to: cs[w] }); }
        w++;
      }
      let n = 0;
      const entry = lane.cells[lane.cells.length - 1];
      for (; w < cs.length; w++) {
        let p;
        const onBoard = this.cocoSpawned - this.cocoOut;
        if (this.cocoSpawned < this.cocoTotal && onBoard < (this.level.cocoAtOnce || 2) && lane.cells.length > 3 && this.rand() < 0.35) { p = this.piece(-2); p.coco = true; this.cocoSpawned++; }
        else p = this.piece(this.randType());
        this.p[cs[w]] = p;
        ev.spawns.push({ id: p.id, t: p.t, s: 0, coco: p.coco, to: cs[w], entry, dir: lane.dir, order: n++ });
      }
    }
    return ev;
  }

  cocoExit() {
    if (!this.cocoTotal) return null;
    const out = [];
    for (const l of this.lanes) {
      const i = l.cells[0], p = this.p[i];
      if (p && p.coco) { out.push({ i, id: p.id, dir: l.dir }); this.p[i] = null; this.cocoOut++; this.count('coco'); this.addScore(500); }
    }
    return out.length ? { type: 'exit', out, goals: this.goals.map((g) => g.left), score: this.score } : null;
  }

  settle(groups, seeds, events) {
    let chain = 0;
    while (groups.length || seeds.length) {
      chain++;
      events.push(this.wave(groups, seeds, chain));
      seeds = [];
      events.push(this.fall());
      for (let x = this.cocoExit(); x; x = this.cocoExit()) { events.push(x); events.push(this.fall()); }
      groups = this.findGroups();
      if (chain > 60) break;
    }
    return chain;
  }

  // Jogada do jogador. Devolve a lista de eventos ou null quando a troca não vale.
  swap(a, b) {
    if (!this.legal(a, b)) return null;
    const ev = [{ type: 'swap', a, b }];
    const combo = this.isCombo(a, b), A = this.p[a], B = this.p[b];
    this.p[a] = B; this.p[b] = A;
    this.movesLeft--; this.movesMade++; this.antHit = false;
    const seeds = [];
    let groups = [];
    if (combo) { seeds.push({ a, b, A, B }); A.used = B.used = true; } else groups = this.findGroups([b, a]);
    this.settle(groups, seeds, ev);
    this.endTurn(ev);
    return ev;
  }

  endTurn(ev) {
    if (!this.won()) {
      if (!this.antHit) this.spreadAnts(ev);
      if (this.level.flow.length > 1 && this.movesMade % this.level.flowEvery === 0) {
        this.flowIdx = (this.flowIdx + 1) % this.level.flow.length;
        this.setFlow(this.level.flow[this.flowIdx]);
        ev.push({ type: 'flow', flow: this.flow });
        let x = this.cocoExit();
        while (x) { ev.push(x); ev.push(this.fall()); this.settle(this.findGroups(), [], ev); x = this.cocoExit(); }
      }
      this.ensureMoves(ev);
    }
  }

  spreadAnts(ev) {
    const opts = [];
    for (let i = 0; i < this.N; i++) if (this.ant[i]) for (const j of this.nb[i]) if (this.canMove(j) && !this.p[j].coco && !this.p[j].s) opts.push([i, j]);
    if (!opts.length) return;
    const [from, to] = opts[(this.rand() * opts.length) | 0];
    const id = this.p[to].id;
    this.p[to] = null; this.ant[to] = 1; this.syncAnts();
    ev.push({ type: 'ants', from, to, id, goals: this.goals.map((g) => g.left) });
  }

  ensureMoves(ev) {
    if (this.findMoves(1).length) return;
    this.shuffle(ev);
  }

  shuffle(ev) {
    const cells = [];
    for (let i = 0; i < this.N; i++) if (this.canMove(i) && !this.p[i].coco) cells.push(i);
    const from = new Map(cells.map((i) => [this.p[i].id, i]));
    let ok = false;
    for (let t = 0; t < 300 && !ok; t++) {
      for (let k = cells.length - 1; k > 0; k--) { const j = (this.rand() * (k + 1)) | 0; [this.p[cells[k]], this.p[cells[j]]] = [this.p[cells[j]], this.p[cells[k]]]; }
      // sem arranjo possível só trocando de lugar: renova alguns doces
      if (t > 100) for (const i of cells) if (!this.p[i].s && this.rand() < 0.3) this.p[i].t = this.randType();
      ok = !this.findGroups().length && this.findMoves(1).length > 0;
    }
    if (!ok && cells.length) { const i = cells[0]; this.p[i].s = S.COLOR; this.p[i].t = -1; }
    ev.push({ type: 'shuffle', moves: cells.map((i) => ({ id: this.p[i].id, from: from.get(this.p[i].id), to: i, t: this.p[i].t, s: this.p[i].s })) });
    if (!ok) this.settle(this.findGroups(), [], ev);
  }

  // ---------- ajudas do jogador ----------
  spoon(i) { // colher: tira uma casa
    if (!this.mask[i] || (this.p[i] && this.p[i].coco)) return null;
    const ev = [], keep = this.antHit;
    const e = { type: 'clear', chain: 1, cells: [], blasts: [{ kind: 'spoon', i, d: 0 }], created: [], hits: [], unlocks: [], pts: 40 };
    let follow = null;
    if (this.crate[i]) { this.crate[i]--; e.hits.push({ i, k: 'crate', left: this.crate[i], d: 0 }); if (!this.crate[i]) this.count('crate'); }
    else if (this.ant[i]) { this.ant[i] = 0; e.hits.push({ i, k: 'ant', left: 0, d: 0 }); this.syncAnts(); }
    else if (this.lock[i]) { this.lock[i] = 0; e.unlocks.push({ i, d: 0 }); }
    else if (this.p[i].s) follow = this.p[i];
    else { const p = this.p[i]; e.cells.push({ i, id: p.id, t: p.t, s: 0, d: 0 }); this.count('sweet', 1, p.t); this.soak(i, 0, e); this.p[i] = null; }
    if (follow) ev.push(this.triggerAt([i])); else { this.addScore(e.pts); e.goals = this.goals.map((g) => g.left); e.score = this.score; ev.push(e); }
    this.after(ev); this.antHit = keep;
    return ev;
  }

  after(ev) {
    ev.push(this.fall());
    for (let x = this.cocoExit(); x; x = this.cocoExit()) { ev.push(x); ev.push(this.fall()); }
    this.settle(this.findGroups(), [], ev);
    if (!this.won()) this.ensureMoves(ev);
  }

  triggerAt(cells) { // dispara especiais que já estão no tabuleiro
    const fake = cells.map((i) => ({ t: this.p[i].t, cells: [i], s: 0, at: -1 }));
    const e = this.wave(fake, [], 1);
    return e;
  }

  plant(s) { // coloca um especial num doce comum qualquer
    const c = [];
    for (let i = 0; i < this.N; i++) if (this.canMove(i) && !this.p[i].coco && !this.p[i].s) c.push(i);
    if (!c.length) return null;
    const i = c[(this.rand() * c.length) | 0], p = this.p[i];
    p.s = s; if (s === S.COLOR) p.t = -1;
    return { type: 'plant', i, id: p.id, t: p.t, s };
  }

  // Festa final: cada lance que sobrou vira um especial e tudo estoura.
  party() {
    const ev = [];
    const n = Math.min(this.movesLeft, 12);
    this.addScore(Math.max(0, this.movesLeft - n) * 250);
    for (let k = 0; k < n; k++) {
      const e = this.plant([S.ROW, S.COL, S.BOMB][(this.rand() * 3) | 0]);
      this.movesLeft--; this.addScore(250);
      if (e) { e.movesLeft = this.movesLeft; e.score = this.score; ev.push(e); }
    }
    this.movesLeft = 0;
    for (let round = 0; round < 12; round++) {
      const c = [];
      for (let i = 0; i < this.N; i++) if (this.p[i] && this.p[i].s && !this.lock[i]) c.push(i);
      if (!c.length) break;
      ev.push(this.triggerAt(c)); ev.push(this.fall());
      this.settle(this.findGroups(), [], ev);
    }
    return ev;
  }
}
