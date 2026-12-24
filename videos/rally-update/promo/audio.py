#!/usr/bin/env python3
"""Música (phonk de carreras, 150 bpm, original y hecha en código) + efectos + voz, sincronizados con guion.json.
   python3 audio.py <carpeta_trabajo>  -> mezcla.wav, solo_voz_efectos.wav (para ponerle un sonido de moda en la app)
   Con música de un músico: --pista <archivo> <bpm> <segundo_de_la_caida> [--sale nombre]"""
import sys, json, os, subprocess, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]; G = json.load(open(f'{HERE}/guion.json'))
SR = 48000; B = .4; DUR = G['dura']; N = int(DUR * SR); rng = np.random.default_rng(11)
def T(d): return np.arange(int(d * SR)) / SR
def filt(x, f, k='low', o=2): return signal.sosfilt(signal.butter(o, np.array(f) / (SR / 2), k, output='sos'), x, axis=-1)
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def env(d, a=.002, k=8, r=.01): t = T(d); return np.minimum(1, t / a) * np.exp(-t * k) * np.minimum(1, (d - t) / r)
def noise(d): return rng.standard_normal(int(d * SR))
def buf(): return np.zeros((2, N))
def put(b, x, at, g=1., pan=0.):
    if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.414
    i = int(round(at * SR)); s = max(0, -i); j = min(N, i + x.shape[1])
    if j > max(i, 0): b[:, max(i, 0):j] += x[:, s:j - i] * g
def reverb(x, d=1.6, k=4., pre=.012, lo=300, hi=7000):
    n = int(d * SR); ir = rng.standard_normal((2, n)) * np.exp(-np.arange(n) / SR * k); ir = filt(filt(ir, hi), lo, 'high'); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
    y = np.stack([signal.fftconvolve(x[c], ir[c])[:N] for c in (0, 1)]); return np.roll(y, int(pre * SR), 1)
def saw(ph): return 2 * (ph % 1) - 1

# ---------- batería ----------
def kick(d=.34):
    t = T(d); f = 48 + 190 * np.exp(-t * 45) + 60 * np.exp(-t * 12); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9)
    x += filt(noise(d), 3500, 'high') * np.exp(-t * 260) * .5; return np.tanh(x * 3.2) * .9 * np.minimum(1, (d - t) / .02)
def snare(d=.3):
    t = T(d); x = (np.sin(2 * np.pi * 195 * t) + .6 * np.sin(2 * np.pi * 331 * t)) * np.exp(-t * 26) * .8 + filt(noise(d), [900, 9000], 'band') * np.exp(-t * 17) * 1.1
    for k in (.0, .011, .022): i = int(k * SR); x[i:] += filt(noise(d), [1100, 6000], 'band')[:len(x) - i] * np.exp(-t[:len(x) - i] * 75) * .8
    return np.tanh(x * 1.7) * .75
def hat(d=.06, k=70):
    t = T(d); x = sum(np.sign(np.sin(2 * np.pi * f * t)) for f in (3140, 4210, 5380, 6270, 8110, 9440)) * .12 + noise(d) * .5; return filt(x, 7200, 'high', 4) * np.exp(-t * k) * .7
def crash(d=2.2): t = T(d); return np.stack([filt(noise(d), 3000, 'high') * np.exp(-t * 2.2) for _ in (0, 1)]) * .35 * np.minimum(1, t / .002)
def boom(d=1.8): t = T(d); f = 34 + 70 * np.exp(-t * 9); return np.tanh((np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.4) + filt(noise(d), 400) * np.exp(-t * 14) * 1.5) * 2.2) * .85
def tom(m): t = T(.35); f = hz(m) * (1 + .8 * np.exp(-t * 22)); return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 2.4 + filt(noise(.35), 2500, 'high') * np.exp(-t * 120) * .4) * .7

