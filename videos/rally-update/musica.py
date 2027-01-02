#!/usr/bin/env python3
"""Música de rally (synth, hecha en código, sin derechos): python3 musica.py <segundos> <salida.wav> [bpm] [semilla] [full]
   "full": entra con todo desde el segundo 0 (videos cortos verticales)."""
import sys, numpy as np, soundfile as sf
from scipy import signal
SR = 44100
dur = float(sys.argv[1]); out = sys.argv[2]; BPM = float(sys.argv[3]) if len(sys.argv) > 3 else 126; rng = np.random.default_rng(int(sys.argv[4]) if len(sys.argv) > 4 else 7)
FULL = 'full' in sys.argv[5:]; N = int((dur + 1) * SR); mix = np.zeros(N); beat = 60 / BPM
def T(n): return np.arange(n) / SR
def place(x, at, g=1.0):
    i = int(at * SR)
    if i < 0 or i >= N: return
    j = min(N, i + len(x)); mix[i:j] += x[:j - i] * g
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def kick():
    n = int(.32 * SR); t = T(n); f = 45 + 120 * np.exp(-t * 28); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 11) * 1.1
def clap():
    n = int(.22 * SR); t = T(n); return hp(rng.standard_normal(n), 1200) * np.exp(-t * 20) * .55
def hat(o=False):
    n = int((.25 if o else .05) * SR); t = T(n); return hp(rng.standard_normal(n), 7000) * np.exp(-t * (14 if o else 90)) * .25
def saw(f, dur, g=1.0, cut=900):
    n = int(dur * SR); t = T(n); ph = (np.cumsum(np.full(n, f)) / SR) % 1; x = (2 * ph - 1) + .6 * (2 * ((ph * 1.007) % 1) - 1)
    return lp(x, cut) * np.minimum(1, t / .01) * np.minimum(1, (dur - t) / .03) * g
def pluck(f, dur=.28):
    n = int(dur * SR); t = T(n); x = np.sign(np.sin(2 * np.pi * f * t)) * .5 + np.sin(2 * np.pi * f * 2 * t) * .3
    return lp(x, 3200) * np.exp(-t * 14) * .5
CH = [(45, (57, 60, 64)), (41, (53, 57, 60)), (36, (55, 60, 64)), (43, (55, 59, 62))]   # Am F C G
bars = int(dur / (4 * beat)) + 2
for b in range(bars):
    t0 = b * 4 * beat; root, ch = CH[b % 4]; lvl = 2 if FULL else 0 if t0 < 5 else 1 if t0 < 12 else 2     # 0 ambiente · 1 ritmo · 2 completo
    place(saw(midi(ch[0]), 4 * beat, .16, 500), t0, 1); place(saw(midi(ch[1] + 12), 4 * beat, .09, 700), t0, 1)
    for s in range(16):
        ts = t0 + s * beat / 4
        if lvl >= 0 and s % 2 == 0: place(pluck(midi(ch[(s // 2) % 3] + 12)), ts, .5 if lvl == 0 else .9)
        if lvl >= 1:
            if s % 4 == 0: place(kick(), ts, .9)
            if s % 2 == 0: place(hat(s % 8 == 6), ts, 1)
            if s % 8 == 4: place(clap(), ts, 1)
        if lvl >= 2 and s in (0, 3, 6, 8, 11, 14): place(saw(midi(root), beat / 4 * 1.7, .3, 420), ts, 1)
fade = np.ones(N); fi = int((.02 if FULL else 1.5) * SR); fo = int(2.5 * SR); end = int(dur * SR)
fade[:fi] = np.linspace(0, 1, fi); fade[max(0, end - fo):end] = np.linspace(1, 0, min(fo, end)); fade[end:] = 0
mix = mix * fade; mix = lp(mix, 12000, 1); mix /= max(1e-6, np.max(np.abs(mix))); mix *= .85
sf.write(out, mix[:end], SR)
print('musica', round(len(mix[:end]) / SR, 1), 's')
