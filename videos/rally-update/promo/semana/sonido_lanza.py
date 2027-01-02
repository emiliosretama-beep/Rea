#!/usr/bin/env python3
"""Sonido del lanzamiento: sin voz y sin canción. El motor es el del juego (motor_juego.cjs), los toques y la cuenta regresiva repiten sus osciladores, y la gente y los golpes son de Mixkit (prepara.sh).
   sonido_lanza.py <W> <motores> <sfx>   lee W/plan.json, W/ui_plan.json y W/ui.mp4.toques.json; deja W/mezcla.wav"""
import sys, json, glob, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
W, MO, SF = sys.argv[1:4]; SR = 48000; F = 30; P = json.load(open(W + '/plan.json')); U = json.load(open(W + '/ui_plan.json')); TQ = json.load(open(W + '/ui.mp4.toques.json')); D = P['NF'] / F; N = int(D * SR)
lee = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float)
filt = lambda x, f, k='low', o=2: signal.sosfilt(signal.butter(o, np.array(f) / (SR / 2), k, output='sos'), x, axis=-1)
B = {k: np.zeros((2, N)) for k in ('motor', 'gente', 'golpe', 'ui', 'mus')}
def pon(b, x, t, g=1.):
    i = int(round(t * SR)); s = max(0, -i); j = min(N, i + x.shape[1])
    if j > max(i, 0): B[b][:, max(i, 0):j] += x[:, s:j - i] * g
def orilla(x, a, z): x = x.copy(); n, m = int(a * SR), int(z * SR); x[:, :n] *= np.sin(np.linspace(0, np.pi / 2, max(1, n))); x[:, -m:] *= np.cos(np.linspace(0, np.pi / 2, max(1, m))); return x
C = {}
def sfx(b, n, t, d, g, ini=0., a=.01, z=.15, hi=None, lo=None, v=1.):
    if n not in C: x = lee(glob.glob(f'{SF}/{n}.*')[0]); C[n] = x / np.abs(x).max()
    x = C[n][:, int(ini * SR):int((ini + d * v) * SR)]
    if v != 1: x = np.stack([np.interp(np.arange(0, x.shape[1], v), np.arange(x.shape[1]), c) for c in x])
    if hi: x = filt(x, hi)
    if lo: x = filt(x, lo, 'high')
    pon(b, orilla(x, a, min(z, d / 2)), t, g)
# motores: cada toma con el suyo; se cruzan .13 s alrededor del corte, igual que la imagen
X = .13
for q in P['TL']:
    x = lee(f"{MO}/motor_{q['c']}.wav"); s, a, b = q['s'] / F, q['a'] / F, q['b'] / F; i = max(0, int((s - X) * SR)); pre = s - i / SR; y = x[:, i:int((s + b - a + X) * SR)]; y = y * np.clip(.13 / max(1e-4, np.sqrt((y ** 2).mean())), .5, 4.5); pon('motor', orilla(y, max(.004, pre * 2 if a else .004), 2 * X), a - pre)
def osc(t, tipo, tr, g, d):   # mismos osciladores del juego (Snd.ui y Snd.beep)
    n = int((d + .05) * SR); u = np.arange(n) / SR; f = np.zeros(n)
    for a, h in tr: f[u >= a] = h
    ph = np.cumsum(f) / SR; y = (2 * np.abs(2 * (ph % 1) - 1) - 1) if tipo == 'tri' else np.sign(np.sin(2 * np.pi * ph)); e = np.where(u < .008, 1e-4 * (g / 1e-4) ** (u / .008), g * (1e-4 / g) ** np.clip((u - .008) / (d - .008), 0, 1)); y = y * e; pon('ui', np.stack([y, y]), t)
for t, _, _, s in TQ:
    t += P['UI0'] / F; osc(t, 'tri', [(0, 880), (.045, 1320)], .30, .13)
for i, c in enumerate(U['bips']): osc((P['UI0'] + c) / F, 'sq', [(0, 520 if i < len(U['bips']) - 1 else 1040)], .20 if i < len(U['bips']) - 1 else .24, .18 if i < len(U['bips']) - 1 else .45)
exec(open(__import__('os').path.dirname(__import__('os').path.abspath(__file__)) + '/' + __import__('os').environ.get('EFECTOS', 'efectos_lanza.py')).read())   # la gente y los golpes de este montaje
def nivel(b, lufs):
    m = pyln.Meter(SR); l = m.integrated_loudness(B[b].T); return B[b] * 10 ** ((lufs - l) / 20) if np.isfinite(l) else B[b]
