#!/usr/bin/env python3
"""Sonido del video de cine: motores grabados de verdad (paquetes Sonniss GDC, licencia libre para videos y juegos, sin crédito), sin música ni voz.
   python3 cine_audio.py <guion.json> <carpeta_tomas> <carpeta_motores> <salida.wav>      Las capas salen de "capas" en el guion."""
import sys, json, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
G = json.load(open(sys.argv[1])); TT, MO, OUT = sys.argv[2:5]; SR = 48000; N = int(G['dura'] * SR); FPS = G['fps']; mezcla = np.zeros((2, N)); rev = np.zeros((2, N)); C = {}
def filt(x, f, k, o=2): return signal.sosfilt(signal.butter(o, np.array(f) / (SR / 2), k, output='sos'), x, axis=-1)
def src(n):
    if n not in C: x, sr = sf.read(f'{MO}/{n}.wav', always_2d=True); C[n] = x.T
    return C[n]
def oido(clip, s0, d, otro):   # distancia, lado y velocidad de acercamiento reales, cuadro por cuadro
    Q = json.load(open(f'{TT}/{clip}.son.json'))['cuadros']; t = np.arange(len(Q)) / FPS; p = np.array([q['p'] for q in Q]); g = np.array([q['g'] for q in Q]); c = np.array([(q['k2'][12:15] if otro else q['c']) for q in Q]); v = c - p; r = np.linalg.norm(v, axis=1); f = g - p; l = np.hypot(f[:, 0], f[:, 2]) + 1e-6; lado = (-f[:, 2] / l * v[:, 0] + f[:, 0] / l * v[:, 2]) / np.maximum(6, r)
    r = np.convolve(np.pad(r, 2, 'edge'), np.ones(5) / 5, 'valid'); vr = -np.gradient(r, 1 / FPS); T = s0 + np.arange(int(d * SR)) / SR; I = lambda y: np.interp(T, t, y); return I(r), np.clip(I(lado), -.85, .85), 343 / (343 - np.clip(I(vr), -70, 70))
for e in G['capas']:
    x = src(e['s']); d = e['d'] + e.get('cola', .05); n = int(d * SR); v = np.linspace(e.get('v', 1.), e.get('v1', e.get('v', 1.)), n)
    if 'geo' in e: r, lado, dop = oido(e['geo'], e.get('g0', 0), d, e.get('otro')); v = v * dop
    pos = e['ini'] * SR + np.cumsum(v); pos = np.clip(pos, 0, x.shape[1] - 2); y = np.stack([np.interp(pos, np.arange(x.shape[1]), x[min(k, len(x) - 1)]) for k in (0, 1)])
    if 'lo' in e: y = filt(y, e['lo'], 'high')
    if 'hi' in e: y = filt(y, e['hi'], 'low')
    k = np.sqrt((filt(y, [90, 6000], 'band') ** 2).mean()) + 1e-9; y = y / k * .1 * 10 ** (e.get('db', 0) / 20)   # todas parten del mismo nivel
    if 'geo' in e: y = y * np.clip(6.5 / (3 + r), .12, 1.5); m = y.mean(0); y = .4 * y + .75 * np.stack([m * np.cos((lado + 1) * np.pi / 4), m * np.sin((lado + 1) * np.pi / 4)])
    a, z = int(e.get('entra', .02) * SR), int(min(e.get('sale', .05), d * .6) * SR); y[:, :a] *= np.sin(np.linspace(0, np.pi / 2, a)); y[:, -z:] *= np.cos(np.linspace(0, np.pi / 2, z)); i = int(e['en'] * SR); j = min(N, i + n)
    if j > i: mezcla[:, i:j] += y[:, :j - i]; rev[:, i:j] += y[:, :j - i] * e.get('eco', .1)
ir = np.random.default_rng(3).standard_normal((2, int(1.5 * SR))) * np.exp(-np.arange(int(1.5 * SR)) / SR * 4.2); ir[:, :int(.018 * SR)] = 0; ir = filt(filt(ir, 3800, 'low'), 220, 'high'); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))   # bosque: rebote corto y oscuro
m = mezcla + np.stack([signal.fftconvolve(rev[c], ir[c])[:N] for c in (0, 1)]); m = filt(m, 38, 'high'); m = m + filt(m, [1400, 4800], 'band', 1) * .35   # presencia para la bocina del teléfono
M = pyln.Meter(SR); g = 1.
for _ in range(8):
    y = np.tanh(m * g * 1.5) / 1.5; k = M.integrated_loudness(y.T); g *= 10 ** ((G.get('lufs', -14.5) - k) / 20)
    if abs(k - G.get('lufs', -14.5)) < .1: break
f = int(.25 * SR); y[:, -f:] *= np.linspace(1, 0, f) ** .8; sf.write(OUT, y.T, SR); print('listo', round(k, 1), 'LUFS, pico', round(20 * np.log10(np.abs(y).max()), 1))
T = G['tomas']; print([(t['clip'], round(20 * np.log10(np.sqrt((y[:, int(t['en'] * SR):int((T[i + 1]['en'] if i + 1 < len(T) else G['dura']) * SR)] ** 2).mean()) + 1e-9), 1)) for i, t in enumerate(T)])
