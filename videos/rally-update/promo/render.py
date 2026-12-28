#!/usr/bin/env python3
"""Montador del promo vertical: cámara viva, desenfoque de movimiento (flujo óptico), golpes de zoom, sacudidas, transiciones y textos.
   python3 render.py <carpeta_trabajo> <carpeta_clips> [--desde s --hasta s] [--cuadros 1.2,3.4]"""
import sys, os, json, subprocess, math, numpy as np, cv2
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__)); W, M = sys.argv[1], sys.argv[2]; X, Y = 1080, 1920; CX = 490   # centro de la zona libre de botones (x 64 a 896, y 240 a 1490)
G = json.load(open(os.environ.get('GUION', f'{HERE}/guion.json'))); TM = G['tomas']; FPS = G.get('fps', 30); NF = int(round(G['dura'] * FPS)); GO = {'rojos': [], 'choque': 1e9, 'vuelve': 1e9, **G['golpes']}; B = G['golpes'].get('beat', .4)
for i, s in enumerate(TM): s['fin'] = TM[i + 1]['en'] if i + 1 < len(TM) else G['dura']
cv2.setNumThreads(1); gx, gy = np.meshgrid(np.arange(X, dtype=np.float32), np.arange(Y, dtype=np.float32)); dis = None; caps = {}
r2 = ((gx - X / 2) / (X * .62)) ** 2 + ((gy - Y / 2) / (Y * .62)) ** 2; VIN = np.clip(1 - .3 * np.clip(r2 - .35, 0, None) ** 1.1, .45, 1)[..., None].astype(np.float32)
def fuente(clip, i):
    c = caps.setdefault(clip, {'cap': cv2.VideoCapture(f'{M}/{clip}.mp4'), 'pos': 0, 'buf': {}}); n = int(c['cap'].get(7)); i = max(0, min(n - 1, i))
    if i in c['buf']: return c['buf'][i]
    if i < c['pos'] or i > c['pos'] + 60: c['cap'].set(cv2.CAP_PROP_POS_FRAMES, i); c['pos'] = i
    while c['pos'] <= i: ok, f = c['cap'].read(); c['buf'][c['pos']] = f; c['pos'] += 1
    for k in [k for k in c['buf'] if k < i - 4]: del c['buf'][k]
    return c['buf'][i]
