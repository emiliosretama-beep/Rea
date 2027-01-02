#!/usr/bin/env python3
"""«Entra rápido»: el Nopal R2 cruza de un país a otro sin que la cámara lo suelte (31/12/2026). monta_ras.py <W> [--cuadros s,s salida.jpg | --sale nombre]
   Cada país es una toma con la misma cámara respecto al carro (ras.cjs, modo 'ras'). La frontera es un plano de verdad, atravesado en la carretera: con la profundidad de cada toma (.prof)
   se sabe qué queda antes y qué después, así que la línea pasa por debajo del carro y por encima, con su perspectiva."""
import sys, os, json, math, subprocess, numpy as np, cv2
from multiprocessing import Pool
AQ = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]; TT = W + '/t'; arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
X, Y, F = 1080, 1920, 30; PX, PY = 540, 960; cv2.setNumThreads(1); fr = lambda s: int(round(s * F)); PU = 30 * .529; D0 = 56; pul = lambda k: D0 + k * PU
R = json.load(open(W + '/ras_plan.json')); PL = json.load(open(W + '/plan_ras.json')); NF = PL['NF']; TX = [tuple(t) for t in PL['TX']]; P = dict(luz=PL.get('luz', {}), dir={}, tam=PL.get('tam', {}))
M = open(AQ + '/monta_lanza.py').read(); exec(M[M.index('# ---------- cuadros'):M.index('# ---------- iPhone')])
exec(M[M.index('# ---------- letreros'):M.index('def tramo(q)')])
SON = {}
def pose(k, f):
    if k not in SON: SON[k] = json.load(open(f'{TT}/{k}.son.json'))['cuadros']
    q = SON[k][min(f, len(SON[k]) - 1)]; v = np.array(q['v']); K = np.array(q['k']); e, g, up, fov = v[:3], v[3:6], v[6:9], v[9]; d = g - e; d /= np.linalg.norm(d); s = np.cross(d, up); s /= np.linalg.norm(s); u = np.cross(s, d)
    a = math.atan2(K[2], K[0]); n = np.array([math.cos(a), 0, math.sin(a)]); th = math.tan(fov / 2); return float((e - K[12:15]) @ n), float(d @ n), float(s @ n) * th * PX / PY, float(u @ n) * th
gx, gy = np.meshgrid((np.arange(PX) + .5) / PX * 2 - 1, 1 - (np.arange(PY) + .5) / PY * 2); gx = gx.astype(np.float32); gy = gy.astype(np.float32)
def prof(k, f): q = np.fromfile(f'{TT}/{k}.prof', dtype='<u2', count=PX * PY, offset=f * PX * PY * 2).reshape(PY, PX); return 2 ** (q.astype(np.float32) / 65535 * 16 - 6)
def plano(x): return -(.62 * x + (.09 * x ** 2.4 if x > 0 else -.05 * abs(x) ** 2.4))   # metros delante del carro; despacio mientras lo cruza y rápido lejos
VE = 13   # cuadros que dura la frontera a cada lado del cruce
def escena_(t):
    viv = [q for q in R if q['g0'] <= t < q['g1'] and q['e'] - VE <= t < q['s'] + VE]
    if len(viv) == 1: q = viv[0]; return toma(q['k'], t - q['g0'])
    I = []
    for q in viv:   # zona de cada país: entre la frontera por donde sale (adelante) y por donde entró (atrás)
        f = t - q['g0']; s0, kd, ks, ku = pose(q['k'], f); K = kd + gx * ks + gy * ku; hi = plano(t - q['s'] + .5) if t >= q['s'] - VE else 1e6; lo = plano(t - q['e'] + .5) if t < q['e'] + VE else -1e6
        I.append(dict(im=toma(q['k'], f), z=prof(q['k'], f), s0=s0, K=K, hi=hi, lo=lo))
    # I va del país más viejo (atrás) al más nuevo (adelante); el rayo cruza zonas en orden según hacia dónde mira
    el = np.full((PY, PX), -1, np.int8); n = len(I); s0 = I[0]['s0']; c = [i for i in range(n) if I[i]['lo'] <= s0 < I[i]['hi']]; c = c[0] if c else (0 if s0 < I[0]['lo'] else n - 1); K = I[c]['K']
    for ad in (1, -1):
        m = (K > 0) if ad == 1 else (K <= 0); i = c; pend = m.copy()
        while pend.any():
            j = I[i]; b = j['hi'] if ad == 1 else j['lo']; ult = (i == n - 1) if ad == 1 else (i == 0); ts = np.where(np.abs(j['K']) > 1e-5, (b - j['s0']) / np.where(np.abs(j['K']) > 1e-5, j['K'], 1), 1e6); ok = pend & (ult | (j['z'] < ts)); el[ok] = i; pend &= ~ok
            if ult: break
            i += ad
    el[el < 0] = c
    for i in range(n):   # el carro de otro país que se asoma fuera de su zona se borra: se rellena con lo que tiene alrededor
        j = I[i]; sp = j['s0'] + j['z'] * j['K']; mal = (el == i) & ((sp > j['hi'] + .25) | (sp < j['lo'] - .25)) & (np.abs(sp) < 3.2) & (j['z'] < 14)
        if mal.sum() < 12: continue
        g = cv2.dilate(mal.astype(np.uint8), np.ones((7, 7), np.uint8)); car = ((np.abs(sp) < 3.2) & (j['z'] < 14)).astype(np.uint8); g = g & cv2.dilate(car, np.ones((5, 5), np.uint8)); ch = cv2.resize(j['im'], (PX // 2, PY // 2), interpolation=cv2.INTER_AREA); gm = cv2.resize(cv2.dilate(car, np.ones((9, 9), np.uint8)), (PX // 2, PY // 2), interpolation=cv2.INTER_NEAREST)
        re = cv2.resize(cv2.inpaint(ch, gm, 4, cv2.INPAINT_TELEA), (X, Y), interpolation=cv2.INTER_LINEAR).astype(np.float32); a = cv2.GaussianBlur(cv2.resize(g.astype(np.float32), (X, Y), interpolation=cv2.INTER_LINEAR), (0, 0), 2)[..., None]; j['im'] = j['im'] * (1 - a) + re * a
    A = [np.clip((cv2.resize((el == i).astype(np.float32), (X, Y), interpolation=cv2.INTER_LINEAR) - .5) * 1.6 + .5, 0, 1) for i in range(n)]
    for i in range(n - 1):   # lejos (el cielo) la frontera aparece y se va fundida en 8 cuadros: de golpe parecía un flashazo
        e = viv[i + 1]['e']; en = min(1, max(0, (t - (e - VE) + .5) / 8)); sa = min(1, max(0, (e + VE - t - .5) / 8)); q = A[i + 1] * (1 - en); r = A[i] * (1 - sa); A[i] = A[i] - r + q; A[i + 1] = A[i + 1] - q + r
    tot = sum(A); o = sum(I[i]['im'] * A[i][..., None] for i in range(n)); return np.clip(o / np.maximum(tot, 1e-3)[..., None], 0, 255).astype(np.uint8)
def hace(t): return letras(escena_(t), t)
exec(M[M.index('def tramo(q)'):M.index("if __name__ == '__main__':")])
if __name__ == '__main__':
    print(f'{NF} cuadros, {NF/F:.2f} s'); cmd = M[M.index("    if '--cuadros' in sys.argv:"):]; exec('if True:\n' + cmd)
