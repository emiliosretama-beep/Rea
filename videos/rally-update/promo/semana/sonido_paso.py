#!/usr/bin/env python3
"""Sonido de «Entra en Suecia, sale en Grecia» (plan_paso.json) y de «Entra rápido» (plan_ras.json). sonido_paso.py <W> <sfx> <canción.wav> <segundo del golpe en la canción>   Deja W/mezcla.wav. Antes del cambio solo se oye el juego; la canción entra en el cambio."""
import sys, json, glob, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
W, SF, CAN, G = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4]); SR = 48000; F = 30; import os; RAS = os.path.exists(W + '/ras_plan.json'); P = json.load(open(W + ('/plan_ras.json' if RAS else '/plan_paso.json'))); D = P['NF'] / F; N = int(D * SR)
lee = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float)
B = {k: np.zeros((2, N)) for k in ('motor', 'gente', 'golpe', 'mus')}
def pon(b, x, t, g=1.):
    i = int(round(t * SR)); s = max(0, -i); j = min(N, i + x.shape[1])
    if j > max(i, 0): B[b][:, max(i, 0):j] += x[:, s:j - i] * g
def orilla(x, a, z): x = x.copy(); n, m = max(1, int(a * SR)), max(1, int(z * SR)); x[:, :n] *= np.sin(np.linspace(0, np.pi / 2, n)); x[:, -m:] *= np.cos(np.linspace(0, np.pi / 2, m)); return x
def sfx(b, n, t, d, g, ini=0., a=.01, z=.15): x = lee(glob.glob(f'{SF}/{n}.*')[0]); x = x / np.abs(x).max(); pon(b, orilla(x[:, int(ini * SR):int((ini + d) * SR)], a, min(z, d / 2)), t, g)
def tramo(c, s, a, b, x0=.05, x1=.12): x = lee(f"{W}/mot/motor_{c}.wav"); i = max(0, int((s / F - x0) * SR)); y = x[:, i:int((s / F + (b - a) / F + x1) * SR)]; y = y * np.clip(.13 / max(1e-4, np.sqrt((y ** 2).mean())), .5, 4.5); pon('motor', orilla(y, x0 if a else .01, x1), a / F - (s / F - i / SR))
T = []
if RAS:   # «Entra rápido»: una toma por país, se cruzan en la frontera
    P['P'] = []
    for q in json.load(open(W + '/ras_plan.json')):
        a, b = max(0, q['e']), min(P['NF'], q['s']); tramo(q['k'], a - q['g0'], a, b)
        if a > 0: T.append(a / F)
for q in P['P']: k = q['c'] - q['tc']; tramo(q['a'], q['t0'] + k, q['t0'], q['tc']); tramo(q['b'], q['tc'] + k, q['tc'], q['t1']); T.append(q['tc'] / F)
t1 = T[0]; can = lee(CAN); y = can[:, int(G * SR):int((G + D - t1) * SR)]; pon('mus', orilla(y / np.abs(y).max(), .002, .35), t1 - .01)
sfx('gente', 'Winter_wind_loop', 0, t1, .22, ini=1., a=.05, z=.05); sfx('gente', 'Cheering_crowd_loud_whistle', .5, t1 - .5, .16, ini=1.2, a=.5, z=.05); sfx('gente', 'Huge_crowd_cheering_victory', t1, D - t1, .16, ini=.6, a=.02, z=.4)
sfx('golpe', 'Cinematic_trailer_riser', t1 - 1.3, 1.24, .3, a=.5, z=.03); sfx('golpe', 'Movie_trailer_epic_impact', t1 - .02, 1.2, .5, ini=.9, a=.003, z=.8)
for t in T: sfx('golpe', 'Fast_air_sweep_transition', t - .2, .5, .45)
if RAS: sfx('golpe', 'Deep_air_woosh', 9.6, .9, .6); sfx('golpe', 'Big_cinematic_impact', (56 + 15 * 15.87) / F, 1.2, .35, ini=2.05, a=.003, z=.6)
lv = lambda x, l: x * 10 ** ((l - pyln.Meter(SR).integrated_loudness(x.T)) / 20)
mot = lv(B['motor'], -15); u = np.arange(N) / SR; mot *= np.interp(u, [0, t1 - .1, t1, t1 + .1, D], [1.15, 1.15, .75, .62, .62])
mz = mot + B['gente'] + np.tanh(B['golpe']) + lv(B['mus'], -14.5); mz *= 10 ** ((-14.2 - pyln.Meter(SR).integrated_loudness(mz.T)) / 20)
p = np.maximum(1., np.abs(mz).max(0) / .8); k = int(.004 * SR); g = 1 / np.lib.stride_tricks.sliding_window_view(np.pad(p, (k, k), 'edge'), 2 * k + 1).max(1); g = signal.filtfilt([.012], [1, -.988], g); mz = mz * np.minimum(g, 1 / p); mz[:, -int(.2 * SR):] *= np.linspace(1, 0, int(.2 * SR)); sf.write(W + '/mezcla.wav', mz.T, SR); print('LUFS', round(pyln.Meter(SR).integrated_loudness(mz.T), 1), 'dura', round(D, 2))