def flujo(a, b):
    global dis
    if dis is None: dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    k = .25; A, C = (cv2.cvtColor(cv2.resize(q, None, fx=k, fy=k, interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2GRAY) for q in (a, b)); f = dis.calc(A, C, None); f = cv2.GaussianBlur(f, (0, 0), 2)
    return cv2.resize(f, (X, Y), interpolation=cv2.INTER_LINEAR) / k
def lerp(ks, t):
    for (a, u), (b, v) in zip(ks, ks[1:]):
        if t <= b or b == ks[-1][0]: return u + (v - u) * (t - a) / (b - a), (v - u) / (b - a)
def ruido(t, s): return math.sin(t * 7.3 + s) * .5 + math.sin(t * 12.7 + s * 2.1) * .3 + math.sin(t * 23.9 + s * 3.7) * .2
FUERTES = [0, *GO['rojos'], GO['verde'], GO['choque'], GO['vuelve'], GO['fin'], GO['click']]
def camara(s, t):   # escala, dx, dy, giro en el instante t
    if s.get('quieta'): return 1., 0., 0., 0.   # cámara de TV fija
    u = t - s['en']; d = s['fin'] - s['en']; p = min(1, max(0, u / d)); z0, z1 = s.get('z', [1.1, 1.2]); z = z0 + (z1 - z0) * (1 - (1 - p) ** 2)
    z *= 1 + .13 * s.get('golpe', .6) * math.exp(-max(0, u) / .075)
    beat = (t - GO['verde']) % B
    if not G.get('calma') and t >= GO['verde'] and not GO['choque'] - 1.2 <= t < GO['vuelve']: z *= 1 + .022 * math.exp(-beat / .08)
    am, rot = (1.2, .06) if G.get('calma') else (5., .25)   # calma: sin latido de zoom y casi sin temblor (persecuciones largas)
    for g in FUERTES:
        if t >= g: q = {GO['choque']: 3.4, GO['verde']: 1.6, GO['vuelve']: 1.5, GO['fin']: 1.4}.get(g, .7) * math.exp(-(t - g) / (.22 if g == GO['choque'] else .13)); am += 46 * q; rot += 1.5 * q
    am *= s.get('osc', 1)
    dx, dy, r = am * ruido(t * 3.1, 1.3), am * ruido(t * 3.4, 4.1), rot * ruido(t * 2.7, 8.8)
    if s.get('tr') == 'latigo' and u < .13: dx += X * 1.1 * (1 - u / .13) ** 2.2 * s['dir']
    sg = s.get('sig')
    if sg and sg.get('tr') == 'latigo' and s['fin'] - t < .1: dx -= X * .9 * (1 - (s['fin'] - t) / .1) ** 2 * sg['dir']
    return z, dx, dy, r
for i, s in enumerate(TM): s['dir'] = 1 if i % 2 else -1; s['sig'] = TM[i + 1] if i + 1 < len(TM) else None
def color(f, gris=0.):
    f = f.astype(np.float32) / 255; ch = cv2.resize(f, (X // 6, Y // 6), interpolation=cv2.INTER_AREA); br = cv2.GaussianBlur(np.clip(ch - .62, 0, 1) * 2.2, (0, 0), 9); f = f + cv2.resize(br, (X, Y)) * .3
    l = f @ np.array([.114, .587, .299], np.float32); f = l[..., None] + (f - l[..., None]) * (1.28 * (1 - gris)); f = np.clip(f, 0, 1.4); f = f / (1 + .12 * f) * 1.1
    f = f + (f - .5) * .16 * (1 - np.abs(f - .5) * 1.2); k = np.clip(l, 0, 1)[..., None]; f = f + (k - .45) * np.array([-.035, .004, .035], np.float32); return np.clip(f * VIN, 0, 1)
def color_cine(f):   # guion con "cine": 1 -> verdes oliva, sombras azul petróleo, luces cálidas con halo
    f = np.clip(f, 0, 255).astype(np.float32) / 255; q = f.max(2, keepdims=True); f = f * np.where(q > .7, (.7 + .24 * np.tanh((q - .7) / .24)) / np.maximum(q, 1e-3), 1).astype(np.float32); H, S, V = cv2.split(cv2.cvtColor(f, cv2.COLOR_BGR2HSV)); g = np.clip(1 - np.abs(H - 105) / 55, 0, 1) * np.clip(S * 2, 0, 1)
    H = H - g * 32; S = S * (1 - g * .34); V = V * (1 - g * .2); b = np.clip(1 - np.abs(H - 215) / 45, 0, 1) * (S < .55); f = cv2.cvtColor(cv2.merge([H, S * (1 - b * .25), V]).astype(np.float32), cv2.COLOR_HSV2BGR)
    l = (f @ np.array([.114, .587, .299], np.float32))[..., None]; f = f + np.clip(1 - l * 2.4, 0, 1) ** 1.3 * np.array([.040, .018, -.010], np.float32) + np.clip(l * 1.5 - .45, 0, 1) * np.array([-.022, .002, .020], np.float32); f = np.clip(f, 0, 1)
    f = f + (f - .42) * .22 * (1 - np.abs(f - .5) * 1.3); f = .018 + f * .975; h = cv2.GaussianBlur(np.clip(cv2.resize(np.clip(f, 0, 1), (X // 6, Y // 6), interpolation=cv2.INTER_AREA) - .68, 0, 1), (0, 0), 7) * np.array([.35, .6, 1.25], np.float32)
    return np.clip((f + cv2.resize(h, (X, Y)) * .75) * (.35 + .65 * VIN), 0, 1)
GRANO = [cv2.GaussianBlur(np.random.default_rng(q).normal(0, 1, (Y, X)).astype(np.float32), (0, 0), .8)[..., None] for q in range(5)] if G.get('cine') else []
TX = json.load(open(f'{W}/txt/lista.json')); IM = {}
def capa(e):
    if e['id'] not in IM: a = cv2.imread(f"{W}/txt/{e['id']}.png", -1).astype(np.float32) / 255; a[..., :3] *= a[..., 3:]; IM[e['id']] = a
    return IM[e['id']]
def pega(f, im, cx, cy, sc=1., rot=0., op=1., dy=0, dx=0):
    h, w = im.shape[:2]; A = cv2.getRotationMatrix2D((w / 2, h / 2), rot, sc); A[0, 2] += cx + dx - w / 2; A[1, 2] += cy + dy - h / 2
    R = math.hypot(w, h) * sc / 2 + 4; y0, y1, x0, x1 = (int(max(0, cy + dy - R)), int(min(Y, cy + dy + R)), int(max(0, cx + dx - R)), int(min(X, cx + dx + R)))
    if y1 <= y0 or x1 <= x0: return
    A[0, 2] -= x0; A[1, 2] -= y0; o = cv2.warpAffine(im, A, (x1 - x0, y1 - y0), flags=cv2.INTER_AREA if sc < .8 else cv2.INTER_LINEAR) * op; f[y0:y1, x0:x1] = f[y0:y1, x0:x1] * (1 - o[..., 3:]) + o[..., :3]
def textos(f, t, atras=False):
    bt = math.exp(-((t - GO['verde']) % B) / .09)
    for n, e in enumerate(TX):
        if bool(e.get('atras')) != atras or not e['a'] - 1e-6 <= t < e['b']: continue
        u = t - e['a']; im = capa(e); k = e['anim']; q = e['b'] - t; lado = 1 if n % 2 else -1; op = min(1, q / .05) if t < G['dura'] - .3 else 1
        if k == 'letra': p = 1 - (1 - min(1, u / .12)) ** 2; pega(f, im, e['x'], e['y'], 1.32 - .32 * p + .012 * bt, 0, min(op, .3 + p))
        elif k in ('golpe', 'cifra'):   # cae grande y rebota
            p = 1 if e['a'] == 0 else min(1, u / .13); z0 = GO.get('entra', 1.75); sc = z0 - (z0 - .92) * p if p < 1 else 1 - .08 * math.exp(-max(0, u - .13) / .05); rot = lado * (7 * (1 - p) + 1.4); sc *= 1 + .02 * u; op = min(op, .35 + p)
            pega(f, im, CX, e['y'], sc, rot, op)
        elif k == 'cine': p = 1 if e['a'] == 0 else 1 - (1 - min(1, u / .16)) ** 3; pega(f, im, e.get('x') or CX, e['y'], (1.12 - .12 * p) * (1 + .018 * u), 0, op * (.2 + .8 * p))   # entra suave y sigue creciendo un poco
        elif k == 'fijo': pega(f, im, e.get('x') or CX, e['y'])
        elif k == 'clase': p = min(1, u / .1); pega(f, im, CX, e['y'], (1.25 - .25 * p) * (1 + .02 * bt), 0, 1)
        elif k == 'placa': p = 1 - (1 - min(1, u / (.09 if e['corta'] else .16))) ** 3; pega(f, im, CX, e['y'], 1, 0, op, dx=-lado * 700 * (1 - p))
        elif k == 'logo': p = min(1, u / .16); z0 = min(2.6, GO.get('entra', 9)); sc = z0 - (z0 - 1) * p if p < 1 else 1 + .05 * math.exp(-(u - .16) / .07); pega(f, im, CX - 4, e['y'], .94 * sc * (1 + .012 * bt), 0, min(1, .2 + p))
        elif k == 'boton':
            p = 1 - (1 - min(1, u / .22)) ** 3; c = t - GO['click']; sc = 1 + .03 * bt; sc *= 1 - .13 * math.exp(-((c - .03) / .05) ** 2) + (.09 * math.exp(-c / .16) if c > .05 else 0); pega(f, im, CX, e['y'], .94 * sc, 0, op, dy=500 * (1 - p))
TC = {}
def movido(s, t, n):   # tomas de cine.cjs: movimiento exacto; las muestras del fondo no se manchan con el coche
    import cine_mov as cm; ob = s.get('obt', .55); PR = os.environ['PROF']; D = G.get('dobles', {}).get(s['clip'])
    def saca(c):
        if c not in TC: TC[c] = cm.Toma(PR, c)
        return TC[c]
    ps = [(D[0], int(D[2])), (D[1], int(D[3]))] if D else [(s['clip'], 0)]; pre = []
    for c, y0 in ps: T = saca(c); v = cm.vectores(T, n, 1, 0); pre.append(float(np.percentile(np.hypot(v[0][..., 0], v[0][..., 1]), 95)) * 2 * ob)
    K = int(np.clip(max(pre) / 3.5, 9, 41)) | 1; V = [cm.vectores(saca(c), n, K, ob) for c, _ in ps]
    if any(v[2][0] for v in V): K2 = max(K, 21); V = [cm.vectores(saca(c), n, K2, ob) for c, _ in ps] if K2 != K else V; K = K2
    a = fuente(s['clip'], n); z, dx, dy, r = camara(s, t); z = max(z, 1.0 + 2.2 * abs(math.radians(r)) + 2 * min(60, abs(dy)) / Y); cx, cy = s.get('c', [.5, .5]); mx, my = X / 2 / z, Y / 2 / z; ex, ey = min(max(cx * X, mx), X - mx), min(max(cy * Y, my), Y - my); c, q = math.cos(math.radians(r)) / z, math.sin(math.radians(r)) / z
    def arma(fs, ch):   # a pantalla completa, o las dos mitades recortadas
        if len(fs) == 1: return cv2.resize(fs[0], (X, Y), interpolation=ch)
        return np.vstack([cv2.resize(f, (X, Y), interpolation=ch)[y0:y0 + 960] for f, (_, y0) in zip(fs, ps)])
    FL = arma([v[0] * 2 for v in V], cv2.INTER_NEAREST).astype(np.float32); CA = (arma([(v[1] > 0).astype(np.float32) for v in V], cv2.INTER_LINEAR) > .5).astype(np.float32); CA += CA * (arma([(v[1] > 1).astype(np.float32) for v in V], cv2.INTER_LINEAR) > .5); sg = s.get('suaviza', 7); bl = cv2.GaussianBlur((CA < .5).astype(np.float32), (0, 0), sg)[..., None]; FL = np.where(CA[..., None] < .5, cv2.GaussianBlur(FL * (CA < .5)[..., None], (0, 0), sg) / np.maximum(bl, 1e-3), FL).astype(np.float32); mg = np.hypot(FL[..., 0], FL[..., 1]);   # el fondo barre parejo: sin saltos entre hojas cercanas y lejanas
    vc = float(np.median(mg[CA > .5])) if (CA > .5).sum() > 500 else 0; vf = float(np.median(mg[CA < .5])) + 1e-3; cruza = float(np.clip(vc / vf * 1.2 - .2, 0, 1))   # si el coche se mueve en pantalla más que el fondo, sí deja estela
    px, py = gx - X / 2 - dx, gy - Y / 2 - dy; sx, sy = (px * c + py * q + ex).astype(np.float32), (-px * q + py * c + ey).astype(np.float32); rec = lambda im, x, y, m=cv2.INTER_LINEAR: cv2.remap(im, x, y, m, borderMode=cv2.BORDER_REFLECT_101)
    m0 = rec(CA, sx, sy, cv2.INTER_NEAREST); tot = np.zeros((Y, X, 3), np.float32); pe = np.zeros((Y, X, 1), np.float32); lin = (np.arange(256) / 255.) ** 2.2; al = lin[a].astype(np.float32); hay = any(v[2][0] for v in V); F0 = rec(FL, sx, sy, cv2.INTER_NEAREST)
    for j in range(K):
        w = ((j + .5) / K - .5) * ob; O = F0 * w
        if hay:
            R = [np.zeros((960, 540, 3), np.float32) for _ in V]
            for A_, v in zip(R, V):
                for ys, xs, d in v[2][j]: A_[ys, xs, :2] = d * 2; A_[ys, xs, 2] = 1
            R = rec(arma(R, cv2.INTER_NEAREST), sx, sy, cv2.INTER_NEAREST); O = np.where(R[..., 2:] > .5, R[..., :2], O)
        x, y = sx - O[..., 0], sy - O[..., 1]; ms = rec(CA, x, y, cv2.INTER_NEAREST); p = np.where((m0 < .5) & (ms > .5), max(cruza, 1e-3), np.where((m0 > 1.5) & (ms < 1.5), 1e-3, 1.)).astype(np.float32)[..., None]; tot += rec(al, x, y) * p; pe += p
    return np.clip(tot / pe, 0, 1) ** (1 / 2.2) * 255
def franjas(f, t, t0):   # barrido diagonal rojo/amarillo/negro que tapa el corte
    p = (t - t0) / .4 + .5
    if not 0 < p < 1: return
    pos = (p * 2.7 - .85) * (X + Y * .35); d = gx + gy * .35 - pos
    for a, b, c in ((-560, -330, (.05, 0, .85)), (-330, 330, (0, .867, 1)), (330, 470, (.086, .07, .063)), (470, 560, (.05, 0, .85))): f[(d >= a) & (d < b)] = c
def cuadro(i):
    t = i / FPS; s = next(q for q in reversed(TM) if t >= q['en'] - 1e-6); u = t - s['en']; st, vel = lerp(s['t'], u); sf = st * FPS; n = int(math.floor(sf + 1e-6)); fr = sf - n
    if G.get('cine') and os.environ.get('PROF'): return acaba(movido(s, t, int(round(sf))), s, t, i, None)
    a, b = fuente(s['clip'], n), fuente(s['clip'], n + 1); fl = flujo(a, b); mag = float(np.percentile(np.abs(fl), 90)); mezcla = np.zeros((Y, X, 3), np.float32)
    if s['clip'] in ('19_repeticion', '11_garaje') and mag > 160: fl = fl * 0   # corte dentro del clip: sin flujo
    elif mag > 90: q = np.sqrt((fl ** 2).sum(2, keepdims=True)) + 1e-3; fl = fl / q * np.minimum(q, 190); fl = cv2.GaussianBlur(fl, (0, 0), 25)   # pasa pegado a la cámara
    cx, cy = s.get('c', [.5, .5]); cx *= X; cy *= Y; ob = s.get('obt', .55); K = 7 if mag * vel * ob < 12 and s.get('tr') != 'latigo' else 15
    for j in range(K):
        w = (j + .5) / K - .5; tt = t + w * ob / FPS * (1 if abs(w) < 1 else 1); z, dx, dy, r = camara(s, max(s['en'], min(s['fin'] - 1e-4, tt + (w * .02 if s.get('tr') == 'latigo' and u < .13 else 0))))
        z = max(z, 1.0 + 2.2 * abs(math.radians(r)) + 2 * min(60, abs(dy)) / Y); c, q = math.cos(math.radians(r)) / z, math.sin(math.radians(r)) / z
        mx, my = X / 2 / z, Y / 2 / z; ex, ey = min(max(cx, mx), X - mx), min(max(cy, my), Y - my)   # el recuadro nunca se sale del metraje
        px, py = gx - X / 2 - dx, gy - Y / 2 - dy; sx, sy = px * c + py * q + ex, -px * q + py * c + ey
        if j == K // 2: ULT = sx.astype(np.float32), sy.astype(np.float32)
        k = fr + w * ob * min(2.2, vel); fxx = cv2.remap(fl, sx, sy, cv2.INTER_NEAREST, borderMode=cv2.BORDER_REFLECT_101); src = a if fr < .5 else b; k = k if fr < .5 else k - 1
        mezcla += cv2.remap(src, sx - fxx[..., 0] * k, sy - fxx[..., 1] * k, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT_101).astype(np.float32)
    if s.get('atras'):   # silueta del carro con la misma cámara: el texto pasa por detrás
        SIL = cv2.remap(cv2.cvtColor(fuente(s['clip'] + '_m', n if fr < .5 else n + 1), cv2.COLOR_BGR2GRAY), *ULT, cv2.INTER_LINEAR).astype(np.float32)[..., None] / 255
    return acaba(mezcla / K, s, t, i, SIL if s.get('atras') else None)
def acaba(f, s, t, i, SIL):
    u = t - s['en']; gr2 = abs(camara(s, t)[1] - camara(s, min(s['fin'] - 1e-4, t + .8 / FPS))[1])   # barrido: borrón horizontal ancho
    if gr2 > 60: bw = int(min(620, gr2 * 1.1)) | 1; f = cv2.blur(cv2.blur(f, (bw, 1)), (max(3, bw // 3) | 1, 1))
    crudo = np.clip(f, 0, 255) / 255 if 'crudo' in s else None   # escenas con luces de neón: casi sin filtro, para no matar el resplandor
    f = f + (f - cv2.GaussianBlur(f, (0, 0), 2.2)) * .45; gr = s.get('gris', 0) * (max(0, 1 - max(0, t - GO['choque']) / .5) if 'impacto' in s else 1) * min(1, u / .3); f = color_cine(f if 'luz' not in s else 255 * (np.clip(f, 0, 255) / 255) ** (1 / s['luz'])) if G.get('cine') else color(np.clip(f if 'luz' not in s else 255 * (np.clip(f, 0, 255) / 255) ** (1 / s['luz']), 0, 255), gr)
    if crudo is not None: f = f * (1 - s['crudo']) + crudo * s['crudo']
    if s.get('retro'):   # cinta de video de los 80: color corrido, líneas, grano y un temblor
        rg = np.random.default_rng(i); limpio = f; o = 5; f = np.dstack([np.roll(f[..., 0], -o, 1), f[..., 1], np.roll(f[..., 2], o, 1)]); f = cv2.GaussianBlur(f, (5, 1), 0); g = f @ np.array([.114, .587, .299], np.float32)
        f = g[..., None] + (f - g[..., None]) * .62; f = np.clip(f * np.array([.86, .97, 1.05], np.float32) * .92 + .055, 0, 1); f *= (1 - .13 * ((gy % 6) < 3))[..., None]
        f += cv2.resize(rg.normal(0, .055, (Y // 2, X // 2)).astype(np.float32), (X, Y))[..., None]; y1 = int((t * 420) % (Y + 300)) - 150; a, b = max(0, y1), min(Y, y1 + 46)
        if b > a: f[a:b] = np.roll(f[a:b], int(rg.integers(8, 26)), 1) + .07
        f = np.clip(f * s['retro'] + limpio * (1 - s['retro']), 0, 1)
    if s.get('relevo', 0) and u < .1: f = f + (1 - f) * .3 * math.exp(-u / .03)   # chispazo al cambiar de carro
    if s.get('tr') == 'flash': f = f + (1 - f) * .85 * math.exp(-u / .06)
    if 0 <= t - GO['choque'] < .1: f = 1 - f if t - GO['choque'] < .034 else f + (1 - f) * .6
    for q in TM:
        if q.get('tr') == 'franjas': franjas(f, t, q['en'])
    if GRANO: f = f + np.roll(GRANO[i % 5], (i * 211 % Y, i * 97 % X), (0, 1)) * .021 * (1.15 - np.clip(f @ np.array([.114, .587, .299], np.float32), 0, 1)[..., None])   # grano de película, distinto en cada cuadro
    y0 = 760 if TX or not G.get('cine') else 1; f[:y0] *= (1 - .26 * (crudo is None) * (1 - gy[:y0, :, None] / y0))   # sombra suave detrás del texto de arriba
    if t >= GO['fin'] and crudo is None and not G.get('cine'): f *= 1 - .28 * min(1, (t - GO['fin']) / .3)
    if os.environ.get('CAPA'):   # solo el carro sobre magenta, para poner texto detrás de él en CapCut con la clave de color
        k = np.clip((SIL - .35) / .4, 0, 1) if s.get('atras') else 0.; return (np.clip(f * k + np.array([1., 0., 1.], np.float32) * (1 - k), 0, 1) * 255 + .5).astype(np.uint8)
    if s.get('atras'): f0 = f.copy(); textos(f, t, True); f = f * (1 - SIL) + f0 * SIL
    else: textos(f, t, True)
    textos(f, t); return (np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)
def tramo(a):
    k, i0, i1 = a; o = f'{W}/parte_{k:02d}.mp4'; p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{X}x{Y}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', '-threads', '1', o], stdin=subprocess.PIPE)
    for i in range(i0, i1): p.stdin.write(cuadro(i).tobytes())
    p.stdin.close(); p.wait(); return o
if __name__ == '__main__':
    if '--cuadros' in sys.argv:
        ts = [float(x) for x in sys.argv[sys.argv.index('--cuadros') + 1].split(',')]
        with Pool(4) as pl: ims = pl.map(cuadro, [int(round(t * FPS)) for t in ts])
        ims = [cv2.resize(m, (360, 640), interpolation=cv2.INTER_AREA) for m in ims]; ims += [ims[-1] * 0] * (-len(ims) % 6); cv2.imwrite(f'{W}/hoja.png', np.vstack([np.hstack(ims[i:i + 6]) for i in range(0, len(ims), 6)])); sys.exit()
    P = 16; c = [round(NF * i / P) for i in range(P + 1)]
    solo = [int(k) for k in sys.argv[sys.argv.index('--partes') + 1].split(',')] if '--partes' in sys.argv else range(P)   # repetir solo algunos tramos
    with Pool(4) as pl: pl.map(tramo, [(k, c[k], c[k + 1]) for k in solo], chunksize=1)
    partes = [f'{W}/parte_{k:02d}.mp4' for k in range(P)]
    open(f'{W}/partes.txt', 'w').write('\n'.join(f"file '{p}'" for p in partes)); out = f'{W}/born-to-rally-promo.mp4'
    subprocess.run(f'ffmpeg -v error -y -f concat -safe 0 -i {W}/partes.txt -i {W}/mezcla.wav -map 0:v -map 1:a -c:v libx264 -preset medium {"-crf 17 -maxrate 22M -bufsize 44M" if G.get("cine") else "-crf 19 -maxrate 14M -bufsize 28M"} -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -af volume=-0.7dB -c:a aac -b:a 256k -shortest -movflags +faststart {out}', shell=True, check=True); print('LISTO', out)
