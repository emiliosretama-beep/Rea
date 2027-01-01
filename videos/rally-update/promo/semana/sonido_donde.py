#!/usr/bin/env python3
"""Sonido de «¿Es para Mac?». sonido_donde.py <W> <sfx>   Voz (W/voz), motor real de cada toma (W/mot), música del juego (W/mus.wav) y golpes de Mixkit. Deja W/mezcla.wav. Los tiempos son los de donde.html."""
import sys, json, glob, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
W, SF = sys.argv[1:3]; SR = 48000; D = 35.; N = int(D * SR); O = .15; V = {q['id']: q for q in json.load(open(W + '/voz/plan.json'))}; v = lambda k: V[k]['s'] + O; C = [0, 2.72, 5.24, 8.02, 14.28, 21.05, 28.18, 30.85, 35]; TC = json.load(open(W + '/t/pc.teclas.json'))
lee = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float)
filt = lambda x, f, k='low', o=2: signal.sosfilt(signal.butter(o, np.array(f) / (SR / 2), k, output='sos'), x, axis=-1)
B = {k: np.zeros((2, N)) for k in ('voz', 'motor', 'golpe', 'ui', 'mus')}
def pon(b, x, t, g=1.):
    i = int(round(t * SR)); s = max(0, -i); j = min(N, i + x.shape[1])
    if j > max(i, 0): B[b][:, max(i, 0):j] += x[:, s:j - i] * g
def orilla(x, a, z): x = x.copy(); n, m = max(1, int(a * SR)), max(1, int(z * SR)); x[:, :n] *= np.sin(np.linspace(0, np.pi / 2, n)); x[:, -m:] *= np.cos(np.linspace(0, np.pi / 2, m)); return x
MEM = {}
def sfx(n, t, d, g, ini=0., a=.005, z=.15, b='golpe'):
    if n not in MEM: x = lee(glob.glob(f'{SF}/{n}.*')[0]); MEM[n] = x / np.abs(x).max()
    pon(b, orilla(MEM[n][:, int(ini * SR):int((ini + d) * SR)], a, min(z, d / 2)), t, g)
def tono(t, f0, f1, d, g, tipo='sen'):   # burbujas, teclas y avisos, hechos aquí
    n = int(d * SR); u = np.arange(n) / SR; f = f0 * (f1 / f0) ** (u / d); ph = 2 * np.pi * np.cumsum(f) / SR; y = np.sin(ph) if tipo == 'sen' else np.sign(np.sin(ph)) * .5; y *= np.minimum(1, u / .004) * np.exp(-u / (d * .32)); pon('ui', np.stack([y, y]), t, g)
def clic(t, g, s=1): r = np.random.default_rng(s); n = int(.03 * SR); y = r.normal(size=n) * np.exp(-np.arange(n) / SR / .004); y = signal.sosfilt(signal.butter(2, [1500 / (SR / 2), 6500 / (SR / 2)], 'band', output='sos'), y); pon('ui', np.stack([y, y]), t, g)
def motor(c, ini, a, b, g=1., x=.14): y = lee(f'{W}/mot/motor_{c}.wav'); i = max(0, int((ini - x) * SR)); y = y[:, i:int((ini + b - a + x) * SR)]; y = y * np.clip(.13 / max(1e-4, np.sqrt((y ** 2).mean())), .5, 4.5); pon('motor', orilla(y, x, x * 1.5), a - (ini - i / SR), g)
vz = lee(W + '/voz/voz_donde.wav'); pon('voz', vz, O)
motor('fk', 8 / 30, 0, C[3], 1.); motor('fv', 12 / 30, C[3], C[4], .8)   # el motor sigue donde la carrera se ve difuminada atrás
motor('pc', 28 / 30, C[4], C[5], .8); motor('g3', 0, C[5], C[6], 1.); motor('aj', 14 / 30, C[6], C[7], .8); motor('pc', 96 / 30, C[7], D, .6)
# preguntas que brincan
for i, t in enumerate((.0, .92, 1.5, 1.98, 2.16, 2.33)): tono(t, 420 + 60 * i, 900 + 90 * i, .12, .32 if i < 3 else .22)
for t in (C[1], C[5], C[7]): sfx('Fast_air_sweep_transition', t - .22, .55, .55); sfx('Drum_deep_impact', t + .12, .6, .35)
for t in (C[2], C[3], C[4], C[6]): sfx('Air_woosh', t - .18, .6, .4)
for k, g in (('si1', .75), ('si2', .8), ('si3', .95)): sfx('Drum_deep_impact', v(k) - .02, .7, g, a=.001); sfx('Wood_hard_hit', v(k) - .02, .3, g * .35, a=.001)
for i in range(29): clic(5.55 + .85 * i / 29, .16 + .05 * (i % 3), i)   # se escribe la dirección
tono(6.8, 660, 660, .16, .2); tono(6.9, 990, 990, .25, .2)
sfx('Swirling_whoosh', 9.82, .7, .4); tono(10.36, 300, 220, .09, .3); tono(12.5, 700, 900, .07, .22); tono(12.86, 500, 520, .06, .2); tono(13.9, 620, 420, .1, .28)
an = [0] * 5
for f in range(28, 145):
    for i in range(5):
        if TC[f][i] and not an[i]: clic(C[4] + (f - 28) / 30, .3 if i == 4 else .17, f + i)
        an[i] = TC[f][i]
