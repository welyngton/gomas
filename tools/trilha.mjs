// Regrava a trilha: precisa de playwright, ffmpeg e o servidor local (npm start) no ar.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
const { chromium } = createRequire(process.env.PLAYWRIGHT || '/')('playwright'), name = process.argv[2];
const b = await chromium.launch(), p = await b.newPage(); await p.goto('http://localhost:8080/package.json');
const r = await p.evaluate(async (t) => {
  const m = await import('/tools/trilha-render.js'), b = await m.renderTrack(m.TRACKS[t], 44100), L = b.getChannelData(0), R = b.getChannelData(1), pad = 44100, n = L.length + 2 * pad, o = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const k = (i - pad + L.length) % L.length; o[i * 2] = L[k]; o[i * 2 + 1] = R[k]; }
  const u = new Uint8Array(o.buffer); let s = ''; for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768)); return { d: b.duration, s: btoa(s) };
}, name);
await b.close(); const raw = `/tmp/${name}.f32`; writeFileSync(raw, Buffer.from(r.s, 'base64'));
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '2', '-i', raw, '-af', 'volume=-1dB,alimiter=limit=0.89', '-b:a', '112k', new URL(`../music/${name}.mp3`, import.meta.url).pathname]);
console.log(name, r.d);
