#!/usr/bin/env python3
"""Compõe e grava a trilha original em music/ (precisa de numpy e ffmpeg): python3 tools/trilha.py [jogo|mapa|dificil]
Cada música são 12 trechos de 8 compassos com a cauda inclusa. js/audio.js emenda os trechos na hora, numa ordem que demora a repetir."""
import subprocess, sys, zlib
from pathlib import Path
import numpy as np
SR = 44100; LEAD = 0.1; TAIL = 1.9
OUT = Path(__file__).resolve().parent.parent / 'music'
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
T = lambda d: np.arange(int(d * SR)) / SR
rng = np.random.default_rng(7)
def band(x, lo, hi, s=0.35):  # filtro suave por FFT
    f = np.fft.rfftfreq(len(x), 1 / SR) + 1e-3; g = 1 / (1 + (lo / f) ** (2 / s)) / (1 + (f / hi) ** (2 / s)); return np.fft.irfft(np.fft.rfft(x) * g, len(x))
def rel(x, a=0.002, r=0.01):
    n = len(x); A = max(1, int(a * SR)); R = max(1, min(int(r * SR), n)); x = x.copy(); A = min(A, n); x[:A] *= np.linspace(0, 1, A); x[-R:] *= np.linspace(1, 0, R); return x
memo = {}
def cached(f):
    def g(*a):
        k = (f.__name__,) + a
        if k not in memo: memo[k] = f(*a)
        return memo[k]
    return g

# ---------- instrumentos ----------
@cached
def zabumba(kind):
    t = T(0.45 if kind == 'kick' else 0.3); f0, f1, k = (165, 50, 32) if kind == 'kick' else (150, 74, 26)
    ph = 2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * k)) / SR; x = np.sin(ph) * np.exp(-t * (8 if kind == 'kick' else 13)); x += 0.35 * band(rng.standard_normal(len(t)), 1200, 5000) * np.exp(-t * 260)
    return rel(np.tanh(x * 1.7) * 0.85, 0.0008, 0.05)
@cached
def bacalhau():
    t = T(0.14); n = rng.standard_normal(len(t)); return rel(0.9 * band(n, 900, 5200) * np.exp(-t * 52) + 0.3 * np.sin(2 * np.pi * 385 * t) * np.exp(-t * 60), 0.0006)
@cached
def caixa():
    t = T(0.24); n = rng.standard_normal(len(t)); return rel(0.75 * band(n, 1400, 9500) * np.exp(-t * 24) + 0.5 * np.sin(2 * np.pi * (185 * t + 1.2 * (1 - np.exp(-t * 40)))) * np.exp(-t * 30), 0.0006, 0.04)
@cached
def palma():
    t = T(0.26); n = band(rng.standard_normal(len(t)), 850, 4200); e = sum(np.where(t >= d, np.exp(-(t - d) * (170 if i < 3 else 24)), 0) for i, d in enumerate([0, 0.011, 0.021, 0.03])); return rel(n * e * 0.8, 0.0005, 0.05)
@cached
def triangulo(aberto):
    t = T(0.5 if aberto else 0.07); x = sum(a * np.sin(2 * np.pi * f * t + i) for i, (f, a) in enumerate([(3920, .5), (5410, .9), (7130, .7), (8890, .55), (11020, .4), (13350, .25)])); return rel(x * np.exp(-t * (7 if aberto else 60)) * 0.3, 0.0008, 0.02)
@cached
def ganza(f):
    t = T(0.09); n = rng.standard_normal(len(t)); return rel(band(n, 5200, 14000) * np.minimum(t / 0.012, 1) * np.exp(-t * 52) * 0.6 * f, 0.001)
@cached
def pandeiro(k):
    t = T(0.18); n = rng.standard_normal(len(t)); j = band(n, 6500, 15000) * np.exp(-t * 32) * .55
    return rel(j + (np.sin(2 * np.pi * (115 if k == 0 else 240) * t) * np.exp(-t * 26) * (.8 if k == 0 else .25)), 0.0008, 0.03)
@cached
def agogo(hi):
    t = T(0.3); f = 1245 if hi else 932; x = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * d) for r, a, d in [(1, 1, 16), (1.504, .5, 22), (2.71, .45, 30), (4.1, .2, 45)]); return rel(np.tanh(x) * .6, .0006, .03)
@cached
def prato():
    t = T(2.2); n = rng.standard_normal(len(t)); return rel(band(n, 3800, 15500) * np.exp(-t * 2.4) * .5, .001, .4)
