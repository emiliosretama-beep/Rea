#!/usr/bin/env python3
"""Mezcla del reel: canción + efectos grabados de verdad + voz, según guion.json.
   python3 audio.py <carpeta_trabajo> <carpeta_sonidos> --pista <cancion> <bpm> <segundo_de_la_caida> [--sale nombre]
   Los sonidos se bajan con sonidos.py (no se guardan en el repo: su licencia no deja redistribuirlos sueltos)."""
import sys, json, os, subprocess, glob, numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
HERE = os.path.dirname(os.path.abspath(__file__)); W, SON = sys.argv[1], sys.argv[2]; G = json.load(open(os.environ.get('GUION', f'{HERE}/guion.json')))
SR = 48000; B = G['golpes'].get('beat', .4); DUR = G['dura']; N = int(DUR * SR); E = G['golpes']; L = pyln.Meter(SR); rng = np.random.default_rng(5)
verde, quiebre, choque, vuelve = E['verde'], E.get('quiebre'), E.get('choque'), E.get('vuelve')   # sin quiebre: canción seguida desde la caída
def arg(k, n=1, d=None): return sys.argv[sys.argv.index(k) + 1: sys.argv.index(k) + 1 + n] if k in sys.argv else d
def filt(x, f, k='low', o=2): return signal.sosfilt(signal.butter(o, np.array(f) / (SR / 2), k, output='sos'), x, axis=-1)
def lee(f, extra=''): return np.frombuffer(subprocess.run(f'ffmpeg -v error {extra} -i "{f}" -ac 2 -ar {SR} -f f32le -', shell=True, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float)
def buf(): return np.zeros((2, N))
def put(b, x, at, g=1.):
    i = int(round(at * SR)); s = max(0, -i); j = min(N, i + x.shape[1])
    if j > max(i, 0): b[:, max(i, 0):j] += x[:, s:j - i] * g
def reverb(x, d=1.2, k=5., lo=250, hi=7500):
    n = int(d * SR); ir = np.random.default_rng(1).standard_normal((2, n)) * np.exp(-np.arange(n) / SR * k); ir = filt(filt(ir, hi), lo, 'high'); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True)); return np.stack([signal.fftconvolve(x[c], ir[c])[:x.shape[1]] for c in (0, 1)])

# ---------- efectos grabados ----------
CACHE = {}
def sonido(n):
    if n not in CACHE:
        x = lee(glob.glob(f'{SON}/{n}.*')[0]); e = np.sqrt(signal.fftconvolve((x ** 2).mean(0), np.ones(2400) / 2400, 'same').clip(0)); CACHE[n] = (x * .25 / e.max(), int(np.argmax(np.sqrt(signal.fftconvolve((x ** 2).mean(0), np.ones(480) / 480, 'same').clip(0)))))
    return CACHE[n]
def efecto(b, e):
    x, pico = sonido(e['s']); v0 = e.get('v', 1.); v1 = e.get('v1', v0); ini = e.get('ini', 0.) * SR
    if e.get('rev'): x = x[:, ::-1]; pico = x.shape[1] - pico
    d = e.get('d', (x.shape[1] - ini) / SR / max(v0, v1)); n = int(d * SR); p = np.arange(n) / n; pos = ini + np.cumsum(v0 + (v1 - v0) * p ** e.get('curva', 1.)); pos = pos[pos < x.shape[1] - 2]; n = len(pos)
    if n < 100: return
    y = np.stack([np.interp(pos, np.arange(x.shape[1]), x[c]) for c in (0, 1)])
    if 'lo' in e: y = filt(y, e['lo'], 'high')
    if 'hi' in e: y = filt(y, e['hi'])
    if e.get('dist'): y = np.tanh(y * (1 + 6 * e['dist'])) / (1 + 2.2 * e['dist'])
    a, f = int(e.get('entra', .004) * SR), int(min(e.get('sale', .06), d * .5) * SR); y[:, :a] *= np.linspace(0, 1, a); y[:, -f:] *= np.linspace(1, 0, f) ** 1.4
    if 'pan' in e: q = np.linspace(e['pan'][0], e['pan'][1], n); m = y.mean(0); y = .45 * y + .8 * np.stack([m * np.cos((q + 1) * np.pi / 4), m * np.sin((q + 1) * np.pi / 4)])
    at = e['en'] - (np.searchsorted(pos, pico) / SR if e.get('al') == 'pico' else 0); put(b, y, at, e.get('g', 1.))
