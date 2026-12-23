#!/usr/bin/env python3
"""Extract a clean, transparent logo from a PNG, a flat-background image, or a photo of a sign.

Writes to OUTDIR:
  logo_original.png  transparent logo, original colors
  logo_light.png     version for LIGHT backgrounds (white/silver parts recolored to the brand's dark color)
  logo_dark.png      version for DARK backgrounds (black/dark-gray parts recolored to white)
  preview_light.png / preview_dark.png   the two versions composited, to inspect by eye
  brand.json         {"primary": "#hex", "accent": "#hex", "palette": [...], "mode": ..., "size": [w, h]}

Usage:
  python extract_logo.py INPUT OUTDIR [--mode auto|png|flat|photo] [--crop x0,y0,x1,y1]
                         [--erase x0,y0,x1,y1 ...] [--primary #hex] [--accent #hex]
--crop is in INPUT pixel coordinates (strongly recommended for photos: frame just the logo with a margin).
--erase rectangles are in the coordinates of the extracted logo (see preview_*.png), to wipe leftover specks.
"""
import argparse, json, os, sys
import cv2
import numpy as np


def hexs(rgb):
    return '#%02x%02x%02x' % tuple(int(round(c)) for c in rgb)


def parse_rect(s):
    return [int(float(v)) for v in s.split(',')]


def detect_mode(img4):
    a = img4[..., 3]
    if (a < 250).mean() > 0.05 and (a < 10).mean() > 0.02:
        return 'png'
    rgb = img4[..., :3].astype(np.float32)
    h, w = a.shape
    b = max(4, int(min(h, w) * 0.03))
    border = np.concatenate([rgb[:b].reshape(-1, 3), rgb[-b:].reshape(-1, 3),
                             rgb[:, :b].reshape(-1, 3), rgb[:, -b:].reshape(-1, 3)])
    if border.std(0).max() < 14:
        return 'flat'
    return 'photo'


def alpha_from_bg(im, bg, lo, span):
    d = np.sqrt(((im - bg) ** 2).sum(-1))
    return np.clip((d - lo) / span, 0, 1)


def decontaminate(im, bg, a):
    a3 = np.maximum(a, 0.05)[..., None]
    return np.clip(bg + (im - bg) / a3, 0, 255)


def extract_flat(rgb):
    h, w = rgb.shape[:2]
    b = max(4, int(min(h, w) * 0.03))
    border = np.concatenate([rgb[:b].reshape(-1, 3), rgb[-b:].reshape(-1, 3),
                             rgb[:, :b].reshape(-1, 3), rgb[:, -b:].reshape(-1, 3)])
    bg = np.median(border, 0)[None, None]
    a = alpha_from_bg(rgb, bg, 18, 40)
    return decontaminate(rgb, bg, a), a