@cached
def subida(d):
    t = T(d); n = rng.standard_normal(len(t)); k = t / d; return rel((band(n, 500, 2500) * (1 - k) + band(n, 3000, 12000) * k) * k ** 2 * .6, .01, .01)
@cached
def baixo(m, d):
    t = T(d + .05); f = hz(m); x = np.zeros_like(t)
    for h in range(1, 15): x += np.sin(2 * np.pi * f * h * t) / h * np.exp(-t * h * 2.1) * (1 if h == 1 else .8)
    x = np.tanh(x * 1.25 + .5 * np.sin(2 * np.pi * f * t)) * np.exp(-t * 1.3); return rel(x * .62, .004, .045)
@cached
def corda(m, d, mute):  # cordas dedilhadas (cavaquinho e violão)
    n = int(d * SR) + SR // 20; p = SR / hz(m) - .38; N = int(p); fr = p - N
    b = rng.uniform(-1, 1, N + 2); b = np.convolve(b, [.25, .5, .25], 'same'); pos = max(1, N // 7); b = b - np.roll(b, pos); out = np.empty(n + 2 * N + 4); out[:N + 2] = b; i = N + 2; g = (.994 if not mute else .955) ** (220 / hz(m) + .25)
    while i < n + 2:
        L = min(N - 1, n + 2 - i); s = i - N; a = out[s:s + L] * (1 - fr) + out[s - 1:s - 1 + L] * fr; c = out[s - 1:s - 1 + L] * (1 - fr) + out[s - 2 if s > 1 else 0:(s - 2 if s > 1 else 0) + L] * fr; out[i:i + L] = g * (.62 * a + .38 * c); i += L
    x = out[:n]; x = x - np.mean(x); x = x + .25 * band(x, 1800, 6000); return rel(x / (np.abs(x).max() + 1e-9) * .6, .0006, .05)
@cached
def sanfona(m, d):  # duas palhetas levemente desafinadas
    t = T(d + .06); x = np.zeros_like(t); f = hz(m); vib = .001 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - .18) * 5, 0, 1) / 5.4
    for cents, a in ((-7, .55), (0, .45), (8, .55)):
        ff = f * 2 ** (cents / 1200); h = 1
        while ff * h < 9500 and h < 26:
            w = h ** -.95 * (1 if h % 2 else .72) * (1 + 1.1 * np.exp(-((ff * h - 1500) / 700) ** 2) + .8 * np.exp(-((ff * h - 2900) / 800) ** 2)); x += a * w * np.sin(2 * np.pi * ff * h * (t + vib) + h * cents * .7); h += 1
    e = np.minimum(t / .022, 1) * (.86 + .14 * np.exp(-t * 9)); return rel(x * e * .2, .004, .05)
@cached
def marimba(m, d):
    t = T(max(.5, d + .2)); f = hz(m); x = np.sin(2 * np.pi * f * t) * np.exp(-t * (5 + f / 400)) + .32 * np.sin(2 * np.pi * f * 3.95 * t) * np.exp(-t * 17) + .1 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 42) + .12 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 9); return rel(x * .62, .0012, .1)
@cached
def sino(m, d):  # caixinha de música
    t = T(1.1); f = hz(m); x = np.sin(2 * np.pi * f * t) * np.exp(-t * 5) + .45 * np.sin(2 * np.pi * f * 2.003 * t) * np.exp(-t * 7) + .28 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 20) + .2 * np.sin(2 * np.pi * f * 1.002 * t) * np.exp(-t * 3.5); return rel(x * .42, .001, .2)
@cached
def assobio(m, d):
    t = T(d + .07); f = hz(m); gl = 1 - .035 * np.exp(-t * 45); vib = 1 + .008 * np.sin(2 * np.pi * 5.6 * t) * np.clip((t - .15) * 4, 0, 1); ph = 2 * np.pi * np.cumsum(f * gl * vib) / SR
    x = np.sin(ph) + .14 * np.sin(2 * ph) + .05 * np.sin(3 * ph) + .05 * band(rng.standard_normal(len(t)), f * .9, f * 1.1 + 400); return rel(x * np.minimum(t / .025, 1) * .5, .006, .06)