mot = nivel('motor', float(__import__('os').environ.get('MOTOR', -16.5))); mot = mot + filt(mot, [1300, 5200], 'band', 1) * .35; ge = B['gente']; mu = filt(B['mus'], 35, 'high'); vz = np.zeros((2, N))   # voz (opcional): W/voz_plan.json = {"wav":…, "f":[[desde, hasta, cuándo], …]}; lo demás baja 7 dB mientras habla
import os
if os.path.exists(W + '/voz_plan.json') and '--sinvoz' not in sys.argv:
    VP = json.load(open(W + '/voz_plan.json')); x = lee(VP['wav'])
    for a_, b_, t_ in VP['f']: y = orilla(x[:, int(max(0, a_ - .05) * SR):int((b_ + .12) * SR)], .03, .08); i = int((t_ - min(.05, a_)) * SR); i = max(0, i); vz[:, i:i + y.shape[1]] += y[:, :N - i]
    vz *= 10 ** ((float(os.environ.get('VOZ', -14.5)) - pyln.Meter(SR).integrated_loudness(vz.T)) / 20); en = np.convolve(np.abs(vz).max(0), np.ones(int(.12 * SR)) / int(.12 * SR), 'same'); ba = 1 - float(os.environ.get('BAJA', .55)) * np.clip(en / .035, 0, 1); 
    if os.environ.get('SUAVE'):   # reducción natural: junta las frases cercanas (menos de JUNTA s) y baja y sube despacio (SUAVE s), sin bombeo
        on = np.zeros(N + 1); J = float(os.environ.get('JUNTA', .9)); Q = sorted([t_, t_ + b_ - a_] for a_, b_, t_ in VP['f']); R = [Q[0]]
        for x_, y_ in Q[1:]: R[-1][1:] = [y_] if x_ - R[-1][1] < J else R[-1][1:]; R += [] if R[-1][1] == y_ else [[x_, y_]]
        for x_, y_ in R: on[max(0, int((x_ - .05) * SR)):int((y_ + .05) * SR)] = 1
        h_ = int(float(os.environ['SUAVE']) * SR); w_ = np.hanning(2 * h_ + 1); ba = 1 - float(os.environ.get('BAJA', .55)) * np.clip(signal.fftconvolve(np.pad(on[:N], h_, 'edge'), w_ / w_.sum(), 'valid'), 0, 1)
    else: ba = signal.filtfilt([.0006], [1, -.9994], ba)
    if os.environ.get('HUECO'):   # además de bajar, le quita al resto las frecuencias donde se entiende la voz (600 a 5000 Hz), solo mientras habla
        so = signal.butter(2, [float(v_) / (SR / 2) for v_ in os.environ.get('HUECO_HZ', '600,5000').split(',')], 'band', output='sos'); hu = float(os.environ['HUECO']) * np.clip((1 - ba) / max(1e-6, float(os.environ.get('BAJA', .55))), 0, 1)
        mot, ge, mu = [x - signal.sosfiltfilt(so, x, axis=-1) * hu for x in (mot, ge, mu)]; B['golpe'] = B['golpe'] - signal.sosfiltfilt(so, B['golpe'], axis=-1) * hu
    _h = np.abs(vz).max(0) > .02; _k = lambda x: pyln.Meter(SR, block_size=.2).integrated_loudness(x[:, _h].T); _m0 = nivel('motor', float(os.environ.get('MOTOR', -16.5))); _m0 = _m0 + filt(_m0, [1300, 5200], 'band', 1) * .35
    mot, ge, mu = mot * ba, ge * ba, mu * ba; B['golpe'] *= ba; B['ui'] *= ba
    print('el motor baja', round(_k(_m0) - _k(mot), 1), 'LU mientras habla; voz', round(_k(vz) - _k(mot), 1), 'LU arriba del motor')
_r = lambda x: round(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), 1); print('motor', _r(mot), 'música', _r(mu), 'gente', _r(ge), 'golpes', _r(B['golpe']))   # qué tanto pesa cada cosa
mz = vz + mot + ge + mu + np.tanh(B['golpe'] * 1.1) / 1.05 + filt(B['ui'], 9000)
mz = mz * (1 - .0 * mz); l = pyln.Meter(SR).integrated_loudness(mz.T); mz *= 10 ** ((-14.2 - l) / 20)
def limita(x, tope=.86):   # limitador suave con 4 ms de adelanto
    p = np.maximum(1., np.abs(x).max(0) / tope); k = int(.004 * SR); from_ = np.lib.stride_tricks.sliding_window_view(np.pad(p, (k, k), 'edge'), 2 * k + 1)[::1].max(1); g = 1 / from_; g = signal.filtfilt([.012], [1, -.988], g); return x * np.minimum(g, 1 / p)
mz = limita(mz); mz[:, -int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR)); sf.write(W + '/mezcla.wav', mz.T, SR); print('LUFS', round(pyln.Meter(SR).integrated_loudness(mz.T), 1), 'pico', round(float(np.abs(mz).max()), 3), 'dura', round(D, 2))
