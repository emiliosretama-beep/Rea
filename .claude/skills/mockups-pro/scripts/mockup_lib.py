import cv2, numpy as np

W, H = 1600, 1100
rng = np.random.default_rng(7)


def load_rgba(path):
    """Load a transparent PNG as float RGBA (RGB order, 0..1)."""
    L = cv2.imread(path, cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    rgb = L[..., :3][..., ::-1].copy()  # to RGB
    return np.dstack([rgb, L[..., 3]])


def save(img, path):
    img = np.clip(img, 0, 1)
    cv2.imwrite(path, (img[..., ::-1] * 255).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])


def hexc(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


def noise(h, w, scale, octaves=4, seed=None):
    r = np.random.default_rng(seed) if seed is not None else rng
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0
    s = scale
    for _ in range(octaves):
        gh, gw = max(2, int(h / s) + 2), max(2, int(w / s) + 2)
        g = r.random((gh, gw)).astype(np.float32)
        out += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        tot += amp
        amp *= 0.5
        s /= 2
    return out / tot


def vgrad(h, w, top, bot):
    t = np.linspace(0, 1, h, dtype=np.float32)[:, None, None]
    return np.broadcast_to(top * (1 - t) + bot * t, (h, w, 3)).copy()


def over(dst, src, x, y, opacity=1.0):
    """alpha-composite RGBA src at (x,y) onto RGB dst, in place."""
    h, w = src.shape[:2]
    H_, W_ = dst.shape[:2]
    x0, y0 = max(x, 0), max(y, 0)
    x1, y1 = min(x + w, W_), min(y + h, H_)
    if x1 <= x0 or y1 <= y0:
        return dst
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]
    a = s[..., 3:] * opacity
    dst[y0:y1, x0:x1] = dst[y0:y1, x0:x1] * (1 - a) + s[..., :3] * a
    return dst


def fill(dst, mask, color, opacity=1.0):
    a = np.clip(mask, 0, 1)[..., None] * opacity
    c = color if np.ndim(color) == 3 else np.asarray(color)[None, None]
    dst[:] = dst * (1 - a) + c * a
    return dst


def shadow(dst, mask, blur, strength, dx=0, dy=0, color=(0, 0, 0)):
    m = np.roll(np.roll(mask, dy, 0), dx, 1)
    m = cv2.GaussianBlur(m.astype(np.float32), (0, 0), blur)
    a = np.clip(m * strength, 0, 1)[..., None]
    dst[:] = dst * (1 - a) + np.asarray(color, np.float32) * a
    return dst


def printed(logo, sat=0.9, opacity=0.95):
    """Ink/print look (pro mockup rule): prints are never 100% opaque nor as saturated as on screen
    (CMYK, fabric). Slightly desaturate and let the surface show through."""
    out = logo.copy()
    g = out[..., :3].mean(-1, keepdims=True)
    out[..., :3] = g + (out[..., :3] - g) * sat
    out[..., 3] *= opacity
    return out


def contact_shadow(dst, sil, strength=0.6, blur=4, squash=8, dy=0):
    """Tight dark band where an object touches the surface. Pros call its absence the #1 sign of a fake composite."""
    ys, xs = np.where(sil > 0.5)
    if len(ys) == 0:
        return dst
    by = ys.max()
    row = sil[max(by - 3, 0):by + 1].max(0)
    band = np.zeros_like(sil)
    band[by - squash // 2 + dy:by + squash // 2 + dy] = row
    return shadow(dst, band, blur, strength)


def resize_rgba(img, w=None, h=None):
    ih, iw = img.shape[:2]
    if w is None:
        w = int(iw * h / ih)
    if h is None:
        h = int(ih * w / iw)
    return cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)


def persp(src, quad, out_w=W, out_h=H):
    """warp RGBA src so its corners go to quad (tl,tr,br,bl) in an out_w x out_h canvas (premultiplied)."""
    h, w = src.shape[:2]
    pre = src.copy()
    pre[..., :3] *= pre[..., 3:]
    M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w, 0], [w, h], [0, h]]), np.float32(quad))
    o = cv2.warpPerspective(pre, M, (out_w, out_h), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    a = o[..., 3:]
    o[..., :3] = o[..., :3] / np.maximum(a, 1e-4)
    return o


def cyl_wrap(logo, out_w, span_deg=110):
    """map flat logo onto a cylinder seen from the front, out width out_w (pixels of cylinder diameter covered)."""
    h, w = logo.shape[:2]
    half = np.radians(span_deg / 2)
    u = np.linspace(-1, 1, out_w, dtype=np.float32)  # -1..1 of visible logo span projected
    # visible horizontal coordinate x = sin(theta)/sin(half)
    theta = np.arcsin(np.clip(u * np.sin(half), -1, 1))
    sx = (theta / half * 0.5 + 0.5) * (w - 1)
    mapx = np.broadcast_to(sx[None, :], (h, out_w)).astype(np.float32)
    mapy = np.broadcast_to(np.arange(h, dtype=np.float32)[:, None], (h, out_w)).astype(np.float32)
    pre = logo.copy(); pre[..., :3] *= pre[..., 3:]
    o = cv2.remap(pre, mapx, mapy, cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    o[..., :3] /= np.maximum(o[..., 3:], 1e-4)
    return o


def vignette(img, strength=0.35):
    h, w = img.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h / 2) / (h / 2)) ** 2)
    img *= (1 - strength * np.clip(d - 0.5, 0, 1) ** 1.5)[..., None]
    return img


