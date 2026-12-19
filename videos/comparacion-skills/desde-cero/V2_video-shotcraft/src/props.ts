// Hitos y relleno low poly por país. Todo deterministico (mulberry32 con semilla fija).
import { groundY, coastX, mulberry, SITES, terrainH } from './world';
import { ZONE_LEN } from './timeline';

export type Kind = 'box' | 'cyl' | 'cone' | 'pyr' | 'sph' | 'lamp';
export type Item = { k: Kind; x: number; y: number; z: number; sx: number; sy: number; sz: number; ry?: number; rx?: number; rz?: number; c: string };

const items: Item[] = [];
const gmin = (x: number, z: number, r: number) =>
  Math.min(groundY(x, z), groundY(x + r, z), groundY(x - r, z), groundY(x, z + r), groundY(x, z - r));

// Coloca una pieza apoyada en el suelo del sitio (base = suelo mínimo + offset)
const put = (k: Kind, x: number, z: number, sx: number, sy: number, sz: number, c: string, o: { ry?: number; rx?: number; rz?: number; lift?: number; base?: number } = {}) => {
  const base = (o.base ?? gmin(x, z, Math.max(sx, sz) * 0.5)) + (o.lift ?? 0);
  items.push({ k, x, y: base + sy / 2, z, sx, sy, sz, ry: o.ry, rx: o.rx, rz: o.rz, c });
  return base + sy;
};
const rawPut = (k: Kind, x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string, o: { ry?: number; rx?: number; rz?: number } = {}) => {
  items.push({ k, x, y, z, sx, sy, sz, ...o, c });
};
const site = (i: number) => ({ x: SITES[i][0], z: SITES[i][1], y: Math.max(1.5, terrainH(SITES[i][0], SITES[i][1])) });

const WIN = '#ffd27a';
const lampsOn = (x: number, y: number, z: number, w: number, h: number, d: number, rng: () => number, n: number) => {
  for (let i = 0; i < n; i++) {
    const side = rng() < 0.5 ? 1 : -1; // ventanas cálidas en las caras +/-X
    rawPut('lamp', x + side * (w / 2 + 0.05), y + 2 + rng() * (h - 3), z + (rng() - 0.5) * d * 0.8, 0.2, 1.3, 1.1, WIN);
  }
};

// ---------- MÓNACO ----------
const monaco = () => {
  const r = mulberry(101);
  const pal = ['#f3e2c6', '#f0d3a8', '#e8c4a0', '#fff1dc', '#e2b48a', '#f6e9d4'];
  const roofs = ['#d9663a', '#c9552f', '#e0773f'];
  // ciudad en el acantilado: bloques apretados a la derecha de la costa
  for (let i = 0; i < 520; i++) {
    const z = -r() * ZONE_LEN * 1.02;
    const cx = coastX(z);
    const x = cx + 15 + Math.pow(r(), 1.4) * 330;
    const hgt = 7 + r() * 20 + Math.max(0, 1 - (x - cx) / 330) * 6;
    const sx = 8 + r() * 10, sz = 8 + r() * 10;
    const top = put('box', x, z, sx, hgt, sz, pal[(r() * pal.length) | 0], { ry: (r() - 0.5) * 0.4 });
    if (r() < 0.55) put('pyr', x, z, sx * 1.15, 4 + r() * 3, sz * 1.15, roofs[(r() * 3) | 0], { base: top, ry: Math.PI / 4 });
    if (r() < 0.5) lampsOn(x, top - hgt, z, sx, hgt, sz, r, 2);
  }
  // Casino de Montecarlo
  const s = site(0);
  put('box', s.x, s.z, 46, 14, 30, '#f4e4c4', { base: s.y });
  put('box', s.x, s.z, 40, 8, 24, '#e9d1a2', { base: s.y + 14 });
  for (const dx of [-17, 17]) {
    put('cyl', s.x + dx, s.z + 11, 7, 30, 7, '#f4e4c4', { base: s.y });
    put('sph', s.x + dx, s.z + 11, 9, 9, 9, '#4aa89a', { base: s.y + 30 });
  }
  put('sph', s.x, s.z - 2, 18, 12, 18, '#4aa89a', { base: s.y + 22 });
  lampsOn(s.x, s.y, s.z, 46, 14, 30, r, 14);
  // Palacio de los Grimaldi
  const p = site(1);
  put('box', p.x, p.z, 52, 22, 28, '#f0d8b0', { base: p.y });
  for (const dx of [-24, 24]) put('cyl', p.x + dx, p.z, 10, 38, 10, '#eac99a', { base: p.y });
  for (const dx of [-24, 24]) put('cone', p.x + dx, p.z, 12, 12, 12, '#c9552f', { base: p.y + 38 });
  lampsOn(p.x, p.y, p.z, 52, 22, 28, r, 12);
  // torres altas
  for (let i = 0; i < 5; i++) {
    const z = -80 - i * 150 - r() * 40, x = coastX(z) + 70 + r() * 40;
    put('box', x, z, 14, 56 + r() * 30, 14, '#efe2cb');
    lampsOn(x, groundY(x, z), z, 14, 70, 14, r, 8);
  }
  // yates en el puerto (a la izquierda, sobre el mar)
  for (let i = 0; i < 70; i++) {
    const z = -40 - r() * 700, x = coastX(z) - 25 - r() * 200;
    const len = 9 + r() * 12, ry = (r() - 0.5) * 0.5 + Math.PI / 2;
    rawPut('box', x, 1.6, z, 4, 2.4, len, '#fbf6ee', { ry: ry - Math.PI / 2 });
    rawPut('box', x, 3.6, z, 3, 1.6, len * 0.4, '#ffffff', { ry: ry - Math.PI / 2 });
    rawPut('cyl', x, 7, z, 0.4, 8, 0.4, '#ece6da');
    if (r() < 0.4) rawPut('lamp', x, 4.2, z, 0.6, 0.6, 0.6, WIN);
  }
  // pinos y cipreses
  for (let i = 0; i < 260; i++) {
    const z = -r() * ZONE_LEN, x = coastX(z) + 60 + r() * 420;
    const hgt = 6 + r() * 8;
    put('cone', x, z, 5 + r() * 3, hgt, 5 + r() * 3, r() < 0.5 ? '#3f6b3d' : '#557a3a', { lift: 0.5 });
  }
};

