#!/usr/bin/env python3
"""Montaje del video de lanzamiento (30/12): lo graba un aficionado, el celular es un iPhone y adentro está el juego.
   monta_lanza.py <W> <tomas> [--cuadros 1.2,3.4 salida.jpg | --desde s --hasta s] [--sale nombre]    W: m/ (iphone.png, txt/), ui.mp4 y su .toques.json
   Sin retoque de color: es la imagen del juego tal cual (Emilio: «cinematográfico pero sin inventar»). Escribe W/plan.json para el sonido (sonido_lanza.py)."""
import sys, os, json, math, subprocess, numpy as np, cv2
from multiprocessing import Pool
W, TT = sys.argv[1:3]; arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
X, Y, F = 1080, 1920, 30; cv2.setNumThreads(1); fr = lambda s: int(round(s * F))
nf = lambda c: int(cv2.VideoCapture(c).get(7)); N = {}
# ---------- plan: (toma, cuadro de la toma en que empieza, cuadros que dura, cómo entra)
#   'barre' = barrido en la dirección del carro (el corte se esconde cuando el carro tapa el cuadro) · 'funde' = el carro sigue clavado y solo cambia el mundo
UI = json.load(open(W + '/ui_plan.json'))   # {"correr": cuadro del toque «¡A correr!», "va": cuadro en que arranca, "total": …, "letras":[[cuadro0,cuadro1,"p5"],…]}
P = json.load(open(W + '/tomas_plan.json'))
A = [(t, s, n, tr) for t, s, n, tr in P['antes']]; PU = F * 60 / 104; Z = []; q = 0   # lo de después del «¡Ya!» se mide en pulsos de la música del juego
for t, s, n, tr in P['despues']: a, q = round(q * PU), q + n; Z.append((t, s, round(q * PU) - a, tr))
T0 = {}; TL = []; k = 0
for t, s, n, tr in A: TL.append(dict(c=t, s=s, a=k, b=k + n, tr=tr)); k += n
FON = TL[-1]; ENT = k - P['entra']; UI0 = k - 6   # el celular empieza a salir de la mano ENT cuadros antes; la interfaz corre desde UI0
CRE = UI0 + UI['correr'] + P['crece_tras']; CRD = P['crece']; VA = UI0 + UI['va']; k = VA
for t, s, n, tr in Z: TL.append(dict(c=t, s=s, a=k, b=k + n, tr=tr)); k += n
NF = k; TX = []; YA = P.get('ya', 9)   # cuadros que se queda el «¡Ya!» del juego antes de la toma limpia
for a, b, i in P['letras_antes']: TX.append((a, b, i))
for a, b, i in UI['letras']: TX.append((UI0 + a, UI0 + b, i))
ZL = [x for x in TL if x['a'] >= VA]
for j0, j1, i in P['paises']: TX.append((ZL[j0]['a'] + (YA + 6 if j0 == 0 else 0), ZL[j1]['b'], i))   # el país cambia en el mismo cuadro que el mundo
for a, b, i in P['letras_fin']: TX.append((NF + a, NF + b, i))
json.dump(dict(NF=NF, TL=TL, UI0=UI0, ENT=ENT, CRE=CRE, CRD=CRD, VA=VA, TX=TX, dura=NF / F), open(W + '/plan.json', 'w'))
# ---------- cuadros
CAP = {}
def cuadro(f, i):
    c = CAP.setdefault(f, dict(cap=cv2.VideoCapture(f), pos=0, buf={})); n = int(c['cap'].get(7)); i = max(0, min(n - 1, i))
    if i in c['buf']: return c['buf'][i]
    if i < c['pos'] or i > c['pos'] + 50: c['cap'].set(cv2.CAP_PROP_POS_FRAMES, i); c['pos'] = i
    while c['pos'] <= i:
        ok, im = c['cap'].read(); c['buf'][c['pos']] = im; c['pos'] += 1
    for q in [q for q in c['buf'] if q < i - 3]: del c['buf'][q]
    return c['buf'][i]
LZ = P.get('luz', {})
def toma(c, i):
    im = cuadro(f'{TT}/{c}.mp4', i); im = im if im.shape[1] == X else cv2.resize(im, (X, Y), interpolation=cv2.INTER_AREA)
    if c in LZ: im = cv2.LUT(im, (255 * (np.arange(256) / 255.) ** (1 / LZ[c])).round().astype(np.uint8))   # solo gamma en las de noche, para que se vean en un celular
    return im
