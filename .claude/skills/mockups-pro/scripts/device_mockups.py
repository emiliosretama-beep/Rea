#!/usr/bin/env python3
"""Mockups de pantallas: pon capturas de una web, app o juego dentro de un celular, tablet o laptop.

Los marcos se dibujan aqui mismo (estilo iPhone / iPad / MacBook, genericos: sin logos ni marcas) con Pillow,
asi que no hacen falta plantillas externas. Las capturas se encajan en la pantalla recortando desde arriba,
como se ve una pagina web de verdad.

Uso:
  python device_mockups.py CARPETA_SALIDA --scene hero|phone|tablet|laptop|trio|antes-despues|all
      [--laptop cap.png] [--tablet cap.png] [--phone cap.png] [--phones a.png,b.png,c.png]
      [--before cap.png] [--after cap.png] [--device laptop|phone]
      [--bg "#1f2a5c,#0d1230"] [--accent "#f04e23"] [--title "Texto"] [--subtitle "Texto"]
      [--tilt 0] [--landscape] [--format jpg|png]

Escenas:
  hero            laptop + tablet + celular juntos (portada de portafolio o propuesta)
  phone / tablet / laptop   un solo dispositivo, con titulo opcional a un lado
  trio            tres celulares escalonados (pantallas de una app o juego; sirve de portada)
  antes-despues   dos laptops o celulares lado a lado, ideal para mostrar un rediseno
  all             todas las que se puedan armar con las capturas dadas
"""
import argparse, os, sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SS = 2  # supersampling: se dibuja al doble y se reduce, para bordes suaves

CANVAS = (1920, 1200)


# ------------------------------------------------------------------ utilidades
def hex_rgb(h):
    h = h.strip().lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def font(size, bold=True):
    for f in ([
        '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
        '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
        '/System/Library/Fonts/Supplemental/Arial Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf',
    ] if bold else [
        '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
        '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
        '/System/Library/Fonts/Supplemental/Arial.ttf', 'C:/Windows/Fonts/arial.ttf',
    ]):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def load_shot(path):
    if not path or not os.path.exists(path):
        sys.exit(f'No encuentro la captura: {path}')
    return Image.open(path).convert('RGB')


def cover(img, w, h):
    """Rellena w x h recortando el sobrante; alineado arriba (asi se ve el inicio de una pagina)."""
    iw, ih = img.size
    s = max(w / iw, h / ih)
    nw, nh = max(round(iw * s), w), max(round(ih * s), h)
    r = img.resize((nw, nh), Image.LANCZOS)
    x = (nw - w) // 2
    return r.crop((x, 0, x + w, h))


def rmask(w, h, r, corners=None):
    m = Image.new('L', (w, h), 0)
    kw = {'corners': corners} if corners else {}
    ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255, **kw)
    return m