# ---------- melodía ----------
def bell(m, d=.42, dr=2.4):   # cencerro tipo 808, afinado
    t = T(d); f = hz(m); a = np.sign(np.sin(2 * np.pi * f * t)) + np.sign(np.sin(2 * np.pi * f * 1.4983 * t)) * .8 + np.sign(np.sin(2 * np.pi * f * 2.005 * t)) * .25
    x = filt(a, [f * .9, min(9500, f * 7)], 'band'); e = np.minimum(1, t / .0015) * (.62 * np.exp(-t * 26) + .38 * np.exp(-t * 7)); return np.tanh(x * e * dr) * .5 * np.minimum(1, (d - t) / .03)
def bass808(m, d, desde=None):
    t = T(d); f = np.full(len(t), hz(m));
    if desde: f = hz(m) + (hz(desde) - hz(m)) * np.exp(-t * 18)
    f = f * (1 + .9 * np.exp(-t * 60)); ph = np.cumsum(f) / SR; x = np.sin(2 * np.pi * ph) * 1.5 + .25 * saw(ph)
    y = np.tanh(x * 3.4) * .8; y = filt(y, 2600) ; return y * np.minimum(1, t / .003) * np.exp(-t * 1.1) * np.minimum(1, (d - t) / .015)
def guitarra(m, d, mute=False):
    t = T(d); out = []
    for c in (0, 1):
        x = 0
        for iv, g in ((0, 1), (7, .9), (12, .7)):
            for det in (-.0028, .0021): x = x + g * saw(np.cumsum(np.full(len(t), hz(m + iv) * (1 + det * (1 + c * .35)))) / SR + rng.random())
        x = x * np.exp(-t * (16 if mute else 1.6)) + noise(d) * .3 * np.exp(-t * 150); x = np.tanh(filt(x, 90, 'high') * 2.6); x = np.tanh(filt(x, [110, 4300], 'band') * 1.8)
        x += .6 * filt(x, [650, 1500], 'band'); out.append(x * np.minimum(1, t / .002) * np.minimum(1, (d - t) / .012))
    return np.stack(out) * .5
S16 = B / 4
R1 = [(0, 76), (3, 76), (4, 79), (6, 76), (8, 74), (10, 71), (11, 74), (12, 76), (14, 77), (15, 76)]
R2 = [(0, 76), (3, 76), (4, 83), (6, 82), (8, 79), (10, 77), (11, 79), (12, 77), (14, 74), (15, 71)]
BAJO = [[(0, 28, 5), (6, 28, 3), (10, 31, 3), (14, 29, 2)], [(0, 28, 5), (6, 28, 3), (10, 26, 3), (13, 29, 3)]]
dr, me, ba, gu, fx = buf(), buf(), buf(), buf(), buf(); golpes = []
def K(at, g=1.): put(dr, kick(), at, .95 * g); golpes.append((at, g))
def compas(t0, i, nivel, beats=4):
    for s, m in (R1 if i % 2 == 0 else R2):
        if s < beats * 4:
            put(me, bell(m), t0 + s * S16, .62, pan=.18 * (-1) ** s)
            if nivel >= 2: put(me, bell(m + 12, .3, 1.6), t0 + s * S16, .2, pan=-.3 * (-1) ** s)
    ks = (0, 6, 10) if nivel < 2 else (0, 3, 6, 10, 13)
    for s in ks:
        if s < beats * 4: K(t0 + s * S16)
    for s in (4, 12):
        if s < beats * 4: put(dr, snare(), t0 + s * S16, .8)
    for s in range(beats * 4):
        put(dr, hat(), t0 + s * S16 + (.012 if s % 2 else 0), (.42 if s % 4 == 2 else .24) * (1.2 if nivel >= 2 else 1), pan=.25 * (-1) ** s)
        if s % 4 == 2: put(dr, hat(.2, 16), t0 + s * S16, .3)
    if i % 2:   # redoble al final de cada segundo compás
        for q in range(4): put(dr, hat(.04, 90), t0 + (beats * 4 - 2) * S16 + q * S16 / 2, .4)
    for s, m, l in BAJO[i % 2]:
        if s < beats * 4: put(ba, bass808(m, min(l, beats * 4 - s) * S16, desde=m + 5 if s == 14 else None), t0 + s * S16, .62)
    acordes = [(0, 40, 3, 0), (3, 40, 1, 1), (4, 40, 1, 1), (6, 43, 2, 0), (8, 40, 1, 1), (10, 38, 3, 0), (13, 41, 3, 0)] if nivel >= 2 else [(0, 40, 2, 0), (6, 40, 1, 1), (8, 43, 2, 0), (14, 41, 2, 0)]
    for s, m, l, mu in acordes:
        if s < beats * 4: put(gu, guitarra(m, min(l, beats * 4 - s) * S16, mu), t0 + s * S16, .34 if nivel >= 2 else .22)
