#!/usr/bin/env python3
"""Empata dos pasadas para cambiar de país sin que el carro se mueva en pantalla. empata_paso.py <a.son.json> <suelo_a.json> <b.son.json> <suelo_b.json> [salida.json]
   1) busca los cuadros i (país A) y j (país B) donde el carro se mueve igual durante ±7 cuadros;  2) prueba cámaras a la orilla en A y las traslada a B con la misma posición respecto al carro;
   3) se queda con las que no pisan árboles, cerros ni pista en ninguno de los dos y ven llegar y salir al carro."""
import sys, json, math, numpy as np
A, GA, B, GB = [json.load(open(f)) for f in sys.argv[1:5]]; OUT = sys.argv[5] if len(sys.argv) > 5 else None
def pose(S): k = np.array([q['k'] for q in S['cuadros']]); return k[:, 12:15], np.unwrap(np.arctan2(k[:, 2], k[:, 0]))
PA, YA = pose(A); PB, YB = pose(B); w = 7
def rel(P, Y, i, j): d = P[j] - P[i]; c, s = math.cos(-Y[i]), math.sin(-Y[i]); return np.stack([d[..., 0] * c - d[..., 2] * s, d[..., 1], d[..., 0] * s + d[..., 2] * c], -1), Y[j] - Y[i]
pares = []
for i in range(40, len(PA) - w - 1):
    r, y = rel(PA, YA, i, np.arange(i - w, i + w + 1))
    for j in range(w, len(PB) - 45):
        r2, y2 = rel(PB, YB, j, np.arange(j - w, j + w + 1)); dy = np.abs(y2 - y).max(); dp = np.linalg.norm(r2 - r, axis=1).max(); giro = abs(y[-1] - y[0]); pares.append((dp + 4 * dy, dp, math.degrees(dy), math.degrees(giro), i, j))
pares.sort(); print('mejores pares: error m, giro°, cuánto gira en la ventana°, i, j')
def suelo(G): H = np.array(G['H']).reshape(121, 121); I = np.array([q[:3] for q in G['it']]); T = np.array(G['pj']); F = np.array(G['fans'] or [[1e9, 1e9]]); return H, I, T, F, G['cx'], G['cz'], G['hw']
SA, SB = suelo(GA), suelo(GB)
def h(S, x, z):
    a, c = x - S[4] + 60, z - S[5] + 60
    if not (0 <= a < 119.9 and 0 <= c < 119.9): return None
    i, j = int(a), int(c); u, v = a - i, c - j; H = S[0]; return H[i, j] * (1 - u) * (1 - v) + H[i + 1, j] * u * (1 - v) + H[i, j + 1] * (1 - u) * v + H[i + 1, j + 1] * u * v
def cam_ok(S, e, P, ks):   # altura sobre el suelo, distancia a la pista, árboles y qué tanto se ve al carro
    g = h(S, e[0], e[2]);
    if g is None or not .9 <= e[1] - g <= 3.4: return None
    dt = np.hypot(S[2][:, 0] - e[0], S[2][:, 1] - e[2]).min()
    if dt < S[6] + .7: return None
    if (np.hypot(S[1][:, 0] - e[0], S[1][:, 1] - e[2]) < S[1][:, 2] * 1.15 + .5).any(): return None
    if (np.hypot(S[3][:, 0] - e[0], S[3][:, 1] - e[2]) < 1.1).any(): return None
    ve = 0
    for k in ks:
        p = P[k] + [0, .7, 0]; ok = True
        for t in np.linspace(.12, .93, 16):
            q = e + (p - e) * t; g2 = h(S, q[0], q[2])
            if g2 is not None and g2 > q[1] - .05: ok = False; break
            if (np.hypot(S[1][:, 0] - q[0], S[1][:, 1] - q[2]) < S[1][:, 2] * .85).any(): ok = False; break
        ve += ok
    fo = (np.hypot(S[3][:, 0] - e[0], S[3][:, 1] - e[2]) < 40).sum(); return ve / len(ks), round(float(e[1] - g), 2), round(float(dt), 1), int(fo)
R = []; vistos = []
for c, dp, dy, gi, i, j in pares:
    if any(abs(i - a) < 5 and abs(j - b) < 5 for a, b in vistos): continue
    vistos.append((i, j))
    if len(vistos) > 26: break
    if len(vistos) < 9: print(round(dp, 2), round(dy, 1), round(gi), i, j, 'km/h', round(np.linalg.norm(PA[i + 1] - PA[i - 1]) * 54), round(np.linalg.norm(PB[j + 1] - PB[j - 1]) * 54))
    for ang in range(0, 360, 8):
        for d in (5, 5.8, 6.6, 7.6, 9):
            for al in (.9, 1.4, 2.):
                r = np.array([d * math.cos(math.radians(ang)), al, d * math.sin(math.radians(ang))]); f = lambda P, Y, k: P[k] + [r[0] * math.cos(Y[k]) - r[2] * math.sin(Y[k]), r[1], r[0] * math.sin(Y[k]) + r[2] * math.cos(Y[k])]
                ea, eb = f(PA, YA, i), f(PB, YB, j); lado = abs(math.sin(math.radians(ang)))
                if lado < .6: continue
                a = cam_ok(SA, ea, PA, range(max(0, i - 42), i + 6, 6));
                if not a or a[0] < .75: continue
                b = cam_ok(SB, eb, PB, range(j - 5, min(len(PB), j + 44), 6))
                if not b or b[0] < .75: continue
                da = np.linalg.norm(PA[max(0, i - 40)] - ea); db = np.linalg.norm(PB[min(len(PB) - 1, j + 40)] - eb)
                R.append((a[0] + b[0] - .9 * c + .25 * lado + min(da, 30) * .012 + min(db, 30) * .012 + .01 * min(40, a[3] + b[3]) - .05 * abs(d - 6), i, j, ang, d, al, ea.round(3).tolist(), eb.round(3).tolist(), a, b, round(float(da)), round(float(db)), round(dp, 2), round(dy, 1)))
R.sort(key=lambda q: -q[0]); L = []
for q in R:
    if all(abs(q[1] - o[1]) + abs(q[2] - o[2]) > 8 or abs(q[3] - o[3]) > 30 for o in L): L.append(q)
    if len(L) == 8: break
print(len(R), 'cámaras posibles'); [print(*q) for q in L]
if OUT: json.dump([dict(i=q[1], j=q[2], ea=q[6], eb=q[7]) for q in L], open(OUT, 'w'))
