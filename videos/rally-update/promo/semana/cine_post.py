#!/usr/bin/env python3
"""Desenfoque de lente para las tomas de cine.cjs, con la profundidad real de cada cuadro.
   python3 cine_post.py <carpeta_tomas> <carpeta_salida> <lente.json> [toma,toma]     lente.json: {"toma": {"k": radio máx. en px, "zf": metros o null (= el coche), "r": metros nítidos}}
   PELICULA=1 añade antes la luz de bosque y el follaje de cine_foto.py; FPS=24 si las tomas van a 24."""
import sys, os, json, subprocess, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from multiprocessing import Pool
cv2.setNumThreads(1); NV = (0, 3, 6, 11, 18, 27)
def disco(r): q = int(r); y, x = np.mgrid[-q:q + 1, -q:q + 1]; k = np.clip(r + .5 - np.hypot(x, y), 0, 1).astype(np.float32); return k / k.sum()
DK = {r: disco(r / 2) for r in NV if r}
def metros(p): return 2. ** (p.astype(np.float32) / 65535 * 16 - 6)
def dof(im, z, zf, r, k):
    """im BGR uint8 1080x1920; z en metros a media resolución. Capas: fondo (sin manchar con el coche), nítido y primer plano por encima."""
    h, w = im.shape[:2]; L = (im.astype(np.float32) / 255) ** 2.2; Lm = cv2.resize(L, (w // 2, h // 2), interpolation=cv2.INTER_AREA); Lm = Lm * (1 + 2.2 * np.clip(Lm.max(2, keepdims=True) - .72, 0, 1))   # las luces del fondo se abren un poco
    z = cv2.resize(z, (w // 2, h // 2), interpolation=cv2.INTER_NEAREST) if z.shape != (h // 2, w // 2) else z
    a, b = max(.02, zf - r), zf + r; lejos = np.where(z > b, k * (1 - b / z), 0).astype(np.float32); cerca = np.where(z < a, k * np.minimum(1.2, a / z - 1), 0).astype(np.float32)
    def capas(c, m):   # mezcla por radio: cada píxel toma el disco que le toca; m = quién puede aportar color
        o = Lm.copy(); prev = None
        for i, q in enumerate(NV[1:], 1):
            if c.max() < NV[i - 1]: break
            pb = cv2.filter2D(np.dstack([Lm * m[..., None], m]), -1, DK[q], borderType=cv2.BORDER_REFLECT); bl = pb[..., :3] / np.maximum(pb[..., 3:], 1e-3); t = np.clip((c - NV[i - 1]) / (q - NV[i - 1]), 0, 1)[..., None]; o = o * (1 - t) + bl * t
        return o
    F = capas(lejos, (z > a).astype(np.float32) * np.clip(.04 + (z > b * .97), 0, 1)); mf = np.clip(lejos / 2., 0, 1)
    out = cv2.resize(F, (w, h), interpolation=cv2.INTER_LINEAR); mf = cv2.resize(cv2.GaussianBlur(mf, (0, 0), .7), (w, h), interpolation=cv2.INTER_LINEAR)[..., None]; out = L * (1 - mf) + out * mf
    if cerca.max() > 1.5:   # primer plano: se derrama sobre lo nítido
        mn = (z < a).astype(np.float32); R = float(np.percentile(cerca[mn > 0], 70)); q = min(NV[1:], key=lambda v: abs(v - R)); pb = cv2.filter2D(np.dstack([Lm * mn[..., None], mn]), -1, DK[q], borderType=cv2.BORDER_REFLECT); al = np.clip(pb[..., 3:] * 1.15, 0, 1); co = pb[..., :3] / np.maximum(pb[..., 3:], 1e-3)
        fu = cv2.resize(np.clip(cerca / 3, 0, 1) * mn, (w // 2, h // 2)); al = al * float(np.clip(R / 3, 0, 1)); al = cv2.resize(al, (w, h)).reshape(h, w, 1); out = out * (1 - al) + cv2.resize(co, (w, h)) * al
    return (np.clip(out, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)
def enfoque(L, son, i, n):   # zf: metros fijos, [de, a] para pasar el foco de un coche a otro, o nada (= el coche)
    z = L.get('zf')
    if isinstance(z, list): t = min(1, max(0, (i / n - .3) / .34)); return z[0] + (z[1] - z[0]) * t * t * (3 - 2 * t)
    return z or foco(son, i)
def foco(son, i): s = son['cuadros'][i]; return float(np.linalg.norm(np.subtract(s['p'], [s['c'][0], s['c'][1] + .6, s['c'][2]])))
def procesa(a):
    TT, OU, c, L = a; son = json.load(open(f'{TT}/{c}.son.json')); cap = cv2.VideoCapture(f'{TT}/{c}.mp4'); n = int(cap.get(7)); Z = np.memmap(f'{TT}/{c}.prof', '<u2', 'r').reshape(-1, 960, 540)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '1080x1920', '-r', os.environ.get('FPS', '30'), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '12', '-pix_fmt', 'yuv420p', '-threads', '1', f'{OU}/{c}.mp4'], stdin=subprocess.PIPE)
    foto = None
    if os.environ.get('PELICULA'): import cine_mov, cine_foto; Tm = cine_mov.Toma(TT, c); sol = son['cuadros'][0]['sol']; foto = lambda f, i: cine_foto.foto(f, Tm, i, sol, {'cab': son['cab'], **L})
    for i in range(n): ok, f = cap.read(); f = foto(f, i) if foto else f; zf = enfoque(L, son, i, n); p.stdin.write((dof(f, metros(Z[i]), zf, L.get('r', 2.6), L['k']) if L.get('k') else f).tobytes())
    p.stdin.close(); p.wait(); return c, n
if __name__ == '__main__':
    TT, OU, LJ = sys.argv[1:4]; os.makedirs(OU, exist_ok=True); LE = json.load(open(LJ)); ks = sys.argv[4].split(',') if len(sys.argv) > 4 else list(LE)
    with Pool(4) as pl:
        for r in pl.imap_unordered(procesa, [(TT, OU, c, LE[c]) for c in ks]): print(*r, flush=True)