// ---------- ITALIA ----------
const italia = () => {
  const r = mulberry(202);
  const z0 = -ZONE_LEN;
  // Coliseo
  const s = site(2);
  const N = 40, R = 40;
  for (let tier = 0; tier < 3; tier++) {
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2;
      const x = s.x + Math.cos(a) * R * (1 - tier * 0.02), z = s.z + Math.sin(a) * R * 0.82 * (1 - tier * 0.02);
      put('box', x, z, 5.2, 8.5, 2.2, tier === 1 ? '#e5c996' : '#dfbf8b', { base: s.y + tier * 8.5, ry: -a + Math.PI / 2 });
      // arcos oscuros
      rawPut('box', x + Math.cos(a) * 0.7, s.y + tier * 8.5 + 4, z + Math.sin(a) * 0.7 * 0.82, 2.2, 5.2, 2.0, '#4a3326', { ry: -a + Math.PI / 2 });
    }
  }
  // atico (sección más alta solo en un lado: ruina)
  for (let i = 0; i < 18; i++) {
    const a = -0.9 + (i / 18) * 2.2;
    put('box', s.x + Math.cos(a) * R * 0.96, s.z + Math.sin(a) * R * 0.79, 5.2, 6, 2.2, '#d7b886', { base: s.y + 25.5, ry: -a + Math.PI / 2 });
  }
  put('cyl', s.x, s.z, R * 1.6, 3, R * 1.3, '#9a7a52', { base: s.y - 0.5 });
  rawPut('lamp', s.x, s.y + 3, s.z, 3, 0.6, 3, '#ffb44a');
  // Torre de Pisa
  const q = site(3);
  for (let i = 0; i < 8; i++) {
    const lean = 0.11, y = q.y + i * 6.2;
    rawPut('cyl', q.x + Math.sin(lean) * i * 6.2, y + 3.1, q.z, 10.5 - i * 0.2, 6.2, 10.5 - i * 0.2, i % 2 ? '#f4efe6' : '#e9e1d2', { rz: -lean });
  }
  rawPut('cyl', q.x + Math.sin(0.11) * 50 + 0.2, q.y + 52, q.z, 7, 4, 7, '#d9cfb8', { rz: -0.11 });
  put('box', q.x + 28, q.z + 6, 34, 14, 14, '#efe6d3', { base: q.y });
  put('cone', q.x + 28, q.z + 6, 14, 10, 14, '#b24d34', { base: q.y + 14 });
  // pueblos de terracota
  const pal = ['#e7c9a0', '#e0b98a', '#f1dcc0', '#d9a876'];
  for (let i = 0; i < 380; i++) {
    const z = z0 - r() * ZONE_LEN, cxx = coastX(z);
    const cluster = Math.floor(r() * 7);
    const x = cxx + 60 + ((cluster * 137 + (r() - 0.5) * 70) % 380 + 380) % 380;
    const sx = 6 + r() * 6, sz = 6 + r() * 6, h = 5 + r() * 8;
    const top = put('box', x, z, sx, h, sz, pal[(r() * 4) | 0]);
    put('pyr', x, z, sx * 1.2, 3.5, sz * 1.2, '#b8482c', { base: top, ry: Math.PI / 4 });
    if (r() < 0.35) lampsOn(x, top - h, z, sx, h, sz, r, 1);
  }
  // cipreses
  for (let i = 0; i < 480; i++) {
    const z = z0 - r() * ZONE_LEN, x = coastX(z) + 40 + r() * 520;
    put('cone', x, z, 2.6, 14 + r() * 8, 2.6, '#2f5230', { lift: 0 });
  }
  // olivos
  for (let i = 0; i < 260; i++) {
    const z = z0 - r() * ZONE_LEN, x = coastX(z) + 50 + r() * 520;
    put('sph', x, z, 6, 5, 6, '#7d8f4a', { lift: 1.2 });
  }
};

