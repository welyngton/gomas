// Partitura e arranjo da trilha. Só é usado para gerar os MP3 de music/ (ver tools/trilha.mjs).
import { kit, noiseBuf } from '../js/audio.js';

// notas "midi:duração" em semicolcheias; r = pausa. 16 por compasso.
const A = ['67:2 71:1 74:2 74:1 71:2 74:2 76:1 74:2 71:1 69:2', '67:2 69:1 71:2 71:1 69:2 67:2 64:1 67:4 r:1', '72:2 76:1 79:2 79:1 76:2 79:2 81:1 79:2 76:1 74:2', '74:2 72:1 71:2 72:1 74:2 69:3 r:1 74:1 76:1 78:2', '67:2 71:1 74:2 74:1 71:2 74:2 76:1 74:2 71:1 69:2', '76:2 74:1 71:2 71:1 74:2 76:2 79:1 76:2 74:1 71:2', '72:2 72:1 76:2 72:1 76:2 74:2 74:1 78:2 74:1 81:2', '79:3 74:3 71:2 67:4 r:4'];
const B = ['83:3 81:3 79:2 74:6 r:2', '81:3 79:3 77:2 72:6 r:2', '79:3 77:3 76:2 72:3 76:3 79:2', '74:6 r:2 74:1 76:1 77:1 76:1 74:2 71:2', '83:3 81:3 79:2 74:6 r:2', '81:3 79:3 77:2 72:6 r:2', '76:2 76:1 76:2 79:1 76:2 78:2 78:1 78:2 81:1 78:2', '74:2 74:2 76:2 78:2 81:4 78:2 r:2'];
const C = ['76:1 r:2 76:1 r:2 79:1 r:1 76:1 r:2 74:1 r:2 71:2', '72:1 r:2 72:1 r:2 76:1 r:1 72:1 r:2 71:1 r:2 67:2', '74:1 r:2 74:1 r:2 79:1 r:1 74:1 r:2 71:1 r:2 74:2', '74:2 76:2 78:2 79:2 81:2 83:2 84:2 86:2'];
const ch = { G: [43, 59, 62, 67], C: [36, 60, 64, 67], D: [38, 57, 62, 66], e: [40, 59, 64, 67], F: [41, 60, 65, 69] };
const SONG = [...A.map((m, i) => [m, ['G', 'G', 'C', 'D', 'G', 'e', 'CD', 'G'][i], 'A']), ...B.map((m, i) => [m, ['G', 'F', 'C', 'G', 'G', 'F', 'CD', 'D'][i], 'B']), ...A.map((m, i) => [m, ['G', 'G', 'C', 'D', 'G', 'e', 'CD', 'G'][i], 'A2']), ...C.map((m, i) => [m, ['e', 'C', 'G', 'D'][i], 'C'])];
export const TRACKS = { mapa: { bpm: 100, tr: -5, lead: 'marimba', light: 1 }, jogo: { bpm: 120, tr: 0, lead: 'sanfona' }, dificil: { bpm: 132, tr: 2, lead: 'sanfona', hot: 1 } };

export async function renderTrack({ bpm, tr, lead, light, hot }, rate = 32000) {
  const st = 60 / bpm / 4, len = SONG.length * 16 * st, tail = 1.6, OC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const c = new OC(2, Math.ceil((len + tail) * rate), rate), mix = c.createGain(), comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3; mix.connect(comp); comp.connect(c.destination);
  const ir = c.createBuffer(2, rate * 0.9, rate); for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); let x = 99 + h * 777; for (let i = 0; i < d.length; i++) { x = (x * 16807) % 2147483647; d[i] = (x / 1073741823.5 - 1) * Math.exp(-i / rate * 7); } }
  const cv = c.createConvolver(); cv.buffer = ir; const wet = c.createGain(); wet.gain.value = 0.22; cv.connect(wet); wet.connect(mix);
  const bus = (pan, send, vol = 1) => { const e = c.createGain(); e.gain.value = vol; const p = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (p.pan) p.pan.value = pan; p.connect(mix); if (send) { const s = c.createGain(); s.gain.value = send; p.connect(s); s.connect(cv); } e.connect(p); return e; };
  const N = noiseBuf(c, 1.2), D = kit(c, bus(0, 0.08, 0.66), N), T = kit(c, bus(0.35, 0.2, 1.5), N), G = kit(c, bus(-0.35, 0.3, 1.3), N), Ld = kit(c, bus(0.05, 0.45, light ? 1.9 : 1.45), N), Hm = kit(c, bus(-0.22, 0.3, 1.35), N);
  SONG.forEach(([mel, cd, sec], bar) => {
    const at = (s) => (bar * 16 + s) * st, br = sec === 'C', lift = sec === 'B' || sec === 'A2', chord = (s) => ch[cd.length > 1 ? cd[s < 8 ? 0 : 1] : cd];
    for (let s = 0; s < 16; s++) {
      const q = s % 8, t = at(s);
      if (q === 0 || q === 3) D.zab(t, q ? 0.8 : 1); if (q === 6 && !light) D.zab(t, 0.55); if (q === 4 || (hot && q === 7)) D.bac(t, light ? 0.6 : 1); if (!light && bar % 4 === 3 && s >= 13) D.bac(t, 0.7);
      if (!br || bar % 2) T.tri(t, s % 4 === 2, light ? 0.6 : 1); if (lift || hot) T.shk(t, s % 2 ? 0.7 : 1);
      if ((lift || br) && [0, 3, 6, 10, 12].includes(s)) G.ago(t, s === 0 || s === 6 || s === 12, light ? 0.6 : 1);
      if (sec === 'B' && s % 8 === 4 && !light) G.clap(t);
      const C2 = chord(s); if (q === 0) D.bass(t, C2[0] + tr, st * 2.6); if (q === 3) D.bass(t, C2[0] + tr + (bar % 2 ? 7 : 0), st * 2.4, 0.85); if (q === 6) D.bass(t, C2[0] + tr + 12, st * 1.6, 0.7);
      if ((q === 2 || q === 5) && !br) Hm.acc(t, C2.slice(1).map((m) => m + tr), light ? 0.8 : 1);
      if (lift && !light && s % 2 === 0) Hm.mar(t, C2[1 + ((s / 2) % 3)] + tr + 12, 0.22);
    }
    let s = 0; for (const tok of mel.split(' ')) { const [n, l] = tok.split(':'); if (n !== 'r') { const m = +n + tr, t = at(s), d = l * st; if (lead === 'sanfona' && !br) { Ld.san(t, m, d * 0.92); if (sec === 'A2') Ld.mar(t, m + 12, 0.45); } else { Ld.mar(t, m + (br ? 12 : 0), 1); if (light && !br && l > 2) Ld.san(t, m, d * 0.9, 0.3); } } s += +l; }
  });
  const r = await c.startRendering(), L = Math.round(len * rate), o = new AudioBuffer({ length: L, numberOfChannels: 2, sampleRate: rate });
  for (let h = 0; h < 2; h++) { const a = r.getChannelData(h), b = o.getChannelData(h); b.set(a.subarray(0, L)); for (let i = L; i < a.length; i++) b[i - L] += a[i]; } // a cauda do fim entra no começo: volta sem emenda
  return o;
}