amb, gol, pur = buf(), buf(), buf()   # ambiente y motores | golpes | puro: el motor del juego tal cual, sin presencia ni eco
for e in G['sonidos']: efecto({'golpe': gol, 'puro': pur}.get(e.get('bus'), amb), e)
amb = amb + filt(amb, [1300, 5200], 'band', 1) * .8   # presencia: motores y tierra se oyen también en la bocina del celular
amb = amb + reverb(amb, .7, 8) * .1; gol = gol + reverb(gol, 1.3, 4.5) * .14; gol = np.tanh(gol * 1.15) / 1.05

# ---------- canción ----------
def pista(arch, bpm, caida):
    k = 60 / B / bpm; ini = max(0, caida - 8); x = lee(arch, f'-ss {ini} -t {max(45, DUR * 1.12 + 11):.1f}'); f = f'{W}/_{os.getpid()}.wav'; sf.write(f, x.T, SR); x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-af', f'rubberband=tempo={k}:transients=crisp', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float); os.remove(f); c = (caida - ini) / k; y = buf()
    def trozo(t0, t1, desde):
        i, n = int((c + desde * B) * SR), int((t1 - t0) * SR); z = x[:, max(0, i):max(0, i) + n].copy(); r = int(.006 * SR); z[:, :r] *= np.linspace(0, 1, r); z[:, -r:] *= np.linspace(1, 0, r); return z
    pre = trozo(0, verde, -verde / B); p = np.linspace(0, 1, pre.shape[1]) ** 2; put(y, pre if E.get('clara') else (filt(pre, 700) * (1 - p) + filt(pre, 5000) * p) * .7, 0)
    if quiebre is None:   # videos cortos: caída y seguido; 'apagada' = ratos con la canción detrás de una puerta
        z = trozo(verde, E['click'] + .02, 0)
        for a, b in E.get('apagada', []): i, j = int((a - verde) * SR), int((b - verde) * SR); z[:, i:j] = filt(z[:, i:j], 420)
        put(y, z, verde); cola = np.zeros((2, N)); i, j = int((E['click'] - .25) * SR), int(E['click'] * SR); cola[:, i:j] = y[:, i:j]; put(y, reverb(cola, 1.6, 3.6), 0, .9); return y
    put(y, trozo(verde, quiebre, 0), verde)
    q = trozo(quiebre, vuelve, (quiebre - verde) / B); m = int((choque - quiebre) * SR); q[:, :m] = filt(q[:, :m], 480); q[:, m:] = filt(q[:, m:], [150, 2200], 'band') * .75; put(y, q, quiebre)
    put(y, trozo(vuelve, E['click'] + .02, 32), vuelve); cola = np.zeros((2, N)); cola[:, int((E['click'] - .25) * SR):int(E['click'] * SR)] = y[:, int((E['click'] - .25) * SR):int(E['click'] * SR)]; put(y, reverb(cola, 1.6, 3.6), 0, .9); return y
arch, bpm, caida = arg('--pista', 3); mus = pista(arch, float(bpm), float(caida)); hueco = np.ones(N)
for a, b in [(verde - .34, verde), (E['click'] - .16, E['click'])] + ([(choque + .01, choque + .7), (vuelve - .1, vuelve)] if quiebre else []) + E.get('huecos', []): hueco[int(a * SR):int(b * SR)] = 0
mus = mus * signal.lfilter([.004], [1, -.996], hueco)

