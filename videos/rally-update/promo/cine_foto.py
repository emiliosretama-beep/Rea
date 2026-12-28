"""Acabado de película para las tomas de semana/cine.cjs. Con la profundidad se sabe dónde está en el mundo cada punto de la imagen, y ahí se añade lo que el juego no tiene:
luz filtrada entre hojas (cae sobre la carretera y los coches y se queda quieta en el mundo), follaje y asfalto con textura, y relojes encendidos en la cabina."""
import numpy as np, cv2, cine_mov as cm
N = 1024; w, h = cm.w, cm.h
def ruido(lo, hi, s):   # textura que se repite sin costura; lo-hi = tamaño de las manchas en px
    g = np.random.default_rng(s); f = np.fft.fftfreq(N); r = np.hypot(*np.meshgrid(f, f)); F = np.exp(-(r * lo * .5) ** 2) - np.exp(-(r * hi * .5) ** 2); x = np.real(np.fft.ifft2(np.fft.fft2(g.standard_normal((N, N))) * F)); return (x / x.std()).astype(np.float32)
TEX = {}
def tex(k):
    if k not in TEX: TEX[k] = {'copa': lambda: cv2.GaussianBlur(ruido(70, 300, 1) * .95 + ruido(24, 70, 2) * .62 + ruido(9, 24, 3) * .4, (0, 0), 2.0), 'claros': lambda: ruido(200, 900, 4), 'hoja': lambda: ruido(5, 16, 5) * .75 + ruido(14, 60, 6) * .65, 'grano': lambda: ruido(2, 5, 7), 'ondaX': lambda: ruido(10, 40, 8), 'ondaY': lambda: ruido(10, 40, 9)}[k]()
    return TEX[k]
def lee(k, u, v, m):   # m = metros que cubre la textura
    q = N / m; return cv2.remap(tex(k), np.mod(u * q, N).astype(np.float32), np.mod(v * q, N).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_WRAP)
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mundo(T, i):
    a = T.S[i]; b = cm.base(a['v']); z = T.z(i); e, x, y, zz, t = [np.asarray(q, np.float32) for q in b]; D = (cm.NX * t * cm.AS)[..., None] * x + (cm.NY * t)[..., None] * y - zz; P = e + D * z[..., None]; car = np.zeros((h, w), bool)
    for k in ('k', 'k2'):
        if a.get(k): L = cm.pon(np.linalg.inv(cm.M(a[k])), P); car |= (np.abs(L[..., 0]) < 2.45) & (L[..., 1] > .1) & (L[..., 1] < 1.62) & (np.abs(L[..., 2]) < 1.14)
    return P, z, D, e, car, b
