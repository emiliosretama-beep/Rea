#!/usr/bin/env python3
"""«Con los ojos cerrados»: una sola carrera continua. Al cerrar los ojos se ve la luz a través de los párpados y la carretera dibujada como línea de luz, primero desde el asiento y luego volando hasta la cámara de la toma que sigue.
   monta_ojos.py <W> [--cuadros 1.2,3 salida.jpg | --sale nombre]   Tiempos en segundos de la CARRERA (run.json); el video empieza en T0."""
import sys, os, json, math, subprocess, numpy as np, cv2
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from ojos_base import *
W = sys.argv[1]; arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d; cv2.setNumThreads(1); F = 30
PL = json.load(open(W + '/plan_ojos.json')); T0, T1 = PL['t0'], PL['t1']; n0 = round(T0 * F); NF = round((T1 - T0) * F); AB = PL['abierto']; B = json.load(open(W + '/bordes.json')); Q = json.load(open(W + '/run.json'))['Q']
DES = PL['desde']; CAM = {k: json.load(open(f'{W}/t/{k}.son.json'))['cuadros'] for k in list(DES) + ['cabR']}; DAT = {k: json.load(open(f'{W}/t/{k}.datos.json')) for k in DES}
suave = lambda p: p * p * (3 - 2 * p); lim = lambda x: max(0., min(1., x))
CAP = {}
def lee(k, i):
    c = CAP.setdefault(k, dict(v=cv2.VideoCapture(f'{W}/t/{k}.mp4'), pos=0, im=None)); i = max(0, min(int(c['v'].get(7)) - 1, i))
    if c['im'] is not None and c['pos'] - 1 == i: return c['im']
    if i < c['pos'] or i > c['pos'] + 40: c['v'].set(cv2.CAP_PROP_POS_FRAMES, i); c['pos'] = i
    while c['pos'] <= i: ok, c['im'] = c['v'].read(); c['pos'] += 1
    return c['im']
def toma(k, n):
    im = lee(k, n - DES[k]); g = PL.get('luz', {}).get(k); return cv2.LUT(im, (255 * (np.arange(256) / 255.) ** (1 / g)).round().astype(np.uint8)) if g else im
yy, xx = np.mgrid[0:Y, 0:X].astype(np.float32); CX = 1 - .34 * ((xx - X / 2) / (X / 2)) ** 2; VI = np.clip(1.15 - .75 * (((xx - X / 2) / X) ** 2 + ((yy - Y * .46) / Y) ** 2) * 2.2, .25, 1)[..., None]
def parpado(n):
    """la luz de la cabina a través de los párpados: roja, borrosa y viva (sube y baja con el sol y los árboles)"""
    q = n / 4; a = lee('cabR', int(q)).astype(np.float32); b = cv2.resize(a, (27, 48), interpolation=cv2.INTER_AREA); b = cv2.GaussianBlur(b, (0, 0), 3.2)
    L = (b @ np.float32([.11, .59, .30])) / 255; L = cv2.resize(L, (X, Y), interpolation=cv2.INTER_CUBIC); L = np.clip(L, 0, 1)[..., None] ** 1.25
    g = .9 + .1 * math.sin(n * .37) * math.sin(n * .11 + 1); return (np.float32([.032, .030, .085]) + L * np.float32([.10, .17, .74]) * g + L ** 3 * np.float32([.05, .22, .30])) * VI
def mezcla(A, C, p, d1):   # la cámara sale del asiento y da la vuelta alrededor del camino, subiendo, hasta la cámara de la toma que sigue
    g0, g1 = A[0] + A[3] * 24, C[0] + C[3] * d1; o0, o1 = A[0] - g0, C[0] - g1; es = lambda o: (math.atan2(o[2], o[0]), math.atan2(o[1], math.hypot(o[0], o[2])), np.linalg.norm(o))
    a0, e0, r0 = es(o0); a1, e1, r1 = es(o1); da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi; a, e, r = a0 + da * p, e0 + (e1 - e0) * p + .42 * math.sin(math.pi * p), r0 + (r1 - r0) * p; g = g0 + (g1 - g0) * p
    E = g + r * np.array([math.cos(e) * math.cos(a), math.sin(e), math.cos(e) * math.sin(a)]); z = g - E; z /= np.linalg.norm(z); u = A[2] * (1 - p) + C[2] * p if p in (0, 1) else np.array([0, 1., 0]); x = np.cross(z, u); x /= np.linalg.norm(x); return E, x, np.cross(x, z), z, A[4] * (1 - p) + C[4] * p
