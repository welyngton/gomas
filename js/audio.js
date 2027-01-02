// Efeitos sintetizados na hora e a trilha original, gravada em trechos por tools/trilha.py.
const f = (m) => 440 * 2 ** ((m - 69) / 12);

// Cada música são 12 trechos de 8 compassos, emendados no tempo certo nesta ordem. A primeira volta tem 15 trechos;
// depois ela recomeça do segundo, sem a introdução. Cada arquivo traz 0,1 s antes e a cauda do som depois.
const BPM = { mapa: 104, jogo: 126, dificil: 132 }, ORDER = [0, 1, 2, 3, 4, 5, 8, 9, 3, 7, 1, 6, 10, 4, 11];

export function noiseBuf(c, s) { const b = c.createBuffer(1, c.sampleRate * s, c.sampleRate), d = b.getChannelData(0); let x = 12345; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = x / 1073741823.5 - 1; } return b; }

export function kit(c, out, N) {
  const env = (t, a, d, v, dst = out) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(dst); return g; };
  const osc = (type, fr, t, d, dst) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(fr, t); o.connect(dst); o.start(t); o.stop(t + d); return o; };
  const noise = (t, d, type, fr, q, v, dst = out) => { const s = c.createBufferSource(); s.buffer = N; s.loop = true; const b = c.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; s.connect(b); b.connect(env(t, 0.002, d, v, dst)); s.start(t, (t * 7.13) % 1); s.stop(t + d + 0.05); return b; };
  return {
    env, osc, noise,
    zab(t, v = 1) { const o = osc('sine', 128, t, 0.34, env(t, 0.003, 0.28, 0.75 * v)); o.frequency.exponentialRampToValueAtTime(52, t + 0.09); noise(t, 0.02, 'lowpass', 900, 1, 0.25 * v); },
    bac(t, v = 1) { noise(t, 0.06, 'bandpass', 1900, 1.2, 0.3 * v); osc('triangle', 330, t, 0.08, env(t, 0.001, 0.05, 0.13 * v)); },
    tri(t, open, v = 1) { const g = env(t, 0.001, open ? 0.3 : 0.045, (open ? 0.05 : 0.032) * v); for (const q of [4100, 6230, 8870]) osc('sine', q, t, open ? 0.34 : 0.07, g); },
    ago(t, hi, v = 1) { const g = env(t, 0.001, 0.16, 0.06 * v), a = hi ? 1180 : 790; osc('triangle', a, t, 0.2, g); osc('sine', a * 2.71, t, 0.2, g); },
    shk(t, v = 1) { noise(t, 0.035, 'highpass', 6500, 0.7, 0.07 * v); },
    clap(t, v = 1) { for (const d of [0, 0.011, 0.023]) noise(t + d, 0.07, 'bandpass', 1400, 1, 0.14 * v); },
    bass(t, m, d, v = 1) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(900, t); fl.frequency.exponentialRampToValueAtTime(260, t + d); fl.connect(env(t, 0.006, d, 0.34 * v)); osc('triangle', f(m), t, d + 0.03, fl); osc('sawtooth', f(m), t, d + 0.03, fl); },
    mar(t, m, v = 1) { osc('sine', f(m), t, 0.5, env(t, 0.002, 0.42, 0.2 * v)); osc('sine', f(m) * 3.93, t, 0.15, env(t, 0.001, 0.07, 0.07 * v)); osc('triangle', f(m) * 2, t, 0.2, env(t, 0.002, 0.14, 0.035 * v)); },
    san(t, m, d, v = 1) { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.085 * v, t + 0.018); g.gain.setValueAtTime(0.075 * v, t + Math.max(0.03, d - 0.03)); g.gain.linearRampToValueAtTime(0.0001, t + d + 0.03); const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 2900; fl.Q.value = 0.8; fl.connect(g); g.connect(out); for (const [ty, dt, k] of [['sawtooth', -7, 1], ['sawtooth', 8, 1], ['square', 0, 2]]) { const o = osc(ty, f(m) * k, t, d + 0.05, fl); o.detune.value = dt; } },
    acc(t, ms, v = 1) { const g = env(t, 0.008, 0.11, 0.035 * v), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 2300; fl.connect(g); for (const m of ms) { const o = osc('sawtooth', f(m), t, 0.16, fl); o.detune.value = m % 2 ? 6 : -6; } },
  };
}

