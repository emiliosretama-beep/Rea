#!/usr/bin/env python3
"""Convierte texto a trazos SVG (sin depender de fuentes) para armar logotipos.

Uso:
  python wordmark.py "BRASA" --font "Poppins:bold" --tracking 0.08 --color "#d9480f" --skew 8 > brasa.svg
  python wordmark.py "BRASA" --font /ruta/Fuente.ttf --fragment    # solo <g> para pegarlo dentro de otro SVG

--font: ruta a .ttf/.otf o "Familia[:estilo]" (se resuelve con fc-match). Solo fuentes con licencia comercial
(Google Fonts, por ejemplo). --tracking es espacio entre letras en em (0.1 = 10%). No aplica kerning: en
tracking cero revisa a ojo pares como "AV" o "To" y ajusta con --kern "AV=-0.05".
Con --fragment imprime tambien en stderr el ancho y alto para colocarlo.
"""
import argparse, subprocess, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen


def resolve(font):
    if font.lower().endswith(('.ttf', '.otf')):
        return font
    r = subprocess.run(['fc-match', '-f', '%{file}', font], capture_output=True, text=True)
    if not r.stdout:
        sys.exit('No encontre la fuente ' + font)
    return r.stdout


def build(text, font, size=200, tracking=0.0, skew=0.0, kern=None):
    tt = TTFont(resolve(font))
    gs = tt.getGlyphSet(); cmap = tt.getBestCmap(); upm = tt['head'].unitsPerEm
    s = size / upm
    import math
    sk = math.tan(math.radians(skew))
    x = 0.0; parts = []; bp_all = [1e9, 1e9, -1e9, -1e9]
    kern = kern or {}
    prev = None
    for i, ch in enumerate(text):
        g = cmap.get(ord(ch))
        if g is None:
            sys.exit(f'La fuente no tiene el caracter {ch!r}')
        if prev is not None:
            x += kern.get(prev + ch, 0) * size
        pen = SVGPathPen(gs, ntos=lambda v: ('%.1f' % v).rstrip('0').rstrip('.'))
        # y invertida (SVG), con inclinacion opcional
        tp = TransformPen(pen, (s, 0, s * sk, -s, x, 0))
        gs[g].draw(tp)
        d = pen.getCommands()
        bp = BoundsPen(gs); gs[g].draw(TransformPen(bp, (s, 0, s * sk, -s, x, 0)))
        if bp.bounds:
            b = bp.bounds
            bp_all = [min(bp_all[0], b[0]), min(bp_all[1], b[1]), max(bp_all[2], b[2]), max(bp_all[3], b[3])]
        if d:
            parts.append(d)
        x += gs[g].width * s + tracking * size
        prev = ch
    return ' '.join(parts), bp_all


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('text'); ap.add_argument('--font', required=True)
    ap.add_argument('--size', type=float, default=200)
    ap.add_argument('--tracking', type=float, default=0.0)
    ap.add_argument('--skew', type=float, default=0.0, help='grados de inclinacion (cursiva falsa)')
    ap.add_argument('--color', default='#000000')
    ap.add_argument('--kern', default='', help='pares=ajuste en em, ej "AV=-0.05,To=-0.03"')
    ap.add_argument('--fragment', action='store_true')
    a = ap.parse_args()
    kern = {p.split('=')[0]: float(p.split('=')[1]) for p in a.kern.split(',') if '=' in p}
    d, (x0, y0, x1, y1) = build(a.text, a.font, a.size, a.tracking, a.skew, kern)
    w, h = x1 - x0, y1 - y0
    if a.fragment:
        print(f'<path transform="translate({-x0:.2f} {-y0:.2f})" fill="{a.color}" d="{d}"/>')
        print(f'ancho={w:.1f} alto={h:.1f}', file=sys.stderr)
    else:
        print(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.1f} {h:.1f}">'
              f'<path transform="translate({-x0:.2f} {-y0:.2f})" fill="{a.color}" d="{d}"/></svg>')


if __name__ == '__main__':
    main()
