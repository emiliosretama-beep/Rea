"""Piezas de «Con los ojos cerrados»: proyecta las orillas reales de la carretera con la cámara de cada cuadro (son.json guarda ojo, mira, lente y arriba) y las dibuja como línea de luz."""
import numpy as np, cv2, json
X, Y = 1080, 1920
def camara(q):
    e, g, u = (np.array(q[k], float) for k in 'pgu'); z = g - e; z /= np.linalg.norm(z); x = np.cross(z, u); x /= np.linalg.norm(x); return e, x, np.cross(x, z), z, np.tan(q['f'] / 2)
def proy(P, C):
    """puntos del mundo (n,3) -> (n,2) pixeles y profundidad en metros"""
    e, x, y, z, t = C; d = np.asarray(P, float) - e; a, b, c = d @ x, d @ y, d @ z; k = np.where(c > .2, c, .2); return np.stack([X / 2 + Y / 2 * a / k / t, Y / 2 - Y / 2 * b / k / t], 1), c
def linea(C, B, m0, m1, op=1., color=(150, 225, 255)):
    """B: bordes.json. Dibuja de m0 a m1 (metros) las dos orillas; más gruesa lo que está cerca. Devuelve una capa de luz (float32, para sumar)."""
    o = np.zeros((Y // 2, X // 2, 3), np.float32); M = np.arange(max(B['m0'], m0), min(B['m0'] + len(B['p']) - 1, m1) + .01, .5)
    if len(M) < 2: return None
    i = np.clip((M - B['m0']).astype(int), 0, len(B['p']) - 2); f = (M - B['m0'] - i)[:, None]; A = np.array(B['p'])
    for lado in (0, 2):
        p, z = proy(A[i, lado] * (1 - f) + A[i + 1, lado] * f, C)
        for k in range(len(M) - 1):
            if z[k] < .6 or z[k + 1] < .6: continue
            a, b = p[k], p[k + 1]
            if max(abs(a - b)) > 1500 or (max(a[0], b[0]) < -60 or min(a[0], b[0]) > X + 60 or max(a[1], b[1]) < -60 or min(a[1], b[1]) > Y + 60): continue
            w = float(np.clip(130 / z[k], 2.6, 16)); v = op * min(1, (m1 - M[k]) / 14 + .05) * min(1, .5 + 26 / z[k]); cv2.line(o, tuple(int(v_ * 8) for v_ in a), tuple(int(v_ * 8) for v_ in b), tuple(c / 255 * v for c in color), max(1, int(round(w / 2))), cv2.LINE_AA, 4)
    o = o + 1.1 * cv2.GaussianBlur(o, (0, 0), 5) + 1.3 * cv2.GaussianBlur(o, (0, 0), 16) + 1.2 * cv2.GaussianBlur(o, (0, 0), 44); return cv2.resize(o, (X, Y), interpolation=cv2.INTER_LINEAR)