def subida(t0, t1, g=.5):
    d = t1 - t0; t = T(d); p = t / d; x = np.stack([noise(d), noise(d)]); y = np.zeros_like(x); M = 24
    for j in range(M):
        a, b = int(j * len(t) / M), int((j + 1) * len(t) / M); f = 300 * (30 ** (j / M)); y[:, a:b] = filt(x[:, max(0, a - 2000):b], [f, min(20000, f * 2.4)], 'band')[:, -(b - a):]
    ton = np.sin(2 * np.pi * np.cumsum(180 * 2 ** (p * 2.6)) / SR) * .25 * p; put(fx, (y * .8 + ton) * p ** 1.8, t0, g)
def chupon(at, d=.5, g=.6): put(fx, crash(d + .3)[:, :int(d * SR)][:, ::-1] * 2.2, at - d, g)
def redoble(t0, t1, g=.5):
    t = t0
    while t < t1 - 1e-3:
        p = (t - t0) / (t1 - t0); put(dr, snare(.16), t, g * (.35 + .75 * p)); t += S16 * (2 if p < .4 else 1 if p < .8 else .5)

# ---------- estructura ----------
E = G['golpes']; verde, quiebre, choque, vuelve, fin = E['verde'], E['quiebre'], E['choque'], E['vuelve'], E['fin']
put(fx, boom(), 0, .8); put(fx, crash(), 0, .5)
intro = buf()
for i, s0 in enumerate((0, 1.6)):   # riff apagado al principio, como detrás de una puerta
    for s, m in R1:
        if s0 + s * S16 < verde - .5: put(intro, bell(m - 12), s0 + s * S16, .7)
    for q in range(4):
        if s0 + q * B < verde - .5: put(intro, kick(), s0 + q * B, .8)
me += np.concatenate([filt(intro[:, :N], 700)], 1) * 1.1
for j, t in enumerate(E['rojos']):
    put(fx, boom(1.), t, .55 + .1 * j); x = T(.22); put(fx, np.sign(np.sin(2 * np.pi * 660 * x)) * .16 * np.minimum(1, (.22 - x) / .02), t, .8); put(gu, guitarra(28 + 12, .7), t, .3 + .07 * j)
