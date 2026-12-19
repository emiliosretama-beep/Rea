import { clamp, fbm, lerp, sstep } from "./noise";

// Coordenadas del mundo: d = distancia recorrida (z = -d), u = desplazamiento lateral
// respecto a la trayectoria de la avioneta (x = pathX(d) + u).
export const SPEED = 50; // unidades por segundo
export const REGION = 400; // largo de cada pais en d
export const BLEND = 70;

export const pathX = (d: number) => 34 * Math.sin(d / 230) + 16 * Math.sin(d / 97 + 1);
export const pathDX = (d: number) => (pathX(d + 1) - pathX(d - 1)) / 2;
export const pathDDX = (d: number) => pathX(d + 2) - 2 * pathX(d) + pathX(d - 2);

export const COAST_M = (d: number) => 38 + 14 * (fbm(d * 0.012, 3.3) - 0.5);
export const COAST_P = (d: number) => -50 + 14 * (fbm(d * 0.012, 8.1) - 0.5);
export const RIVER_F = (d: number) => 50 * Math.sin(d / 120 + 0.5) - 10;
export const STRAIT = [1690, 1800] as const;

const region = (i: number, d: number) => {
  const lo = i === 0 ? 0 : sstep(i * REGION - BLEND, i * REGION + BLEND, d);
  const hi = i === 4 ? 0 : sstep((i + 1) * REGION - BLEND, (i + 1) * REGION + BLEND, d);
  return i === 0 ? 1 - hi : lo - hi;
};
export const weights = (d: number) => [0, 1, 2, 3, 4].map((i) => region(i, d));

const hMonaco = (u: number, d: number) => {
  const cu = COAST_M(d);
  if (u < cu) {
    const k = cu - u;
    const base = -4 + 0.0016 * k * k + Math.max(0, k - 130) * 0.25;
    const ridge = (fbm(u * 0.02 + 10, d * 0.02) - 0.5) * 22 * clamp(k / 110, 0, 1);
    return base + ridge;
  }
  return Math.max(-16, -4 - (u - cu) * 0.11);
};

const hItalia = (u: number, d: number) => {
  const b = 12 + 70 * (fbm(u * 0.009, d * 0.009, 4) - 0.45);
  const soft = Math.max(b, 2.5 + 0.2 * b);
  return soft + 1.2 * Math.sin(u * 0.2 + d * 0.13);
};

const hFrancia = (u: number, d: number) => {
  let h = 5 + 9 * (fbm(u * 0.01, d * 0.01, 3) - 0.4);
  const dist = Math.abs(u - RIVER_F(d));
  const w = sstep(10, 22, dist);
  h = -3 * (1 - w) + h * w;
  return h;
};

const hEspana = (u: number, d: number) => {
  const b = 16 + 52 * (fbm(u * 0.0095, d * 0.0095 + 40, 4) - 0.36);
  const t = Math.max(b, 4);
  const q = Math.floor(t / 9);
  const f = t / 9 - q;
  return (q + sstep(0.55, 1, f)) * 9 * 0.65 + t * 0.35;
};

const hPortugal = (u: number, d: number) => {
  const cc = COAST_P(d);
  let h: number;
  if (u < cc) h = Math.max(-16, -4 + (u - cc) * 0.12);
  else {
    const k = u - cc;
    h = -4 + 0.26 * k - 0.0006 * k * k;
    h = Math.min(h, 12 + 4 * k * 0.02);
    h += (fbm(u * 0.015, d * 0.015, 4) - 0.35) * 40 * clamp(k / 90, 0, 1);
  }
  // estrecho (estuario) para el puente
  const sc = sstep(STRAIT[0], STRAIT[0] + 25, d) - sstep(STRAIT[1] - 25, STRAIT[1], d);
  if (sc > 0) h = lerp(h, Math.min(h, -6), sc);
  // el recorrido termina en el oceano
  h = lerp(h, -8, sstep(1930, 2010, d));
  return h;
};

export const heightUD = (u: number, d: number) => {
  const w = weights(d);
  let h = 0;
  if (w[0] > 0.001) h += w[0] * hMonaco(u, d);
  if (w[1] > 0.001) h += w[1] * hItalia(u, d);
  if (w[2] > 0.001) h += w[2] * hFrancia(u, d);
  if (w[3] > 0.001) h += w[3] * hEspana(u, d);
  if (w[4] > 0.001) h += w[4] * hPortugal(u, d);
  return h;
};

export const heightXZ = (x: number, z: number) => {
  const d = -z;
  return heightUD(x - pathX(d), d);
};

// Altura de vuelo: maximo del terreno en una ventana, suavizado.
const STEP = 5;
const FLY: number[] = (() => {
  const n = 2300 / STEP;
  const raw: number[] = [];
  for (let i = 0; i < n; i++) {
    const d = i * STEP - 60;
    let m = 0;
    for (let k = -14; k <= 14; k++) {
      for (const uu of [-14, 0, 14]) m = Math.max(m, heightUD(uu, d + k * 5));
    }
    raw.push(m);
  }
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    let s = 0;
    let c = 0;
    for (let k = -24; k <= 24; k++) {
      const j = clamp(i + k, 0, n - 1);
      const wgt = 1 - Math.abs(k) / 26;
      s += raw[j] * wgt;
      c += wgt;
    }
    out.push(s / c);
  }
  return out;
})();
export const flightY = (d: number) => {
  const f = (d + 60) / STEP;
  const i = clamp(Math.floor(f), 0, FLY.length - 2);
  const t = clamp(f - i, 0, 1);
  const h = lerp(FLY[i], FLY[i + 1], t);
  return Math.max(55, h + 44);
};

