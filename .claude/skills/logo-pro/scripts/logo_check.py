#!/usr/bin/env python3
"""Pruebas de un logo SVG antes de presentarlo: genera una hoja con todas las pruebas y un reporte.

Uso: python logo_check.py LOGO.svg OUTDIR [--dark "#14183A"] [--name "Concepto A"]

Pruebas: grande en claro y en oscuro, un solo color (negro), tamanos 16 a 256 px, escala de grises,
prueba de entrecerrar los ojos (borroso) y problemas tecnicos del SVG. Lee el reporte y MIRA la hoja:
el script detecta lo tecnico, pero juzgar si "se lee bien" lo haces tu viendo la imagen.
"""
import argparse, io, json, os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import svgtools as st

FONT = '/usr/share/fonts/opentype/inter/Inter-Regular.otf'


def f(n):
    try:
        return ImageFont.truetype(FONT, n)
    except Exception:
        return ImageFont.load_default()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('svg'); ap.add_argument('outdir')
    ap.add_argument('--dark', default='#14183a'); ap.add_argument('--name', default='')
    a = ap.parse_args()
    os.makedirs(a.outdir, exist_ok=True)
    svg = open(a.svg, encoding='utf-8').read()
    cols = st.colors(svg)
    probs = st.problems(svg)
    ar = st.aspect(svg)
    dark = a.dark
    svg_dark = st.on_dark(svg, dark)
    svg_black = st.recolor(svg, all_to='#000000')
    svg_white = st.recolor(svg, all_to='#ffffff')

    report = {'colores': cols, 'proporcion_ancho_alto': round(ar, 2), 'problemas': list(probs), 'avisos': []}
    if len(cols) > 3:
        report['avisos'].append(f'Usa {len(cols)} colores: un logo funciona mejor con 3 o menos.')
    for c in cols:
        if st.contrast(c, '#ffffff') < 3 and st.contrast(c, dark) < 3:
            report['avisos'].append(f'El color {c} no se lee ni sobre blanco ni sobre {dark}.')
    if ar > 6 or ar < 0.17:
        report['avisos'].append('Proporcion extrema: sera dificil de usar en avatares y espacios cuadrados.')

    W = 1800; pad = 40
    sheet = Image.new('RGB', (W, 1500), (243, 244, 247))
    d = ImageDraw.Draw(sheet)
    d.text((pad, 24), (a.name or os.path.basename(a.svg)) + ' - pruebas', font=f(30), fill=(30, 30, 40))

    with st.Rast() as R:
        def img(s, w, bg=None):
            buf = io.BytesIO()
            tmp = os.path.join(a.outdir, '_t.png')
            R.png(s, tmp, w, bg)
            im = Image.open(tmp).convert('RGBA')
            return im

        def tile(x, y, w, h, bg, label):
            d.rectangle((x, y, x + w, y + h), fill=bg, outline=(205, 208, 218))
            d.text((x + 10, y + h + 6), label, font=f(18), fill=(90, 92, 110))

        # fila 1: grande claro, oscuro, negro
        tw, th = 540, 330
        for i, (s, bg, lab) in enumerate([(svg, '#ffffff', 'Color sobre blanco'),
                                          (svg_dark, dark, 'Sobre fondo oscuro'),
                                          (svg_black, '#ffffff', 'Un solo color (negro)')]):
            x = pad + i * (tw + 30); y = 80
            tile(x, y, tw, th, bg, lab)
            w = int(min(tw * 0.7, th * 0.7 * ar)); im = img(s, w)
            sheet.paste(im, (x + (tw - im.width) // 2, y + (th - im.height) // 2), im)

        # fila 2: tamanos
        y2 = 80 + th + 70
        d.text((pad, y2 - 10), 'Tamanos reales (16, 32, 64, 128, 256 px de ancho)', font=f(22), fill=(30, 30, 40))
        for row, (s, bg) in enumerate([(svg, '#ffffff'), (svg_dark, dark)]):
            x = pad; y = y2 + 30 + row * 190
            d.rectangle((pad, y, W - pad, y + 170), fill=bg, outline=(205, 208, 218))
            x += 30
            for w in [16, 32, 64, 128, 256]:
                ww = w if ar >= 1 else max(8, int(w * ar))
                im = img(s, ww)
                if im.height > 150:
                    im = im.resize((int(im.width * 150 / im.height), 150))
                sheet.paste(im, (x, y + (170 - im.height) // 2), im)
                d.text((x, y + 150), f'{w}px', font=f(14), fill=(140, 140, 150) if bg == '#ffffff' else (180, 180, 200))
                x += max(im.width, 60) + 50

        # fila 3: grises, borroso, mini-icono redondo
        y3 = y2 + 30 + 2 * 190 + 40
        w = int(min(540 * 0.7, 300 * 0.7 * ar))
        base = img(svg, w, '#ffffff').convert('RGB')
        gray = base.convert('L').convert('RGB')
        blur = base.resize((max(8, w // 4), max(8, int(base.height / 4)))).resize(base.size).filter(ImageFilter.GaussianBlur(6))
        for i, (im, lab) in enumerate([(gray, 'Escala de grises (sin color, ¿se entiende?)'),
                                       (blur, 'Prueba de entrecerrar los ojos (borroso)')]):
            x = pad + i * (tw + 30)
            tile(x, y3, tw, 300, '#ffffff', lab)
            sheet.paste(im, (x + (tw - im.width) // 2, y3 + (300 - im.height) // 2))
        # avatar redondo
        x = pad + 2 * (tw + 30)
        tile(x, y3, tw, 300, (230, 232, 240), 'Como avatar redondo / app')
        for j, (shape, sz) in enumerate([('circle', 200), ('round', 120), ('round', 60)]):
            im = img(svg, int(sz * 0.7) if ar >= 1 else int(sz * 0.7 * ar), '#ffffff')
            canvas = Image.new('RGBA', (sz, sz), (255, 255, 255, 255))
            canvas.paste(im, ((sz - im.width) // 2, (sz - im.height) // 2), im)
            m = Image.new('L', (sz, sz), 0)
            ImageDraw.Draw(m).rounded_rectangle((0, 0, sz - 1, sz - 1), sz // 2 if shape == 'circle' else sz // 5, fill=255)
            sheet.paste(canvas.convert('RGB'), (x + 20 + [0, 220, 360][j], y3 + 40 + (200 - sz) // 2), m)
        os.remove(os.path.join(a.outdir, '_t.png'))

    # reporte en la hoja
    y4 = y3 + 340
    d.text((pad, y4), 'Reporte tecnico', font=f(22), fill=(30, 30, 40))
    lines = ['Colores: ' + ', '.join(cols)] + ['PROBLEMA: ' + p for p in probs] + ['AVISO: ' + p for p in report['avisos']]
    if not probs and not report['avisos']:
        lines.append('Sin problemas tecnicos detectados.')
    for i, l in enumerate(lines[:8]):
        d.text((pad, y4 + 36 + i * 26), l, font=f(17), fill=(170, 40, 30) if l.startswith(('PROBLEMA', 'AVISO')) else (60, 62, 80))
    sheet = sheet.crop((0, 0, W, min(1500, y4 + 60 + len(lines[:8]) * 26)))
    out = os.path.join(a.outdir, 'pruebas.jpg')
    sheet.save(out, quality=92)
    json.dump(report, open(os.path.join(a.outdir, 'reporte.json'), 'w'), ensure_ascii=False, indent=1)
    print('listo:', out)
    for l in lines:
        print(' ', l)


if __name__ == '__main__':
    main()