subida(1.7, verde - .32, .5); redoble(2.4, verde - .4, .42); chupon(verde, .32, .5)
x = T(.55); put(fx, np.sign(np.sin(2 * np.pi * 1320 * x)) * .16 * np.minimum(1, (.55 - x) / .05), verde, .8)
def suelta(t): put(fx, boom(), t, .75); put(fx, crash(), t, .75)
suelta(verde); t = verde; i = 0
while t < quiebre - .01: compas(t, i, 1 if i < 3 else 2); t += 4 * B; i += 1
for q, m in enumerate((52, 50, 47, 45, 43, 40)): put(dr, tom(m), quiebre - 6 * S16 + q * S16, .6, pan=.5 - q * .2)
put(fx, crash(), verde + 12 * B, .5)
# choque: la música se ahoga, golpe y silencio
q = buf()
for s, m in R1[:8]: put(q, bell(m - 12), quiebre + s * S16, .7)
me += filt(q, 500) * .9
for h in range(3): put(ba, bass808(28, .3), quiebre + h * B, .4)
subida(quiebre, choque, .45); put(fx, boom(2.2), choque, 1.0)
t = vuelve - 5 * B
for h in range(5): put(ba, bass808((28, 28, 31, 29, 28)[h], .34), t + h * B, .42); put(gu, guitarra((40, 40, 43, 41, 40)[h], .32, h % 2), t + h * B, .24)
redoble(vuelve - 3 * B, vuelve - .1, .45); subida(vuelve - 4 * B, vuelve - .05, .5); chupon(vuelve, .35, .5)
suelta(vuelve); t = vuelve; i = 0
while t < fin - .01: compas(t, i, 2); t += 4 * B; i += 1
for q, m in enumerate((52, 50, 47, 45, 43, 40)): put(dr, tom(m), fin - 6 * S16 + q * S16, .6, pan=.5 - q * .2)
suelta(fin); compas(fin, 0, 2); compas(fin + 4 * B, 1, 2, beats=int(round((E['click'] - fin) / B)) - 4)
put(fx, boom(2.), E['click'], .8); put(fx, crash(), E['click'], .8); put(gu, guitarra(40, 1.5), E['click'], .5); put(me, bell(76, .9), E['click'], .5)

# ---------- mezcla de la música ----------
sc = np.ones(N)
for at, g in golpes:
    i = int(at * SR); n = int(.2 * SR); e = 1 - .75 * g * (1 - np.arange(n) / n) ** 1.5; j = min(N, i + n); sc[i:j] = np.minimum(sc[i:j], e[:j - i])
eco = np.roll(me, int(3 * S16 * SR), 1); eco[:, :int(3 * S16 * SR)] = 0
mus = dr * .95 + ba * sc * .8 + gu * sc * .85 + (me + eco[::-1] * .28) * (.4 + .6 * sc) * .85 + reverb(me * .8 + gu * .15, 1.4, 5) * .22 + reverb(dr * .5, .6, 10) * .1
def pista(arch, bpm, caida):   # canción de un músico: se ajusta a 150 bpm y su mejor golpe cae en el verde
    k = 150 / bpm; ini = max(0, caida - 5); raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(ini), '-t', '40', '-i', arch, '-af', f'rubberband=tempo={k}:transients=crisp', '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float); c = (caida - ini) / k; y = buf()
    def trozo(t0, t1, desde, g=1.):   # copia desde el pulso `desde` (contado desde la caída)
        i, n = int((c + desde * B) * SR), int((t1 - t0) * SR); z = x[:, max(0, i):max(0, i) + n].copy(); r = int(.006 * SR); z[:, :r] *= np.linspace(0, 1, r); z[:, -r:] *= np.linspace(1, 0, r); return z * g
    pre = trozo(0, verde, -verde / B); p = np.linspace(0, 1, pre.shape[1]) ** 2; put(y, (filt(pre, 550) * (1 - p) * 1.1 + filt(pre, 2600) * p) * .55, 0)   # apagada y se va abriendo
    put(y, trozo(verde, quiebre, 0), verde); q = trozo(quiebre, vuelve, (quiebre - verde) / B); m = int((choque - quiebre) * SR); q[:, :m] = filt(q[:, :m], 420) * 1.1; q[:, m:] = filt(q[:, m:], [160, 1700], 'band') * .75; put(y, q, quiebre)
    f = trozo(vuelve, E['click'] + .02, 32); put(y, f, vuelve); put(y, reverb(np.concatenate([np.zeros((2, int(E['click'] * SR) - 9600)), trozo(E['click'] - .2, E['click'], 32 + (E['click'] - vuelve) / B - .5), np.zeros((2, N - int(E['click'] * SR)))], 1)[:, :N], 1.5, 4), 0, .9)
    return y * 10 ** ((-16 - pyln.Meter(SR).integrated_loudness(y.T)) / 20)
