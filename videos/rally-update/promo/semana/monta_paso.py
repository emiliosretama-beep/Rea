#!/usr/bin/env python3
"""Prueba de «Entra en Suecia, sale en Grecia» (31/12/2026). monta_paso.py <W> [--cuadros s,s salida.jpg | --sale nombre]
   El carro cruza una frontera quieta en el mundo: lo que ya la pasó está en el otro país. Las dos tomas tienen la cámara en el mismo lugar respecto al carro (empata_paso.py)."""
import sys, os, json, math, subprocess, numpy as np, cv2
from multiprocessing import Pool
W = sys.argv[1]; TT = W + '/t'; arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
X, Y, F = 1080, 1920, 30; cv2.setNumThreads(1); P = dict(luz={}, dir={}, tam={}); TX = []; fr = lambda s: int(round(s * F))
M = open(os.path.dirname(os.path.abspath(__file__)) + '/monta_lanza.py').read(); exec(M[M.index('# ---------- cuadros'):M.index('# ---------- iPhone')]); LT = None
# cada pareja: toma A, toma B, cuadro del cambio en las tomas, primer cuadro del video, cuadro del cambio en el video, último, sentido de la frontera (1: entra por la izquierda), adelanto de B
D = json.load(open(W + '/plan_paso.json')); NF = D['NF']; TX = [tuple(t) for t in D['TX']]; ANCHO = D.get('ancho', 7)
exec(M[M.index('# ---------- letreros'):M.index('def tramo(q)')])
DES = D['desde']
def lee_(c, i): return toma(c, max(0, i - DES.get(c, 0)))
def hace(t):
    q = [q for q in D['P'] if q['t0'] <= t < q['t1']][0]; k = t - q['tc'] + q['c']; u = (t - q['tc'] + .5) / ANCHO + .5   # u: 0 a 1 mientras la frontera cruza la pantalla
    if u <= 0: im = lee_(q['a'], k)
    elif u >= 1: im = lee_(q['b'], k + q.get('d', 0))
    else:
        a, b = lee_(q['a'], k), lee_(q['b'], k + q.get('d', 0)); s = q['s']; x = (u * 1.16 - .08) * X; x = x if s > 0 else X - x; xx = np.arange(X, dtype=np.float32); m = np.clip((x - xx) * s / 46 + .5, 0, 1)[None, :, None]
        im = (a * (1 - m) + b * m).astype(np.uint8)
    return letras(im, t)
exec(M[M.index('def tramo(q)'):M.index("if __name__ == '__main__':")])
if __name__ == '__main__':
    print(f'{NF} cuadros, {NF/F:.2f} s'); cmd = M[M.index("    if '--cuadros' in sys.argv:"):]; exec('if True:\n' + cmd)