// ---------- colores (sRGB hex -> rgb 0..1) ----------
export type RGB = [number, number, number];
export const hex = (s: string): RGB => [
  parseInt(s.slice(1, 3), 16) / 255,
  parseInt(s.slice(3, 5), 16) / 255,
  parseInt(s.slice(5, 7), 16) / 255,
];
const mix = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const C = {
  seaFloor: hex("#2f93a0"),
  sand: hex("#e3cd9c"),
  rock: hex("#a39482"),
  rockDark: hex("#7a6b60"),
  scrub: hex("#6e8b4a"),
  grass: hex("#86a846"),
  gold: hex("#cdb552"),
  olive: hex("#8d9347"),
  rape: hex("#e6cd3f"),
  lav: hex("#a98ad8"),
  lav2: hex("#8a6cc4"),
  wheat: hex("#d9b66d"),
  green2: hex("#6d9a45"),
  ochre: hex("#cc9250"),
  clay: hex("#b85c3a"),
  dry: hex("#dbb86e"),
  grove: hex("#7d8a46"),
  ptGreen: hex("#6f9f50"),
  ptCliff: hex("#c68c5a"),
  bank: hex("#a8b365"),
};

const colMonaco = (u: number, d: number, h: number, slope: number): RGB => {
  let c = mix(C.scrub, C.rock, sstep(25, 90, h) * 0.8);
  c = mix(c, C.grass, 0.35 * fbm(u * 0.05, d * 0.05));
  c = mix(c, C.rockDark, sstep(0.6, 1.4, slope) * 0.8);
  return c;
};
const colItalia = (u: number, d: number, h: number, slope: number): RGB => {
  const n = fbm(u * 0.03 + 5, d * 0.03);
  let c = mix(C.grass, C.gold, sstep(0.35, 0.65, n));
  c = mix(c, C.olive, sstep(0.55, 0.8, fbm(u * 0.06, d * 0.06 + 9)) * 0.7);
  // vinedos: franjas
  const stripe = Math.sin((u + d * 0.4) * 0.9) > 0.3 ? 0.88 : 1;
  c = [c[0] * stripe, c[1] * stripe, c[2] * stripe];
  c = mix(c, C.rock, sstep(0.7, 1.5, slope) * 0.7);
  return c;
};
const colFrancia = (u: number, d: number, h: number, slope: number): RGB => {
  const ci = Math.floor((u + 400) / 46);
  const cj = Math.floor(d / 46);
  const r = fbm(ci * 0.77, cj * 0.91 + 11) * 1.0 + ((ci * 7 + cj * 13) % 5) * 0.04;
  let c: RGB;
  if (r < 0.33) c = C.green2;
  else if (r < 0.46) c = C.rape;
  else if (r < 0.58) c = C.wheat;
  else if (r < 0.74) {
    // lavanda: surcos
    c = Math.sin(d * 0.95 + ci) > 0 ? C.lav : C.lav2;
  } else c = C.grass;
  const dist = Math.abs(u - RIVER_F(d));
  if (dist < 26) c = mix(C.bank, c, sstep(12, 26, dist));
  if (h < 0.3) c = C.seaFloor;
  return c;
};
const colEspana = (u: number, d: number, h: number, slope: number): RGB => {
  const n = fbm(u * 0.03, d * 0.03 + 20);
  let c = mix(C.ochre, C.dry, sstep(0.3, 0.7, n));
  c = mix(c, C.clay, sstep(0.45, 0.75, fbm(u * 0.012 + 3, d * 0.012)) * 0.75 + sstep(0.8, 1.6, slope) * 0.5);
  const grove = sstep(0.6, 0.72, fbm(u * 0.02 + 50, d * 0.02)) * (Math.sin(u * 0.7 + d * 0.3) > 0 ? 1 : 0.55);
  c = mix(c, C.grove, grove * 0.85);
  return c;
};
const colPortugal = (u: number, d: number, h: number, slope: number): RGB => {
  let c = mix(C.ptGreen, C.gold, 0.4 * fbm(u * 0.04, d * 0.04));
  c = mix(c, C.ptCliff, sstep(0.5, 1.2, slope));
  c = mix(c, C.sand, 1 - sstep(0.5, 3.5, h));
  return c;
};

export const colorUD = (u: number, d: number, h: number): RGB => {
  const e = 4;
  const gx = heightUD(u + e, d) - heightUD(u - e, d);
  const gz = heightUD(u, d + e) - heightUD(u, d - e);
  const slope = Math.hypot(gx, gz) / (2 * e);
  const w = weights(d);
  let r = 0, g = 0, b = 0;
  const add = (wt: number, c: RGB) => {
    r += wt * c[0]; g += wt * c[1]; b += wt * c[2];
  };
  if (w[0] > 0.001) add(w[0], colMonaco(u, d, h, slope));
  if (w[1] > 0.001) add(w[1], colItalia(u, d, h, slope));
  if (w[2] > 0.001) add(w[2], colFrancia(u, d, h, slope));
  if (w[3] > 0.001) add(w[3], colEspana(u, d, h, slope));
  if (w[4] > 0.001) add(w[4], colPortugal(u, d, h, slope));
  let c: RGB = [r, g, b];
  // fondo marino y playas
  c = mix(c, C.sand, (1 - sstep(0, 2.5, h)) * sstep(-1, 0.2, h));
  c = mix(c, C.seaFloor, 1 - sstep(-3, 0, h));
  return c;
};