suave = lambda p: p * p * (3 - 2 * p)
def mueve(im, dx, z=1., bl=0):
    M = np.float32([[z, 0, X / 2 * (1 - z) + dx], [0, z, Y / 2 * (1 - z)]]); o = cv2.warpAffine(im, M, (X, Y), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    return cv2.blur(o, (int(bl) | 1, 1)) if bl > 2 else o
B = 3   # cuadros a cada lado del corte
def escena(lista, t):
    """cuadro t de una lista de tomas seguidas, con el corte escondido"""
    for j, q in enumerate(lista):
        if q['a'] <= t < q['b'] or j == len(lista) - 1: break
    im = toma(q['c'], q['s'] + t - q['a']); sg = lista[j + 1] if j + 1 < len(lista) else None; an = lista[j - 1] if j else None
    def par(a, b, tr, u):   # u de -B a B alrededor del corte
        p = suave((u + B) / (2 * B)); d = P.get('dir', {}).get(b['c'], 1)
        ia, ib = toma(a['c'], a['s'] + t - a['a']), toma(b['c'], b['s'] + t - b['a'])
        if tr == 'barre':
            v = math.sin(math.pi * p); x = X * .62; A_, B_ = mueve(ia, d * x * p, 1 + .06 * p, 95 * v), mueve(ib, -d * x * (1 - p), 1 + .06 * (1 - p), 95 * v)
            e = np.linspace(0, 1, X, dtype=np.float32) if d < 0 else np.linspace(1, 0, X, dtype=np.float32); m = np.clip((p * 1.7 - .35 - (1 - e) + .5) , 0, 1)[None, :, None]
            return (A_ * (1 - m) + B_ * m).astype(np.uint8)
        return cv2.addWeighted(mueve(ia, 0, 1 + .05 * p), 1 - p, mueve(ib, 0, 1.05 - .05 * p), p, 0)
    if sg and sg['tr'] != 'corte' and q['b'] - t <= B: return par(q, sg, sg['tr'], t - q['b'] + .5)
    if an and q['tr'] != 'corte' and t - q['a'] < B: return par(an, q, q['tr'], t - q['a'] + .5)
    return im
# ---------- iPhone
MAR = cv2.imread(W + '/m/iphone.png', -1); PT = 3; LX, LY = 507, 966   # puntos del lienzo; la pantalla está en 57,57 y mide 393x852
g = np.zeros((LY, LX), np.uint8); cv2.rectangle(g, (57 + 55, 57), (57 + 393 - 55, 57 + 852), 255, -1); cv2.rectangle(g, (57, 57 + 55), (57 + 393, 57 + 852 - 55), 255, -1)
def celular(fondo, ui, cx, cy, e, rot=0., op=1., sombra=1., apaga=0.):
    """e = píxeles por punto. Pega el iPhone con su pantalla sobre fondo."""
    w, h = int(round(LX * e)), int(round(LY * e)); sw, sh, sx, sy = 393 * e, 852 * e, 57 * e, 57 * e
    # región visible, para no trabajar de más cuando ya casi llena el cuadro
    M = cv2.getRotationMatrix2D((w / 2, h / 2), rot, 1.); M[0, 2] += cx - w / 2; M[1, 2] += cy - h / 2
    lz = np.zeros((h, w, 4), np.float32); x0, y0, x1, y1 = int(round(sx)) - 1, int(round(sy)) - 1, int(round(sx + sw)) + 1, int(round(sy + sh)) + 1
    pan = cv2.resize(ui, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA if (x1 - x0) < ui.shape[1] else cv2.INTER_CUBIC).astype(np.float32) * (1 - apaga)
    r = 55 * e; yy, xx = np.ogrid[0:y1 - y0, 0:x1 - x0]; dx = np.maximum(np.maximum(r + 1 - xx, xx - (x1 - x0 - 1 - r - 1)), 0); dy = np.maximum(np.maximum(r + 1 - yy, yy - (y1 - y0 - 1 - r - 1)), 0); al = np.clip(r + 1.5 - np.sqrt(dx * dx + dy * dy), 0, 1).astype(np.float32)[..., None]
    lz[y0:y1, x0:x1, :3] = pan * al; lz[y0:y1, x0:x1, 3:] = al
    ma = cv2.resize(MAR, (w, h), interpolation=cv2.INTER_AREA if e < PT else cv2.INTER_LINEAR).astype(np.float32); q = ma[..., 3:] / 255; lz[..., :3] = lz[..., :3] * (1 - q) + ma[..., :3] * q; lz[..., 3:] = lz[..., 3:] * (1 - q) + q
    im = fondo.astype(np.float32)
    if sombra > 0:
        so = cv2.warpAffine(lz[..., 3], M + np.float32([[0, 0, 14 * e], [0, 0, 26 * e]]), (X, Y)); so = cv2.resize(cv2.GaussianBlur(cv2.resize(so, (X // 6, Y // 6), interpolation=cv2.INTER_AREA), (0, 0), 3.2 * e), (X, Y)); im *= (1 - .55 * sombra * op * so)[..., None]
    o = cv2.warpAffine(lz, M, (X, Y), flags=cv2.INTER_LINEAR) * np.float32([1, 1, 1, 1]); a = o[..., 3:] * op; return np.clip(im * (1 - a) + o[..., :3] * op, 0, 255).astype(np.uint8)
E0 = P['cel']['e']; CX, CY = P['cel']['c']; MX, MY, ME, MR = P['mano']   # mano: dónde está el celular del aficionado, tamaño y giro
FB = {}
def fondo_cel(t):   # la noche de Suecia, desenfocada, detrás del celular
    im = toma(FON['c'], FON['s'] + min(t, FON['b'] + 200) - FON['a']); s = cv2.GaussianBlur(cv2.resize(im, (X // 8, Y // 8), interpolation=cv2.INTER_AREA), (0, 0), 5); u = max(0, t - FON['b']) / F
    z = 1.12 + .02 * u; M = np.float32([[8 * z, 0, X / 2 * (1 - z)], [0, 8 * z, Y / 2 * (1 - z)]]); return cv2.convertScaleAbs(cv2.warpAffine(s, M, (X, Y), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT), alpha=.62)
sal = lambda p: 1 - (1 - p) ** 3
def hace(t):
    if t < ENT: im = escena(TL[:len(A)], t)
    elif t >= VA + YA + 5: im = escena([q for q in TL if q['a'] >= VA], t)
    else:
        ui = cuadro(W + '/ui.mp4', max(0, t - UI0)); n = P['entra'] + 6
        if t < ENT + n:   # la cámara se acerca a la mano del aficionado y su celular viene hacia nosotros
            p = suave((t - ENT) / n); base = escena(TL[:len(A)], min(t, ENT + 2)); z = 1 + 1.5 * p; M = np.float32([[z, 0, MX - MX * z + (X / 2 - MX) * p], [0, z, MY - MY * z + (Y / 2 - MY) * p]]); b1 = cv2.warpAffine(base, M, (X, Y), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
            s = 1 + 26 * p; b1 = cv2.GaussianBlur(cv2.resize(b1, (X // 4, Y // 4), interpolation=cv2.INTER_AREA), (0, 0), .3 + s / 4) if p > .06 else b1; b1 = cv2.resize(b1, (X, Y), interpolation=cv2.INTER_CUBIC); b2 = fondo_cel(t); q = min(1, p * 1.2); fo = cv2.addWeighted(cv2.convertScaleAbs(b1, alpha=1 - .38 * p), 1 - q, b2, q, 0)
            pp = sal((t - ENT) / n); e = math.exp(math.log(ME) + (math.log(E0) - math.log(ME)) * suave((t - ENT) / n)); im = celular(fo, ui, MX + (CX - MX) * p, MY + (CY - MY) * p, e, MR * (1 - p), min(1, (t - ENT) / 4), 1, max(0, 1 - (t - UI0) / 7) if t >= UI0 else 1)
        else:
            u = (t - ENT - n) / F; e, cx, cy, ro = E0, CX, CY, .5 * math.sin(u * 1.1); fo = fondo_cel(t)
            if t >= CRE:
                p = min(1, (t - CRE) / CRD); p = suave(p); e1 = Y / 852 * .985; e = math.exp(math.log(E0) + (math.log(e1) - math.log(E0)) * p); cx, cy, ro = CX + (X / 2 - CX) * p, CY + (Y / 2 + P.get('baja', 0) - CY) * p, ro * (1 - p)
            q = suave(min(1, max(0, (t - CRE - CRD + 1.5) / 4.))) if t >= CRE else 0
            im = celular(fo, ui, cx, cy, e, ro) if q < 1 else fo
            if q > 0: lleno = cuadro(W + '/ui916.mp4', max(0, t - UI0)); lleno = lleno if lleno.shape[1] == X else cv2.resize(lleno, (X, Y), interpolation=cv2.INTER_AREA); im = cv2.addWeighted(im, 1 - q, mueve(lleno, 0, .95 + .05 * q) if q < 1 else lleno, q, 0)
        if t >= VA + YA:   # del celular a pantalla completa ya fue; aquí la interfaz se funde con la toma limpia
            p = suave((t - VA - YA + .5) / 5); im = cv2.addWeighted(im, 1 - p, toma(Z[0][0], Z[0][1] + t - VA), p, 0)
    return letras(im, t)
# ---------- letreros
IM = {}; LT = {q['id']: q for q in json.load(open(W + '/m/txt/lista.json'))}
def letras(im, t):
    im = im.astype(np.float32)
    for a, b, i in TX:
        if not a <= t < b: continue
        if i not in IM: q = cv2.imread(f'{W}/m/txt/{i}.png', -1).astype(np.float32); q[..., :3] *= q[..., 3:] / 255; IM[i] = q
        q = IM[i]; h, w = q.shape[:2]; u, v = t - a, b - 1 - t; uno = b - a == 1; s = 1.0 if a == 0 or uno else [1.32, 1.12, .97, .985][u] if u < 4 else 1.; s *= P.get('tam', {}).get(i, 1.) * (1 + .0006 * u); op = min(1., .45 + .3 * u if a else 1.) * (1. if v >= 2 or b >= NF else (v + 1) / 3) if not uno else 1.
        M = np.float32([[s, 0, X / 2 - 0 - w * s / 2], [0, s, LT[i]['y'] - h * s / 2]]); o = cv2.warpAffine(q, M, (X, Y), flags=cv2.INTER_AREA if s < .8 else cv2.INTER_LINEAR) * op; im = im * (1 - o[..., 3:] / 255) + o[..., :3]
    return np.clip(im, 0, 255).astype(np.uint8)
def tramo(q):
    a, b, f = q; ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{X}x{Y}', '-r', str(F), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '15', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', f], stdin=subprocess.PIPE)
    for t in range(a, b): ff.stdin.write(hace(t).tobytes())
    ff.stdin.close(); ff.wait(); return f
if __name__ == '__main__':
    print(f'{NF} cuadros, {NF/F:.2f} s | celular {ENT/F:.2f} interfaz {UI0/F:.2f} crece {CRE/F:.2f} arranca {VA/F:.2f}')
    if '--cuadros' in sys.argv:
        L = [fr(float(x)) for x in arg('--cuadros').split(',')]; o = sys.argv[sys.argv.index('--cuadros') + 2]
        with Pool(4) as p: R = p.map(hace, L)
        c = min(9, len(L)); R = [cv2.resize(r, (270, 480), interpolation=cv2.INTER_AREA) for r in R] + [np.zeros((480, 270, 3), np.uint8)] * (-len(L) % c); cv2.imwrite(o, np.vstack([np.hstack(R[i:i + c]) for i in range(0, len(R), c)])); sys.exit()
    a, b = fr(float(arg('--desde', 0))), min(NF, fr(float(arg('--hasta', 999)))); n = arg('--sale', 'mudo'); K = max(1, (b - a) // 24); C = list(range(a, b, max(1, math.ceil((b - a) / K)))) + [b]
    os.makedirs(W + '/p', exist_ok=True); Q = [(C[i], C[i + 1], f'{W}/p/{n}_{i:03d}.mp4') for i in range(len(C) - 1)]
    with Pool(4) as p: R = p.map(tramo, Q, 1)
    open(f'{W}/p/{n}.txt', 'w').write(''.join(f"file '{r}'\n" for r in R)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{W}/p/{n}.txt', '-c', 'copy', f'{W}/{n}.mp4'], check=True); print(f'{W}/{n}.mp4')