def faros(im, n, C, op):   # el carro, imaginado: dos luces rojas
    q = CAM['cabR'][n]['c']; m = Q[n][0]; i = int(np.clip(m - B['m0'], 0, len(B['p']) - 3)); d = np.array(B['p'][i + 2][1]) - np.array(B['p'][i][1]); d /= np.linalg.norm(d); s = np.array([-d[2], 0, d[0]]); o = np.zeros((Y // 4, X // 4, 3), np.float32)
    P, z = proy([np.array(q) - d * 1.8 + s * k + [0, .75, 0] for k in (-.62, .62)], C)
    for p, zz in zip(P, z):
        if zz > 2.5: cv2.circle(o, tuple(int(v / 4 * 8) for v in p), int(np.clip(60 / zz, 1, 12) * 8 / 2), (.25, .3, 1.), -1, cv2.LINE_AA, 3)
    o = o + 1.6 * cv2.GaussianBlur(o, (0, 0), 5); return im + cv2.resize(o, (X, Y)) * op
def cerrado(n, a, b, k):
    """ojos cerrados entre los cuadros a y b; k = toma con la que se abren"""
    im = parpado(n); u = (n - a) / max(1, b - a); A = camara(CAM['cabR'][n]); m = Q[n][0]; vuelo = min(b - a - 2, 40)
    if k is None: p, C = 0, A
    else: p = suave(lim((n - (b - vuelo)) / (vuelo - 2))); q = CAM[k][min(n, len(CAM[k]) - 1)]; C = mezcla(A, camara(q), p, float(np.linalg.norm(np.array(q['g']) - np.array(q['p'])))) if p < 1 else camara(q)
    al = 16 + 95 * suave(lim((n - a) / 30)); L = linea(C, B, m - (2 if p < .2 else 14), m + al, .95 * lim((n - a) / 6))
    if L is not None: im = im + acerca(L, k, p) * np.float32([.82, .95, 1.])
    return faros(im, n, C, lim(p * 1.6 - .5)) if p > .3 else im
def acerca(im, k, p=1.):   # recorte de una toma (plan: zoom {toma: [cuánto, x, y]}): quita lo que estorba en la orilla
    q = PL.get('zoom', {}).get(k)
    if not q or p <= 0: return im
    z = 1 + (q[0] - 1) * p; return cv2.warpAffine(im, np.float32([[z, 0, X * q[1] * (1 - z)], [0, z, Y * q[2] * (1 - z)]]), (X, Y), flags=cv2.INTER_CUBIC)
def abre(n):
    """(apertura 0..1, toma, a, b, siguiente)"""
    for j, (a, b, k) in enumerate(AB):
        fa, fb = round(a * F), round(b * F)
        if fa <= n < fb: return 1., k, fa, fb, j
    return 0., None, 0, 0, -1
IM = {}; LT = {q['id']: q for q in json.load(open(W + '/txt/lista.json'))}
def letras(im, n):
    for a, b, i, *o in PL['letreros']:
        fa, fb = round(a * F), round(b * F)
        if not fa <= n < fb: continue
        if i not in IM: q = cv2.imread(f'{W}/txt/{i}.png', -1).astype(np.float32); q[..., :3] *= q[..., 3:] / 255; IM[i] = q
        q = IM[i]; h, w = q.shape[:2]; u, v = n - fa, fb - 1 - n; s = (o[0] if o else 1.) * ([1.22, 1.08, .985, .995][u] if u < 4 and a > T0 else 1.) * (1 + .0005 * u); op = min(1., .4 + .3 * u if a > T0 else 1.) * (1. if v >= 3 or fb >= n0 + NF else (v + 1) / 4)
        o_ = cv2.warpAffine(q, np.float32([[s, 0, X / 2 - w * s / 2], [0, s, LT[i]['y'] - h * s / 2]]), (X, Y), flags=cv2.INTER_LINEAR) * op; im = im * (1 - o_[..., 3:] / 255) + o_[..., :3]
    return im
CI, AP = 5, 7   # cuadros que tarda en cerrar y en abrir
def hace(t):
    n = t + n0; op, k, fa, fb, j = abre(n); nx = next((q for q in AB if round(q[0] * F) > n), None); an = [q for q in AB if round(q[1] * F) <= n]
    ca = round(an[-1][1] * F) if an else n0; cb = round(nx[0] * F) if nx else n0 + NF
    if k is None: im = cerrado(n, ca, cb, nx[2] if nx else None); ab = 0.
    else:
        pega = j > 0 and abs(AB[j - 1][1] - AB[j][0]) < 1e-6; sig = j + 1 < len(AB) and abs(AB[j + 1][0] - AB[j][1]) < 1e-6   # dos tomas seguidas con los ojos abiertos: corte directo
        x = 1. if pega or (j == 0) else lim((n - fa + 1) / AP); y = 1. if sig else lim((fb - n) / CI); ab = min(suave(x), suave(y)); r = toma(k, n).astype(np.float32) / 255
        if j > 0 and not pega and n - fa < 14:
            L = linea(camara(CAM[k][n]), B, Q[n][0] - 14, Q[n][0] + 110, 1 - (n - fa) / 14); r = r + (0 if L is None else L * np.float32([.82, .95, 1.]) * .9)
        r = acerca(r, k)
        if ab < 1:
            bl = (1 - ab) * 16; r = cv2.GaussianBlur(r, (0, 0), bl) if bl > .6 else r; r = r * (1 + .35 * (1 - ab) if x < 1 else 1.); ce = cerrado(n, fa - 40, fa, k) if x < 1 else parpado(n); hh = ab * Y * .74; d = hh * CX - np.abs(yy - Y * .48); m = np.clip(d / (40 + 120 * ab) + .0, 0, 1)[..., None]; m = m * m * (3 - 2 * m); r = ce * (1 - m) + r * m
        im = r
    im = letras(np.clip(im, 0, 1.6) * 255, n); g = np.random.default_rng(n).normal(0, 1.6 if ab < 1 else 0, (Y // 2, X // 2, 1)).astype(np.float32) if ab < 1 else None
    if g is not None: im = im + cv2.resize(g, (X, Y), interpolation=cv2.INTER_LINEAR)[..., None]   # grano: sin esto el degradado oscuro hace escalones
    return np.clip(im, 0, 255).astype(np.uint8)
def tramo(q):
    a, b, o = q; ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{X}x{Y}', '-r', '30', '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', 'fast', '-crf', '15', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-g', '30', o], stdin=subprocess.PIPE)
    for t in range(a, b): ff.stdin.write(hace(t).tobytes())
    ff.stdin.close(); ff.wait(); return o
if __name__ == '__main__':
    print(f'{NF} cuadros, {NF / F:.2f} s')
    if '--cuadros' in sys.argv:
        L = [round(float(x) * F) - n0 for x in arg('--cuadros').split(',')]; o = sys.argv[sys.argv.index('--cuadros') + 2]
        with Pool(4) as p: R = p.map(hace, L, 1)
        c = min(10, len(L)); R = [cv2.resize(r, (240, 427), interpolation=cv2.INTER_AREA) for r in R] + [np.zeros((427, 240, 3), np.uint8)] * (-len(L) % c); cv2.imwrite(o, np.vstack([np.hstack(R[i:i + c]) for i in range(0, len(R), c)])); sys.exit()
    os.makedirs(W + '/p', exist_ok=True); n = arg('--sale', 'mudo'); C = [round(NF * i / 24) for i in range(25)]
    i0 = int(arg('--parte', 0)); R = [f'{W}/p/{n}_{i:03d}.mp4' for i in range(24)]   # --parte 20: rehace solo de esa parte (de 24) en adelante
    with Pool(4) as p: p.map(tramo, [(C[i], C[i + 1], R[i]) for i in range(i0, 24)], 1)
    open(f'{W}/p/{n}.txt', 'w').write(''.join(f"file '{r}'\n" for r in R)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{W}/p/{n}.txt', '-c', 'copy', f'{W}/{n}.mp4'], check=True); print(f'{W}/{n}.mp4')