if '--pista' in sys.argv: i = sys.argv.index('--pista'); mus = pista(sys.argv[i + 1], float(sys.argv[i + 2]), float(sys.argv[i + 3]))
mus = mus + fx * .42   # golpes graves, subidas, platos y pitidos del semáforo
hueco = np.ones(N)   # silencios justo antes de cada golpe grande
for a, b in ((verde - .36, verde), (choque + .02, choque + .62), (vuelve - .09, vuelve)): hueco[int(a * SR):int(b * SR)] = 0
hueco = signal.lfilter([.004], [1, -.996], hueco); mus = mus * hueco

# ---------- efectos ----------
sx = buf()
def motor(d, f0, f1, g=1., paso=None, cambio=None, curva=1.):
    t = T(d); p = t / d; f = f0 + (f1 - f0) * p ** curva
    if cambio: f = f * np.where(t > cambio, .72 + .28 * np.clip((t - cambio) / (d - cambio), 0, 1), 1)
    f = f * (1 + .012 * filt(noise(d), 30) * 6); amp = np.ones(len(t)); pan = np.zeros(len(t))
    if paso is not None:   # doppler al pasar junto a la cámara
        r = (t - paso) / .32; f = f * (1 - .13 * np.tanh(r)); amp = 1 / np.sqrt(1 + r ** 2 * 1.3); pan = np.tanh(r) * .8
    ph = np.cumsum(f) / SR; x = sum(np.sin(2 * np.pi * ph * h + h * .7) * a for h, a in ((.5, .7), (1, 1), (1.5, .55), (2, .7), (2.5, .3), (3, .45), (4, .35), (5, .2), (6, .18)))
    x = np.tanh(x * 1.5) + filt(noise(d), [500, 5000], 'band') * .35 * (.5 + .5 * np.sin(2 * np.pi * ph)); x = x + .8 * filt(x, [380, 900], 'band') + .4 * filt(x, [1900, 3200], 'band')
    x += np.sin(2 * np.pi * np.cumsum(f * 21 % 9000 + 2500) / SR) * .02; x = np.tanh(x * .8) * amp * np.minimum(1, t / .03) * np.minimum(1, (d - t) / .05)
    return np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)]) * 1.2 * g
def viento(d, c, g=1.): t = T(d); e = np.exp(-((t - c) / (.12 + .1 * (t > c))) ** 2); x = np.stack([noise(d), noise(d)]); return (filt(x, [250, 1800], 'band') + filt(x, [1800, 7000], 'band') * .5) * e * g
def grava(d, g=1.): x = noise(d) * (np.abs(filt(noise(d), 60)) * 9) ** 1.4; t = T(d); return filt(np.stack([x, np.roll(x, 700)]), [500, 6000], 'band') * g * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .08)
def lata(d=1.4):
    t = T(d); x = filt(noise(d), [200, 7000], 'band') * np.exp(-t * 13) * 1.6
    for f, k in ((173, 9), (262, 11), (417, 12), (689, 14), (1130, 17), (1873, 20), (2950, 24)): x += np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t * k) * .5
    for _ in range(26):   # vidrios y piezas
        i = int((.05 + rng.random() ** 1.5 * .9) * min(1, d * .7) * SR); f = rng.uniform(2200, 7500); m = min(len(t) - i, int(.12 * SR)); x[i:i + m] += np.sin(2 * np.pi * f * t[:m]) * np.exp(-t[:m] * 45) * rng.uniform(.05, .22)
    return np.tanh(x * 2.2) * .9
