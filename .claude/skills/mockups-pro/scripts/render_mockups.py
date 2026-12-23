#!/usr/bin/env python3
"""Render realistic product mockups from a logo folder made by extract_logo.py.

Usage:
  python render_mockups.py LOGO_DIR OUT_DIR [--only tazas,vasos,camisetas,gorras,ventana,pared,tarjeta,paleta]
                           [--primary #hex] [--accent #hex]
                           [--name "Nombre Apellido"] [--role "Puesto"] [--phone ...] [--email ...] [--web ...]
Writes OUT_DIR/<scene>.jpg (1600x1100) for every scene plus OUT_DIR/_hoja_de_contacto.jpg (all scenes in one image).
Scenes take ~1-6 s each; 'gorras' is the slowest.
"""
import argparse, json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mockup_lib import load_rgba, hexc, save  # noqa: E402
import scenes  # noqa: E402

ORDER = ['paleta', 'tazas', 'vasos', 'camisetas', 'gorras', 'ventana', 'pared', 'tarjeta']


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('logo_dir'); ap.add_argument('out_dir')
    ap.add_argument('--only'); ap.add_argument('--primary'); ap.add_argument('--accent')
    for k in ('name', 'role', 'phone', 'email', 'web'):
        ap.add_argument('--' + k)
    args = ap.parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    with open(os.path.join(args.logo_dir, 'brand.json')) as f:
        info = json.load(f)
    primary = hexc(args.primary or info['primary'])
    accent = hexc(args.accent or info['accent'])
    card = {k: getattr(args, k) for k in ('name', 'role', 'phone', 'email', 'web') if getattr(args, k) is not None}
    brand = scenes.Brand(load_rgba(os.path.join(args.logo_dir, 'logo_light.png')),
                         load_rgba(os.path.join(args.logo_dir, 'logo_dark.png')), primary, accent, card)
    todo = [s.strip() for s in args.only.split(',')] if args.only else ORDER
    bad = [s for s in todo if s not in scenes.SCENES]
    if bad:
        sys.exit(f'Unknown scene(s): {bad}. Options: {ORDER}')
    written = []
    for name in todo:
        t = time.time()
        if name == 'paleta':
            img = scenes.render_paleta(brand, info.get('palette', []))
        else:
            img = scenes.SCENES[name](brand)
        path = os.path.join(args.out_dir, f'{name}.jpg')
        save(img, path)
        written.append(path)
        print(f'{name}: {path} ({time.time() - t:.1f}s)', flush=True)
    # contact sheet with every scene, to review the whole set in one look
    import cv2, numpy as np
    tiles = [cv2.resize(cv2.imread(p), (800, 550)) for p in written]
    if len(tiles) % 2:
        tiles.append(np.full_like(tiles[0], 245))
    sheet = np.vstack([np.hstack(tiles[i:i + 2]) for i in range(0, len(tiles), 2)])
    cv2.imwrite(os.path.join(args.out_dir, '_hoja_de_contacto.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 85])
    print('sheet:', os.path.join(args.out_dir, '_hoja_de_contacto.jpg'))


if __name__ == '__main__':
    main()
