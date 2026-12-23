"""Mockup scenes. Each render_* function takes a Brand and returns a float RGB image (H x W, 0..1)."""
from mockup_lib import *


class Brand:
    def __init__(self, light, dark, primary, accent, card=None):
        self.L = light            # RGBA logo for light surfaces
        self.D = dark             # RGBA logo for dark surfaces
        self.primary = primary    # dark brand color used for products (RGB 0..1)
        self.accent = accent      # accent color for stripes/details
        self.card = card or {}


def _grid():
    return np.mgrid[0:H, 0:W].astype(np.float32)


# ---------------------------------------------------------------- mugs
def render_tazas(b):
    img = np.zeros((H, W, 3), np.float32)
    wall_bg(img, '#ece7df', '#d6cec2', light=(0.25, 0.2))
    img = cv2.GaussianBlur(img, (0, 0), 3)
    wood_table(img, 640)
    white = hexc('#f4f4f2')

    def mug(cx, base, r, hgt, rgb, logo, inner, liquid):
        shadow(img, ellipse_mask(H, W, cx + r * 0.9, base + 6, r * 1.6, r * 0.22), 38, 0.42)
        shadow(img, ellipse_mask(H, W, cx, base + 4, r * 1.02, r * 0.2), 9, 0.65)
        handle(img, cx + r * 0.98, base - hgt * 0.52, r * 0.45, hgt * 0.29, r * 0.19, rgb * 0.98)
        top, ry = draw_cylinder(img, cx, base, r, hgt, rgb, logo, logo_w=0.95, gloss=0.5, logo_dy=0.03)
        rim(img, cx, top, r, ry, rgb, inner, thick=13, liquid=liquid)

    mug(1110, 820, 168, 380, b.primary, printed(b.D), b.primary * 1.1, hexc('#3b2416'))
    mug(560, 910, 196, 440, white, printed(b.L), white, hexc('#4a2c18'))
    vignette(img, 0.4); grain(img, 0.01)
    return img


# ---------------------------------------------------------------- tumbler + cups
def render_vasos(b):
    img = np.zeros((H, W, 3), np.float32)
    wall_bg(img, '#e6ebef', '#c9d1d8', light=(0.3, 0.2))
    img = cv2.GaussianBlur(img, (0, 0), 3)
    top = 700
    cnt = vgrad(H - top, W, hexc('#b8b5b0'), hexc('#d3d0ca'))
    cnt *= (0.9 + 0.14 * noise(H - top, W, 60, 5, 31))[..., None]
    img[top:] = cnt
    img[top:top + 3] *= 0.85
    white, lidc = hexc('#f5f4f1'), hexc('#2c3036')

    def lid_cap(cx, y_bottom, r, h, rgb, gloss=0.35):
        t, ry = draw_cylinder(img, cx, y_bottom, r, h, rgb, None, gloss=gloss, ry_k=0.2)
        fill(img, ellipse_mask(H, W, cx, t, r, ry), rgb * 1.15)
        fill(img, ellipse_mask(H, W, cx, t, r * 0.82, ry * 0.8), rgb * 0.9)
        return t, ry

    def ground(cx, base, r):
        shadow(img, ellipse_mask(H, W, cx + r * 0.7, base + 8, r * 1.7, r * 0.22), 34, 0.38)
        shadow(img, ellipse_mask(H, W, cx, base + 4, r * 1.0, r * 0.2), 8, 0.6)

    cx, base, r, h = 1230, 790, 130, 300
    ground(cx, base, r * 0.85)
    t, ry = draw_cylinder(img, cx, base, r, h, b.primary, printed(b.D), logo_w=0.78, taper=0.18, gloss=0.25, logo_dy=0.05)
    t2, _ = lid_cap(cx, t + 6, r * 1.05, 34, b.primary * 0.95, 0.3)
    fill(img, ellipse_mask(H, W, cx + r * 0.4, t2, r * 0.18, r * 0.05), np.array([0.05, 0.06, 0.08]))

    cx, base, r, h = 520, 960, 165, 560
    ground(cx, base, r)
    t, ry = draw_cylinder(img, cx, base, r, h, b.primary, printed(b.D), logo_w=0.9, taper=0.1, matte=True, logo_dy=-0.04)
    band_t, _ = draw_cylinder(img, cx, t + 4, r * 1.0, 22, hexc('#c9ced4'), None, gloss=0.8)
    t2, ry2 = lid_cap(cx, band_t + 2, r * 1.01, 46, lidc, 0.3)
    fill(img, ellipse_mask(H, W, cx + r * 0.42, t2 + 2, r * 0.22, ry2 * 0.22), np.array([0.05, 0.05, 0.06]))

    cx, base, r, h = 930, 1010, 150, 350
    ground(cx, base, r * 0.85)
    t, ry = draw_cylinder(img, cx, base, r, h, white, printed(b.L), logo_w=0.78, taper=0.2, gloss=0.22, logo_dy=0.04)
    t2, ry2 = lid_cap(cx, t + 8, r * 1.05, 38, hexc('#f0efeb'), 0.4)
    fill(img, ellipse_mask(H, W, cx + r * 0.42, t2, r * 0.2, ry2 * 0.22), np.array([0.12, 0.12, 0.13]))
    vignette(img, 0.35); grain(img, 0.01)
    return img