@cached
def metal(m, d):  # naipe de metais
    t = T(d + .07); x = np.zeros_like(t); f = hz(m)
    for cents, a in ((-9, .5), (2, .6), (10, .5)):
        ff = f * 2 ** (cents / 1200); h = 1
        while ff * h < 9000 and h < 24: o = np.minimum(t / (.012 + h * .0025), 1); x += a / h ** .8 * o * (np.exp(-t * h * .5) * .6 + .4) * np.sin(2 * np.pi * ff * h * t + h * a * 9); h += 1
    return rel(np.tanh(x * .55) * .55, .004, .06)
@cached
def synth(m, d):  # pluck brilhante do refrão
    t = T(d + .16); x = np.zeros_like(t); f = hz(m)
    for cents, a in ((-11, .5), (0, .5), (12, .5)):
        ff = f * 2 ** (cents / 1200); h = 1
        while ff * h < 11000 and h < 28: x += a / h * np.exp(-t * (1.6 + h * .9)) * np.sin(2 * np.pi * ff * h * t + cents * h); h += 1
    return rel(x * .42, .003, .14)
@cached
def cama(m, d):
    t = T(d + .3); x = np.zeros_like(t); f = hz(m)
    for cents in (-13, -5, 6, 14):
        ff = f * 2 ** (cents / 1200); h = 1
        while ff * h < 3400 and h < 14: x += h ** -1.25 * np.sin(2 * np.pi * ff * h * t + cents * h * 1.3); h += 1
    return rel(x * .11, .09, .3)
LEADS = dict(sanfona=(sanfona, .8), marimba=(marimba, .95), sino=(sino, .8), assobio=(assobio, .62), metal=(metal, .62), synth=(synth, .72), corda=(lambda m, d: corda(m, max(.35, d), False), 2.3))

CH = {}
for i, n in enumerate(['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']): CH[n] = (i, [0, 4, 7]); CH[n + 'm'] = (i, [0, 3, 7]); CH[n + 'm7'] = (i, [0, 3, 7, 10]); CH[n + '7'] = (i, [0, 4, 7, 10]); CH[n + 'M'] = (i, [0, 4, 7, 11])
def voice(c, lo=59, k=3):  # posição fechada, perto do centro
    r, q = CH[c]; ns = sorted(lo + ((r + x - lo) % 12) for x in q); return ns[:k + 1]
