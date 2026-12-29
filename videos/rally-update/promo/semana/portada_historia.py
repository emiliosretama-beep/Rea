#!/usr/bin/env python3
"""Portada 9:16 en 4K para una historia: toma real del juego (cine.cjs a escala 4) con cielo de película, título detrás del coche, rayos, polvo, chispas y destellos.
   python3 portada_historia.py <toma.jpg> <toma.prof> <titulo.png> <salida.png>"""
import sys, numpy as np, cv2
IM, PR, TI, OUT = sys.argv[1:5]; W, H = 2160, 3840; S = W / 1080; rg = np.random.default_rng(11)
f = (cv2.imread(IM).astype(np.float32) / 255); z = 2. ** (np.fromfile(PR, '<u2').reshape(1920, 1080).astype(np.float32) / 65535 * 16 - 6)
gx, gy = np.meshgrid(np.arange(W, dtype=np.float32) / S, np.arange(H, dtype=np.float32) / S)   # todo se mide en px de 1080x1920
G = lambda x, s: cv2.GaussianBlur(x, (0, 0), s * S) if s * S < 24 else cv2.resize(cv2.GaussianBlur(cv2.resize(x, (W // 8, H // 8), interpolation=cv2.INTER_AREA), (0, 0), s * S / 8), (W, H), interpolation=cv2.INTER_CUBIC)
def paso(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def fbm(ex, ey, o=6, s=0):
    r = np.random.default_rng(s); q = np.zeros((H // 2, W // 2), np.float32); a = 1.; t = 0
    for i in range(o): n = r.random((max(2, int(1920 / ey * 2 ** i)) + 3, max(2, int(1080 / ex * 2 ** i)) + 3)).astype(np.float32); q += a * cv2.resize(n, (W // 2, H // 2), interpolation=cv2.INTER_CUBIC); t += a; a *= .52
    return cv2.resize(q / t, (W, H), interpolation=cv2.INTER_CUBIC)
def mezcla(b, l): return 1 - (1 - np.clip(b, 0, 1)) * (1 - np.clip(l, 0, 1))   # trama
C = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32) / 255
# quién está delante: la profundidad marca el cielo y el borde se afina con la propia imagen
del_ = (z < 900).astype(np.float32); del_ = cv2.resize(del_, (W, H), interpolation=cv2.INTER_LINEAR); D = cv2.GaussianBlur(paso(.35, .8, del_), (0, 0), 1.1)[..., None]
SOL = np.array([505., 1125.])
# ---- cielo
ys = [0, 300, 560, 760, 930, 1080, 1230, 1500]; cs = [C(q) for q in ('#050817', '#120f33', '#3a1645', '#7d2440', '#cf4a2c', '#ff8b38', '#ffc873', '#ffe6b4')]
sky = np.stack([np.interp(gy, ys, [c[k] for c in cs]) for k in range(3)], -1).astype(np.float32); ds = np.hypot((gx - SOL[0]) * .8, gy - SOL[1])
sky = mezcla(sky, np.exp(-(ds / 250) ** 1.5)[..., None] * C('#ffd890') * .95 + np.exp(-(ds / 620) ** 1.3)[..., None] * C('#ff5a22') * .42)
n = fbm(520, 150, 7, 3); n2 = fbm(300, 70, 6, 8); nub = paso(.47, .70, n * .72 + n2 * .28 + .05 * np.sin(gy / 90)) * paso(1180, 700, gy) * (.55 + .45 * paso(60, 500, gy)); bor = np.clip(nub - cv2.GaussianBlur(np.roll(nub, int(-16 * S), 0), (0, 0), 6 * S), 0, 1); osc = np.stack([np.interp(gy, ys, [c[k] * m for c, m in zip(cs, (.5, .5, .5, .5, .55, .7, .8, .9))]) for k in range(3)], -1).astype(np.float32)
sky = sky * (1 - nub[..., None] * .72) + osc * nub[..., None] * .72; sky = mezcla(sky, bor[..., None] * C('#ff8f4a') * 2.4 * paso(250, 900, gy)[..., None])
est = (rg.random((H // 2, W // 2)) > .99985).astype(np.float32); est = cv2.resize(cv2.GaussianBlur(est, (0, 0), .8) * 5, (W, H)); sky = mezcla(sky, (est * paso(620, 60, gy) * (1 - nub))[..., None] * .9)
# ---- título: entre el cielo y el coche, con sombra y luz propia
T = cv2.imread(TI, -1).astype(np.float32) / 255; ta = T[..., 3]; te = fbm(240, 5, 4, 5); tc = T[..., :3] * (1 - .035 * paso(.55, .72, te))[..., None]; som = np.clip(G(ta, 26) * .75 + G(np.roll(ta, int(9 * S), 0), 7) * .6, 0, .82)
fon = sky * (1 - som[..., None] * np.array([.62, .82, .80], np.float32)); hal = G(ta, 34)[..., None] * C('#ff6a20') * .30; fon = mezcla(fon, hal * (1 - ta[..., None])); fon = fon * (1 - ta[..., None]) + tc * ta[..., None]
# ---- coche y suelo: luz cálida, más contraste, borde encendido por el sol
s = f.copy(); lu = (s @ np.array([.114, .587, .299], np.float32))[..., None]; lej = cv2.resize(np.clip((np.minimum(z, 400) - 14) / 120, 0, 1), (W, H), interpolation=cv2.INTER_LINEAR)[..., None]
s = np.clip(s * np.array([.90, .93, 1.05], np.float32), 0, 1); s = np.clip(s + (s - .40) * .24 * (1 - np.abs(s - .5)), 0, 1); s = lu + (s - lu) * 1.10; s = s * (1 - lej * .62) + (C('#ff8a3c') * .72 + s * .28) * lej * .62
s = s * (1 - .50 * paso(1450, 1920, gy))[..., None]; cer = 1 - lej
luz = G((1 - D[..., 0]) * np.exp(-(ds / 520) ** 2), 9)[..., None]; s = mezcla(s, luz * D * C('#ff9a48') * 1.05 * (.45 + .55 * cer)); fin = fon * (1 - D) + s * D
# la roca naranja que asoma bajo el coche se apaga, para que no parezca una pieza
ro = np.exp(-(((gx - 425) / 85) ** 4 + ((gy - 1515) / 95) ** 4)) * paso(.10, .28, fin[..., 2] - fin[..., 1]) * cv2.resize((z > 9.5).astype(np.float32), (W, H)); ro = cv2.GaussianBlur(ro.astype(np.float32), (0, 0), 2 * S)[..., None]; fin = fin * (1 - ro) + np.array([.10, .20, .27], np.float32) * ro
# el piloto trasero se ve por dentro, a través del piso hueco del modelo: se tapa de negro
lu_ = np.exp(-(((gx - 466) / 66) ** 6 + ((gy - 1360) / 46) ** 6)) * paso(.14, .30, fin[..., 2] - fin[..., 0]); lu_ = cv2.GaussianBlur(cv2.dilate(lu_.astype(np.float32), np.ones((7, 7), np.uint8)), (0, 0), 1.5)[..., None]; fin = fin * (1 - lu_) + np.array([.035, .025, .03], np.float32) * lu_
# ---- barrido del suelo cercano, alejándose del coche
cz = cv2.resize((z < 26).astype(np.float32), (W, H)); suelo = paso(.0, 1., np.clip((gy - (1560 + .04 * (gx - 540))) / 190, 0, 1)); q = fin.copy(); vx, vy = (gx - 520) / 1080, (gy - 1180) / 1080
ac = np.zeros_like(fin); K = 15
for i in range(K): e = 1 + .075 * (i / (K - 1)); ac += cv2.remap(q, (((gx - 520) / e + 520) * S).astype(np.float32), (((gy - 1180) / e + 1180) * S).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
fin = fin * (1 - suelo[..., None]) + ac / K * suelo[..., None]
# ---- polvo levantado por las ruedas, iluminado a contraluz
p1 = fbm(210, 170, 7, 21); p2 = fbm(420, 260, 6, 22); bul = lambda x, y, a, b, r=0.: np.exp(-((((gx - x) * np.cos(r) + (gy - y) * np.sin(r)) / a) ** 2 + ((-(gx - x) * np.sin(r) + (gy - y) * np.cos(r)) / b) ** 2))
pol = bul(40, 1500, 270, 150, .1) * 1.5 + bul(270, 1575, 360, 80, .08) * 1.15 + bul(700, 1622, 440, 58, .08) * .75 + bul(-70, 1350, 230, 210) * 1.1; pol = np.clip(pol * (paso(.30, .66, p1) * .8 + paso(.32, .68, p2) * .6), 0, .96)
luzp = (.55 + .75 * paso(.45, .7, np.roll(p1, int(14 * S), 0)))[..., None]; fin = fin * (1 - pol[..., None] * .86) + np.clip(np.array([.40, .62, .94], np.float32) * luzp, 0, 1) * pol[..., None] * .86
# ---- rayos de sol entre el coche y el título
br = ((1 - D[..., 0]) * np.exp(-(ds / 330) ** 2) * (1 - ta * .35)).astype(np.float32); br = cv2.resize(br, (W // 4, H // 4), interpolation=cv2.INTER_AREA); xx, yy = np.meshgrid(np.arange(W // 4, dtype=np.float32), np.arange(H // 4, dtype=np.float32)); cx, cy = SOL * S / 4; ra = np.zeros_like(br)
for i in range(72): e = 1 - .82 * i / 72; ra += cv2.remap(br, ((xx - cx) * e + cx).astype(np.float32), ((yy - cy) * e + cy).astype(np.float32), cv2.INTER_LINEAR) * (.965 ** i)
ang = np.arctan2(yy - cy, xx - cx); ha = .62 + .38 * np.interp(ang, np.linspace(-np.pi, np.pi, 90), np.convolve(np.random.default_rng(4).random(90), np.ones(2) / 2, 'same')); ra = cv2.resize(ra / ra.max() * ha.astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); fin = mezcla(fin, np.clip(ra, 0, 1)[..., None] * C('#ffab5c') * .46)
# ---- destello de los faros
def faro(b, x, y, k):
    d = np.hypot(gx - x, gy - y); l = np.exp(-(d / (24 * k)) ** 1.4) * 1.0 + np.exp(-(d / (105 * k)) ** 1.25) * .42; an = np.exp(-np.abs(gy - y) / (2.6 * k)) * np.exp(-np.abs(gx - x) / (300 * k)) * .85 + np.exp(-np.abs(gy - y) / (9 * k)) * np.exp(-np.abs(gx - x) / (150 * k)) * .3
    st = sum(np.exp(-np.abs((gx - x) * np.sin(a) - (gy - y) * np.cos(a)) / (1.6 * k)) * np.exp(-d / (62 * k)) * .55 for a in (.6, 2.2)); return mezcla(b, (l + st)[..., None] * C('#fff2d8') + an[..., None] * C('#9fd0ff'))
fin = faro(fin, 516, 1098, 1.0); fin = faro(fin, 1003, 1188, .92)
# ---- chispas y polvo suelto con desenfoque
ch = np.zeros((H, W, 3), np.float32)
for i in range(210):
    u = rg.random(); x, y = (rg.normal(230, 210), rg.normal(1400, 190)) if u < .62 else (rg.uniform(0, 1080), rg.uniform(620, 1850)); a = np.arctan2(y - 1500, x - 520) + rg.normal(0, .5); L = rg.gamma(2., 5.) * (1.5 if u < .62 else .7); r = rg.gamma(2., .62); co = C(['#ffd48a', '#ff9a3c', '#ff6a1e'][rg.integers(3)]) * rg.uniform(.6, 1.5)
    cv2.line(ch, (int(x * S), int(y * S)), (int((x + np.cos(a) * L) * S), int((y + np.sin(a) * L) * S)), [float(c) for c in co], max(1, int(r * S)), cv2.LINE_AA)
fin = mezcla(fin, ch + cv2.GaussianBlur(ch, (0, 0), 5 * S) * 1.6)
bk = np.zeros((H, W, 3), np.float32)
for i in range(26): x, y, r = rg.uniform(0, 1080), rg.uniform(1000, 1900), rg.uniform(7, 26); o = np.zeros((H // 4, W // 4, 3), np.float32); cv2.circle(o, (int(x * S / 4), int(y * S / 4)), int(r * S / 4), [float(c) for c in C('#ff9d4a') * rg.uniform(.05, .17)], -1, cv2.LINE_AA); bk += cv2.resize(cv2.GaussianBlur(o, (0, 0), 1.2), (W, H))
fin = mezcla(fin, bk)
# ---- revelado: halo, contraste, viñeta y grano fino
fin = mezcla(fin, G(np.clip(fin - .72, 0, 1), 20) * np.array([.45, .7, 1.1], np.float32) * .8); l = (fin @ np.array([.114, .587, .299], np.float32))[..., None]; fin = l + (fin - l) * 1.06; fin = fin + np.clip(1 - l * 3, 0, 1) * np.array([.030, .012, .004], np.float32)
r2 = ((gx - 540) / 760) ** 2 + ((gy - 1010) / 1180) ** 2; fin = fin * np.clip(1 - .42 * np.clip(r2 - .45, 0, None), .35, 1)[..., None]; fin = fin + rg.normal(0, .010, (H, W, 1)).astype(np.float32)
m = cv2.imread(TI.replace('.png', '-marca.png'), -1).astype(np.float32) / 255; fin = fin * (1 - np.clip(G(m[..., 3], 8), 0, 1)[..., None] * .45); fin = fin * (1 - m[..., 3:]) + m[..., :3] * m[..., 3:]
cv2.imwrite(OUT, (np.clip(fin, 0, 1) * 255 + .5).astype(np.uint8), [cv2.IMWRITE_PNG_COMPRESSION, 6]); print('listo', OUT)
