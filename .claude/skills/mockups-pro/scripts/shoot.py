#!/usr/bin/env python3
"""Capturas de una web, app o juego en tamano de celular, tablet y laptop (para device_mockups.py).

Uso:
  python shoot.py FUENTE CARPETA_SALIDA [--only phone,tablet,laptop,phone_land] [--wait 1200]
                  [--tap "#jugar"] [--keys "Enter,ArrowRight"] [--full-page]

FUENTE puede ser un archivo local (index.html) o una URL. Desde el entorno de Claude las URLs publicas
suelen estar bloqueadas: si pasa, pide a Emilio capturas de pantalla o trabaja con el archivo local.
Escribe phone.png, tablet.png, laptop.png y phone_land.png en CARPETA_SALIDA.
"""
import argparse, os, pathlib, sys

from playwright.sync_api import sync_playwright

# (ancho, alto en px CSS, factor de escala, es movil)
TARGETS = {
    'phone': (390, 844, 2, True),
    'phone_land': (844, 390, 2, True),
    'tablet': (820, 1180, 2, True),
    'laptop': (1440, 900, 1, False),
}


def to_url(src):
    if src.startswith(('http://', 'https://', 'file://')):
        return src
    p = pathlib.Path(src).resolve()
    if not p.exists():
        sys.exit(f'No existe el archivo: {src}')
    return p.as_uri()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('source')
    ap.add_argument('outdir')
    ap.add_argument('--only', default='phone,tablet,laptop')
    ap.add_argument('--wait', type=int, default=1200, help='ms de espera antes de la captura')
    ap.add_argument('--tap', help='selector CSS que se toca antes de capturar (por ejemplo el boton Jugar)')
    ap.add_argument('--keys', help='teclas separadas por coma que se pulsan antes de capturar')
    ap.add_argument('--full-page', action='store_true', help='captura toda la pagina, no solo la pantalla visible')
    args = ap.parse_args()

    os.makedirs(args.outdir, exist_ok=True)
    url = to_url(args.source)
    names = [n.strip() for n in args.only.split(',') if n.strip()]
    bad = [n for n in names if n not in TARGETS]
    if bad:
        sys.exit('Tamanos validos: ' + ', '.join(TARGETS))

    with sync_playwright() as p:
        # swiftshader permite WebGL sin tarjeta grafica (juegos 3D)
        browser = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        for name in names:
            w, h, dpr, mobile = TARGETS[name]
            ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=dpr,
                                      is_mobile=mobile, has_touch=mobile)
            page = ctx.new_page()
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            try:
                page.goto(url, wait_until='load', timeout=30000)
            except Exception as e:
                sys.exit('No pude abrir %s (%s). Si es una URL publica, el entorno puede tenerla bloqueada: '
                         'pide capturas a Emilio o usa un archivo local.' % (args.source, str(e).splitlines()[0]))
            page.wait_for_timeout(args.wait)
            if args.tap:
                try:
                    page.tap(args.tap) if mobile else page.click(args.tap)
                except Exception as e:
                    print('Aviso: no pude tocar', args.tap, '-', str(e).splitlines()[0])
                page.wait_for_timeout(args.wait)
            if args.keys:
                for k in args.keys.split(','):
                    page.keyboard.press(k.strip())
                page.wait_for_timeout(400)
            out = os.path.join(args.outdir, name + '.png')
            page.screenshot(path=out, full_page=args.full_page)
            print(f'{name}: {out} ({w}x{h} @{dpr}x)' + (f'  errores de pagina: {errors}' if errors else ''))
            ctx.close()
        browser.close()


if __name__ == '__main__':
    main()