sfx('Air_woosh', 18.3, .6, .45); sfx('Drum_deep_impact', 18.78, .5, .4, a=.001); clic(19.5, .5, 7); tono(19.58, 523, 523, .12, .26); tono(19.68, 784, 784, .2, .26)
for i, t in enumerate((v('media') - .04, v('alta') + .98, v('ultra') - .04)): sfx('Speeding_swoosh', t - .3, .6, .3 + .05 * i); tono(t + .55, 440 * 1.26 ** i, 440 * 1.26 ** i, .2, .2)
sfx('Movie_trailer_epic_impact', v('ultra') + .5, 1.1, .42, ini=.9, a=.003, z=.7)
tono(28.72, 880, 880, .1, .1); tono(28.81, 660, 660, .16, .1)
for t, g in ((v('gratis') + .75, .5), (v('gratis') + 1., .6)): sfx('Drum_deep_impact', t, .6, g, a=.001)
sfx('Huge_crowd_cheering_victory', C[7], D - C[7], .12, ini=.6, a=.3, z=1.)
lv = lambda x, l: x * 10 ** ((l - pyln.Meter(SR).integrated_loudness(x.T)) / 20)
mu = lee(W + '/mus.wav')[:, :N]; mu = np.pad(mu, ((0, 0), (0, N - mu.shape[1]))); mu = lv(mu, -23.5); mo = lv(B['motor'], -25.5); vo = lv(filt(B['voz'], 75, 'high'), -15.)
en = np.abs(vo).max(0); en = signal.filtfilt([.0008], [1, -.9992], np.clip(signal.filtfilt([.004], [1, -.996], en) / .05, 0, 1)); ba = 1 - .42 * np.clip(en, 0, 1); gs = np.interp(np.arange(N) / SR, [0, 2.3, 2.7, 5.2, 21, 21.3, 28, 28.3], [1.9, 1.9, 1, 1, 1, 1.6, 1.6, 1]); fin = np.interp(np.arange(N) / SR, [0, 33.6, 35], [1, 1, .15])
mz = vo + (mu * fin + mo * gs * fin) * ba + np.tanh(B['golpe']) * .55 * (1 - .3 * en) + B['ui'] * .55
mz *= 10 ** ((-14.2 - pyln.Meter(SR).integrated_loudness(mz.T)) / 20); p = np.maximum(1., np.abs(mz).max(0) / .8); k = int(.004 * SR); g = 1 / np.lib.stride_tricks.sliding_window_view(np.pad(p, (k, k), 'edge'), 2 * k + 1).max(1); g = signal.filtfilt([.012], [1, -.988], g); mz = mz * np.minimum(g, 1 / p); mz[:, -int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))
sf.write(W + '/mezcla.wav', mz.T, SR); print('LUFS', round(pyln.Meter(SR).integrated_loudness(mz.T), 1), 'dura', D)