def foto(im, T, i, sol, L={}):
    """im BGR uint8 a 1080x1920 -> lo mismo con luz de bosque y follaje"""
    if L.get('real'):   # tomas grabadas con hojas.py: ya traen hojas, corteza y sombra moteada de verdad
        f = im.astype(np.float32) / 255
        if L.get('cab') and T.S[i].get('dial'): f = relojes(f, T, i, T.z(i), cm.base(T.S[i]['v']))
        return (np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)
    H, W = im.shape[:2]; P, z, D, e, car, b = mundo(T, i); s = np.asarray(sol, np.float32); s /= np.linalg.norm(s); a = np.cross([0, 1, 0], s).astype(np.float32); a /= np.linalg.norm(a); c = np.cross(s, a).astype(np.float32); cielo = z > 900; f = im.astype(np.float32) / 255
    hsv = cv2.cvtColor(cv2.resize(f, (w, h), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2HSV); hu, sa = hsv[..., 0], hsv[..., 1]; verde = (paso(48, 66, hu) * (1 - paso(165, 185, hu)) * paso(.16, .34, sa) * ~car * ~cielo).astype(np.float32)
    dentro = L.get('cab')
    if L.get('hojas', 1):   # orillas de los árboles: se rompe la línea recta de los polígonos
        zd = cv2.erode(np.where(car, 1e4, z).astype(np.float32), np.ones((9, 9), np.uint8)); Q = e + D * np.minimum(zd, 400)[..., None]; u, v = Q @ a, Q @ c; am = L.get('hojas', 1) * np.clip(.34 / np.maximum(zd, 2) / (b[4] * 2) * h, 0, 15); cerca = (zd > (3.2 if dentro else 0)) * cv2.GaussianBlur(cv2.dilate(verde, np.ones((9, 9), np.uint8)), (0, 0), 2) * (zd < 380) * (1 - cv2.GaussianBlur(cv2.dilate(car.astype(np.float32), np.ones((37, 37), np.uint8)), (0, 0), 5))
        dx, dy = lee('ondaX', u, v, 26) * am * cerca, lee('ondaY', u, v, 26) * am * cerca; gx, gy = np.meshgrid(np.arange(W, dtype=np.float32), np.arange(H, dtype=np.float32)); r = W / w; f = cv2.remap(f, (gx + cv2.resize(dx.astype(np.float32), (W, H)) * r).astype(np.float32), (gy + cv2.resize(dy.astype(np.float32), (W, H)) * r).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    u, v = P @ a, P @ c; dist = np.maximum(z, .3); fino = np.clip(26 / dist, 0, 1)   # lejos, el detalle se promedia
    copa = lee('copa', u, v, 13) * np.clip(34 / dist, .3, 1) + .95 * lee('claros', u, v, 46) + L.get('sombra', 0.); hueco = 1 - paso(.1, 1.25, copa) * (1 - .62 * verde); hueco = np.where(cielo, 1, 1 - (1 - hueco) * np.clip(90 / dist, 0, 1))   # copas sueltas y claros grandes, con borde blando
    hoja = lee('hoja', u + P[..., 1] * .35, v, 7) * np.clip(40 / dist, .15, 1); gr = lee('grano', P[..., 0], P[..., 2], 9) * fino
    G = lambda x: cv2.resize(x.astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
    lu = (f @ np.array([.114, .587, .299], np.float32))[..., None]; lit = paso(.10, .34, lu) * G(~cielo); rojo = paso(.25, .6, f[..., 2:] - f[..., 1:2]) * G(car); faro = paso(.86, .97, lu) * G(car); so = (1 - G(hueco)) * lit * L.get('fuerza', 1.) * (1 - .34 * G(car)) * (1 - np.maximum(faro, rojo * .8))   # sobre los coches, más suave; faros y pilotos no se tapan
    f = f * (1 - so * np.array([.50, .60, .68], np.float32))   # sombra de hoja: más fría que la luz
    ve = G(verde); f = f * np.clip(1 + ve * G(hoja) * .34, .25, 1.9); f = f + ve * np.clip(G(hoja) - .9, 0, 2) * lit * np.array([.02, .10, .11], np.float32)   # brillos sueltos en las hojas
    f = f * (1 + (1 - ve) * G(~car & ~cielo) * G(gr) * .05)
    if dentro and T.S[i].get('dial'): f = relojes(f, T, i, z, b)
    return (np.clip(f, 0, 1) * 255 + .5).astype(np.uint8)
E_ = {}
def esfera(mx, paso_, rojo):   # carátula: marcas y números naranjas encendidos, con la misma escala que la aguja del juego (270 grados)
    k = (mx, paso_, rojo)
    if k not in E_:
        S = 768; A = np.zeros((S, S, 3), np.uint8); c = S / 2
        for j in range(int(mx / paso_ * 5) + 1):
            x = j * paso_ / 5; t = np.deg2rad(-270 * x / mx) ; d = np.array([-np.sin(t), -np.cos(t)]); g = j % 5 == 0; r1, r0 = .90, .74 if g else .82; co = (5, 25, 255) if x >= rojo else (5, 107, 255); cv2.line(A, *[tuple(int(q) for q in (c + d * c * r)) for r in (r0, r1)], co, 13 if g else 6, cv2.LINE_AA)
            if g and j % 10 == 0 or g and mx < 20: s_ = str(int(x)); (tw, th), _ = cv2.getTextSize(s_, cv2.FONT_HERSHEY_DUPLEX, 1.5, 4); p = c + d * c * .57; cv2.putText(A, s_, (int(p[0] - tw / 2), int(p[1] + th / 2)), cv2.FONT_HERSHEY_DUPLEX, 1.5, co, 4, cv2.LINE_AA)
        E_[k] = A.astype(np.float32) / 255
    return E_[k]
def relojes(f, T, i, z, b):
    H, W = f.shape[:2]; m = cm.M(T.S[i]['k']); luz = np.zeros((H, W, 3), np.float32)
    for d in T.S[i]['dial']:
        g = m @ cm.M(d['M']); R = d['r']; q = np.array([[-R, R, -.001], [R, R, -.001], [R, -R, -.001], [-R, -R, -.001]], np.float32); p = cm.pix(b, cm.pon(g, q)) * W / w; A = esfera(d['mx'], d['paso'], d['rojo']); S = A.shape[0]
        if np.abs(p).max() > 6000: continue
        Mh = cv2.getPerspectiveTransform(np.float32([[0, 0], [S, 0], [S, S], [0, S]]), p.astype(np.float32)); X = cv2.warpPerspective(A, Mh, (W, H), flags=cv2.INTER_AREA); cen = g[:3, 3] - b[0]; zc = float(-(cen @ b[3])); libre = cv2.resize((z > zc * .93).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR); luz += X * np.clip(libre * 2 - 1, 0, 1)[..., None]
    if luz.max() > 0: s = cv2.resize(luz, (W // 4, H // 4), interpolation=cv2.INTER_AREA); luz = luz * .95 + cv2.resize(cv2.GaussianBlur(s, (0, 0), 3) * .8 + cv2.GaussianBlur(s, (0, 0), 14) * .7, (W, H))
    return f + luz