# ---------------------------------------------------------------- reception wall
def render_pared(b):
    img = np.zeros((H, W, 3), np.float32)
    Y, X = _grid()
    FLOOR = 800
    wall = vgrad(H, W, hexc('#f1eee9'), hexc('#ddd7cf'))
    wall *= (0.96 + 0.06 * noise(H, W, 160, 3, 5))[..., None]
    wash = np.zeros((H, W), np.float32)
    for lx in (330, 800, 1270):
        dx = (X - lx) / (90 + (Y / FLOOR) * 230)
        wash += np.exp(-dx ** 2) * np.clip(1 - Y / (FLOOR * 1.05), 0, 1) ** 0.6 * np.exp(-(Y / 380))
    wall *= (0.86 + 0.28 * np.clip(wash, 0, 1.2))[..., None]
    img[:] = wall
    ceil = 70
    img[:ceil] = vgrad(ceil, W, hexc('#d9d6d1'), hexc('#c9c5bf'))
    img[ceil:ceil + 3] *= 0.75
    for lx in (330, 800, 1270):
        fill(img, ellipse_mask(H, W, lx, ceil - 8, 46, 9), np.array([1, 0.98, 0.92]))
        fill(img, cv2.GaussianBlur(ellipse_mask(H, W, lx, ceil + 6, 120, 22), (0, 0), 18), np.array([1, 0.97, 0.9]), 0.35)
    side = np.zeros((H, W), np.float32)
    cv2.fillPoly(side, [np.int32([[0, 0], [150, ceil], [150, FLOOR], [0, FLOOR + 110]])], 1)
    side_col = vgrad(H, W, hexc('#c8c2b9'), hexc('#b5ada3')) * (0.9 + 0.1 * (X / 150))[..., None]
    a = cv2.GaussianBlur(side, (0, 0), 0.7)[..., None]
    img[:] = img * (1 - a) + side_col * a
    img[ceil:FLOOR, 148:152] *= 0.85
    fl = vgrad(H - FLOOR, W, hexc('#b9b6b1'), hexc('#8f8b85'))
    fl *= (0.92 + 0.12 * noise(H - FLOOR, W, 120, 4, 9))[..., None]
    img[FLOOR:] = fl
    cv2.fillPoly(img, [np.int32([[0, FLOOR + 110], [150, FLOOR], [0, FLOOR]])], tuple(float(c) for c in hexc('#aaa49c')))
    img[FLOOR:FLOOR + 6] *= 0.8

    # 3D letters: fit the logo into the wall area
    logo = b.L.copy()
    lw = 980
    logo = resize_rgba(logo, w=lw)
    if logo.shape[0] > 480:
        logo = resize_rgba(b.L, h=480)
    lh, lw = logo.shape[:2]
    lx, ly = (W - lw) // 2, 150 + (480 - lh) // 3
    logo[..., 3] = np.clip((logo[..., 3] - 0.3) / 0.35, 0, 1)
    hard = np.clip((logo[..., 3] - 0.6) * 4, 0, 1)
    hard = cv2.morphologyEx(hard, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    alpha = np.zeros((H, W), np.float32)
    alpha[ly:ly + lh, lx:lx + lw] = hard
    shadow(img, alpha, 10, 0.38, dx=10, dy=22, color=(0.25, 0.22, 0.2))
    shadow(img, alpha, 3, 0.3, dx=3, dy=6, color=(0.2, 0.18, 0.16))
    side_rgb = logo[..., :3] * 0.5
    for k in range(5, 0, -1):
        over(img, np.dstack([side_rgb, hard]), lx + k // 3, ly + k)
    face = logo.copy()
    face[..., :3] = np.clip(face[..., :3] * np.linspace(1.12, 0.92, lh, dtype=np.float32)[:, None, None], 0, 1)
    gy_, gx_ = np.gradient(cv2.GaussianBlur(hard, (0, 0), 1.2))
    bevel = np.clip(gy_ * 2.2 + gx_ * 0.8, -0.35, 0.35)  # top/left edges catch light, bottom/right go dark
    face[..., :3] = np.clip(face[..., :3] + bevel[..., None], 0, 1)
    over(img, face, lx, ly)

    # reception desk in the brand color
    d0, d1, dtop, dbot = 360, 1240, 760, 1010
    topsurf = np.zeros((H, W), np.float32)
    cv2.fillPoly(topsurf, [np.int32([[d0 + 25, dtop - 26], [d1 - 25, dtop - 26], [d1 + 6, dtop + 4], [d0 - 6, dtop + 4]])], 1)
    shadow(img, ellipse_mask(H, W, (d0 + d1) / 2, dbot + 6, (d1 - d0) * 0.56, 34), 22, 0.55)
    front = vgrad(dbot - dtop, d1 - d0, np.clip(b.primary * 1.15, 0, 1), b.primary * 0.72)
    front *= (0.9 + 0.1 * np.sin(np.linspace(0, np.pi, d1 - d0))[None, :, None])
    img[dtop:dbot, d0:d1] = front
    img[dbot - 34:dbot - 28, d0:d1] = b.accent
    glow = cv2.GaussianBlur(ellipse_mask(H, W, (d0 + d1) / 2, dbot + 4, (d1 - d0) * 0.5, 10), (0, 0), 14)
    img += (glow * 0.25)[..., None] * np.array([1, 0.85, 0.65])
    fill(img, topsurf, np.array([0.95, 0.94, 0.92]))
    img[dtop + 4:dtop + 22, d0 - 6:d1 + 6] = vgrad(18, d1 - d0 + 12, hexc('#f4f2ee'), hexc('#cfcac3'))
    small = resize_rgba(b.D, w=330)
    if small.shape[0] > 150:
        small = resize_rgba(b.D, h=150)
    over(img, small, (d0 + d1) // 2 - small.shape[1] // 2, dtop + 40 + (150 - small.shape[0]) // 2)
    refl_h = H - dbot
    src = cv2.GaussianBlur(img[dbot - refl_h:dbot, d0:d1][::-1].copy(), (0, 0), 3)
    fade = np.linspace(0.32, 0, refl_h, dtype=np.float32)[:, None, None]
    img[dbot:, d0:d1] = img[dbot:, d0:d1] * (1 - fade) + src * fade
    vignette(img, 0.35); grain(img, 0.008)
    return img


# ---------------------------------------------------------------- storefront window
def render_ventana(b):
    FW, FH = 2000, 1300
    f = np.zeros((FH, FW, 3), np.float32)
    Y, X = np.mgrid[0:FH, 0:FW].astype(np.float32)
    f[:] = vgrad(FH, FW, hexc('#bdb6ab'), hexc('#a59d92'))
    f *= (0.9 + 0.14 * noise(FH, FW, 90, 5, 21))[..., None]
    for px in range(0, FW, 250):
        f[:, px:px + 3] *= 0.82
    for py in range(0, FH, 250):
        f[py:py + 3] *= 0.82
    ox0, ox1, oy0, oy1 = 230, 1770, 120, 1120
    frame = hexc('#2a2d31')
    f[oy0:oy1, ox0:ox1] = frame
    sy0, sy1 = oy0 + 14, oy0 + 200
    f[sy0:sy1, ox0 + 14:ox1 - 14] = vgrad(sy1 - sy0, ox1 - ox0 - 28, np.clip(b.primary * 1.15, 0, 1), b.primary * 0.75)
    f[sy1 - 10:sy1 - 4, ox0 + 14:ox1 - 14] = b.accent
    sign = resize_rgba(b.D, h=166)
    if sign.shape[1] > 1300:
        sign = resize_rgba(b.D, w=1300)
    over(f, sign, (ox0 + ox1) // 2 - sign.shape[1] // 2, sy0 + 6 + (166 - sign.shape[0]) // 2)
    gy0, gy1 = sy1 + 18, oy1 - 18
    panes = [(ox0 + 18, 1330), (1352, ox1 - 18)]
    inter = vgrad(FH, FW, hexc('#5a5048'), hexc('#2c2622'))
    inter *= (0.85 + 0.3 * noise(FH, FW, 200, 3, 4))[..., None]
    for lx in range(330, 1800, 260):
        fill(inter, ellipse_mask(FH, FW, lx, gy0 + 60, 70, 12), np.array([1, 0.92, 0.75]))
        inter += (np.exp(-(((X - lx) / 260) ** 2 + ((Y - gy0 - 160) / 300) ** 2)) * 0.25)[..., None] * np.array([1, 0.85, 0.6])
    for (x0, x1, y0, y1, c) in [(380, 820, 820, 900, '#d8d2c8'), (1000, 1290, 830, 900, '#d8d2c8'),
                                (430, 470, 900, 1080, '#2a2420'), (760, 800, 900, 1080, '#2a2420'),
                                (520, 640, 760, 850, '#1d2633'), (1100, 1200, 770, 840, '#1d2633')]:
        inter[y0:y1, x0:x1] = hexc(c)
    fill(inter, ellipse_mask(FH, FW, 1500, 820, 90, 140), hexc('#3d5a32'))
    inter[900:1100, 1480:1520] = hexc('#e0d8cc')
    inter = cv2.GaussianBlur(inter, (0, 0), 9)
    refl = vgrad(FH, FW, hexc('#c9dbea'), hexc('#7d8fa0'))
    for bx, bw, bh in [(80, 300, 520), (420, 260, 680), (720, 380, 450), (1150, 300, 600), (1500, 420, 520), (1850, 300, 700)]:
        refl[FH - bh - 300:, bx:bx + bw] *= 0.62
    refl = cv2.GaussianBlur(refl, (0, 0), 14)
    streak = cv2.GaussianBlur(np.clip(np.sin((X * 0.55 + Y) / 120) * 1.6 - 0.9, 0, 1).astype(np.float32), (0, 0), 25)
    glass = inter * 0.62 * np.array([0.88, 0.95, 1.0]) + refl * 0.28 + (streak * 0.22)[..., None]
    for (px0, px1) in panes:
        f[gy0:gy1, px0:px1] = glass[gy0:gy1, px0:px1]
    fb0, fb1 = 900, 975
    fz = cv2.GaussianBlur(f, (0, 0), 25)
    for (px0, px1) in panes:
        f[fb0:fb1, px0:px1] = fz[fb0:fb1, px0:px1] * 0.35 + 0.62
        f[fb1 - 6:fb1 - 3, px0:px1] = b.accent * 0.95
    vin = resize_rgba(b.D, w=760)
    if vin.shape[0] > 420:  # keep the vinyl above the frosted band
        vin = resize_rgba(b.D, h=420)
    over(f, vin, (panes[0][0] + panes[0][1]) // 2 - vin.shape[1] // 2, gy0 + 100 + (420 - vin.shape[0]) // 2, opacity=0.96)
    door = resize_rgba(b.D, w=220)
    if door.shape[0] > 260:
        door = resize_rgba(b.D, h=260)
    over(f, door, (panes[1][0] + panes[1][1]) // 2 - door.shape[1] // 2 + 20, gy0 + 120, opacity=0.95)
    for (px0, px1) in panes:
        f[gy0:gy1, px0:px1] += (streak[gy0:gy1, px0:px1] * 0.08)[..., None]
    hx = panes[1][0] + 40
    f[560:800, hx:hx + 18] = vgrad(240, 18, hexc('#e9ecef'), hexc('#8d949c')) * np.linspace(0.7, 1.15, 18)[None, :, None]
    f[gy0:gy1, panes[0][1]:panes[1][0]] = frame * 0.9
    f[oy1:] = vgrad(FH - oy1, FW, hexc('#9a958d'), hexc('#c9c4bb'))
    f[oy1:] *= (0.92 + 0.1 * noise(FH - oy1, FW, 40, 3, 8))[..., None]
    f[oy1:oy1 + 10] *= 0.6
    src = np.dstack([f, np.ones((FH, FW), np.float32)])
    quad = [(-140, -90), (1640, 40), (1640, 1060), (-140, 1240)]
    warped = persp(src, quad)
    bgc = vgrad(H, W, hexc('#a8a297'), hexc('#c8c3ba'))
    img = warped[..., :3] * warped[..., 3:] + bgc * (1 - warped[..., 3:])
    vignette(img, 0.3); grain(img, 0.01)
    return img


# ---------------------------------------------------------------- t-shirts flat lay
def _chaikin(pts, it=4):
    p = np.asarray(pts, np.float32)
    for _ in range(it):
        q = 0.75 * p + 0.25 * np.roll(p, -1, 0)
        r = 0.25 * p + 0.75 * np.roll(p, -1, 0)
        p = np.stack([q, r], 1).reshape(-1, 2)
    return p


def _shirt(base, logo, seed, logo_w=320, logo_y=235):
    S = 1000
    half = [(500, 92), (430, 70), (395, 62), (215, 112), (175, 128), (150, 160), (30, 345), (32, 350), (160, 418), (166, 414),
            (236, 330), (240, 520), (236, 950), (238, 962)]
    full = half + [(1000 - x, y) for (x, y) in reversed(half)]
    m = np.zeros((S, S), np.float32)
    cv2.fillPoly(m, [np.int32(_chaikin(full, 2))], 1, lineType=cv2.LINE_AA)
    neck = np.zeros((S, S), np.float32)
    cv2.fillPoly(neck, [np.int32(_chaikin([(395, 62), (440, 120), (500, 140), (560, 120), (605, 62), (500, 80)], 3))], 1, lineType=cv2.LINE_AA)
    m = cv2.GaussianBlur(m, (0, 0), 1.0)
    Yl, Xl = np.mgrid[0:S, 0:S].astype(np.float32)
    hgt = noise(S, S, 260, 3, seed)

    def ridge(x0, y0, x1, y1, w, amp):
        d = np.abs((y1 - y0) * Xl - (x1 - x0) * Yl + x1 * y0 - y1 * x0) / np.hypot(x1 - x0, y1 - y0)
        t = ((Xl - x0) * (x1 - x0) + (Yl - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2)
        return amp * np.exp(-(d / w) ** 2) * np.clip(1 - np.abs(t - 0.5) * 2, 0, 1)
    for args in [(240, 340, 380, 470, 14, 0.55), (760, 340, 620, 480, 14, 0.5), (250, 420, 360, 520, 10, 0.35),
                 (300, 880, 460, 760, 18, 0.4), (720, 900, 560, 780, 16, 0.35), (60, 330, 150, 250, 10, 0.35),
                 (940, 330, 850, 250, 10, 0.35), (420, 940, 520, 860, 12, 0.3)]:
        hgt += ridge(*args)
    hgt = cv2.GaussianBlur(hgt, (0, 0), 3) * 0.6 + cv2.GaussianBlur(m, (0, 0), 9) * 0.45
    gy, gx = np.gradient(hgt * 60)
    n = np.dstack([-gx, -gy, np.ones_like(gx)]); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array([-0.4, -0.5, 0.77]); L /= np.linalg.norm(L)
    shade = 0.45 + 0.65 * np.clip(n @ L, 0, 1)
    jersey = 0.95 + 0.05 * noise(S, S, 2.5, 1, seed + 3)
    col = base[None, None] * shade[..., None] * jersey[..., None]
    logo = printed(logo, sat=0.88, opacity=0.9)
    lg = resize_rgba(logo, w=logo_w)
    if lg.shape[0] > 360:
        lg = resize_rgba(logo, h=360)
    lh, lw = lg.shape[:2]
    lay = np.zeros((S, S, 4), np.float32)
    lay[logo_y:logo_y + lh, 500 - lw // 2:500 - lw // 2 + lw] = lg
    lay = cv2.remap(lay, (Xl + gx * 0.06).astype(np.float32), (Yl + gy * 0.06).astype(np.float32), cv2.INTER_LINEAR)
    la = lay[..., 3:]
    col = col * (1 - la) + lay[..., :3] * (0.35 + 0.72 * shade[..., None]) * (0.96 + 0.04 * jersey[..., None]) * la
    rib = np.zeros((S, S), np.float32)
    cv2.polylines(rib, [np.int32(_chaikin([(395, 62), (440, 120), (500, 140), (560, 120), (605, 62)], 3))[:-6]], False, 1, 16, cv2.LINE_AA)
    col = col * (1 - neck[..., None]) + (base * 0.45)[None, None] * neck[..., None]
    ribtex = 0.85 + 0.15 * (np.sin(Xl * 1.6) > 0)
    col = col * (1 - rib[..., None]) + (base * shade[..., None] * ribtex[..., None] * 0.95) * rib[..., None]
    for (x0, y0, x1, y1) in [(232, 935, 768, 935), (52, 358, 160, 414), (948, 358, 840, 414)]:
        st = np.zeros((S, S), np.float32)
        cv2.line(st, (x0, y0), (x1, y1), 1, 1, cv2.LINE_AA)
        col *= (1 - 0.25 * st * m)[..., None]
    return np.dstack([col, m])


def _rotate_rgba(img, ang, scale=1.0):
    h, w = img.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, scale)
    pre = img.copy(); pre[..., :3] *= pre[..., 3:]
    o = cv2.warpAffine(pre, M, (w, h), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    o[..., :3] /= np.maximum(o[..., 3:], 1e-4)
    return o


def render_camiseta(b):
    img = np.zeros((H, W, 3), np.float32)
    r = np.random.default_rng(5)
    boards = np.zeros((H, W), np.float32)
    x = 0
    while x < W:
        bw = 230
        g = 0.6 * cv2.resize(r.random((5, bw // 6)).astype(np.float32), (bw, H), interpolation=cv2.INTER_CUBIC) \
            + 0.4 * cv2.resize(r.random((14, bw // 2)).astype(np.float32), (bw, H), interpolation=cv2.INTER_CUBIC)
        end = min(x + bw, W)
        boards[:, x:end] = (g[:, :end - x] - 0.5) * 0.25 + r.uniform(-0.05, 0.05)
        boards[:, x:x + 2] -= 0.35
        x += bw
    img[:] = hexc('#d9c4a5')[None, None] * (0.95 + boards[..., None])
    img *= (0.94 + 0.06 * noise(H, W, 300, 2, 1))[..., None]
    white = _rotate_rgba(_shirt(hexc('#f3f2ef'), b.L, 11), 8, 0.8)
    dark = _rotate_rgba(_shirt(b.primary, b.D, 4), -6, 0.98)
    # the white shirt goes last (on top) and a bit further right: drawn first, the navy sleeve covered its logo
    for lay, x0, y0 in [(dark, 40, 50), (white, 700, 90)]:
        a = np.zeros((H, W), np.float32)
        hh, ww = lay.shape[:2]
        y1, x1 = min(y0 + hh, H), min(x0 + ww, W)
        a[y0:y1, x0:x1] = lay[:y1 - y0, :x1 - x0, 3]
        shadow(img, a, 12, 0.45, dx=10, dy=14, color=(0.2, 0.14, 0.08))
        shadow(img, a, 2.5, 0.35, dx=2, dy=3, color=(0.15, 0.1, 0.06))  # contact: fabric lies on the boards
        over(img, lay, x0, y0)
    vignette(img, 0.3); grain(img, 0.01)
    return img


# ---------------------------------------------------------------- caps (small 3D rasterizer)
def _cap_mesh():
    Hc = 0.8
    th = np.linspace(-np.pi, np.pi, 181, dtype=np.float32)
    ph = np.linspace(0.001, np.pi / 2, 61, dtype=np.float32)
    T_, P_ = np.meshgrid(th, ph, indexing='ij')
    lift = 1 + 0.12 * np.cos(T_) * np.sin(P_)
    x = np.sin(P_) * np.sin(T_); z = np.sin(P_) * np.cos(T_); y = Hc * lift * np.cos(P_)
    P = np.stack([x, y, z], -1)
    N = np.stack([x, y / (Hc * lift) ** 2, z], -1); N /= np.linalg.norm(N, axis=-1, keepdims=True)
    crown = grid_mesh(P, np.stack([T_, P_], -1), N)
    s = np.linspace(-1, 1, 81, dtype=np.float32); t = np.linspace(0, 1, 31, dtype=np.float32)
    S, Tt = np.meshgrid(s, t, indexing='ij')
    a = S * 1.38
    inner = np.stack([np.sin(a), np.zeros_like(a), np.cos(a)], -1)
    reach = 0.72 * np.clip(np.cos(a), 0, 1) ** 1.2
    outer = np.stack([1.04 * np.sin(a), -0.07 - 0.22 * np.sin(a) ** 2, np.cos(a) + reach], -1)
    P2 = inner + Tt[..., None] * (outer - inner)
    du = np.gradient(P2, axis=0); dv = np.gradient(P2, axis=1)
    N2 = np.cross(dv, du); N2 /= np.linalg.norm(N2, axis=-1, keepdims=True) + 1e-9
    N2 *= np.sign(N2[..., 1:2] + 1e-6)
    bill = grid_mesh(P2, np.stack([S, Tt], -1), N2)
    P3 = np.stack([outer[:, -1], outer[:, -1] + np.array([0, -0.045, 0], np.float32)], 1)
    fwd = P3[:, 0] - inner[:, -1]; fwd[..., 1] = 0
    fwd /= np.linalg.norm(fwd, axis=-1, keepdims=True) + 1e-9
    edge = grid_mesh(P3, np.stack([np.stack([s, np.zeros_like(s)], -1)] * 2, 1), np.stack([fwd, fwd], 1))
    return crown, bill, edge


def _render_cap(base, logo, eye, focal, cx, cy, seed):
    buf = Buffers(H, W)
    cam = look_at(eye, (0, 0.25, 0.35))
    crown, bill, edge = _cap_mesh()
    raster(buf, *crown, cam, focal, cx, cy, 1)
    raster(buf, *bill, cam, focal, cx, cy, 2)
    raster(buf, *edge, cam, focal, cx, cy, 3)
    m = buf.mat
    n = buf.n / (np.linalg.norm(buf.n, axis=-1, keepdims=True) + 1e-9)
    L = np.array([-0.45, 0.85, 0.55], np.float32); L /= np.linalg.norm(L)
    lam = np.clip(n @ L, 0, 1)
    V = (np.asarray(eye, np.float32) - buf.p); V /= np.linalg.norm(V, axis=-1, keepdims=True) + 1e-9
    hv = L + V; hv /= np.linalg.norm(hv, axis=-1, keepdims=True) + 1e-9
    spec = np.clip((n * hv).sum(-1), 0, 1) ** 18 * 0.12
    shade = 0.33 + 0.75 * lam
    u, v = buf.uv[..., 0], buf.uv[..., 1]
    col = np.broadcast_to(base[None, None], (H, W, 3)).copy()
    col *= (0.96 + 0.025 * np.sin(u * 320 + v * 320) + 0.03 * noise(H, W, 5, 2, seed))[..., None]
    cr = m == 1
    seams = np.array([0, np.pi / 3, 2 * np.pi / 3, np.pi, -np.pi / 3, -2 * np.pi / 3], np.float32)
    d = np.min(np.abs(((u[..., None] - seams) + np.pi) % (2 * np.pi) - np.pi), -1) * np.sin(np.clip(v, 0.05, 2))
    seam = np.exp(-(d / 0.006) ** 2)
    stitch = np.exp(-((d - 0.025) / 0.0045) ** 2) * (np.sin(v * 260) > 0.1)
    col[cr] *= (1 - 0.45 * seam[cr] - 0.25 * stitch[cr])[..., None]
    # embroidered logo, fitted to the front panels
    lw_ = 900
    lg = resize_rgba(logo, w=lw_)
    lh_ = lg.shape[0]
    a = np.clip((lg[..., 3] - 0.25) / 0.4, 0, 1)
    hgt = cv2.GaussianBlur(a, (0, 0), 2.2)
    gy, gx = np.gradient(hgt)
    emb = np.clip(1 + (-gx * 1.0 - gy * 1.3) * 5, 0.5, 1.6)
    yy, xx = np.mgrid[0:lh_, 0:lw_].astype(np.float32)
    # satin stitches: fine diagonal threads + a soft directional sheen band
    thread = 0.86 + 0.14 * np.sin((xx * 0.55 + yy) * 1.6)
    sheen = 1 + 0.18 * np.exp(-(((xx + yy * 0.6) / (lw_ * 0.9) - 0.45) / 0.18) ** 2)
    lrgb = np.clip(lg[..., :3] * emb[..., None] * (thread * sheen)[..., None], 0, 1)
    U = 0.58
    Vspan = 2 * U * 0.86 * lh_ / lw_ / 0.8
    if Vspan > 0.75:  # tall logos: limit height, narrow width
        U *= 0.75 / Vspan; Vspan = 0.75
    V0 = 0.6 + (0.75 - Vspan) * 0.5
    mapx = ((u + U) / (2 * U) * (lw_ - 1)).astype(np.float32)
    mapy = ((v - V0) / Vspan * (lh_ - 1)).astype(np.float32)
    srgb = cv2.remap(lrgb, mapx, mapy, cv2.INTER_LINEAR, borderValue=0)
    sa = cv2.remap(a, mapx, mapy, cv2.INTER_LINEAR, borderValue=0) * cr
    ssh = cv2.remap(hgt, mapx + 3, mapy + 3, cv2.INTER_LINEAR, borderValue=0) * cr
    col *= (1 - 0.3 * np.clip(ssh - sa, 0, 1))[..., None]
    col = col * (1 - sa[..., None]) + srgb * sa[..., None]
    for e in (np.pi / 2, -np.pi / 2, np.pi * 0.83, -np.pi * 0.83):
        de = np.sqrt((((u - e + np.pi) % (2 * np.pi) - np.pi) * np.sin(0.75)) ** 2 + (v - 0.75) ** 2)
        col *= (1 - 0.7 * np.clip((0.022 - de) / 0.004, 0, 1) * cr)[..., None]
    col[(v < 0.07) & cr] *= 0.85
    col[cr] *= (1 - 0.35 * np.clip((v - 1.25) / 0.32, 0, 1))[cr][..., None]
    bl = m == 2
    col[bl] *= (1 - 0.5 * np.exp(-(v / 0.13) ** 2))[bl][..., None]
    for r_ in (0.93, 0.86, 0.79, 0.72, 0.65):
        st = np.exp(-((v - r_) / 0.006) ** 2) * (np.sin(u * 300) > 0)
        col[bl] *= (1 - 0.3 * st[bl])[..., None]
    col[m == 3] *= 0.55
    out = col * shade[..., None] + spec[..., None]
    alpha = cv2.GaussianBlur((m > 0).astype(np.float32), (0, 0), 0.7)
    return out, alpha


def render_gorras(b):
    img = np.zeros((H, W, 3), np.float32)
    img[:] = vgrad(H, W, hexc('#ebe8e3'), hexc('#cdc8c0'))
    img *= (0.95 + 0.07 * noise(H, W, 400, 2, 2))[..., None]
    caps = [(hexc('#efeeea'), b.L, (-1.0, 1.9, 4.8), 800, 1190, 430, 3),
            (b.primary, b.D, (0.75, 1.65, 4.3), 1320, 650, 560, 1)]
    for base, lg, eye, focal, cx, cy, seed in caps:
        out, a = _render_cap(base, lg, eye, focal, cx, cy, seed)
        ys, xs = np.where(a > 0.5)
        by = ys.max()
        sh = np.zeros_like(a)
        sil = a[ys.min():by + 1, xs.min():xs.max() + 1]
        sq = cv2.resize(sil, (sil.shape[1], max(8, sil.shape[0] // 6)))
        y0 = by - sq.shape[0] // 2
        sh[y0:y0 + sq.shape[0], xs.min():xs.max() + 1] = sq[:H - y0]
        shadow(img, sh, 26, 0.55, dx=30)
        contact_shadow(img, a, strength=0.55, blur=5, squash=10, dy=-2)
        img[:] = img * (1 - a[..., None]) + out * a[..., None]
    vignette(img, 0.3); grain(img, 0.008)
    return img


# ---------------------------------------------------------------- business cards
def _card_face(w, h, bg, paper_seed):
    c = np.broadcast_to(bg[None, None], (h, w, 3)).copy()
    c *= (0.97 + 0.03 * noise(h, w, 3, 2, paper_seed))[..., None]
    return c


def render_tarjeta(b):
    from PIL import Image, ImageDraw
    img = np.zeros((H, W, 3), np.float32)
    # stone desk surface
    img[:] = vgrad(H, W, hexc('#d8d4cd'), hexc('#bdb7ae'))
    img *= (0.9 + 0.12 * noise(H, W, 140, 5, 17))[..., None]
    veins = noise(H, W, 260, 3, 23)
    img *= (1 - 0.03 * np.exp(-((veins - 0.5) / 0.008) ** 2))[..., None]

    cw, ch = 1050, 600  # 3.5 x 2 in
    # front: brand color + logo for dark backgrounds
    front = _card_face(cw, ch, b.primary, 41)
    lg = resize_rgba(b.D, w=int(cw * 0.62))
    if lg.shape[0] > ch * 0.6:
        lg = resize_rgba(b.D, h=int(ch * 0.6))
    over(front, lg, (cw - lg.shape[1]) // 2, (ch - lg.shape[0]) // 2)
    # back: white, logo + contact details
    back = _card_face(cw, ch, hexc('#f7f6f2'), 42)
    lg2 = resize_rgba(b.L, w=330)
    if lg2.shape[0] > 170:
        lg2 = resize_rgba(b.L, h=170)
    over(back, lg2, 70, 60)
    back[:, cw - 34:cw - 12] = b.primary
    back[:, cw - 46:cw - 34] = b.accent
    pil = Image.fromarray((np.clip(back, 0, 1) * 255).astype(np.uint8))
    dr = ImageDraw.Draw(pil)
    card = b.card
    tc = tuple(int(c * 255) for c in np.clip(b.primary, 0, 1))
    ac = tuple(int(c * 255) for c in np.clip(b.accent * 0.85, 0, 1))
    y = 300
    dr.text((72, y), card.get('name', 'Nombre Apellido'), font=font(46, True), fill=tc); y += 62
    dr.text((72, y), card.get('role', 'Puesto'), font=font(28, True), fill=ac); y += 60
    for line in [card.get('phone', '+52 000 000 0000'), card.get('email', 'correo@empresa.com'), card.get('web', 'www.empresa.com')]:
        if line:
            dr.text((72, y), line, font=font(28), fill=(70, 74, 80)); y += 42
    back = np.asarray(pil).astype(np.float32) / 255

    def place(face, quad, cast):
        rgba = np.dstack([face, np.ones(face.shape[:2], np.float32)])
        # bevel highlight on the top edge
        rgba[:3, :, :3] = np.clip(rgba[:3, :, :3] + 0.15, 0, 1)
        warped = persp(rgba, quad)
        a = warped[..., 3]
        shadow(img, a, cast, 0.45, dx=14, dy=22, color=(0.15, 0.12, 0.1))
        shadow(img, a, 3, 0.35, dx=2, dy=4)
        img[:] = img * (1 - a[..., None]) + warped[..., :3] * a[..., None]

    place(back, [(110, 200), (850, 150), (885, 575), (140, 630)], 22)
    place(front, [(760, 500), (1490, 545), (1455, 965), (725, 915)], 26)
    # soft light falloff over the whole scene
    yy, xx = _grid()
    img *= (1.04 - 0.12 * ((xx / W - 0.3) ** 2 + (yy / H - 0.2) ** 2))[..., None]
    vignette(img, 0.3); grain(img, 0.008)
    return img


# ---------------------------------------------------------------- brand palette sheet
def render_paleta(b, palette_hex):
    from PIL import Image, ImageDraw
    img = np.ones((H, W, 3), np.float32) * hexc('#f6f5f2')
    pad, gap = 70, 40
    pw = (W - 2 * pad - gap) // 2
    ph = 560
    # logo on light panel / on brand-color panel
    panels = [(pad, hexc('#ffffff'), b.L), (pad + pw + gap, b.primary, b.D)]
    for x0, bg, lg in panels:
        img[pad:pad + ph, x0:x0 + pw] = bg
        l = resize_rgba(lg, w=int(pw * 0.78))
        if l.shape[0] > ph * 0.7:
            l = resize_rgba(lg, h=int(ph * 0.7))
        over(img, l, x0 + (pw - l.shape[1]) // 2, pad + (ph - l.shape[0]) // 2)
    # thin border around the white panel so it reads on the off-white sheet
    img[pad:pad + ph, pad:pad + 2] *= 0.88; img[pad:pad + ph, pad + pw - 2:pad + pw] *= 0.88
    img[pad:pad + 2, pad:pad + pw] *= 0.88; img[pad + ph - 2:pad + ph, pad:pad + pw] *= 0.88

    sw = []
    names = ['Principal', 'Acento']
    for i, hx in enumerate([b.primary, b.accent]):
        sw.append((names[i], hx))
    for i, hx in enumerate(palette_hex):
        c = hexc(hx)
        if all(np.abs(c - s[1]).sum() > 0.12 for s in sw):
            sw.append((f'Color {len(sw) + 1}', c))
    sw.append(('Blanco', hexc('#ffffff')))
    sw = sw[:6]
    n = len(sw)
    sy0 = pad + ph + 70
    sh = H - sy0 - 150
    sgap = 30
    swd = (W - 2 * pad - sgap * (n - 1)) // n
    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    dr = ImageDraw.Draw(pil)
    for i, (nm, c) in enumerate(sw):
        x0 = pad + i * (swd + sgap)
        col = tuple(int(v * 255) for v in np.clip(c, 0, 1))
        dr.rounded_rectangle([x0, sy0, x0 + swd, sy0 + sh], radius=18, fill=col, outline=(215, 213, 208), width=2)
        dr.text((x0 + 4, sy0 + sh + 22), nm, font=font(30, True), fill=(40, 42, 46))
        dr.text((x0 + 4, sy0 + sh + 64), '#%02X%02X%02X' % col, font=font(28), fill=(110, 112, 118))
    return np.asarray(pil).astype(np.float32) / 255


SCENES = {
    'tazas': render_tazas,
    'vasos': render_vasos,
    'camisetas': render_camiseta,
    'gorras': render_gorras,
    'ventana': render_ventana,
    'pared': render_pared,
    'tarjeta': render_tarjeta,
    'paleta': None,  # needs the palette list, handled in render_mockups.py
}