// ---------- FRANCIA ----------
const francia = () => {
  const r = mulberry(303);
  const z0 = -ZONE_LEN * 2;
  // Torre Eiffel
  const e = site(4);
  const col = '#4a3a30', glow = '#ffb25a';
  const leg = (sx: number, sz: number) => {
    // 3 tramos que convergen
    const secs = [[0, 30, 16, 9], [30, 62, 9, 4.2], [62, 96, 4.2, 1.2]];
    for (const [y0, y1, w0, w1] of secs) {
      const h = y1 - y0, wm = (w0 + w1) / 2;
      const dxm = sx * (wm / 2), dzm = sz * (wm / 2);
      const lean = Math.atan2((w0 - w1) / 2, h);
      rawPut('box', e.x + dxm, e.y + y0 + h / 2, e.z + dzm, 1.6, h * 1.02, 1.6, col, { rz: -sx * lean, rx: sz * lean });
    }
  };
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => leg(a, b));
  rawPut('box', e.x, e.y + 30, e.z, 17, 2.2, 17, col);
  rawPut('box', e.x, e.y + 62, e.z, 10, 2, 10, col);
  rawPut('box', e.x, e.y + 31.5, e.z, 17.2, 0.6, 17.2, glow);
  rawPut('box', e.x, e.y + 63.2, e.z, 10.2, 0.5, 10.2, glow);
  rawPut('cone', e.x, e.y + 104, e.z, 2.4, 18, 2.4, col);
  rawPut('lamp', e.x, e.y + 114, e.z, 1.4, 1.4, 1.4, '#ff6a3a');
  for (let k = 0; k < 14; k++) rawPut('lamp', e.x + ((k % 2) * 2 - 1) * (2 + (k % 7) * 0.9), e.y + 8 + k * 6.3, e.z + (k % 3 - 1) * 1.8, 0.5, 0.5, 0.5, glow);
  // Arco del Triunfo
  const a = site(5);
  put('box', a.x - 9, a.z, 7, 26, 15, '#e6d6b6', { base: a.y });
  put('box', a.x + 9, a.z, 7, 26, 15, '#e6d6b6', { base: a.y });
  put('box', a.x, a.z, 26, 8, 16, '#e0cfae', { base: a.y + 19 });
  put('box', a.x, a.z, 28, 2.4, 17, '#d9c6a0', { base: a.y + 27 });
  // calles radiales: farolas
  for (let i = 0; i < 40; i++) { const an = (i / 40) * Math.PI * 2; rawPut('lamp', a.x + Math.cos(an) * 34, a.y + 1.2, a.z + Math.sin(an) * 34, 0.8, 0.8, 0.8, '#ffc66e'); }
  // París: manzanas haussmann
  const pal = ['#e8dcc6', '#d6c7aa', '#efe5d3', '#cfc0a4'];
  for (let i = 0; i < 420; i++) {
    const z = z0 - r() * ZONE_LEN * 0.55, x = -60 + r() * 520;
    if (Math.hypot(x - e.x, z - e.z) < 60) continue;
    const h = 8 + r() * 8, sx = 10 + r() * 8, sz = 10 + r() * 8;
    const top = put('box', x, z, sx, h, sz, pal[(r() * 4) | 0]);
    put('box', x, z, sx * 1.02, 3, sz * 1.02, '#8c93a6', { base: top });
    if (r() < 0.4) lampsOn(x, top - h, z, sx, h, sz, r, 2);
  }
  // Provenza: casas rurales + álamos
  for (let i = 0; i < 160; i++) {
    const z = z0 - ZONE_LEN * (0.45 + r() * 0.55), x = -100 + r() * 520;
    const top = put('box', x, z, 9, 6, 7, '#e3cfa4');
    put('pyr', x, z, 11, 4, 9, '#a84e30', { base: top, ry: Math.PI / 4 });
  }
  for (let i = 0; i < 420; i++) {
    const z = z0 - r() * ZONE_LEN, x = -150 + r() * 700;
    put('cone', x, z, 3, 12, 3, '#4f7f3a');
  }
};