const PENTA = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
export class Audio {
  constructor(cfg) { this.cfg = cfg; this.buf = {}; this.pos = {}; this.want = null; this.last = {}; }
  unlock() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = (this.c = new AC({ latencyHint: 'interactive' })); this.master = c.createDynamicsCompressor(); this.master.threshold.value = -10; this.master.connect(c.destination);
    this.mus = c.createGain(); this.mus.gain.value = this.cfg.music ? 0.5 : 0; this.mus.connect(this.master); this.sfx = c.createGain(); this.sfx.gain.value = this.cfg.sfx ? 0.9 : 0; this.sfx.connect(this.master);
    this.k = kit(c, this.sfx, noiseBuf(c, 1.2)); if (c.state !== 'running') c.resume(); if (this.want) { const w = this.want; this.want = null; this.music(w); }
  }
  apply() { if (!this.c) return; const t = this.c.currentTime; this.mus.gain.setTargetAtTime(this.cfg.music ? 0.5 : 0, t, 0.1); this.sfx.gain.setTargetAtTime(this.cfg.sfx ? 0.9 : 0, t, 0.02); if (this.cfg.music && this.want && !this.cur) { const w = this.want; this.want = null; this.music(w); } }
  load(name, k) { // só o trecho atual e o próximo ficam na memória
    const key = name + '-' + ORDER[k], c = this.c; if (!this.buf[key]) this.buf[key] = fetch(`music/${key}.mp3`).then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((a) => new Promise((ok, no) => c.decodeAudioData(a, ok, no))).catch(() => { delete this.buf[key]; return null; });
    return this.buf[key];
  }
  music(name) {
    if (this.want === name) return; this.want = name; if (!this.c || !this.cfg.music) return;
    this.stop(0.5); const g = this.c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, this.c.currentTime, 0.2); g.connect(this.mus);
    const cur = (this.cur = { g, name, k: this.pos[name] ?? 0, at: 0, src: [] }); this.feed(cur); cur.timer = setInterval(() => this.feed(cur), 700);
  }
  async feed(cur) { // agenda o próximo trecho pouco antes de o atual acabar
    if (cur.busy || this.cur !== cur || (cur.at && cur.at - this.c.currentTime > 3)) return; cur.busy = true; const k = cur.k, b = await this.load(cur.name, k); cur.busy = false; if (!b || this.cur !== cur) return;
    const c = this.c, at = Math.max(cur.at, c.currentTime + 0.15), s = c.createBufferSource(); s.buffer = b; s.connect(cur.g); s.start(at); s.onended = () => { cur.src = cur.src.filter((x) => x !== s); }; cur.src.push(s);
    cur.at = at + 1920 / BPM[cur.name]; cur.k = this.pos[cur.name] = k + 1 < ORDER.length ? k + 1 : 1;
    const keep = [k, cur.k].map((q) => cur.name + '-' + ORDER[q]); for (const x in this.buf) if (!keep.includes(x)) delete this.buf[x]; this.load(cur.name, cur.k);
  }
  stop(t = 0.3) { const x = this.cur; if (!x) return; this.cur = null; clearInterval(x.timer); x.g.gain.cancelScheduledValues(0); x.g.gain.setTargetAtTime(0, this.c.currentTime, t / 3); for (const s of x.src) s.stop(this.c.currentTime + t + 0.3); }
  duck(s = 1.6) { if (!this.c || !this.cfg.music) return; const t = this.c.currentTime; this.mus.gain.cancelScheduledValues(t); this.mus.gain.setTargetAtTime(0.12, t, 0.05); this.mus.gain.setTargetAtTime(0.5, t + s, 0.4); }
  sleep(on) { if (this.c) on ? this.c.suspend() : this.c.resume(); }

  play(n, o = {}) {
    if (!this.c || !this.cfg.sfx) return; const t = this.c.currentTime + 0.005, k = this.k; if (t - (this.last[n] || 0) < 0.045) return; this.last[n] = t;
    const sweep = (ty, a, b, d, v, at = 0) => { const q = k.osc(ty, a, t + at, d + 0.03, k.env(t + at, 0.005, d, v)); q.frequency.exponentialRampToValueAtTime(b, t + at + d); };
    switch (n) {
      case 'tap': sweep('sine', 620, 880, 0.06, 0.16); break;
      case 'click': k.mar(t, 84, 0.7); break;
      case 'swap': sweep('sine', 420, 760, 0.1, 0.14); k.noise(t, 0.07, 'bandpass', 2600, 0.8, 0.07); break;
      case 'bad': sweep('triangle', 260, 170, 0.14, 0.22); sweep('triangle', 220, 140, 0.16, 0.2, 0.1); break;
      case 'match': { const i = Math.min(8, (o.chain || 1) - 1); k.mar(t, PENTA[i], 1.1); k.mar(t + 0.055, PENTA[i + 1], 0.9); k.mar(t + 0.11, PENTA[i + 2], 0.9); sweep('sine', 300 + i * 50, 900 + i * 80, 0.07, 0.13); break; }
      case 'land': k.noise(t, 0.03, 'lowpass', 700, 1, o.big ? 0.22 : 0.12); sweep('sine', 190, 110, 0.06, o.big ? 0.2 : 0.11); break;
      case 'special': [79, 83, 86, 91].forEach((m, i) => k.mar(t + i * 0.045, m, 0.8)); break;
      case 'plant': k.mar(t, 84 + ((Math.random() * 8) | 0), 0.9); break;
      case 'line': { const b = k.noise(t, 0.34, 'bandpass', 700, 1.4, 0.5); b.frequency.exponentialRampToValueAtTime(5200, t + 0.3); sweep('sawtooth', 240, 1500, 0.24, 0.07); break; }
      case 'bomb': sweep('sine', 170, 38, 0.45, 0.75); { const b = k.noise(t, 0.4, 'lowpass', 2400, 0.7, 0.55); b.frequency.exponentialRampToValueAtTime(180, t + 0.36); } break;
      case 'color': for (let i = 0; i < 12; i++) k.mar(t + i * 0.042, 72 + [0, 4, 7, 11, 12, 16, 19, 23, 24, 28, 31, 36][i], 0.7); sweep('triangle', 200, 1600, 0.5, 0.1); break;
      case 'crate': k.noise(t, 0.09, 'bandpass', 620, 2, 0.6); sweep('square', 210, 90, 0.07, 0.1); if (!o.left) k.noise(t + 0.04, 0.12, 'bandpass', 1500, 1, 0.25); break;
      case 'ant': k.noise(t, 0.08, 'bandpass', 1100, 3, 0.4); sweep('sawtooth', 900, 260, 0.09, 0.06); break;
      case 'ants': for (let i = 0; i < 5; i++) k.noise(t + i * 0.045, 0.02, 'highpass', 3200, 1, 0.16); break;
      case 'jelly': sweep('sine', 330, 620, 0.09, 0.2); sweep('sine', 520, 260, 0.08, 0.12, 0.05); break;
      case 'unlock': k.noise(t, 0.16, 'highpass', 4200, 1, 0.2); k.mar(t, 93, 0.5); k.mar(t + 0.05, 98, 0.5); break;
      case 'coco': sweep('sine', 700, 260, 0.16, 0.3); [74, 79, 83, 86].forEach((m, i) => k.mar(t + 0.12 + i * 0.06, m, 0.9)); break;
      case 'flow': sweep('triangle', 300, 900, 0.28, 0.16); sweep('triangle', 450, 1350, 0.28, 0.1, 0.06); break;
      case 'shuffle': for (let i = 0; i < 9; i++) k.shk(t + i * 0.06, 3); break;
      case 'low': k.ago(t, 1, 2.4); k.ago(t + 0.13, 0, 2.4); break;
      case 'star': k.mar(t, [79, 83, 86][o.i || 0], 1.3); k.mar(t + 0.07, [83, 86, 91][o.i || 0], 1.3); k.noise(t, 0.2, 'highpass', 7000, 1, 0.08); break;
      case 'win': this.duck(2.2); [[67, 0], [71, 1], [74, 2], [79, 3], [74, 4.5], [79, 6], [83, 7], [86, 8]].forEach(([m, i]) => { k.san(t + i * 0.105, m, i === 8 ? 0.7 : 0.11, 1.5); k.mar(t + i * 0.105, m + 12, 0.9); }); [0, 3, 6, 8].forEach((i) => k.zab(t + i * 0.105, 0.8)); for (let i = 0; i < 12; i++) k.tri(t + i * 0.08, i % 4 === 2, 1.5); break;
      case 'lose': this.duck(1.8); [[74, 0], [72, 2], [71, 4], [66, 6]].forEach(([m, i]) => k.san(t + i * 0.13, m, i === 6 ? 0.8 : 0.22, 1.3)); k.zab(t + 0.78, 0.8); break;
      case 'engine': for (let i = 0; i < 9; i++) sweep('square', 85 + (i % 2) * 18, 70, 0.07, 0.05, i * 0.11); k.ago(t + 0.1, 1, 1.4); k.ago(t + 0.25, 1, 1.4); break;
    }
  }
}