def sheen(w, h, strength=0.10):
    """Reflejo diagonal suave sobre el vidrio de la pantalla."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = (x / w + y / h) - 0.55
    a = np.clip(1 - np.abs(d) * 3.2, 0, 1) ** 2 * strength
    return Image.fromarray((a * 255).astype(np.uint8), 'L')


def bottom_is_light(img):
    a = np.asarray(img.crop((0, int(img.height * 0.94), img.width, img.height)).convert('L'))
    return a.mean() > 140


def finish(dev):
    return dev.resize((dev.width // SS, dev.height // SS), Image.LANCZOS)


# ------------------------------------------------------------------ dispositivos
def add_status_band(shot):
    """Agrega arriba una franja del color de la pagina para la barra de estado (hora, senal, bateria).

    Una captura de pagina web no trae esa franja, y sin ella la isla dinamica del celular tapa el menu.
    Devuelve la imagen con la franja y su altura relativa."""
    w, h = shot.size
    band = max(int(h * 0.058), 28)
    row = np.asarray(shot.crop((0, 0, w, 4))).reshape(-1, 3).mean(0)
    bg = tuple(int(v) for v in row)
    out = Image.new('RGB', (w, h + band), bg)
    out.paste(shot, (0, band))
    return out, bg, band / (h + band)


def draw_status(scr, bg, ink_y):
    """Hora, senal y bateria en la franja superior de la pantalla ya escalada (scr es RGBA)."""
    sw = scr.width
    d = ImageDraw.Draw(scr)
    lum = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2]
    ink = (18, 18, 20, 255) if lum > 150 else (255, 255, 255, 255)
    s = max(int(sw * 0.040), 10)
    d.text((int(sw * 0.115), ink_y), '9:41', font=font(int(s * 1.35), True), fill=ink, anchor='lm')
    # senal
    x = int(sw * 0.70)
    for i in range(4):
        bh = int(s * (0.45 + 0.2 * i))
        d.rounded_rectangle((x + i * int(s * 0.5), ink_y + s // 2 - bh, x + i * int(s * 0.5) + int(s * 0.3), ink_y + s // 2), 1, fill=ink)
    # bateria
    bx = int(sw * 0.83)
    bw, bh = int(s * 2.0), int(s * 0.95)
    d.rounded_rectangle((bx, ink_y - bh // 2, bx + bw, ink_y + bh // 2), int(bh * 0.3), outline=ink[:3] + (150,), width=max(s // 9, 1))
    d.rounded_rectangle((bx + 3, ink_y - bh // 2 + 3, bx + int(bw * 0.8), ink_y + bh // 2 - 3), int(bh * 0.2), fill=ink)


def device_phone(shot, h=760, landscape=False, status=True):
    """Celular estilo iPhone. h es la altura en vertical (en horizontal es el ancho).

    En vertical agrega barra de estado y isla dinamica; en horizontal (juegos) deja la pantalla limpia."""
    band_bg = None
    if landscape:
        shot = shot.rotate(-90, expand=True)  # se dibuja en vertical y se gira el aparato al final
    elif status:
        shot, band_bg, _ = add_status_band(shot)
    ph = h * SS
    pw = int(ph * 0.486)
    mb = 4 * SS  # margen para los botones laterales
    cv = Image.new('RGBA', (pw + 2 * mb, ph), (0, 0, 0, 0))
    d = ImageDraw.Draw(cv)
    # botones
    for y0, hh, side in [(0.14, 0.035, 0), (0.20, 0.065, 0), (0.285, 0.065, 0), (0.25, 0.10, 1)]:
        x0 = 0 if side == 0 else pw + mb
        d.rounded_rectangle((x0, int(y0 * ph), x0 + mb, int((y0 + hh) * ph)), 2 * SS, fill=(52, 52, 56, 255))
    outer = int(pw * 0.16)
    bezel = int(pw * 0.034)
    body = Image.new('RGBA', (pw, ph), (0, 0, 0, 0))
    bd = ImageDraw.Draw(body)
    bd.rounded_rectangle((0, 0, pw - 1, ph - 1), outer, fill=(70, 70, 76, 255))                 # canto metalico
    bd.rounded_rectangle((SS * 2, SS * 2, pw - 1 - SS * 2, ph - 1 - SS * 2), outer - SS * 2, fill=(14, 14, 16, 255))
    sw, sh = pw - 2 * bezel, ph - 2 * bezel
    sr = outer - bezel
    scr = cover(shot, sw, sh).convert('RGBA')
    glare = Image.new('RGBA', (sw, sh), (255, 255, 255, 0))
    glare.putalpha(sheen(sw, sh))
    scr = Image.alpha_composite(scr, glare)
    sd = ImageDraw.Draw(scr)
    iw, ih = int(sw * 0.29), int(sh * 0.040)       # isla dinamica
    ix, iy = (sw - iw) // 2, int(sh * 0.014)
    if not landscape:
        if band_bg is not None:
            draw_status(scr, band_bg, iy + ih // 2)
        sd.rounded_rectangle((ix, iy, ix + iw, iy + ih), ih // 2, fill=(0, 0, 0, 255))
    hi_w, hi_h = int(sw * 0.34), max(int(sh * 0.0055), 2)  # indicador de inicio, claro u oscuro segun la pagina
    col = (20, 20, 22, 190) if bottom_is_light(shot) else (255, 255, 255, 190)
    hx, hy = (sw - hi_w) // 2, sh - int(sh * 0.012) - hi_h
    sd.rounded_rectangle((hx, hy, hx + hi_w, hy + hi_h), hi_h // 2, fill=col)
    body.paste(scr, (bezel, bezel), rmask(sw, sh, sr))
    cv.alpha_composite(body, (mb, 0))
    dev = finish(cv)
    return dev.rotate(90, expand=True, resample=Image.BICUBIC) if landscape else dev


def device_tablet(shot, h=860, landscape=False):
    """Tablet estilo iPad."""
    if landscape:
        shot = shot.rotate(-90, expand=True)
    th = h * SS
    tw = int(th * 0.73)
    outer = int(tw * 0.075)
    bezel = int(tw * 0.04)
    cv = Image.new('RGBA', (tw, th), (0, 0, 0, 0))
    d = ImageDraw.Draw(cv)
    d.rounded_rectangle((0, 0, tw - 1, th - 1), outer, fill=(150, 152, 158, 255))                # canto de aluminio
    d.rounded_rectangle((SS * 2, SS * 2, tw - 1 - SS * 2, th - 1 - SS * 2), outer - SS * 2, fill=(12, 12, 14, 255))
    sw, sh = tw - 2 * bezel, th - 2 * bezel
    scr = cover(shot, sw, sh).convert('RGBA')
    glare = Image.new('RGBA', (sw, sh), (255, 255, 255, 0))
    glare.putalpha(sheen(sw, sh, 0.09))
    scr = Image.alpha_composite(scr, glare)
    cv.paste(scr, (bezel, bezel), rmask(sw, sh, max(outer - bezel, 4)))
    r = int(bezel * 0.22)
    d.ellipse((tw // 2 - r, bezel // 2 - r, tw // 2 + r, bezel // 2 + r), fill=(38, 38, 44, 255))   # camara
    dev = finish(cv)
    return dev.rotate(90, expand=True, resample=Image.BICUBIC) if landscape else dev


def device_laptop(shot, w=1100):
    """Laptop estilo MacBook (pantalla 16:10)."""
    W = w * SS
    bz = int(W * 0.022)
    sw = W - 2 * bz
    sh = int(sw / 1.6)
    top = int(bz * 1.15)
    lid_h = sh + top + bz
    base_w = int(W * 1.10)
    base_h = int(W * 0.030)
    cv = Image.new('RGBA', (base_w, lid_h + base_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(cv)
    lx = (base_w - W) // 2
    # tapa
    d.rounded_rectangle((lx, 0, lx + W - 1, lid_h), int(W * 0.022), fill=(176, 180, 187, 255), corners=(True, True, False, False))
    d.rounded_rectangle((lx + SS * 2, SS * 2, lx + W - 1 - SS * 2, lid_h), int(W * 0.02), fill=(10, 10, 12, 255),
                        corners=(True, True, False, False))
    scr = cover(shot, sw, sh).convert('RGBA')
    glare = Image.new('RGBA', (sw, sh), (255, 255, 255, 0))
    glare.putalpha(sheen(sw, sh, 0.08))
    scr = Image.alpha_composite(scr, glare)
    cv.paste(scr, (lx + bz, top), rmask(sw, sh, int(W * 0.004)))
    r = int(bz * 0.18)
    d.ellipse((lx + W // 2 - r, top // 2 - r, lx + W // 2 + r, top // 2 + r), fill=(40, 40, 46, 255))  # camara
    # base: degradado plateado y hendidura para el dedo
    base = np.zeros((base_h, base_w, 4), np.uint8)
    t = np.linspace(0, 1, base_h, dtype=np.float32)[:, None]
    g = (214 - 58 * t)
    base[..., 0] = base[..., 1] = g
    base[..., 2] = g + 4
    base[..., 3] = 255
    base_img = Image.fromarray(base, 'RGBA')
    bm = rmask(base_w, base_h, int(base_h * 0.9), corners=(False, False, True, True))
    cv.paste(base_img, (0, lid_h), bm)
    nw, nh = int(W * 0.14), max(int(base_h * 0.45), 3)
    d.rounded_rectangle(((base_w - nw) // 2, lid_h, (base_w + nw) // 2, lid_h + nh), nh // 2, fill=(150, 152, 158, 255))
    return finish(cv)


# ------------------------------------------------------------------ composicion
def background(size, c1, c2):
    w, h = size
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    t = np.clip((x / w * 0.55 + y / h * 0.75), 0, 1)[..., None]
    a, b = np.array(c1, np.float32), np.array(c2, np.float32)
    img = a * (1 - t) + b * t
    d = np.sqrt(((x / w - 0.3) / 0.7) ** 2 + ((y / h - 0.2) / 0.8) ** 2)       # luz suave arriba a la izquierda
    img *= (0.94 + 0.12 * np.exp(-d ** 2 * 2))[..., None]
    rng = np.random.default_rng(5)
    img += rng.standard_normal((h, w, 1)).astype(np.float32) * 1.4              # grano muy fino contra el banding
    return Image.fromarray(np.clip(img, 0, 255).astype(np.uint8), 'RGB').convert('RGBA')


def shade_pair(bg):
    """Dos colores de fondo; si solo dan uno, el segundo es el mismo mas oscuro."""
    parts = [hex_rgb(p) for p in bg.split(',') if p.strip()]
    if len(parts) == 1:
        c = parts[0]
        parts.append(tuple(int(v * 0.5) for v in c))
    return parts[0], parts[1]


def place(canvas, dev, x, y, tilt=0.0, shadow=True, contact=True):
    """Pega el aparato con sombra larga suave y sombra de contacto. (x, y) es la esquina superior izquierda."""
    if tilt:
        dev = dev.rotate(tilt, expand=True, resample=Image.BICUBIC)
    alpha = dev.split()[3]
    if shadow:
        for blur, dy, op, grow in ([(34, int(dev.height * 0.05), 0.40, 0)] + ([(7, 6, 0.50, 0)] if contact else [])):
            layer = Image.new('L', canvas.size, 0)
            layer.paste(alpha, (x, y + dy))
            layer = layer.filter(ImageFilter.GaussianBlur(blur)).point(lambda v, o=op: int(v * o))
            blk = Image.new('RGBA', canvas.size, (0, 0, 0, 255))
            blk.putalpha(layer)
            canvas.alpha_composite(blk)
    canvas.alpha_composite(dev, (x, y))
    return dev.size


def text(canvas, xy, s, size, fill=(255, 255, 255, 255), bold=True, anchor='la', spacing=8):
    d = ImageDraw.Draw(canvas)
    d.multiline_text(xy, s, font=font(size, bold), fill=fill, anchor=anchor, spacing=spacing)


def pill(canvas, cx, y, s, bg, fg=(255, 255, 255, 255), size=34):
    """Etiqueta redondeada. Se dibuja en una capa aparte para que el color semitransparente se mezcle bien."""
    f = font(size, True)
    w = int(ImageDraw.Draw(Image.new('L', (4, 4))).textlength(s, font=f)) + 56
    h = size + 28
    layer = Image.new('RGBA', canvas.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((cx - w // 2, y, cx + w // 2, y + h), h // 2, fill=bg)
    canvas.alpha_composite(layer)
    ImageDraw.Draw(canvas).text((cx, y + h // 2), s, font=f, fill=fg, anchor='mm')


def wrap_px(s, f, maxw):
    """Parte el texto en lineas que caben en maxw pixeles con la fuente f."""
    d = ImageDraw.Draw(Image.new('L', (4, 4)))
    lines, cur = [], ''
    for word in s.split():
        trial = (cur + ' ' + word).strip()
        if d.textlength(trial, font=f) <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = word
    if cur:
        lines.append(cur)
    return lines


def title_block(canvas, title, subtitle, x=120, y=170, accent=None, maxw=400, size=72):
    """Titulo y subtitulo a la izquierda. Se mide en pixeles para que nunca se meta bajo los dispositivos."""
    if not title:
        return
    d = ImageDraw.Draw(canvas)
    # si una sola palabra no cabe, se reduce la letra hasta que quepa
    while size > 36 and max(d.textlength(w, font=font(size)) for w in title.split()) > maxw:
        size -= 4
    lines = wrap_px(title, font(size), maxw)
    text(canvas, (x, y), '\n'.join(lines), size, spacing=int(size * 0.16))
    yy = y + len(lines) * int(size * 1.16) + 26
    if accent:
        d.rounded_rectangle((x, yy, x + 90, yy + 8), 4, fill=accent + (255,))
        yy += 36
    if subtitle:
        sf = font(32, False)
        text(canvas, (x, yy), '\n'.join(wrap_px(subtitle, sf, maxw)), 32, fill=(255, 255, 255, 205), bold=False, spacing=10)


def save(canvas, outdir, name, fmt):
    path = os.path.join(outdir, f'{name}.{fmt}')
    if fmt == 'jpg':
        canvas.convert('RGB').save(path, quality=92)
    else:
        canvas.save(path)
    print('listo:', path)
    return path


# ------------------------------------------------------------------ escenas
def scene_hero(a, bgs, accent):
    cv = background(CANVAS, *bgs)
    W, H = CANVAS
    have = [k for k in ('laptop', 'tablet', 'phone') if a.get(k)]
    if not have:
        return None
    title = a['title'] is not None
    ox = 0
    if title:
        title_block(cv, a['title'], a['subtitle'], accent=accent)
    if len(have) == 1:
        k = have[0]
        dev = {'laptop': lambda: device_laptop(load_shot(a['laptop']), 1240),
               'tablet': lambda: device_tablet(load_shot(a['tablet']), 880, a['landscape']),
               'phone': lambda: device_phone(load_shot(a['phone']), 880, a['landscape'])}[k]()
        x = (W - dev.width) // 2 if not title else W - dev.width - 130
        place(cv, dev, x, (H - dev.height) // 2 + 20, a['tilt'])
        return cv
    # laptop atras a la izquierda, tablet en medio a la derecha, celular al frente
    base_y = 1040
    if a.get('laptop'):
        lap = device_laptop(load_shot(a['laptop']), 1060)
        lx = 90 if not title else 560
        place(cv, lap, lx, base_y - lap.height - (60 if title else 0))
    if a.get('tablet'):
        tab = device_tablet(load_shot(a['tablet']), 700)
        tx = 1260 if not title else 1180
        place(cv, tab, tx, base_y - tab.height - 60, a['tilt'])
    if a.get('phone'):
        ph = device_phone(load_shot(a['phone']), 560)
        px = 1560 if a.get('tablet') else 1420
        place(cv, ph, px, base_y - ph.height + 30)
    return cv


def scene_single(kind):
    def fn(a, bgs, accent):
        if not a.get(kind):
            return None
        cv = background(CANVAS, *bgs)
        W, H = CANVAS
        shot = load_shot(a[kind])
        dev = {'phone': lambda: device_phone(shot, 940, a['landscape']),
               'tablet': lambda: device_tablet(shot, 960, a['landscape']),
               'laptop': lambda: device_laptop(shot, 1320)}[kind]()
        if a['title']:
            title_block(cv, a['title'], a['subtitle'], accent=accent)
            x = W - dev.width - 140
        else:
            x = (W - dev.width) // 2
        place(cv, dev, x, (H - dev.height) // 2, a['tilt'])
        return cv
    return fn


def scene_trio(a, bgs, accent):
    shots = a.get('phones')
    if not shots:
        return None
    shots = shots[:3]
    cv = background(CANVAS, *bgs)
    W, H = CANVAS
    if a['title']:
        title_block(cv, a['title'], a['subtitle'], accent=accent, y=90)
    sizes = [720, 860, 720] if len(shots) == 3 else [820] * len(shots)
    devs = [device_phone(load_shot(s), sz, a['landscape']) for s, sz in zip(shots, sizes)]
    gap = 70
    total = sum(d.width for d in devs) + gap * (len(devs) - 1)
    x = (W - total) // 2
    if a['title']:
        x = max(x, 560)   # deja libre la columna del titulo
    baseline = H - 120
    for i, d in enumerate(devs):
        place(cv, d, x, baseline - d.height, a['tilt'] if i != 1 else 0)
        x += d.width + gap
    return cv


def scene_before_after(a, bgs, accent):
    if not (a.get('before') and a.get('after')):
        return None
    cv = background(CANVAS, *bgs)
    W, H = CANVAS
    kind = a['device']
    mk = (lambda p: device_laptop(load_shot(p), 700)) if kind == 'laptop' else \
         (lambda p: device_phone(load_shot(p), 780))
    b, f = mk(a['before']), mk(a['after'])
    gap = 160
    total = b.width + f.width + gap
    x0 = (W - total) // 2
    y = (H - b.height) // 2 + 60
    place(cv, b, x0, y)
    place(cv, f, x0 + b.width + gap, y)
    ac = (accent or (240, 78, 35))
    pill(cv, x0 + b.width // 2, y - 120, 'Antes', (255, 255, 255, 60))
    pill(cv, x0 + b.width + gap + f.width // 2, y - 120, 'Después', ac + (255,))
    d = ImageDraw.Draw(cv)
    ax, ay = x0 + b.width + gap // 2, y + b.height // 2 - (30 if kind == 'laptop' else 0)
    d.line((ax - 34, ay, ax + 26, ay), fill=(255, 255, 255, 230), width=8)
    d.polygon([(ax + 18, ay - 22), (ax + 52, ay), (ax + 18, ay + 22)], fill=(255, 255, 255, 230))
    if a['title']:
        text(cv, (W // 2, 80), a['title'], 56, anchor='ma')
    return cv


SCENES = {
    'hero': scene_hero,
    'phone': scene_single('phone'),
    'tablet': scene_single('tablet'),
    'laptop': scene_single('laptop'),
    'trio': scene_trio,
    'antes-despues': scene_before_after,
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('outdir')
    ap.add_argument('--scene', default='all', choices=list(SCENES) + ['all'])
    for k in ('laptop', 'tablet', 'phone', 'before', 'after'):
        ap.add_argument('--' + k)
    ap.add_argument('--phones', help='hasta 3 capturas separadas por coma (para la escena trio)')
    ap.add_argument('--device', default='laptop', choices=['laptop', 'phone'])
    ap.add_argument('--bg', default='#1f2a5c,#0b1030')
    ap.add_argument('--accent', default='#f04e23')
    ap.add_argument('--title'); ap.add_argument('--subtitle')
    ap.add_argument('--tilt', type=float, default=0.0)
    ap.add_argument('--landscape', action='store_true', help='celular o tablet en horizontal (juegos)')
    ap.add_argument('--format', default='jpg', choices=['jpg', 'png'])
    args = ap.parse_args()
    os.makedirs(args.outdir, exist_ok=True)

    a = vars(args).copy()
    a['phones'] = [p.strip() for p in args.phones.split(',')] if args.phones else None
    bgs = shade_pair(args.bg)
    accent = hex_rgb(args.accent)
    names = list(SCENES) if args.scene == 'all' else [args.scene]
    made = 0
    for n in names:
        cv = SCENES[n](a, bgs, accent)
        if cv is None:
            if args.scene != 'all':
                sys.exit(f'Faltan capturas para la escena "{n}". Mira el uso con --help.')
            continue
        save(cv, args.outdir, n, args.format)
        made += 1
    if not made:
        sys.exit('No se pudo armar ninguna escena: faltan capturas (--laptop, --tablet, --phone, ...).')


if __name__ == '__main__':
    main()