// ---------- ESPAÑA ----------
const espana = () => {
  const r = mulberry(404);
  const z0 = -ZONE_LEN * 3;
  // Sagrada Familia
  const s = site(6);
  const sand = '#e0bf84', sand2 = '#caa56a';
  put('box', s.x, s.z, 56, 18, 26, sand, { base: s.y });
  const spires: [number, number, number, number][] = [[0, 0, 12, 78], [-12, 0, 8, 54], [12, 0, 8, 54], [-22, 4, 6, 46], [22, 4, 6, 46], [-22, -6, 6, 42], [22, -6, 6, 42], [0, -9, 7, 50]];
  for (const [dx, dz, w, h] of spires) {
    put('cyl', s.x + dx, s.z + dz, w, h, w, sand2, { base: s.y + 12 });
    put('cone', s.x + dx, s.z + dz, w * 1.05, h * 0.36, w * 1.05, '#d98a46', { base: s.y + 12 + h });
    rawPut('lamp', s.x + dx, s.y + 12 + h * 0.5, s.z + dz + w / 2 + 0.1, w * 0.3, h * 0.5, 0.3, WIN);
  }
  rawPut('lamp', s.x, s.y + 12 + 78 + 31, s.z, 1.2, 1.2, 1.2, '#ff8f3a');
  // Alhambra
  const h = site(7);
  put('box', h.x, h.z, 70, 12, 36, '#a54a31', { base: h.y });
  put('box', h.x, h.z, 58, 6, 28, '#b6573a', { base: h.y + 12 });
  for (const [dx, dz] of [[-34, -16], [34, -16], [-34, 16], [34, 16], [0, 0]]) {
    put('box', h.x + dx, h.z + dz, 11, 28, 11, '#b25234', { base: h.y });
    put('box', h.x + dx, h.z + dz, 13, 3, 13, '#8f3a2b', { base: h.y + 28 });
  }
  for (let i = 0; i < 10; i++) rawPut('lamp', h.x - 28 + i * 6.2, h.y + 8, h.z + 18.1, 1.2, 2.2, 0.3, WIN);
  // molinos de viento
  for (let i = 0; i < 12; i++) {
    const z = z0 - 80 - r() * ZONE_LEN * 0.8, x = 10 + r() * 260;
    const base = gmin(x, z, 4);
    rawPut('cone', x, base + 7, z, 9, 14, 9, '#f2e8d4');
    rawPut('cone', x, base + 15, z, 10, 4, 10, '#8a5a3a');
    const rot = r() * Math.PI;
    for (let b = 0; b < 4; b++) {
      const ang = rot + (b * Math.PI) / 2;
      rawPut('box', x + 0, base + 14 + Math.sin(ang) * 6, z + 4.6 + 0.0, 1.1, 12, 0.25, '#ece2cf', { rz: ang });
    }
  }
  // pueblos blancos con tejado rojo
  const pal = ['#f6ede0', '#efe0c8', '#f2d6b4'];
  for (let i = 0; i < 360; i++) {
    const z = z0 - r() * ZONE_LEN, cl = Math.floor(r() * 6);
    const x = -80 + ((cl * 173 + (r() - 0.5) * 80) % 420 + 420) % 420;
    const sx = 6 + r() * 6, sz = 6 + r() * 6, hh = 5 + r() * 7;
    const top = put('box', x, z, sx, hh, sz, pal[(r() * 3) | 0]);
    put('pyr', x, z, sx * 1.2, 3.5, sz * 1.2, '#c24a2a', { base: top, ry: Math.PI / 4 });
    if (r() < 0.35) lampsOn(x, top - hh, z, sx, hh, sz, r, 1);
  }
  // olivos
  for (let i = 0; i < 520; i++) {
    const z = z0 - r() * ZONE_LEN, x = -160 + r() * 640;
    put('sph', x, z, 5, 4.5, 5, '#6c7b3a', { lift: 1 });
  }
};

