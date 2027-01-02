"""Desenfoque de movimiento exacto para las tomas de semana/cine.cjs: con la profundidad y las matrices de cada cuadro se sabe adónde va cada punto
(mundo quieto, coche que se mueve y ruedas que giran), sin estimar nada a ojo. Lo usa render.py cuando el guion trae "cine"."""
import json, numpy as np, cv2
w, h = 540, 960; AS = w / h; NX, NY = np.meshgrid((np.arange(w, dtype=np.float32) + .5) / w * 2 - 1, 1 - (np.arange(h, dtype=np.float32) + .5) / h * 2)
class Toma:
    def __init__(s, d, c): s.S = json.load(open(f'{d}/{c}.son.json'))['cuadros']; s.Z = np.memmap(f'{d}/{c}.prof', '<u2', 'r').reshape(-1, h, w); s.n = len(s.S)
    def z(s, i): return 2. ** (s.Z[i].astype(np.float32) / 65535 * 16 - 6)
def base(v):   # ojo, ejes de la cámara y lente
    e, t, u = (np.array(v[i:i + 3]) for i in (0, 3, 6)); zz = e - t; zz /= np.linalg.norm(zz); xx = np.cross(u, zz); xx /= np.linalg.norm(xx); return e, xx, np.cross(zz, xx), zz, np.tan(v[9] / 2)
def M(k): return np.array(k, np.float64).reshape(4, 4).T
def pon(m, p): return p @ m[:3, :3].T.astype(np.float32) + m[:3, 3].astype(np.float32)
def pix(b, p):   # mundo -> píxel a media resolución
    e, x, y, z, t = b; q = p - e.astype(np.float32); d = np.maximum(-(q @ z.astype(np.float32)), .02); return np.stack([((q @ x.astype(np.float32)) / d / t / AS + 1) / 2 * w - .5, (1 - (q @ y.astype(np.float32)) / d / t) / 2 * h - .5], -1)
def vectores(T, i, K, ob):
    """Devuelve el movimiento (px a media resolución) de cada punto entre este cuadro y el siguiente, la máscara de coches y, por cada muestra del obturador, el desvío de las ruedas."""
    i = max(0, min(i, T.n - 2)); a, b = T.S[i], T.S[i + 1]; A, B = base(a['v']), base(b['v']); z = T.z(i); e, xx, yy, zz, t = A
    P = (e.astype(np.float32) + (NX * t * AS * z)[..., None] * xx.astype(np.float32) + (NY * t * z)[..., None] * yy.astype(np.float32) - z[..., None] * zz.astype(np.float32)).astype(np.float32); lejos = z > 900
    Q = P.copy(); car = np.zeros((h, w), np.uint8); rued = []
    for k in ('k', 'k2'):
        if not a.get(k) or not b.get(k): continue
        m0, m1 = M(a[k]), M(b[k]); L = pon(np.linalg.inv(m0), P); dentro = np.linalg.norm(e - m0[:3, 3]) < 1.6; caja = (np.abs(L[..., 0]) < 2.45) & (L[..., 1] > -.15) & (L[..., 1] < 1.62) & (np.abs(L[..., 2]) < 1.14) & ~lejos; d = caja & (L[..., 1] > (-.2 if dentro else .14 if k == 'k' else .09)); car[d] = 1; Q[d] = pon(m1, L[d])   # más abajo de 14 cm solo cuentan las ruedas: lo demás es carretera
        if k == 'k' and not dentro:   # ruedas (desde fuera): giran sobre su eje
            g = b['sp'] - a['sp']
            for r0, r1 in zip(a['r'], b['r']):
                W0, W1 = M(r0), M(r1); ys, xs = np.nonzero(caja); l = pon(np.linalg.inv(W0), P[ys, xs]); q = (np.hypot(l[:, 0], l[:, 1]) < a['wr'] * 1.01) & (np.abs(l[:, 2]) < .17)
                if q.sum() > 40: rued.append((ys[q], xs[q], l[q], W0, W1, g)); car[ys[q], xs[q]] = 2; Q[ys[q], xs[q]] = pon(m1, L[ys[q], xs[q]])   # 2 = rueda
    p0 = np.stack(np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32)), -1); Q[lejos] = (P + (B[0] - A[0]).astype(np.float32))[lejos]; fl = pix(B, Q) - p0; fl = np.clip(fl, -260, 260); des = []
    for j in range(K):   # el giro no es una recta: se calcula en cada muestra
        u = ((j + .5) / K - .5) * ob; o = []
        for ys, xs, l, W0, W1, g in rued:
            c, s = np.cos(-g * u), np.sin(-g * u); r = np.stack([l[:, 0] * c - l[:, 1] * s, l[:, 0] * s + l[:, 1] * c, l[:, 2]], 1).astype(np.float32); o.append((ys, xs, pix(A, pon(W0, r)) - p0[ys, xs] + fl[ys, xs] * 0))
        des.append(o)
    return fl, car, des