# ---------- voz ----------
vz = np.zeros(N)
for f in G['voz']: a, sr = sf.read(f'{W}/voz/{f["id"]}.wav'); a = a if sr == SR else signal.resample_poly(a, SR // np.gcd(SR, sr), sr // np.gcd(SR, sr)); i = int(f['en'] * SR); j = min(N, i + len(a)); vz[i:j] += a[:j - i]
if not G.get('voz_lista'):   # las voces que ya pasaron por pule_voz.sh no se vuelven a tratar
    vz = filt(vz, 90, 'high'); pres = filt(vz, [2200, 9000], 'band'); vz = vz - .25 * filt(vz, [180, 420], 'band') + 1.1 * pres + .35 * filt(np.tanh(pres * 9) / 9, 4500, 'high')   # clara y cerca del micrófono, como el reel de referencia
    sil = signal.lfilter([.004], [1, -.996], np.abs(filt(vz, [5500, 9500], 'band'))); vz = vz - filt(vz, [5500, 9500], 'band') * np.clip((sil - .02) * 14, 0, .6);   # suaviza las eses
    niv = np.sqrt(signal.lfilter([.0008], [1, -.9992], vz ** 2) + 1e-9); vz = vz * np.minimum(3.2, (.12 / np.maximum(niv, .02)) ** .5); vz = np.tanh(vz * 1.4) / 1.15
vz *= 10 ** ((-14.6 - L.integrated_loudness(vz)) / 20) if G['voz'] else 0   # hay videos sin voz
voz = np.stack([vz, vz]) + reverb(np.stack([vz, vz]), .45, 13) * .06
rad = np.zeros(N)   # la voz real del copiloto del juego, como por el intercomunicador
for r in G.get('copiloto', []):
    a = np.concatenate([np.concatenate([lee(f"{os.environ['COPILOTO']}/{k}.mp3").mean(0), np.zeros(int(.03 * SR))]) for k in r['ks']]); a = np.tanh(filt(filt(a / np.abs(a).max(), 380, 'high'), 3600) * 2.2) * .5 * r.get('g', 1); i = int(r['en'] * SR); j = min(N, i + len(a)); rad[i:j] += a[:j - i]
if rad.any(): rad *= 10 ** ((-15.6 - L.integrated_loudness(rad)) / 20)
voz = voz + np.stack([rad, rad]); vm = vz + rad
act = signal.lfilter([.00035], [1, -.99965], (np.abs(signal.lfilter([.01], [1, -.99], np.abs(vm))) > .012).astype(float)); act = np.clip(act * 1.3, 0, 1)
fuerza = signal.lfilter([.0004], [1, -.9996], np.abs(gol).max(0)); fuerza = np.clip(fuerza * 5, 0, 1)   # los golpes abren hueco en la música
m = mus * 10 ** ((-14.6 + E.get('mus_db', 0) - L.integrated_loudness(mus.T)) / 20)   # mus_db: música por debajo cuando manda el motor
def baja(x, a): medios = filt(x, [350, 4500], 'band'); return x - medios * a * .55 - x * a * .22   # quita sitio a la música justo donde está la voz
tens = np.ones(N); choque = choque or DUR; i0, i1 = int((choque - 1.2) * SR), int(choque * SR); tens[i0:i1] = np.linspace(.75, .42, i1 - i0); tens[int((choque - .1) * SR):int((choque - .03) * SR)] = .08   # se aguanta el aire antes del choque
tens = signal.lfilter([.01], [1, -.99], tens)
fx = (amb + pur) * tens * .33 + gol * .92
act2 = np.convolve(act, np.ones(int(.09 * SR)) / int(.09 * SR), 'same')
def master(x, obj=-13.4):
    x = filt(x, 32, 'high'); x = x - .35 * filt(x, 60); g = 10 ** ((obj - L.integrated_loudness(x.T)) / 20)
    for _ in range(5):
        up = signal.resample_poly(x * g, 4, 1, axis=1); T = .58; up = np.where(np.abs(up) > T, np.sign(up) * (T + .22 * np.tanh((np.abs(up) - T) / .22)), up); y = signal.resample_poly(up, 1, 4, axis=1); d = obj - L.integrated_loudness(y.T)
        if abs(d) < .15: break
        g *= 10 ** (d / 20)
    f = int(.35 * SR); y[:, -f:] *= np.linspace(1, 0, f) ** .7; return y
cama = (baja(m, act) * (1 - .55 * fuerza) * tens + fx) * (1 - .62 * act2)   # la voz manda: música y efectos bajan cuando habla
habla = act2 > .5 if G['voz'] else np.ones(N, bool); nv = lambda x: 20 * np.log10(np.sqrt((x[:, habla] ** 2).mean()) + 1e-6); print('voz por encima de lo demás al hablar: %.1f dB' % (nv(voz) - nv(cama)))
def brillo(x): P = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(x, 3072)[::1536] * np.hanning(3072), axis=1)) ** 2; fr = np.fft.rfftfreq(3072, 1 / SR); p = P.mean(0); return 10 * np.log10(p[(fr > 2000) & (fr < 7000)].sum() / p[(fr > 150) & (fr < 1000)].sum())
print('claridad de la voz %.1f dB (referencia -5.6)' % brillo(vz))
S = arg('--sale', 1, ['mezcla'])[0]
sf.write(f'{W}/{S}.wav', master(cama + voz).T, SR); sf.write(f'{W}/{S}_musica.wav', master(m).T, SR)
if '--efectos' in sys.argv: sf.write(f'{W}/solo_efectos.wav', master(fx, -15).T, SR); sf.write(f'{W}/solo_voz_efectos.wav', master(fx + voz, -15).T, SR)
print(S, 'listo; efectos', round(L.integrated_loudness(fx.T), 1), 'música', round(L.integrated_loudness(m.T), 1), 'voz', round(L.integrated_loudness(voz.T), 1))