def grain(img, amt=0.012):
    img += (rng.standard_normal(img.shape[:2]).astype(np.float32) * amt)[..., None]
    return img


def ellipse_mask(h, w, cx, cy, rx, ry, aa=1.5):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
    return np.clip((1 - d) * min(rx, ry) / aa, 0, 1)


FONT_CANDIDATES = {
    True: ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf',
           '/System/Library/Fonts/Supplemental/Arial Bold.ttf', 'C:/Windows/Fonts/arialbd.ttf'],
    False: ['/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf',
            '/System/Library/Fonts/Supplemental/Arial.ttf', 'C:/Windows/Fonts/arial.ttf'],
}


def font(size, bold=False):
    import os
    from PIL import ImageFont
    for f in FONT_CANDIDATES[bold]:
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    try:
        return ImageFont.load_default(size)
    except TypeError:
        return ImageFont.load_default()


def label(img, text, x, y, size=34, color=(0.2, 0.25, 0.32)):
    from PIL import Image, ImageDraw, ImageFont
    pil = Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(pil)
    f = font(size, bold=True)
    d.text((x, y), text, font=f, fill=tuple(int(c * 255) for c in color))
    img[:] = np.asarray(pil).astype(np.float32) / 255
    return img



def wood_table(img, horizon, tone=('#8a5a36', '#5e3a20'), seed=3):
    """perspective wood table from y=horizon to bottom."""
    th, tw = 900, 2400
    r = np.random.default_rng(seed)
    def streak(gy, gx):
        return cv2.resize(r.random((gy, gx)).astype(np.float32), (tw, th), interpolation=cv2.INTER_CUBIC)
    warp = streak(th // 60, 8) * 40
    y = np.arange(th, dtype=np.float32)[:, None]
    lines = 0.5 + 0.5 * np.sin(y / 2.2 + warp)
    g = 0.35 * streak(th // 4, tw // 260) + 0.25 * streak(th // 2, tw // 80) + 0.2 * lines + 0.2 * streak(th // 30, 6)
    g = np.clip((g - g.mean()) * 1.6 + 0.5, 0, 1)
    c1, c2 = hexc(tone[0]), hexc(tone[1])
    tex = c2[None, None] * (1 - g[..., None]) + c1[None, None] * g[..., None]
    # planks
    for py in range(0, th, 180):
        tex[py:py + 3] *= 0.55
    tex = np.dstack([tex, np.ones((th, tw), np.float32)])
    h = img.shape[0]
    quad = [(-500, horizon), (W + 500, horizon), (W + 1400, h + 300), (-1400, h + 300)]
    t = persp(tex, quad)
    over(img, t, 0, 0)
    # light falloff and far softness
    yy = np.arange(h, dtype=np.float32)
    fall = np.clip((yy - horizon) / (h - horizon), 0, 1)
    img[horizon:] *= (0.78 + 0.22 * np.sin(fall[horizon:] * 1.6))[:, None, None]
    img[horizon:horizon + 4] *= 0.8
    return img


def wall_bg(img, top='#e9e4dc', bot='#cfc7bb', light=(0.3, 0.25)):
    h, w = img.shape[:2]
    img[:] = vgrad(h, w, hexc(top), hexc(bot))
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((x / w - light[0]) / 0.5) ** 2 + ((y / h - light[1]) / 0.6) ** 2)
    img *= (0.9 + 0.18 * np.exp(-d ** 2))[..., None]
    img *= (0.97 + 0.06 * noise(h, w, 300, 2, 11))[..., None]
    return img


def cyl_shade(nx, light=(-0.55, 0.0, 0.83), amb=0.38, dif=0.68):
    L = np.array(light, np.float32); L /= np.linalg.norm(L)
    nz = np.sqrt(np.clip(1 - nx ** 2, 0, 1))
    lam = np.clip(nx * L[0] + nz * L[2], 0, 1)
    return amb + dif * lam


def draw_cylinder(img, cx, base_y, r, hgt, base_rgb, logo=None, logo_w=0.78, logo_h=None, logo_dy=0.0,
                  gloss=0.55, taper=0.0, ry_k=0.2, matte=False, bottom_round=0.0, max_h_frac=0.55):
    """Generic cylinder (mug/cup/tumbler). taper: fraction narrower at bottom. returns masks."""
    Hh, Ww = img.shape[:2]
    top_y = base_y - hgt
    ry = r * ry_k
    y, x = np.mgrid[0:Hh, 0:Ww].astype(np.float32)
    t = np.clip((y - top_y) / hgt, 0, 1)
    rr = r * (1 - taper * t)
    nx = (x - cx) / rr
    body = ((np.abs(nx) <= 1) & (y >= top_y) & (y <= base_y + ry * np.sqrt(np.clip(1 - nx ** 2, 0, 1)))).astype(np.float32)
    body = cv2.GaussianBlur(body, (0, 0), 0.8)
    nxc = np.clip(nx, -1, 1)
    sh = cyl_shade(nxc)
    # occlusion toward bottom
    sh *= (1 - 0.18 * np.clip((y - (base_y - hgt * 0.25)) / (hgt * 0.25), 0, 1))
    surf = np.broadcast_to(base_rgb[None, None], (Hh, Ww, 3)).copy()
    if logo is not None:
        aspect = logo.shape[1] / logo.shape[0]
        # tall/square logos: cap the height so the print never runs past the rim or base
        lw = int(min(2 * r * logo_w, hgt * max_h_frac * aspect))
        logo = resize_rgba(logo, w=lw)
        wrapped = cyl_wrap(logo, lw, span_deg=115)
        lh = wrapped.shape[0]
        if logo_h:
            wrapped = cv2.resize(wrapped, (lw, int(logo_h)), interpolation=cv2.INTER_AREA); lh = int(logo_h)
        layer = np.zeros((Hh, Ww, 4), np.float32)
        ly = int(top_y + hgt * (0.5 + logo_dy) - lh / 2)
        lx = int(cx - lw / 2)
        layer[ly:ly + lh, lx:lx + lw] = wrapped
        a = layer[..., 3:]
        surf = surf * (1 - a) + layer[..., :3] * a
    col = surf * sh[..., None]
    if not matte:
        spec = gloss * np.exp(-((nxc + 0.42) / 0.075) ** 2) + 0.18 * gloss * np.exp(-((nxc - 0.8) / 0.07) ** 2)
        spec *= (0.85 + 0.15 * np.sin(t * 3.1))
        col = col + spec[..., None]
    else:
        col = col + (0.08 * np.exp(-((nxc + 0.4) / 0.25) ** 2))[..., None]
    # foot: darker curved band along the bottom edge
    foot = np.clip(1 - np.abs(y - (base_y + ry * np.sqrt(np.clip(1 - nxc ** 2, 0, 1)) - 6)) / 7, 0, 1)
    col = col * (1 - 0.35 * foot[..., None])
    a = body[..., None]
    img[:] = img * (1 - a) + col * a
    return top_y, ry


def rim(img, cx, top_y, r, ry, outer_rgb, inner_rgb, thick=12, liquid=None):
    Hh, Ww = img.shape[:2]
    outer = ellipse_mask(Hh, Ww, cx, top_y, r, ry)
    fill(img, outer, outer_rgb * 1.05)
    inner = ellipse_mask(Hh, Ww, cx, top_y + 1, r - thick, ry - thick * ry / r)
    # interior gradient: back wall lit, front dark
    y = np.arange(Hh, dtype=np.float32)[:, None, None]
    g = np.clip((y - (top_y - ry)) / (2 * ry), 0, 1)
    inside = inner_rgb[None, None] * (0.85 - 0.45 * g)
    inside = np.broadcast_to(inside, (Hh, Ww, 3))
    a = inner[..., None]
    img[:] = img * (1 - a) + inside * a
    if liquid is not None:
        lq = ellipse_mask(Hh, Ww, cx, top_y + ry * 0.28, (r - thick) * 0.94, (ry - thick * ry / r) * 0.8)
        fill(img, lq, liquid)
        hl = ellipse_mask(Hh, Ww, cx - r * 0.35, top_y + ry * 0.2, r * 0.18, ry * 0.12)
        fill(img, cv2.GaussianBlur(hl, (0, 0), 6), np.array([1, 0.95, 0.88]), 0.35)
    return img


def handle(img, cx, cy, ax, ay, thick, rgb, side=1):
    Hh, Ww = img.shape[:2]
    m = np.zeros((Hh, Ww), np.uint8)
    cv2.ellipse(m, (int(cx), int(cy)), (int(ax), int(ay)), 0, -90, 90, 255, int(thick), lineType=cv2.LINE_AA)
    mf = m.astype(np.float32) / 255
    round_ = cv2.GaussianBlur(mf, (0, 0), thick / 3)
    round_ = round_ / max(round_.max(), 1e-3)
    sh = 0.35 + 0.55 * round_
    col = rgb[None, None] * sh[..., None]
    # highlight on upper-left part of handle
    y, x = np.mgrid[0:Hh, 0:Ww].astype(np.float32)
    hlt = np.exp(-(((x - (cx + ax * 0.55)) / (ax * 0.5)) ** 2 + ((y - (cy - ay * 0.75)) / (ay * 0.3)) ** 2)) * round_ ** 3
    col = col + 0.35 * hlt[..., None]
    a = mf[..., None]
    img[:] = img * (1 - a) + col * a



class Buffers:
    def __init__(self, h, w):
        self.h, self.w = h, w
        self.z = np.full((h, w), np.inf, np.float32)
        self.uv = np.zeros((h, w, 2), np.float32)
        self.n = np.zeros((h, w, 3), np.float32)
        self.p = np.zeros((h, w, 3), np.float32)
        self.mat = np.zeros((h, w), np.int16)


def look_at(eye, target, up=(0, 1, 0)):
    eye, target, up = map(lambda v: np.asarray(v, np.float32), (eye, target, up))
    f = target - eye; f /= np.linalg.norm(f)
    r = np.cross(f, up); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return eye, np.stack([r, u, f])


def project(P, cam, focal, cx, cy):
    eye, R = cam
    q = (P - eye) @ R.T  # x right, y up, z forward
    sx = cx + focal * q[..., 0] / q[..., 2]
    sy = cy - focal * q[..., 1] / q[..., 2]
    return np.stack([sx, sy], -1), q[..., 2]


def grid_mesh(P, UV, N):
    """P,UV,N: (nu,nv,dim) grids -> triangle arrays."""
    nu, nv = P.shape[:2]
    i, j = np.meshgrid(np.arange(nu - 1), np.arange(nv - 1), indexing='ij')
    i, j = i.ravel(), j.ravel()
    a = (i, j); b = (i + 1, j); c = (i + 1, j + 1); d = (i, j + 1)
    T = np.concatenate([np.stack([P[a], P[b], P[c]], 1), np.stack([P[a], P[c], P[d]], 1)])
    TU = np.concatenate([np.stack([UV[a], UV[b], UV[c]], 1), np.stack([UV[a], UV[c], UV[d]], 1)])
    TN = np.concatenate([np.stack([N[a], N[b], N[c]], 1), np.stack([N[a], N[c], N[d]], 1)])
    return T, TU, TN


def raster(buf, T, TU, TN, cam, focal, cx, cy, mat_id):
    S, Z = project(T, cam, focal, cx, cy)  # (n,3,2), (n,3)
    h, w = buf.h, buf.w
    for k in range(T.shape[0]):
        s = S[k]
        x0 = max(int(np.floor(s[:, 0].min())), 0); x1 = min(int(np.ceil(s[:, 0].max())), w - 1)
        y0 = max(int(np.floor(s[:, 1].min())), 0); y1 = min(int(np.ceil(s[:, 1].max())), h - 1)
        if x1 < x0 or y1 < y0:
            continue
        ys, xs = np.mgrid[y0:y1 + 1, x0:x1 + 1].astype(np.float32)
        xs += 0.5; ys += 0.5
        (ax, ay), (bx, by), (cx_, cy_) = s
        den = (by - cy_) * (ax - cx_) + (cx_ - bx) * (ay - cy_)
        if abs(den) < 1e-9:
            continue
        l0 = ((by - cy_) * (xs - cx_) + (cx_ - bx) * (ys - cy_)) / den
        l1 = ((cy_ - ay) * (xs - cx_) + (ax - cx_) * (ys - cy_)) / den
        l2 = 1 - l0 - l1
        m = (l0 >= -1e-4) & (l1 >= -1e-4) & (l2 >= -1e-4)
        if not m.any():
            continue
        z = l0 * Z[k, 0] + l1 * Z[k, 1] + l2 * Z[k, 2]
        sub = buf.z[y0:y1 + 1, x0:x1 + 1]
        m &= z < sub
        if not m.any():
            continue
        sub[m] = z[m]
        L = np.stack([l0[m], l1[m], l2[m]], -1)
        buf.uv[y0:y1 + 1, x0:x1 + 1][m] = L @ TU[k]
        buf.n[y0:y1 + 1, x0:x1 + 1][m] = L @ TN[k]
        buf.p[y0:y1 + 1, x0:x1 + 1][m] = L @ T[k]
        buf.mat[y0:y1 + 1, x0:x1 + 1][m] = mat_id
