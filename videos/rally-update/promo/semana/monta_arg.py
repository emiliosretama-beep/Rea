#!/usr/bin/env python3
"""«¿Qué país es?»: Argentina en tres pistas (1/1/2027). monta_arg.py <W> <tomas> [--cuadros 1,2 salida.jpg | --sale nombre]
   Comparte cuadros, barridos y letreros con monta_lanza.py. En pulsos de la música del juego (104 por minuto). Escribe W/plan.json para sonido_lanza.py (EFECTOS=efectos_arg.py)."""
import sys, os, json, math, subprocess, numpy as np, cv2
from multiprocessing import Pool
W, TT = sys.argv[1:3]; arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
X, Y, F = 1080, 1920, 30; cv2.setNumThreads(1); PU = F * 60 / 104; fr = lambda s: int(round(s * F)); pul = lambda b: round(b * PU)
P = dict(luz={'a4': 1.16, 'i3': 1.18}, dir={}, tam={'p5': 1.0}); TX = []
M = open(os.path.dirname(os.path.abspath(__file__)) + '/monta_lanza.py').read(); exec(M[M.index('# ---------- cuadros'):M.index('# ---------- iPhone')]); exec(M[M.index('# ---------- letreros'):M.index('def tramo(q)')])
B = 3
# toma, cuadro donde empieza, pulso de entrada y de salida
S0 = json.load(open(W + '/seg.json')); SEG = [q[:4] for q in S0]; NF = pul(SEG[-1][3]); TR = {q[2]: (q[4] if len(q) > 4 else 'barre') for q in S0[1:]}   # entrada: barre, funde o corte
TL = [dict(c=c, s=s, a=pul(a), b=pul(b)) for c, s, a, b in SEG]
for a, b, i in json.load(open(W + '/letreros.json')): TX.append((pul(a) if a else 0, pul(b), i))
json.dump(dict(NF=NF, TL=TL, UI0=0, TX=TX, dura=NF / F), open(W + '/plan.json', 'w'))
def seg(j, t):
    c, s, a, b = SEG[j]; i = s + t - pul(a); im = toma(c, i)
    if c in ('d2', 'e1') and i < 74:   # acercada abajo a la izquierda: sin esto la bandera se asoma en la esquina antes de la respuesta
        z = 1 + .17 * (1 - suave(min(1, max(0, (i - 34) / 40)))); im = cv2.warpAffine(im, np.float32([[z, 0, 0], [0, z, Y * (1 - z)]]), (X, Y), flags=cv2.INTER_CUBIC)
    if c == 'a': z = 1.09; im = cv2.warpAffine(im, np.float32([[z, 0, X * (1 - z)], [0, z, Y / 2 * (1 - z)]]), (X, Y), flags=cv2.INTER_CUBIC)   # fuera la orilla izquierda: ahí se asoma una bandera
    if c == 'e1' and i > 62:   # balance de blancos en la bandera: la luz del atardecer le amarillea el blanco y el celeste
        g = suave(min(1, (i - 62) / 40)); im = cv2.transform(im, np.diag([1 + .13 * g, 1 + .03 * g, 1 - .015 * g]).astype(np.float32))
    return im
def hace(t):
    for j, (c, s, a, b) in enumerate(SEG):
        if pul(a) <= t < pul(b): break
    r = None
    for jb, k in ((j, SEG[j][2]), (j + 1, SEG[j][3])):
        u = t - pul(k) + .5
        if TR.get(k) == 'funde' and jb < len(SEG) and abs(u) < 2: p = suave((u + 2) / 4); r = cv2.addWeighted(mueve(seg(jb - 1, t), 0, 1 + .04 * p), 1 - p, mueve(seg(jb, t), 0, 1.04 - .04 * p), p, 0)
        if TR.get(k) == 'barre' and jb < len(SEG) and abs(u) < B:
            p = suave((u + B) / (2 * B)); v = math.sin(math.pi * p); x = X * .62; A_, B_ = mueve(seg(jb - 1, t), x * p, 1 + .06 * p, 95 * v), mueve(seg(jb, t), -x * (1 - p), 1 + .06 * (1 - p), 95 * v)
            g = np.linspace(1, 0, X, dtype=np.float32); m = np.clip(p * 1.7 - .35 - (1 - g) + .5, 0, 1)[None, :, None]; r = (A_ * (1 - m) + B_ * m).astype(np.uint8)
    return letras(seg(j, t) if r is None else r, t)
exec(M[M.index('def tramo(q)'):M.index("if __name__ == '__main__':")])
if __name__ == '__main__':
    print(f'{NF} cuadros, {NF/F:.2f} s'); cmd = M[M.index("    if '--cuadros' in sys.argv:"):]; exec('if True:\n' + cmd)
