"""Utilidades comunes: colores de un SVG, recolorear, rasterizar con Chromium (Playwright)."""
import re, math

HEX = re.compile(r'#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b')


def norm(h):
    h = h.lower()
    if len(h) == 4:
        h = '#' + ''.join(c * 2 for c in h[1:])
    return h


def rgb(h):
    h = norm(h)
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def lum(h):
    def c(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    r, g, b = rgb(h)
    return 0.2126 * c(r) + 0.7152 * c(g) + 0.0722 * c(b)


def contrast(a, b):
    la, lb = lum(a), lum(b)
    hi, lo = max(la, lb), min(la, lb)
    return (hi + 0.05) / (lo + 0.05)


def cmyk_approx(h):
    r, g, b = [v / 255 for v in rgb(h)]
    k = 1 - max(r, g, b)
    if k >= 1:
        return (0, 0, 0, 100)
    c = (1 - r - k) / (1 - k); m = (1 - g - k) / (1 - k); y = (1 - b - k) / (1 - k)
    return tuple(round(v * 100) for v in (c, m, y, k))


def colors(svg):
    seen = []
    for m in HEX.findall(svg):
        n = norm(m)
        if n not in seen:
            seen.append(n)
    return seen


def problems(svg):
    out = []
    if '<text' in svg:
        out.append('Tiene <text>: la tipografia debe ir convertida a trazos (wordmark.py) o se vera distinta en otros equipos.')
    if '<image' in svg:
        out.append('Tiene una imagen incrustada: un logo debe ser vector puro.')
    if 'viewBox' not in svg:
        out.append('Falta viewBox: no escalara bien.')
    if re.search(r'(?:fill|stroke)\s*[:=]\s*["\']?(?:rgb|hsl)\(', svg) or re.search(r'fill="(?!none|#|url)[a-z]+"', svg):
        out.append('Usa colores con nombre o rgb(): usa solo HEX para poder recolorear.')
    if 'Gradient' in svg:
        out.append('Tiene degradados: se ven mal en un solo color, sellos y bordados; preferible color solido.')
    if 'filter' in svg:
        out.append('Tiene filtros/sombras: un logo debe verse bien plano.')
    return out


def recolor(svg, mapping=None, all_to=None):
    """mapping {'#hex': '#hex'}; all_to pone TODO (incluido lo que no tiene fill) de un solo color."""
    if all_to:
        svg = HEX.sub(all_to, svg)
        svg = re.sub(r'(<svg\b[^>]*?)>', lambda m: m.group(1) + f' fill="{all_to}">', svg, count=1)
        return svg
    mapping = {norm(k): v for k, v in (mapping or {}).items()}
    return HEX.sub(lambda m: mapping.get(norm(m.group(0)), m.group(0)), svg)


def on_dark(svg, dark='#14183a', white='#ffffff', min_ratio=3.0):
    """Version para fondo oscuro: lo que no contrasta con el fondo pasa a blanco; los acentos se conservan."""
    m = {c: white for c in colors(svg) if contrast(c, dark) < min_ratio}
    return recolor(svg, m)


def aspect(svg):
    m = re.search(r'viewBox="\s*([-\d.]+)[ ,]+([-\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)', svg)
    if m:
        return float(m.group(3)) / float(m.group(4))
    return 1.0


class Rast:
    """Un solo Chromium para muchas imagenes."""
    def __enter__(self):
        from playwright.sync_api import sync_playwright
        self.p = sync_playwright().start()
        self.b = self.p.chromium.launch()
        return self

    def __exit__(self, *a):
        self.b.close(); self.p.stop()

    def _page(self, svg, width, bg):
        ar = aspect(svg)
        h = max(1, round(width / ar))
        pg = self.b.new_page(viewport={'width': width + 20, 'height': h + 20})
        pg.set_content('<html><body style="margin:0;background:%s"><div id="b" style="width:%dpx;height:%dpx">%s</div>'
                       '<style>#b svg{width:100%%;height:100%%;display:block}</style></body></html>'
                       % (bg or 'transparent', width, h, svg))
        return pg

    def png(self, svg, out, width, bg=None):
        pg = self._page(svg, width, bg)
        pg.locator('#b').screenshot(path=out, omit_background=(bg is None))
        pg.close()

    def pdf(self, svg, out):
        ar = aspect(svg)
        w, h = 800, round(800 / ar)
        pg = self.b.new_page()
        pg.set_content('<html><body style="margin:0"><div style="width:%dpx;height:%dpx">%s</div>'
                       '<style>svg{width:100%%;height:100%%;display:block}@page{size:%dpx %dpx;margin:0}</style></body></html>'
                       % (w, h, svg, w, h))
        pg.pdf(path=out, width=f'{w}px', height=f'{h}px', print_background=True)
        pg.close()

    def html_pdf(self, html, out, fmt='Letter'):
        pg = self.b.new_page()
        pg.set_content(html)
        pg.wait_for_timeout(300)
        pg.pdf(path=out, format=fmt, print_background=True, margin={'top': '0', 'bottom': '0', 'left': '0', 'right': '0'})
        pg.close()
