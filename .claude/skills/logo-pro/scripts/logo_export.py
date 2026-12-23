#!/usr/bin/env python3
"""Paquete final de un logo: SVG, PNG, PDF, favicon, manual de marca en PDF y .zip.

Uso:
  python logo_export.py OUTDIR --name "Brasa" --main principal.svg [--horizontal h.svg] [--vertical v.svg] [--icon icono.svg]
        [--colors "Fuego=#d9480f,Carbon=#1f1a17"] [--fonts "Poppins (titulos), Inter (texto)"]
        [--dark "#14183A"] [--primary "#d9480f"]

Cada version que des genera: color, sobre-oscuro (blanco donde no contrasta), negro y blanco, en SVG, PNG 512/1024/2048
(y 16/32/48/180/192/512 + favicon.ico para el icono) y PDF vectorial. El manual (manual_de_marca.pdf) incluye versiones,
colores en HEX/RGB/CMYK aproximado, tipografia, area de respeto, tamanos minimos y usos incorrectos.
"""
import argparse, os, shutil, sys, zipfile, html
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import svgtools as st


def slug(s):
    import re, unicodedata
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode()
    return re.sub(r'[^A-Za-z0-9]+', '_', s).strip('_') or 'logo'


def data_uri(svg):
    import base64
    return 'data:image/svg+xml;base64,' + base64.b64encode(svg.encode()).decode()