def tone(c, lo, i):
    ns = voice(c, lo); return ns[i % len(ns)] + 12 * (i // len(ns))

# ---------- partituras: "nota:duração" em semicolcheias, um item por compasso ----------
U = lambda s: [x.strip() for x in s.strip().split('|')]
SONGS = {
 'jogo': dict(bpm=126, swing=.14, groove='piseiro', leads=('sanfona', 'synth', 'marimba'), 
  H=('G D Em C G D Em C/D', U('79:2 79:1 83:2 81:1 79:2 76:2 74:2 76:4|r:2 74:1 76:2 78:1 81:2 78:2 76:2 74:4|79:2 79:1 83:2 81:1 79:2 76:2 79:2 83:4|r:2 84:1 83:2 81:1 79:2 81:2 79:2 76:4|79:2 79:1 83:2 81:1 79:2 76:2 74:2 76:4|r:2 74:1 76:2 78:1 81:2 78:2 76:2 74:4|83:2 83:1 86:2 83:1 81:2 79:2 81:2 83:4|84:2 83:1 81:2 79:1 78:2 79:2 r:2 74:1 76:1 78:2')),
  V=('Em C G D Em C G D', U('76:2 76:1 79:2 76:1 74:2 r:8|76:2 76:1 79:2 76:1 72:2 r:8|74:2 74:1 79:2 74:1 71:2 r:8|74:2 76:1 78:2 76:1 74:2 r:8|76:2 76:1 79:2 76:1 74:2 r:8|76:2 76:1 79:2 76:1 72:2 r:8|74:2 74:1 79:2 81:1 83:2 r:8|81:2 79:1 78:2 76:1 74:2 r:2 74:2 76:2 78:2'), U('r:8 83:1 83:1 r:1 86:1 83:2 79:2|r:8 84:1 84:1 r:1 88:1 84:2 79:2|r:8 83:1 83:1 r:1 86:1 83:2 79:2|r:8 81:1 81:1 r:1 86:1 81:2 78:2|r:8 83:1 83:1 r:1 86:1 88:2 83:2|r:8 84:1 84:1 r:1 88:1 84:2 79:2|r:8 86:1 86:1 r:1 83:1 79:2 83:2|r:16')),
  P=('C D Em Em C D D D', U('72:3 76:3 79:2 76:4 79:4|74:3 78:3 81:2 78:4 81:4|76:3 79:3 83:2 79:4 83:4|83:2 81:2 79:2 76:2 79:4 r:4|72:3 76:3 79:2 84:4 79:4|74:3 78:3 81:2 86:4 81:4|86:2 r:2 86:2 r:2 86:2 r:2 86:2 r:2|86:1 86:1 86:1 86:1 86:1 86:1 86:1 86:1 90:2 r:6')),
  R=('G D Em C G D C D', U('83:3 83:3 86:2 83:2 81:2 79:4|81:3 81:3 86:2 81:2 79:2 78:4|79:3 79:3 83:2 79:2 78:2 76:4|76:2 79:2 84:4 83:2 81:2 79:4|83:3 83:3 86:2 83:2 81:2 79:4|81:3 81:3 86:2 81:2 79:2 78:4|84:3 84:3 83:2 81:2 79:2 76:4|78:2 79:2 81:2 83:2 86:4 r:4')), scale=(7, [0, 2, 4, 5, 7, 9, 11])),
 'mapa': dict(bpm=104, swing=.1, groove='ijexa', leads=('assobio', 'sanfona', 'corda'),
  H=('DM Bm7 Em7 A7 DM Bm7 Em7 A7', U('78:3 81:3 78:2 76:2 74:2 r:4|r:2 74:2 78:2 81:2 83:4 81:4|79:3 83:3 79:2 78:2 76:2 r:4|r:2 76:2 79:2 83:2 81:4 r:4|78:3 81:3 78:2 76:2 74:2 r:4|r:2 74:2 78:2 81:2 83:4 86:4|83:3 83:3 81:2 79:2 78:2 76:4|73:2 76:2 79:2 78:2 76:2 73:2 r:4')),
  V=('G A F#m Bm7 Em7 A7 DM DM', U('71:3 74:3 79:2 78:4 74:4|73:3 76:3 81:2 79:4 76:4|73:3 78:3 81:2 78:6 r:2|74:3 78:3 83:2 81:2 78:2 74:4|76:2 79:2 83:2 79:2 76:4 r:4|76:2 81:2 79:2 76:2 73:4 r:4|78:6 76:2 74:8|r:8 74:2 76:2 78:2 81:2'), U('r:16|r:16|r:8 r:2 85:2 81:2 78:2|r:16|r:12 83:2 86:2|r:12 81:2 85:2|r:8 86:2 81:2 78:2 81:2|86:4 r:12')),
  P=('Em7 F#m G A Em7 F#m G A7', U('76:4 79:4 83:6 r:2|78:4 81:4 85:6 r:2|79:4 83:4 86:6 r:2|81:2 81:2 85:2 85:2 88:4 r:4|76:2 79:2 83:4 83:2 79:2 83:4|78:2 81:2 85:4 85:2 81:2 85:4|79:2 83:2 86:4 86:2 83:2 86:4|85:2 85:2 88:2 88:2 91:2 r:6')),
  R=('G A F#m Bm7 G A DM DM', U('86:3 83:3 79:2 83:4 86:4|85:3 81:3 76:2 81:4 85:4|81:3 78:3 73:2 78:4 81:4|83:2 81:2 78:2 74:2 78:4 r:4|86:3 83:3 79:2 83:4 86:4|85:3 81:3 76:2 88:4 85:4|86:3 86:3 83:2 81:2 78:2 74:4|74:2 78:2 81:2 86:2 r:8')), scale=(2, [0, 2, 4, 6, 7, 9, 11])),
 'dificil': dict(bpm=132, swing=.04, groove='funk', leads=('synth', 'metal', 'sanfona'),
  H=('Am Am F G Am Am F E', U('81:1 r:1 81:1 84:1 r:1 81:1 79:1 76:1 r:1 76:1 79:1 81:1 r:4|81:1 r:1 81:1 84:1 r:1 88:1 86:1 84:1 r:1 81:1 84:1 86:1 r:4|84:1 r:1 84:1 88:1 r:1 84:1 81:1 77:1 r:1 77:1 81:1 84:1 r:4|83:1 r:1 83:1 86:1 r:1 83:1 79:1 74:1 r:1 74:1 79:1 83:1 r:4|81:1 r:1 81:1 84:1 r:1 81:1 79:1 76:1 r:1 76:1 79:1 81:1 r:4|81:1 r:1 81:1 84:1 r:1 88:1 86:1 84:1 r:1 81:1 84:1 88:1 r:4|84:2 84:1 83:2 81:1 84:2 83:2 81:2 77:4|80:2 83:1 86:2 83:1 80:2 76:2 80:2 83:4')),
  V=('Am G F E Am G F E', U('69:3 72:3 76:2 74:2 72:2 71:4|67:3 71:3 74:2 72:2 71:2 67:4|69:3 72:3 77:2 76:2 72:2 69:4|68:2 71:2 76:2 74:2 71:4 r:4|81:3 84:3 88:2 86:2 84:2 83:4|79:3 83:3 86:2 84:2 83:2 79:4|81:3 84:3 89:2 88:2 84:2 81:4|80:2 83:2 88:2 86:2 83:4 r:4'), U('r:12 88:1 86:1 84:1 81:1|r:12 86:1 84:1 83:1 79:1|r:12 84:1 83:1 81:1 77:1|r:12 83:1 80:1 76:1 r:1|r:16|r:16|r:16|r:12 76:1 80:1 83:1 88:1')),
  P=('F G Am Am F G E E', U('77:2 81:2 84:2 81:2 77:2 81:2 84:4|79:2 83:2 86:2 83:2 79:2 83:2 86:4|81:2 84:2 88:2 84:2 81:2 84:2 88:4|88:1 r:1 88:1 86:1 r:1 84:1 83:1 81:1 84:4 r:4|77:2 81:2 84:2 89:2 84:2 81:2 84:4|79:2 83:2 86:2 91:2 86:2 83:2 86:4|88:2 r:2 88:2 r:2 88:1 r:1 88:1 r:1 88:1 r:1 88:1 r:1|88:1 88:1 88:1 88:1 88:1 88:1 88:1 88:1 92:2 r:6')),
  R=('F G Am C F G Am E', U('84:3 84:3 81:2 77:4 81:4|86:3 86:3 83:2 79:4 83:4|88:3 88:3 84:2 81:4 84:4|88:2 86:2 84:2 79:2 84:4 r:4|84:3 84:3 81:2 77:4 81:4|86:3 86:3 83:2 79:4 83:4|88:2 88:2 84:2 81:2 84:2 88:2 93:4|88:2 86:2 83:2 80:2 76:4 r:4')), scale=(9, [0, 2, 3, 5, 7, 8, 11])),
}
# trechos: (parte, arranjo)
SECS = [('H', 'abre'), ('H', 'cheio'), ('V', 'leve'), ('P', 'sobe'), ('R', 'festa'), ('H', 'dobra'), ('V', 'resp'), ('R', 'contra'), ('S', 'solo'), ('H', 'batuque'), ('P', 'sobe2'), ('R', 'final')]

class Mix:
    def __init__(s, n): s.n = n; s.b = {}; s.k = np.zeros(n)
    def put(s, bus, x, t, v=1.0, pan=0.0):
        L = s.b.setdefault(bus, np.zeros((2, s.n))); i = int(t * SR)
        if i < 0: x = x[-i:]; i = 0
        x = x[:max(0, s.n - i)]; a = (pan + 1) * np.pi / 4; L[0, i:i + len(x)] += x * v * np.cos(a) * 1.414; L[1, i:i + len(x)] += x * v * np.sin(a) * 1.414
def reverb(x, secs=1.5, seed=3):
    r = np.random.default_rng(seed); n = int(secs * SR); t = np.arange(n) / SR; out = np.zeros_like(x); N = 1 << int(np.ceil(np.log2(x.shape[1] + n)))
    for c in range(2): ir = band(r.standard_normal(n), 250, 6500) * np.exp(-t * 4.6 / secs * 1.1) * np.minimum(t / .012, 1); ir /= np.sqrt((ir ** 2).sum()); y = np.fft.irfft(np.fft.rfft(x[c], N) * np.fft.rfft(ir, N), N); out[c] = y[:x.shape[1]]
    return out

def render(song, idx):
    S = SONGS[song]; part, arr = SECS[idx]; global rng; rng = np.random.default_rng(zlib.crc32(f'{song}{idx}'.encode())); r = np.random.default_rng(idx + 50)
    st = 60 / S['bpm'] / 4; total = 128 * st; M = Mix(int((LEAD + total + TAIL) * SR)); tr = 2 if arr == 'final' else 0; src = S['R'] if part == 'S' else S[part]; chords = [c.split('/') for c in src[0].split()]; l1, l2, l3 = S['leads']; g = S['groove']
    at = lambda bar, s: LEAD + (bar * 16 + s + (S['swing'] * 1.2 if s % 2 == 1 else 0)) * st
    hum = lambda: (r.random() - .5) * .006
    chord = lambda bar, s: chords[bar][0 if len(chords[bar]) == 1 or s < 8 else 1]
    full = arr in ('cheio', 'festa', 'dobra', 'contra', 'final', 'solo'); big = arr in ('festa', 'contra', 'final'); light = arr in ('abre', 'leve')
    def line(mel, ins, v, pan=0, o=0, bus='lead', harm=0):
        f, k = LEADS[ins]
        for bar, txt in enumerate(mel):
            s = 0
            for tok in txt.split():
                n, l = tok.split(':'); l = int(l)
                if n != 'r':
                    m = int(n) + o; d = l * st * (.9 if l > 1 else .8)
                    if harm: # terça abaixo dentro da escala
                        root, sc = S['scale']; deg = [x for x in range(m - 1, m - 12, -1) if (x - root) % 12 in sc]; m = deg[1]
                    M.put(bus, f(m + tr, round(d, 4)), at(bar, s) + hum() * .5, v * k * (1.08 if s % 8 == 0 else .96), pan)
                s += l
            assert s == 16, (song, part, bar, txt, s)
    # ---- bateria e percussão ----
    for bar in range(8):
        drop = arr.startswith('sobe') and bar >= 6; fill = bar % 4 == 3
        for s in range(16):
            t = at(bar, s); q = s % 8; h = hum()
            if drop:
                if bar == 6 and s % 2 == 0 or bar == 7 and s < 10: M.put('dr', caixa(), t, .25 + .5 * ((bar - 6) * 16 + s) / 26)
                continue
            quiet = arr == 'abre' and bar < 4
            if g == 'piseiro': kicks = {0: 1, 3: .85, 6: .7 if full else 0, 8: 1, 11: .85, 14: .65 if full else 0}; rim = {4: 1, 12: 1, 7: .4, 15: .5}
            elif g == 'ijexa': kicks = {0: .9, 6: .6, 8: .95, 14: .7 if full else .4}; rim = {3: .55, 6: .4, 10: .6, 13: .4}
            else: kicks = {0: 1, 3: .9, 6: .8, 8: .6 if full else 0, 11: .9, 14: .7 if fill else 0}; rim = {4: 1, 7: .55, 10: .5, 12: 1, 15: .45}
            if kicks.get(s) and not quiet:
                M.put('kick', zabumba('kick' if s % 8 == 0 or g == 'funk' else 'mid'), t, kicks[s] * (.75 if light else 1)); i = int(t * SR); e = 1 - .5 * kicks[s] * np.exp(-np.arange(int(.2 * SR)) / SR * 16); M.k[i:i + len(e)] = np.maximum(M.k[i:i + len(e)], 1 - e)
            if rim.get(s) and not quiet: M.put('dr', bacalhau(), t + h, rim[s] * (.42 if light else .6), .12)
            if full and s in (4, 12): M.put('dr', palma() if g != 'funk' else caixa(), t, .5 if g != 'ijexa' else .28, -.1)
            if g == 'funk' and not light and s in (2, 5, 9, 13): M.put('dr', agogo(s % 2), t + h, .1, .4)
            if g != 'funk': M.put('hi', triangulo(s % 4 == 2), t + h * .5, (.34 if s % 4 == 2 else .2 if s % 2 == 0 else .13) * (.7 if light else 1), .35)
            if not quiet or s % 2 == 0: M.put('hi', ganza(1 if s % 4 == 0 else .55 + .25 * (s % 2 == 0)), t + h, .3 if full else .2, -.35)
            if g == 'ijexa' and s in (0, 3, 6, 10, 12) and not quiet: M.put('hi', agogo(s in (0, 6, 12)), t + h, .2, -.45)
            if g == 'piseiro' and (full or arr == 'batuque') and s in (0, 2, 3, 5, 6, 8, 10, 11, 13, 14): M.put('hi', pandeiro(0 if s in (0, 8) else 1), t + h, .2, .25)
            if arr == 'batuque' and s in (0, 3, 6, 10, 12, 14): M.put('hi', agogo(s in (0, 6, 12)), t, .22, -.4); 
            if arr == 'batuque' and s in (4, 12, 15): M.put('dr', palma(), t, .5)
            if fill and s >= 12 and not light: M.put('dr', caixa() if s % 2 else zabumba('mid'), t, .3 + .1 * (s - 12), (s - 14) * .2)
        if arr.startswith('sobe') and bar == 4: M.put('fx', subida(round(62 * st - .02, 3)), at(4, 0), .34)
        if arr == 'batuque' and bar == 6 or arr == 'abre' and bar == 7: M.put('fx', subida(round(15.5 * st * (2 if bar == 6 else 1), 3)), at(bar, 0), .2)
    if big or arr in ('cheio', 'dobra', 'solo'): M.put('fx', prato(), LEAD, .42 if big else .28)
    if big: M.put('fx', prato(), at(4, 0), .22)
    # ---- baixo e harmonia ----
    for bar in range(8):
        for s in range(16):
            c = chord(bar, s); root = CH[c][0]; lo = 28 + (root - 4) % 12 + tr; t = at(bar, s); drop = arr.startswith('sobe') and bar >= 6
            if drop and (s % 4 or bar == 7 and s > 8): continue
            pat = {'piseiro': {0: (0, 3), 3: (0, 2.4), 6: (12, 1.6), 8: (0, 3), 11: (7, 2.4), 14: (12 if bar % 2 else 7, 1.6)}, 'ijexa': {0: (0, 5), 6: (7, 1.8), 8: (0, 4), 12: (7, 1.8), 14: (12, 1.6)}, 'funk': {0: (0, 1.7), 3: (0, 1.2), 6: (12, 1.2), 7: (0, 1), 10: (0, 1.2), 11: (12, 1), 14: (7, 1.6)}}[g]
            if drop: pat = {k: (0, 1.6) for k in range(0, 16, 4)}
            if s in pat and not (arr == 'abre' and bar < 2): o, l = pat[s]; M.put('bass', baixo(lo + o, round(l * st, 4)), t, .8 if light else 1)
            vs = [m + tr for m in voice(c, 57)]
            if g == 'piseiro': hit = s in ((2, 5, 7, 10, 13, 15) if not light else (2, 5, 10, 13))
            elif g == 'ijexa': hit = s in (0, 3, 4, 6, 9, 11, 12, 14)
            else: hit = s in (0, 3, 6, 10, 13)
            if hit and not drop and arr != 'batuque':
                for j, m in enumerate(vs): M.put('cav', corda(m + 12 * (g != 'ijexa'), round(st * 1.6, 4), True), t + j * .006 + hum(), (.3 if s % 4 else .36), -.42)
                if full and g != 'ijexa' and s in (2, 5, 10, 13):
                    for m in vs[:3]: M.put('chd', sanfona(m, round(st * .8, 4)), t, .3, .4)
            if s == 0 or (s == 8 and len(chords[bar]) > 1):
                d = round((8 if len(chords[bar]) > 1 else 16) * st * .97, 4)
                if arr != 'batuque':
                    for m in vs: M.put('pad', cama(m, d), t, .62 if big else .4, (m % 3 - 1) * .5)
            if (big or arr == 'dobra') and s % 2 == 0: M.put('arp', sino(tone(c, 72, [0, 1, 2, 3, 2, 1, 3, 2][s // 2]) + tr, .2), t, .13, .5 if s % 4 else -.5)
            if arr in ('sobe2', 'contra') and g != 'funk' and not drop: M.put('arp', marimba(tone(c, 67, [0, 2, 1, 2][s % 4]) + tr, .2), t, .13 if s % 2 == 0 else .07, .3)
    # ---- melodias ----
    mel = src[1]
    if arr == 'abre': line(mel, 'marimba' if g != 'ijexa' else 'corda', .8); line(mel[4:] and ['r:16'] * 4 + mel[4:], l1, .5, .1)
    elif arr == 'cheio': line(mel, l1, .82); line(mel, 'marimba', .3, -.2, 12 if g == 'ijexa' else 0)
    elif arr == 'leve': line(mel, l3, .85); line(src[2], l2, .5, .3)
    elif arr == 'resp': line(mel, l1, .7); line(src[2], 'metal' if g != 'ijexa' else 'sino', .55, .25); line(mel, l1, .32, -.3, harm=1)
    elif arr == 'dobra': line(mel, l1, .7, -.12); line(mel, l1, .42, .3, harm=1); line(mel, 'sino', .34, .1, 12 if g != 'funk' else 0)
    elif arr.startswith('sobe'): line(mel, l2 if arr == 'sobe' else l1, .66); line(mel, 'sino', .3, .2)
    elif part == 'R': line(mel, l2 if arr != 'contra' else l1, .74); line(mel, 'synth' if l2 != 'synth' else 'sanfona', .36, .2); line(mel, l1, .34, -.35, harm=1)
    elif arr == 'batuque': line(['r:16'] * 4 + mel[4:], 'marimba', .8); line(['r:16'] * 6 + mel[6:], 'sino', .4, .2, 12 if g != 'funk' else 0)
    if arr in ('contra', 'final'): # resposta dos metais nos respiros
        for bar in range(8):
            for s, l in ((6, 1), (7, 1), (14, 2)):
                for m in voice(chord(bar, s), 65)[:3]: M.put('brs', metal(m + tr, round(l * st * .8, 4)), at(bar, s), .2, .15)
    if arr == 'solo': # solo ligeiro, com motivo que sobe e volta
        root, sc = S['scale']; lad = [m for m in range(70, 97) if (m - root) % 12 in sc]; mot = [[0, 2, 4, 2, 5, 4, 2, 4, 0, 2, 4, 5, 7, 5, 4, 2], [4, 4, None, 2, 4, None, 5, 4, 2, 2, None, 0, 2, 4, 5, 7]]; ins = 'corda' if g != 'funk' else 'sanfona'; f, k = LEADS[ins]
        for bar in range(8):
            c = chord(bar, 0); b0 = min(range(len(lad)), key=lambda i: (((lad[i] - CH[c][0]) % 12) not in CH[c][1], abs(lad[i] - (74 if bar < 4 else 79))))
            for s in range(16):
                n = mot[bar % 2][s]
                if n is None: continue
                if bar == 7 and s > 11: continue
                M.put('lead', f(lad[min(len(lad) - 1, b0 + n)], round(st * .95, 4)), at(bar, s) + hum() * .5, .78 * k * (1.1 if s % 4 == 0 else .85), .05)
        line(['r:16', 'r:12 ' + mel[1].split()[0].split(':')[0] + ':4'] * 0 + ['r:16'] * 7 + [src[1][7]], 'metal', .4, .3)
    # ---- mesa ----
    duck = 1 - np.minimum(M.k, .5); gain = dict(kick=.4, dr=1.1 if g != 'ijexa' else 1.3, hi=2 if g == 'funk' else .66, bass=.3, cav=1.9 if g != 'ijexa' else 1.35, chd=.95, pad=.26, arp=1.3, lead=.84, brs=1.25, fx=1.5); send = dict(dr=.1, hi=.1, cav=.16, chd=.2, pad=.25, arp=.4, lead=.26, brs=.25, fx=.3)
    dry = np.zeros((2, M.n)); wet = np.zeros((2, M.n))
    for b, x in M.b.items():
        x = x * gain[b]
        if b in ('bass', 'pad', 'chd', 'cav', 'arp'): x = x * (duck if b != 'bass' else .5 + .5 * duck)
        if b in ('pad', 'chd', 'cav', 'arp'): x = np.stack([band(c, 220, 16000) for c in x])
        dry += x; wet += x * send.get(b, 0)
    e = int(.25 * 60 / S['bpm'] * 3 * SR); echo = np.zeros_like(wet); src2 = M.b.get('lead', np.zeros((2, M.n))) * .1; echo[0, e:] += src2[1, :-e]; echo[1, 2 * e:] += src2[0, :-2 * e] * .7
    x = dry + reverb(wet, 1.35) * .9 + echo; n = int(.25 * SR); x[:, -n:] *= np.linspace(1, 0, n); return x

def main(names):
    OUT.mkdir(exist_ok=True)
    for name in names:
        memo.clear(); segs = [render(name, i) for i in range(len(SECS))]; ref = max(np.sqrt((s[:, :int(-TAIL * SR)] ** 2).mean()) for s in segs); k = .19 / ref
        for i, s in enumerate(segs):
            y = .96 * np.tanh(s * k / .96); rms = np.sqrt((y ** 2).mean())
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', str(OUT / f'{name}-{i}.mp3')], input=y.T.astype('<f4').tobytes(), check=True)
            print(name, i, SECS[i], f'{y.shape[1] / SR:.2f}s rms {20 * np.log10(rms):.1f} dB pico {np.abs(y).max():.2f}', flush=True)
if __name__ == '__main__': main(sys.argv[1:] or list(SONGS))