def extract_photo(rgb):
    """Logo on a textured/lit surface (e.g. a 3D sign on a wall)."""
    u8 = rgb.astype(np.uint8)
    hsv = cv2.cvtColor(u8, cv2.COLOR_BGR2HSV).astype(np.float32)
    v, s = hsv[..., 2], hsv[..., 1]
    k = max(31, (min(rgb.shape[:2]) // 12) | 1)
    vb = cv2.medianBlur(v.astype(np.uint8), k).astype(np.float32)
    hh, ww = v.shape
    bb = max(4, int(min(hh, ww) * 0.03))
    ring = np.concatenate([v[:bb].ravel(), v[-bb:].ravel(), v[:, :bb].ravel(), v[:, -bb:].ravel()])
    bg_v = float(np.median(ring))  # surface brightness, read from the frame edges
    logo = (((v - vb) > 22) | (v > bg_v + 60) | ((s > 120) & (v > 70))).astype(np.uint8)
    m = cv2.dilate(logo, np.ones((15, 15), np.uint8))
    bg = cv2.inpaint(u8, m * 255, 25, cv2.INPAINT_TELEA).astype(np.float32)
    bg = cv2.GaussianBlur(bg, (0, 0), 12)
    a = alpha_from_bg(rgb, bg, 18, 45)
    bg_v = float(np.median(cv2.cvtColor(bg.astype(np.uint8), cv2.COLOR_BGR2HSV)[..., 2]))
    lum, lb = rgb.mean(-1), bg.mean(-1)
    keep = ((lum - lb) > -4) | (s > 110)          # drop cast shadows (darker than the wall)
    a = a * keep
    real = np.clip((v - (bg_v + 25)) / 25, 0, 1)   # drop dull wall residue
    real = np.maximum(real, np.clip((s - 90) / 30, 0, 1) * np.clip((v - 45) / 20, 0, 1))
    a = a * cv2.morphologyEx(real.astype(np.float32), cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats((a > 0.3).astype(np.uint8), 8)
    drop = np.zeros(n, bool)
    for i in range(1, n):
        sel = lab == i
        if stats[i, 4] < 20 or (v[sel].mean() < bg_v + 50 and s[sel].mean() < 100):
            drop[i] = True
    a = a * (~drop[lab])
    core = cv2.dilate((a > 0.55).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32)
    a = np.minimum(a, cv2.GaussianBlur(core, (0, 0), 1.2))
    a = cv2.erode(a, np.ones((2, 2), np.uint8))
    a = cv2.GaussianBlur(a, (0, 0), 0.6)
    return decontaminate(rgb, bg, a), a


def main_cluster_bbox(a, pad=6, gap_frac=0.06, min_frac=0.3):
    """bbox of the biggest blob of logo pixels (after merging nearby parts), so stray lights etc. are cut.

    gap_frac: parts closer than this fraction of the logo's longest side are merged into one blob.
    min_frac: a blob smaller than this fraction of the biggest one is dropped as noise.
    For clean sources (PNG / flat background) main() passes a wide gap and a tiny min_frac, so detached
    pieces of a real logo (a play triangle, a dot, a symbol next to the wordmark) are not thrown away.
    """
    m = (a > 0.3).astype(np.uint8)
    if m.sum() == 0:
        sys.exit('No logo pixels found. Try --crop around the logo or another --mode.')
    gap = max(15, int(max(a.shape) * gap_frac))
    merged = cv2.dilate(m, np.ones((gap, gap), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(merged, 8)
    sizes = np.array([(m[lab == i]).sum() for i in range(1, n)])
    keep = [i + 1 for i, c in enumerate(sizes) if c >= min_frac * sizes.max()]
    ys, xs = np.where(np.isin(lab, keep) & (m > 0))
    h, w = a.shape
    return max(ys.min() - pad, 0), min(ys.max() + pad + 1, h), max(xs.min() - pad, 0), min(xs.max() + pad + 1, w)


def brand_colors(rgb_bgr, a):
    hsv = cv2.cvtColor(rgb_bgr.astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    sel = (a > 0.8) & (hsv[..., 1] > 70) & (hsv[..., 2] > 50)
    if sel.sum() < 200:
        return None, None, []
    px = rgb_bgr[sel].astype(np.float32)
    k = min(4, len(px))
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 1.0)
    _, lab, cen = cv2.kmeans(px, k, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(lab.ravel(), minlength=k)
    order = np.argsort(-counts)
    cen = cen[order]; counts = counts[order]
    hues = cv2.cvtColor(cen[None].astype(np.uint8), cv2.COLOR_BGR2HSV)[0].astype(np.float32)
    big = [i for i in range(k) if counts[i] >= 0.15 * counts[0]]
    m0 = min(big, key=lambda i: hues[i, 2])  # darkest frequent color reads best as a product/background color
    if m0 != 0:
        idx = [m0] + [i for i in range(k) if i != m0]
        cen, counts, hues = cen[idx], counts[idx], hues[idx]
    main = cen[0]; hmain = hues[0, 0]
    # accent: the frequent cluster whose hue is furthest from the main one
    best, bestd = None, -1
    for i in range(1, k):
        if counts[i] < counts[0] * 0.08:
            continue
        d = abs(hues[i, 0] - hmain); d = min(d, 180 - d)
        if d > bestd:
            best, bestd = i, d
    if best is not None and bestd > 8:
        same = [i for i in range(1, k) if min(abs(hues[i, 0] - hues[best, 0]), 180 - abs(hues[i, 0] - hues[best, 0])) < 12]
        best = min(same)  # clusters are sorted by frequency
    accent = cen[best] if best is not None and bestd > 8 else None
    # primary = the main hue, deepened so it works as a product/background color
    mh = hues[0].copy(); mh[1] = max(mh[1], 140); mh[2] = 78
    primary = cv2.cvtColor(mh[None, None].astype(np.uint8), cv2.COLOR_HSV2BGR)[0, 0].astype(np.float32)
    pal = [hexs(c[::-1]) for c in cen]
    return primary[::-1], (accent[::-1] if accent is not None else None), pal


def recolor(rgb_bgr, a, target_bgr, which):
    """which='light': neutral bright -> target. which='dark': neutral dark -> target."""
    hsv = cv2.cvtColor(np.clip(rgb_bgr, 0, 255).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)
    neutral = np.clip((125 - hsv[..., 1]) / 40, 0, 1)
    lum = hsv[..., 2] / 255
    if which == 'light':
        w = neutral * np.clip((lum - 0.45) / 0.2, 0, 1)
        shade = 1 + 0.25 * np.clip(1 - lum, 0, 1)
    else:
        w = neutral * np.clip((0.4 - lum) / 0.15, 0, 1)
        shade = 0.88 + 0.12 * np.clip(lum / 0.4, 0, 1)
    tgt = np.clip(target_bgr[None, None] * shade[..., None], 0, 255)
    out = rgb_bgr * (1 - w[..., None]) + tgt * w[..., None]
    a2 = a.copy()
    if which == 'light':  # drop semi-transparent white fringes that would show as halos
        a2 = a2 * (1 - w * np.clip((0.55 - a2) / 0.3, 0, 1))
    return out, a2, float(w[a > 0.5].mean()) if (a > 0.5).any() else 0.0


def _rel_lum(bgr):
    """WCAG relative luminance of BGR pixels (0..255)."""
    c = np.clip(bgr[..., ::-1] / 255.0, 0, 1)
    c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]


def ensure_contrast(rgb_bgr, a, bg_bgr, fg_bgr, min_ratio):
    """Pixels of the logo that would be hard to read on a product of color bg_bgr are pushed toward fg_bgr.

    A single-color logo (very common) disappears on a product painted in its own brand color. This is the
    classic reason a mockup looks wrong, so each variant gets a legibility pass: contrast ratio below
    min_ratio (WCAG scale, 1 = identical, 21 = black on white) blends toward fg_bgr; the accent colors that
    already read well (e.g. orange on navy) stay untouched.
    Returns (new_bgr, fraction of the logo that was changed).
    """
    bg = np.broadcast_to(np.asarray(bg_bgr, np.float32), rgb_bgr.shape)
    l1, l2 = _rel_lum(rgb_bgr), _rel_lum(bg)
    ratio = (np.maximum(l1, l2) + 0.05) / (np.minimum(l1, l2) + 0.05)
    w = np.clip((min_ratio - ratio) / max(min_ratio - 1.0, 0.5), 0, 1)
    out = rgb_bgr * (1 - w[..., None]) + np.asarray(fg_bgr, np.float32)[None, None] * w[..., None]
    sel = a > 0.5
    return out, float(w[sel].mean()) if sel.any() else 0.0


def save_rgba(path, bgr, a):
    cv2.imwrite(path, np.dstack([np.clip(bgr, 0, 255), np.clip(a, 0, 1) * 255]).astype(np.uint8))


def preview(path, bgr, a, bg):
    canvas = np.full(bgr.shape, bg, np.float32)
    cv2.imwrite(path, (canvas * (1 - a[..., None]) + bgr * a[..., None]).astype(np.uint8))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('input'); ap.add_argument('outdir')
    ap.add_argument('--mode', default='auto', choices=['auto', 'png', 'flat', 'photo'])
    ap.add_argument('--crop'); ap.add_argument('--erase', action='append', default=[])
    ap.add_argument('--primary'); ap.add_argument('--accent')
    ap.add_argument('--max-width', type=int, default=2400)
    args = ap.parse_args()
    os.makedirs(args.outdir, exist_ok=True)

    img = cv2.imread(args.input, cv2.IMREAD_UNCHANGED)
    if img is None:
        sys.exit(f'Could not read {args.input}')
    if img.ndim == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGRA)
    elif img.shape[2] == 3:
        img = cv2.cvtColor(img, cv2.COLOR_BGR2BGRA)
    if args.crop:
        x0, y0, x1, y1 = parse_rect(args.crop)
        img = img[y0:y1, x0:x1]
    mode = detect_mode(img) if args.mode == 'auto' else args.mode
    rgb = img[..., :3].astype(np.float32)
    if mode == 'png':
        a = img[..., 3].astype(np.float32) / 255
    elif mode == 'flat':
        rgb, a = extract_flat(rgb)
    else:
        rgb, a = extract_photo(rgb)

    clean = mode in ('png', 'flat')
    y0, y1, x0, x1 = main_cluster_bbox(a, gap_frac=0.15 if clean else 0.06, min_frac=0.01 if clean else 0.3)
    rgb, a = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]
    if rgb.shape[1] > args.max_width:
        s = args.max_width / rgb.shape[1]
        rgb = cv2.resize(rgb, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
        a = cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    for r in args.erase:
        ex0, ey0, ex1, ey1 = parse_rect(r)
        a[ey0:ey1, ex0:ex1] = 0

    primary, accent, pal = brand_colors(rgb, a)
    if args.primary:
        primary = np.array([int(args.primary.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
    if primary is None:
        primary = np.array([29, 29, 31], np.float32)  # monochrome logo: near-black
    if args.accent:
        accent = np.array([int(args.accent.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)], np.float32)
    if accent is None:
        accent = np.array([150, 150, 150], np.float32)

    prim_bgr = primary[::-1]
    light, a_light, f_l = recolor(rgb, a, prim_bgr, 'light')
    dark, a_dark, f_d = recolor(rgb, a, np.array([250, 250, 250], np.float32), 'dark')
    # legibility pass: the dark variant sits on the brand color, the light variant on near-white
    white = np.array([250, 250, 250], np.float32)
    dark, fix_d = ensure_contrast(dark, a_dark, prim_bgr, white, 3.0)
    light, fix_l = ensure_contrast(light, a_light, white, prim_bgr, 2.0)
    if fix_d > 0.2:
        print('AVISO: el logo es casi del mismo color que los productos de la marca; la version para fondos '
              'oscuros se aclaro (%d%% del logo) para que se lea.' % round(fix_d * 100))

    save_rgba(os.path.join(args.outdir, 'logo_original.png'), rgb, a)
    save_rgba(os.path.join(args.outdir, 'logo_light.png'), light, a_light)
    save_rgba(os.path.join(args.outdir, 'logo_dark.png'), dark, a_dark)
    preview(os.path.join(args.outdir, 'preview_light.png'), light, a_light, (250, 250, 250))
    preview(os.path.join(args.outdir, 'preview_dark.png'), dark, a_dark, tuple(float(c) for c in prim_bgr))
    info = {'mode': mode, 'size': [int(rgb.shape[1]), int(rgb.shape[0])], 'primary': hexs(primary),
            'accent': hexs(accent), 'palette': pal,
            'recolored_fraction': {'light': round(f_l, 3), 'dark': round(f_d, 3)},
            'contrast_fixed': {'light': round(fix_l, 3), 'dark': round(fix_d, 3)}}
    with open(os.path.join(args.outdir, 'brand.json'), 'w') as f:
        json.dump(info, f, indent=2)
    print(json.dumps(info))


if __name__ == '__main__':
    main()
