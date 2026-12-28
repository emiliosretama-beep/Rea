#!/usr/bin/env python3
"""Quita de la pintura y la cabina los rótulos del estudio (ERAGAMES, ERA) y ensucia un poco la chapa. Solo para la captura de un video de cine; el juego no cambia.
   python3 limpia_marcas.py <carpeta con saeta.png, coyote.png, *_cab.bin>  -> *_limpia.jpg / *_cab_limpia.png     (cine.cjs las usa con LIMPIA=<carpeta>)"""
import sys, cv2, numpy as np; D = sys.argv[1]; K = 2048 / 1400
R = {'saeta': [(580, 143, 648, 160), (998, 193, 1064, 208), (1266, 193, 1334, 208), (298, 403, 365, 419)], 'coyote': [(423, 195, 517, 209), (452, 466, 544, 480), (1150, 261, 1202, 273), (1126, 392, 1226, 412)]}
def ruido(w, h, s, k): g = np.random.default_rng(k).standard_normal((h, w)).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), s); return g / g.std()
for c, L in R.items():
    a = cv2.imread(f'{D}/{c}.png')
    for x0, y0, x1, y1 in L: x0, y0, x1, y1 = (int(round(v * K)) for v in (x0, y0, x1, y1)); a[y0:y1, x0:x1] = np.median(a[y0 - 5:y0 - 1, x0:x1].reshape(-1, 3), 0)
    h, w = a.shape[:2]; f = a.astype(np.float32) / 255; m = 1 + .035 * ruido(w, h, 60, 1) + .022 * ruido(w, h, 9, 2); mota = np.clip(ruido(w, h, 1.6, 3) - 2.1, 0, 1.4)[..., None] * .22; f = f * m[..., None] * np.array([.955, .975, .985], np.float32); f = f * (1 - mota) + np.array([.16, .22, .28], np.float32) * mota
    cv2.imwrite(f'{D}/{c}_limpia.jpg', (np.clip(f, 0, 1) * 255).astype(np.uint8), [1, 95])
    b = cv2.imdecode(np.fromfile(f'{D}/{c}_cab.bin', np.uint8), 1); q = (b.min(2) < 235).astype(np.uint8); q[:64] = 0; q = cv2.morphologyEx(q, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)); n, lb, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(q, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)))
    for i in range(1, n):
        x, y, ww, hh, ar = st[i]
        if ww > 60 and hh > 20: b[y:y + hh, x:x + ww] = b[y + 3, x + 3]
    cv2.imwrite(f'{D}/{c}_cab_limpia.png', b); print(c, n - 1, 'rótulos de cabina')
