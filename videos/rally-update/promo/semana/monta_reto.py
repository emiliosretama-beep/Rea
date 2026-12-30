#!/usr/bin/env python3
"""«Falta tu nombre», el ganador del reto semanal tendrá su propio video (30/12/2026). monta_reto.py <W> <tomas> [--cuadros 1,2 salida.jpg | --sale nombre]
   Comparte cuadros, barridos, iPhone y letreros con monta_lanza.py. Todo va en pulsos de la música del juego (104 por minuto). Escribe W/plan.json para sonido_lanza.py (EFECTOS=efectos_reto.py)."""
import sys, os, json, math, subprocess, numpy as np, cv2
from multiprocessing import Pool
W, TT = sys.argv[1:3]; arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
X, Y, F = 1080, 1920, 30; cv2.setNumThreads(1); fr = lambda s: int(round(s * F)); PU = F * 60 / 104; pul = lambda b: round(b * PU)
P = dict(luz={'e': 1.3, 'g': 1.08, 'h': 1.12}, dir={}, tam={'p2': .86, 'p3': .82, 'p9': .92, 'p82': .8}); TX = []; NF = pul(39)
M = open(os.path.dirname(os.path.abspath(__file__)) + '/monta_lanza.py').read(); exec(M[M.index('# ---------- cuadros'):M.index("E0 = P['cel']['e']")]); exec(M[M.index('# ---------- letreros'):M.index('def tramo(q)')])
B = 3; SEG = [('f2', 20, 0, 4), ('g', 3, 4, 6), ('nombre', 0, 6, 9), ('cel', 0, 9, 17), ('c', 4, 17, 19), ('c1', 4 + 35, 19, 21), ('c2', 4 + 69, 21, 23), ('e', 7, 23, 27), ('f3', 6, 27, 31), ('a', 26, 31, 33), ('h', 4, 33, 39)]
TR = {4: 'barre', 6: 'corte', 9: 'sube', 17: 'barre', 19: 'pinta', 21: 'pinta', 23: 'barre', 27: 'barre', 31: 'barre', 33: 'barre'}
TL = [dict(c=c, s=s, a=pul(a), b=pul(b)) for c, s, a, b in SEG if c not in ('nombre', 'cel')]; UI0 = pul(9) + 4; E0 = 1.55
for a, b, i in [(0, 6, 'p0'), (7, 9, 'p1'), (9.6, 12.2, 'p2'), (17, 19, 'p4'), (19, 21, 'p5'), (21, 23, 'p6'), (27.3, 33, 'p7'), (33.3, 39, 'p8'), (34, 39, 'p9'), (23.2, 27, 'p82')]: TX.append((pul(a) if a else 0, pul(b), i))
for k in range(pul(9) - pul(6)): TX.append((pul(6) + k, pul(6) + k + 1, 'p10' if (k // 8) % 2 == 0 else 'p11'))   # el cursor parpadea donde iría el nombre
n = pul(27) - pul(23); [TX.append((pul(23) + k, pul(23) + k + 1, f'p{12 + 69 - (n - 1 - k)}')) for k in range(4, n)]    # el reloj corre en tiempo real y se para en el mejor tiempo
json.dump(dict(NF=NF, TL=TL, UI0=UI0, TX=[t for t in TX if t[1] - t[0] > 3], dura=NF / F), open(W + '/plan.json', 'w'))
suave_ = suave; FIJA = None
def fondo(t):   # la meta, congelada, desenfocada y oscura
    global FIJA
    if FIJA is None: im = toma('g', 3 + pul(6) - pul(4)); FIJA = cv2.GaussianBlur(cv2.resize(im, (X // 8, Y // 8), interpolation=cv2.INTER_AREA), (0, 0), 4.5)
    z = 1.1 + .0005 * (t - pul(6)); A = np.float32([[8 * z, 0, X / 2 * (1 - z)], [0, 8 * z, Y / 2 * (1 - z)]]); return cv2.convertScaleAbs(cv2.warpAffine(FIJA, A, (X, Y), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT), alpha=.5)
def seg(j, t):
    c, s, a, b = SEG[j]; a = pul(a)
    if c == 'nombre': return fondo(t)
    if c == 'cel':
        u = t - a; p = 1 - (1 - min(1, max(0, u) / 14)) ** 3; ui = cuadro(W + '/ui.mp4', max(0, t - UI0)); q = suave(min(1, max(0, (t - pul(12.2)) / 22)))   # se acerca al primer lugar
        e = E0 * (1 + .72 * q); cy = 1050 + (1 - p) * 1700; y1 = (57 + 636 - 966 / 2) * e; return celular(fondo(t), ui, X / 2 + 6 * q, cy + (1080 - 1050 - y1) * q, e, (1 - p) * 5 + .4 * math.sin(u / 26), 1, 1)
    return toma(c, s + t - a)
def hace(t):
    for j, (c, s, a, b) in enumerate(SEG):
        if pul(a) <= t < pul(b): break
    r = None
    for jb, k in ((j, SEG[j][2]), (j + 1, SEG[j][3])):   # corte de entrada y de salida
        tr = TR.get(k); u = t - pul(k) + .5; Bk = 2 if tr == 'pinta' else B
        if tr in ('barre', 'pinta') and jb < len(SEG) and abs(u) < Bk:
            p = suave((u + Bk) / (2 * Bk)); ia, ib = seg(jb - 1, t), seg(jb, t)
            if tr == 'pinta': r = cv2.addWeighted(ia, 1 - p, ib, p, 0); continue
            v = math.sin(math.pi * p); x = X * .62; d = 1; A_, B_ = mueve(ia, x * p, 1 + .06 * p, 95 * v), mueve(ib, -x * (1 - p), 1 + .06 * (1 - p), 95 * v); g = np.linspace(1, 0, X, dtype=np.float32); m = np.clip(p * 1.7 - .35 - (1 - g) + .5, 0, 1)[None, :, None]; r = (A_ * (1 - m) + B_ * m).astype(np.uint8)
    return letras(seg(j, t) if r is None else r, t)
exec(M[M.index('def tramo(q)'):M.index("if __name__ == '__main__':")])
if __name__ == '__main__':
    print(f'{NF} cuadros, {NF/F:.2f} s'); cmd = M[M.index("    if '--cuadros' in sys.argv:"):]; exec('if True:\n' + cmd)