def corneta(f, d=.5): t = T(d); x = sum(saw(np.cumsum(np.full(len(t), f * k * (1 + .004 * np.sin(2 * np.pi * 6 * t)))) / SR) for k in (1, 1.26, 1.006)); return filt(np.tanh(x), [300, 3800], 'band') * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .05) * .4
def gente(d, g=1.):
    t = T(d); x = np.zeros((2, len(t)))
    for _ in range(46):
        f = rng.uniform(170, 420); v = np.cumsum(f * (1 + .05 * np.sin(2 * np.pi * rng.uniform(3, 6) * t + rng.random() * 6) + .15 * np.exp(-t * 3))) / SR; s = filt(saw(v + rng.random()), [rng.uniform(550, 800), rng.uniform(1100, 2600)], 'band') * np.clip(np.sin(np.pi * np.clip((t - rng.random() * .4) / (d * rng.uniform(.6, 1)), 0, 1)), 0, 1); pn = rng.uniform(-1, 1); x += np.stack([s * (1 - pn), s * (1 + pn)]) * .5
    return x / 9 * g
for e in G['efectos']:
    k, at, g = e['tipo'], e['en'], e.get('vol', 1.)
    y = dict(motor=lambda: motor(e['d'], e['f0'], e['f1'], paso=e.get('paso'), cambio=e.get('cambio'), curva=e.get('curva', 1)) * .5, viento=lambda: viento(e.get('d', .7), e.get('c', .35)) * .9, grava=lambda: grava(e['d']) * .5,
             choque=lambda: lata(), corneta=lambda: corneta(e.get('f', 440), e.get('d', .5)), gente=lambda: gente(e['d']), metal=lambda: np.tanh(lata(.35) * 1.2) * .5,
             click=lambda: filt(noise(.05), 1500, 'high') * env(.05, .0005, 90) * .8)[k]()
    put(sx, y, at, g)

# ---------- voz ----------
vz = np.zeros(N)
for f in G['voz']:
    a, sr = sf.read(f'{W}/voz/{f["id"]}.wav'); a = signal.resample_poly(a, 2, 1); i = int(f['en'] * SR); j = min(N, i + len(a)); vz[i:j] += a[:j - i]
vz = filt(vz, 85, 'high'); vz = vz + .35 * filt(vz, [2500, 6500], 'band') + .1 * filt(vz, [120, 260], 'band')
niv = np.sqrt(signal.lfilter([.0008], [1, -.9992], vz ** 2) + 1e-9); vz = vz * np.minimum(3.2, (.12 / np.maximum(niv, .02)) ** .55); vz = np.tanh(vz * 1.3) / 1.1
L = pyln.Meter(SR); vz *= 10 ** ((-15.2 - L.integrated_loudness(vz)) / 20)
act = signal.lfilter([.00035], [1, -.99965], (np.abs(signal.lfilter([.01], [1, -.99], np.abs(vz))) > .012).astype(float)); duck = 1 - .42 * np.clip(act * 1.3, 0, 1)
voz = np.stack([vz, vz]) + reverb(np.stack([vz, vz]), .5, 12) * .05
def master(x, obj=-13.):
    x = filt(x, 28, 'high'); g = 10 ** ((obj - L.integrated_loudness(x.T)) / 20)
    for _ in range(4):
        y = x * g; up = signal.resample_poly(y, 4, 1, axis=1); up = np.where(np.abs(up) > .5, np.sign(up) * (.5 + .25 * np.tanh((np.abs(up) - .5) / .25)), up); y = signal.resample_poly(up, 1, 4, axis=1); d = obj - L.integrated_loudness(y.T)
        if abs(d) < .15: break
        g *= 10 ** (d / 20)
    f = int(.35 * SR); y[:, -f:] *= np.linspace(1, 0, f) ** .7; return y
m = mus * 10 ** ((-16.5 - L.integrated_loudness(mus.T)) / 20)
SAL = sys.argv[sys.argv.index('--sale') + 1] if '--sale' in sys.argv else 'mezcla'
sf.write(f'{W}/{SAL}.wav', master(m * duck + sx * (.55 + .45 * duck) * .55 + voz).T, SR); sf.write(f'{W}/solo_voz_efectos.wav', master(sx * .6 + voz, -15).T, SR); sf.write(f'{W}/{SAL}_musica.wav', master(m).T, SR)
print('audio listo', DUR, 's')
