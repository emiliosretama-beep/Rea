#!/usr/bin/env python3
"""Arma un PDF de presentacion para el cliente con los mockups.

Uso:
  python make_pack.py SALIDA.pdf --title "Taqueria La Brasa" --subtitle "Propuesta de identidad y web"
         [--logo logo/logo_light.png] [--color "#d9480f"] [--client "Para: Don Luis"]
         IMG1[::pie] IMG2[::pie] ...

Cada imagen va en su pagina (1920x1200) con un pie opcional (texto despues de ::).
La ultima pagina lleva la nota: los mockups son ayudas de presentacion, no pruebas de color de imprenta.
"""
import argparse, os, sys
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from device_mockups import font, hex_rgb, wrap_px  # noqa: E402

W, H = 1920, 1200


def cover(title, subtitle, color, logo, client):
    img = Image.new('RGB', (W, H), (250, 248, 244))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 40, H), fill=color)
    y = 330
    if logo and os.path.exists(logo):
        lg = Image.open(logo).convert('RGBA')
        lg.thumbnail((360, 220))
        img.paste(lg, (140, 150), lg)
    f = font(96)
    for line in wrap_px(title, f, 1500):
        d.text((140, y), line, font=f, fill=(25, 25, 25))
        y += 112
    d.rectangle((140, y + 16, 260, y + 24), fill=color)
    y += 60
    fs = font(40, False)
    for line in wrap_px(subtitle, fs, 1400):
        d.text((140, y), line, font=fs, fill=(90, 90, 90))
        y += 56
    if client:
        d.text((140, H - 130), client, font=font(34, False), fill=(120, 120, 120))
    return img


def page(path, caption, color):
    base = Image.new('RGB', (W, H), (250, 248, 244))
    im = Image.open(path).convert('RGB')
    maxh = H - (150 if caption else 60)
    r = min((W - 120) / im.width, maxh / im.height)
    im = im.resize((int(im.width * r), int(im.height * r)), Image.LANCZOS)
    base.paste(im, ((W - im.width) // 2, 30))
    if caption:
        d = ImageDraw.Draw(base)
        d.rectangle((60, H - 96, 70, H - 52), fill=color)
        d.text((92, H - 74), caption, font=font(34), fill=(60, 60, 60), anchor='lm')
    return base


def closing(color):
    img = Image.new('RGB', (W, H), (250, 248, 244))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, 40, H), fill=color)
    f = font(36, False)
    txt = ('Nota: estos mockups son ayudas de presentacion para imaginar el resultado. '
           'Los colores en pantalla pueden variar al imprimir o producir; '
           'antes de producir se entrega una prueba de color.')
    y = 480
    for line in wrap_px(txt, f, 1400):
        d.text((140, y), line, font=f, fill=(90, 90, 90))
        y += 54
    return img


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out')
    ap.add_argument('items', nargs='+', help='imagen o imagen::pie')
    ap.add_argument('--title', required=True)
    ap.add_argument('--subtitle', default='')
    ap.add_argument('--logo')
    ap.add_argument('--color', default='#d9480f')
    ap.add_argument('--client', default='')
    a = ap.parse_args()
    color = hex_rgb(a.color)
    pages = [cover(a.title, a.subtitle, color, a.logo, a.client)]
    for it in a.items:
        p, _, cap = it.partition('::')
        if not os.path.exists(p):
            sys.exit('No existe: ' + p)
        pages.append(page(p, cap.strip(), color))
    pages.append(closing(color))
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    pages[0].save(a.out, 'PDF', save_all=True, append_images=pages[1:], resolution=150)
    print(f'listo: {a.out} ({len(pages)} paginas)')


if __name__ == '__main__':
    main()