// ---------- PORTUGAL ----------
const portugal = () => {
  const r = mulberry(505);
  const z0 = -ZONE_LEN * 4;
  // Faro rojo y blanco
  const f = site(8);
  for (let i = 0; i < 6; i++) put('cyl', f.x, f.z, 9 - i * 0.6, 6, 9 - i * 0.6, i % 2 ? '#f6efe4' : '#d6492f', { base: f.y + i * 6 });
  put('cyl', f.x, f.z, 8, 4, 8, '#2b2b36', { base: f.y + 36 });
  put('cone', f.x, f.z, 9, 6, 9, '#d6492f', { base: f.y + 40 });
  rawPut('lamp', f.x, f.y + 38, f.z, 5, 3, 5, '#ffe08a');
  // Torre de Belém en isla
  const b = site(9);
  put('box', b.x, b.z, 22, 16, 18, '#ece0c8', { base: b.y });
  put('box', b.x, b.z, 14, 22, 12, '#e6d8bb', { base: b.y + 16 });
  put('box', b.x, b.z, 16, 3, 14, '#d8c7a4', { base: b.y + 38 });
  for (const [dx, dz] of [[-6, -5], [6, -5], [-6, 5], [6, 5]]) put('cone', b.x + dx, b.z + dz, 3.4, 8, 3.4, '#f3ead6', { base: b.y + 41 });
  for (const dx of [-8, 8]) rawPut('lamp', b.x + dx, b.y + 24, b.z + 6.2, 1.6, 4, 0.3, WIN);
  // Puente 25 de Abril
  const zb = -3720;
  const red = '#d1432c';
  for (const x of [-200, -40]) {
    rawPut('box', x, 40, zb, 6, 80, 6, red);
    rawPut('box', x, 70, zb, 8, 4, 12, red);
    rawPut('box', x, 36, zb, 8, 2.4, 14, red);
  }
  rawPut('box', -120, 26, zb, 330, 2.4, 14, '#c9c2b6');
  rawPut('box', -120, 27.4, zb, 330, 0.5, 15, '#ffcf70');
  for (const [xa, xb] of [[-200, -40]]) {
    for (let i = 0; i <= 26; i++) {
      const t = i / 26, x = xa - 60 + t * (xb - xa + 120);
      const cy = 80 - 4 * Math.sin(t * Math.PI) * -1 - 50 * Math.sin(t * Math.PI) * 0.9;
      rawPut('box', x, Math.max(30, 80 - 50 * Math.sin(t * Math.PI) * 0.85), zb + 2, 6, 0.5, 0.5, '#e7e1d6');
      if (i % 2 === 0) rawPut('lamp', x, 29, zb + 7.4, 0.5, 0.5, 0.5, '#ffd9a0');
    }
  }
  // Lisboa: casas blancas con tejas, tranvías amarillos
  const pal = ['#f7f1e6', '#f3e2c0', '#d7e6ea', '#f2d8c8'];
  for (let i = 0; i < 400; i++) {
    const z = z0 + 200 - r() * ZONE_LEN * 0.85, cx = coastX(z);
    const x = cx + 15 + Math.pow(r(), 1.3) * 300;
    const sx = 6 + r() * 7, sz = 6 + r() * 7, h = 5 + r() * 10;
    const top = put('box', x, z, sx, h, sz, pal[(r() * 4) | 0]);
    put('pyr', x, z, sx * 1.2, 3.2, sz * 1.2, '#c9552f', { base: top, ry: Math.PI / 4 });
    if (r() < 0.4) lampsOn(x, top - h, z, sx, h, sz, r, 2);
  }
  for (let i = 0; i < 14; i++) {
    const z = z0 - 120 - i * 38, x = coastX(z) + 40;
    put('box', x, z, 3.2, 3.2, 8, '#f2b822', { lift: 0.4 });
  }
  // veleros
  for (let i = 0; i < 26; i++) {
    const z = z0 - 100 - r() * ZONE_LEN * 0.95, x = coastX(z) - 40 - r() * 260;
    rawPut('box', x, 1.4, z, 3, 1.6, 9, '#2c3a56');
    rawPut('pyr', x, 7, z - 1, 4.4, 10, 0.5, '#fff6ea', { ry: Math.PI / 4 });
  }
  // pinos y acantilados
  for (let i = 0; i < 360; i++) {
    const z = z0 - r() * ZONE_LEN * 0.9, x = coastX(z) + 30 + r() * 480;
    put('sph', x, z, 6, 6.5, 6, '#4e7a3a', { lift: 1.5 });
  }
};

monaco(); italia(); francia(); espana(); portugal();
export const ITEMS = items;
export const BY_KIND = (k: Kind) => items.filter((i) => i.k === k);