def manual_html(name, layouts, variants, cols, fonts, dark, ar_main, min_px):
    def tile(svg, bg='#fff', h=150, extra=''):
        return (f'<div class="tile" style="background:{bg}"><img style="max-height:{h}px;max-width:86%;{extra}" '
                f'src="{data_uri(svg)}"></div>')

    names = {'principal': 'Principal', 'horizontal': 'Horizontal', 'vertical': 'Vertical', 'icono': 'Icono'}
    use = {'principal': 'Version por defecto: usala siempre que haya espacio.',
           'horizontal': 'Encabezados, banners y barras largas.',
           'vertical': 'Pantallas de carga y espacios cuadrados.',
           'icono': 'Avatar, favicon e icono de app.'}
    main = layouts['principal']
    vers = ''.join(f'<div><div class="tile" style="background:#fff"><img style="max-height:110px;max-width:88%" src="{data_uri(s)}"></div>'
                   f'<p><b>{names[k]}.</b> {use[k]}</p></div>' for k, s in layouts.items())
    vers += (f'<div><div class="tile" style="background:{dark}"><img style="max-height:110px;max-width:88%" src="{data_uri(variants["principal"]["oscuro"])}"></div>'
             '<p><b>Sobre fondo oscuro.</b> Version aclarada; los acentos se conservan.</p></div>')
    vers += (f'<div><div class="tile" style="background:#fff"><img style="max-height:110px;max-width:88%" src="{data_uri(variants["principal"]["negro"])}"></div>'
             '<p><b>Monocromo.</b> Sellos, grabado, fax o impresion a una tinta.</p></div>')

    sw = ''
    for n, h in cols:
        r, g, b = st.rgb(h); c, m, y, k = st.cmyk_approx(h)
        fg = '#fff' if st.lum(h) < 0.4 else '#111'
        sw += (f'<div class="sw"><div class="chip" style="background:{h};color:{fg}">{html.escape(n)}</div>'
               f'<div class="v">HEX {h.upper()}<br>RGB {r} {g} {b}<br>CMYK aprox. {c} {m} {y} {k}</div></div>')

    # area de respeto: x = 25% del alto del logo principal
    box = f'<div class="clear"><img style="width:{min(480, 130*ar_main):.0f}px;height:{min(480, 130*ar_main)/ar_main:.0f}px" src="{data_uri(main)}"></div>'
    wrong = ''
    wrong += f'<div><div class="tile"><img style="height:120px;width:220px" src="{data_uri(main.replace('<svg', '<svg preserveAspectRatio=&quot;none&quot;', 1).replace('&quot;', chr(34)))}"></div><p class="x">No lo estires ni lo deformes.</p></div>'
    wrong += f'<div><div class="tile"><img style="max-height:110px;max-width:88%;filter:hue-rotate(110deg) saturate(1.4)" src="{data_uri(main)}"></div><p class="x">No cambies los colores.</p></div>'
    wrong += f'<div><div class="tile" style="background:{cols[0][1]}"><img style="max-height:110px;max-width:88%;opacity:.55" src="{data_uri(main)}"></div><p class="x">No lo pongas sobre fondos que no contrasten.</p></div>'
    wrong += f'<div><div class="tile"><img style="max-height:110px;max-width:88%;transform:rotate(-12deg);filter:drop-shadow(6px 8px 3px #0006)" src="{data_uri(main)}"></div><p class="x">No lo gires ni le pongas sombras o efectos.</p></div>'

    rows = ''.join(f'<tr><td><b>{n}</b></td><td>{t}</td></tr>' for n, t in min_px)
    accent = cols[0][1] if cols else '#222'
    return f'''<html><head><meta charset="utf-8"><style>
@page{{size:Letter;margin:0}} *{{box-sizing:border-box}}
body{{margin:0;font-family:'Inter','Helvetica',sans-serif;color:#14183a;background:#f1f2f6;font-size:13px;line-height:1.5}}
.pg{{width:8.5in;height:11in;padding:.6in .55in;page-break-after:always;overflow:hidden}}
.k{{color:{accent};font-weight:700;letter-spacing:.12em;font-size:11px;text-transform:uppercase}}
h1{{font-size:44px;margin:6px 0 4px}} h2{{font-size:22px;margin:30px 0 12px}} p{{margin:6px 0}}
.g3{{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}} .g2{{display:grid;grid-template-columns:repeat(2,1fr);gap:14px}}
.tile{{height:150px;border:1px solid #d9dbe6;background:#fff;display:flex;align-items:center;justify-content:center}}
.sw{{background:#fff;border:1px solid #d9dbe6}} .chip{{height:84px;padding:10px;font-weight:700}} .v{{padding:10px;font-size:12px}}
.clear{{border:2px dashed {accent};padding:28px;display:inline-block;background:#fff;max-width:100%}}
.x{{color:{accent};font-weight:600;font-size:11.5px}}
table{{border-collapse:collapse;width:100%}} td{{border-top:1px solid #d9dbe6;padding:8px 6px}}
.small{{color:#5b5f7a;font-size:12px}}
</style></head><body>
<div class="pg"><div class="k">Manual de marca · V1</div><h1>{html.escape(name)}</h1>
<p class="small">Reglas basicas para usar el logo igual en pantalla e impresos.</p>
<h2>Versiones</h2><div class="g3">{vers}</div>
<h2>Colores</h2><div class="g3">{sw}</div>
<p class="small">Los valores CMYK son una conversion aproximada: pide a la imprenta una prueba de color.</p></div>
<div class="pg"><h2 style="margin-top:0">Tipografia</h2><p>{html.escape(fonts) if fonts else 'Define aqui las fuentes de titulos y de texto (Google Fonts, licencia comercial).'}</p>
<p class="small">Las letras del logo estan dibujadas como vector: no son una fuente que se pueda escribir. Usa siempre los archivos.</p>
<h2>Area de respeto y tamano minimo</h2>{box}
<p class="small">Deja libre alrededor del logo un margen de al menos 1/4 de su alto. Nada de texto ni imagenes dentro de esa zona.</p>
<table>{rows}</table>
<h2>Usos incorrectos</h2><div class="g2">{wrong}</div></div>
<div class="pg"><h2 style="margin-top:0">Archivos</h2><table>
<tr><td><b>SVG/</b></td><td>Vector. Web, juegos e imprenta. Escala sin perder calidad.</td></tr>
<tr><td><b>PNG/</b></td><td>Fondo transparente a 512, 1024 y 2048 px (icono tambien 16 a 512 y favicon.ico).</td></tr>
<tr><td><b>PDF/</b></td><td>Vector para imprenta.</td></tr>
<tr><td><b>Modos</b></td><td>color, sobre oscuro, negro y blanco.</td></tr></table>
<p class="small" style="margin-top:24px">Antes de usar el logo comercialmente, revisa en el buscador de marcas del IMPI que no exista un registro parecido en tu giro. Esto no es asesoria legal.</p></div>
</body></html>'''


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('outdir'); ap.add_argument('--name', required=True)
    ap.add_argument('--main', required=True)
    ap.add_argument('--horizontal'); ap.add_argument('--vertical'); ap.add_argument('--icon')
    ap.add_argument('--colors', default=''); ap.add_argument('--fonts', default='')
    ap.add_argument('--dark', default='#14183a')
    ap.add_argument('--no-manual', action='store_true')
    a = ap.parse_args()

    base = os.path.join(a.outdir, slug(a.name) + '_logo')
    if os.path.exists(base):
        shutil.rmtree(base)
    for d in ('SVG', 'PNG', 'PDF'):
        os.makedirs(os.path.join(base, d))
    layouts = {}
    for key, p in [('principal', a.main), ('horizontal', a.horizontal), ('vertical', a.vertical), ('icono', a.icon)]:
        if p:
            layouts[key] = open(p, encoding='utf-8').read()
    for k, s in layouts.items():
        pr = st.problems(s)
        for x in pr:
            print(f'AVISO ({k}):', x)

    variants = {}
    for k, s in layouts.items():
        variants[k] = {'color': s, 'oscuro': st.on_dark(s, a.dark),
                       'negro': st.recolor(s, all_to='#000000'), 'blanco': st.recolor(s, all_to='#ffffff')}

    with st.Rast() as R:
        for k, vs in variants.items():
            for v, s in vs.items():
                stem = f'{slug(a.name)}_{k}_{v}'
                open(os.path.join(base, 'SVG', stem + '.svg'), 'w', encoding='utf-8').write(s)
                for w in (512, 1024, 2048):
                    R.png(s, os.path.join(base, 'PNG', f'{stem}_{w}.png'), w)
                if v in ('color', 'negro'):
                    R.pdf(s, os.path.join(base, 'PDF', stem + '.pdf'))
            if k == 'icono':
                for w in (16, 32, 48, 180, 192):
                    R.png(vs['color'], os.path.join(base, 'PNG', f'{slug(a.name)}_icono_{w}.png'), w)
        if 'icono' in variants:
            ims = [Image.open(os.path.join(base, 'PNG', f'{slug(a.name)}_icono_{w}.png')).convert('RGBA') for w in (16, 32, 48)]
            ims[-1].save(os.path.join(base, 'favicon.ico'), sizes=[(16, 16), (32, 32), (48, 48)])

        if not a.no_manual:
            if a.colors:
                cols = [(p.split('=')[0], st.norm(p.split('=')[1])) for p in a.colors.split(',') if '=' in p]
            else:
                cols = [(f'Color {i+1}', c) for i, c in enumerate(st.colors(layouts['principal']))]
            if not cols:
                cols = [('Negro', '#000000')]
            ar = st.aspect(layouts['principal'])
            min_px = [('Principal', 'minimo 120 px de ancho (3 cm impreso)')]
            if 'horizontal' in layouts:
                min_px.append(('Horizontal', 'minimo 160 px de ancho'))
            if 'icono' in layouts:
                min_px.append(('Icono', 'funciona desde 16 px'))
            h = manual_html(a.name, layouts, variants, cols, a.fonts, a.dark, ar, min_px)
            R.html_pdf(h, os.path.join(base, 'manual_de_marca.pdf'))

    zp = os.path.join(a.outdir, slug(a.name) + '_logo.zip')
    with zipfile.ZipFile(zp, 'w', zipfile.ZIP_DEFLATED) as z:
        for root, _, files in os.walk(base):
            for fn in files:
                p = os.path.join(root, fn)
                z.write(p, os.path.relpath(p, a.outdir))
    n = sum(len(f) for _, _, f in os.walk(base))
    print(f'listo: {zp} ({n} archivos)')


if __name__ == '__main__':
    main()
