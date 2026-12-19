// Mundo determinista: terreno, costa por países y colocación de hitos. Sin Math.random.
import { ZONE_LEN } from './timeline';

export const mulberry = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const hash2 = (x: number, y: number) => {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const sm = (t: number) => t * t * (3 - 2 * t);
export const vnoise = (x: number, y: number) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = sm(x - xi), yf = sm(y - yi);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
};
export const fbm = (x: number, y: number) =>
  vnoise(x, y) * 0.55 + vnoise(x * 2.1 + 7.3, y * 2.1 + 1.7) * 0.28 + vnoise(x * 4.3 + 3.1, y * 4.3 + 9.2) * 0.17;

export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const smoothstep = (a: number, b: number, v: number) => sm(clamp01((v - a) / (b - a)));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Línea de costa: tierra donde x > coastX(z); mar a la izquierda (x menor).
const COAST: [number, number][] = [
  [200, 25], [0, 20], [-ZONE_LEN, -10], [-ZONE_LEN * 1.7, -260], [-ZONE_LEN * 2.5, -360],
  [-ZONE_LEN * 3.2, -300], [-ZONE_LEN * 3.8, -140], [-ZONE_LEN * 4.15, -40], [-ZONE_LEN * 4.55, 60], [-ZONE_LEN * 4.9, 900], [-6000, 1200],
];
export const coastX = (z: number) => {
  for (let i = 0; i < COAST.length - 1; i++) {
    const [z0, x0] = COAST[i], [z1, x1] = COAST[i + 1];
    if (z <= z0 && z >= z1) return lerp(x0, x1, smoothstep(0, 1, (z0 - z) / (z0 - z1)));
  }
  return z > 0 ? 25 : 1200;
};
// Mezcla de país (0..4) como flotante continuo para paletas
export const zoneU = (z: number) => Math.max(0, Math.min(4.99, -z / ZONE_LEN));
export const AMP = [78, 46, 20, 34, 24];
const ampAt = (z: number) => {
  const u = zoneU(z), i = Math.floor(u), f = smoothstep(0.7, 1, u - i);
  return lerp(AMP[i], AMP[Math.min(4, i + 1)], f);
};

const rawH = (x: number, z: number) => {
  const cx = coastX(z);
  const land = smoothstep(-30, 120, x - cx);
  const n = fbm(x * 0.0042, z * 0.0042);
  const ridge = Math.abs(fbm(x * 0.002 + 11, z * 0.002) - 0.5) * 2;
  const amp = ampAt(z);
  // Mónaco/Italia: acantilado que sube tierra adentro; resto: ondulado
  const inland = smoothstep(0, 520, x - cx);
  let h = land * (amp * (0.18 + n * 0.85) * (0.35 + inland * 0.9) + ridge * amp * 0.25 * inland);
  // Volcán/cono en Italia (Vesubio estilizado)
  const vx = 220, vz = -ZONE_LEN * 1.45;
  const dv = Math.hypot(x - vx, z - vz);
  h += Math.max(0, 1 - dv / 260) * 120 * smoothstep(0, 1, 1 - dv / 260);
  // Meseta lisa para las zonas urbanas junto a la ruta se deja al colocador de hitos
  const sea = (1 - land) * -9;
  return h + sea;
};
// Parcelas niveladas bajo los hitos [x, z, radio, altura fija | null]
export const SITES: [number, number, number, number | null][] = [
  [58, -300, 42, null], [52, -560, 36, null],
  [92, -1050, 58, null], [42, -1340, 34, null],
  [90, -2000, 44, null], [70, -2330, 28, null],
  [26, -2900, 58, null], [22, -3200, 52, null],
  [50, -3380, 16, null], [-110, -3560, 30, 1.6],
];
const siteBase: number[] = [];
export const terrainH = (x: number, z: number) => {
  let h = rawH(x, z);
  for (let i = 0; i < SITES.length; i++) {
    const [sx, sz, r, fixed] = SITES[i];
    const d = Math.hypot(x - sx, z - sz);
    if (d > r * 1.9) continue;
    if (siteBase[i] === undefined) siteBase[i] = fixed ?? Math.max(1.5, rawH(sx, sz));
    const w = 1 - smoothstep(r, r * 1.9, d);
    h = lerp(h, siteBase[i], w);
  }
  return h;
};
export const groundY = (x: number, z: number) => Math.max(0.2, terrainH(x, z));

// Ruta del avión
export const pathX = (z: number) => 34 * Math.sin(z * 0.0045) + 14 * Math.sin(z * 0.0113 + 1);
export const pathY = (z: number) => 84 + 8 * Math.sin(z * 0.0062 + 0.4);

type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mixc = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

const PAL = [
  { lo: hex('#d8b98a'), mid: hex('#b79a68'), hi: hex('#7d7a6a') }, // Mónaco: arena, roca caliza
  { lo: hex('#9aa04a'), mid: hex('#d29a43'), hi: hex('#a65a3b') }, // Italia: oliva, trigo, terracota
  { lo: hex('#6f9a4a'), mid: hex('#b9a74a'), hi: hex('#8a6ac0') }, // Francia: pradera, trigo, lavanda
  { lo: hex('#c9783d'), mid: hex('#b04b2d'), hi: hex('#8f3a2c') }, // España: ocre y rojo
  { lo: hex('#77a45a'), mid: hex('#dcb870'), hi: hex('#bf6a3c') }, // Portugal: verde, dunas, acantilado
];
export const groundColor = (x: number, z: number, h: number): RGB => {
  const u = zoneU(z), i = Math.floor(u), f = smoothstep(0.75, 1, u - i);
  const pa = PAL[i], pb = PAL[Math.min(4, i + 1)];
  const lo = mixc(pa.lo, pb.lo, f), mid = mixc(pa.mid, pb.mid, f), hi = mixc(pa.hi, pb.hi, f);
  const n = fbm(x * 0.012 + 40, z * 0.012);
  let c = mixc(lo, mid, smoothstep(0.35, 0.65, n));
  c = mixc(c, hi, smoothstep(20, 90, h) * 0.8 + (n > 0.72 ? 0.25 : 0));
  // franjas de cultivo (lavanda en Francia, olivares/viñas en general)
  const stripes = Math.sin((x + z * 0.35) * 0.09) > 0.55 ? 1 : 0;
  if (i === 2 || (i === 1 && f > 0)) c = mixc(c, i === 2 ? hex('#8d63c2') : hex('#b7b04a'), stripes * 0.5 * smoothstep(5, 14, h) * (1 - smoothstep(40, 70, h)));
  // arena junto al mar
  c = mixc(c, hex('#e8cf9a'), (1 - smoothstep(0.5, 6, h)) * 0.9);
  return c;
};
