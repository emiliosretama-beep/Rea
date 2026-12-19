import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// ---------- deterministic randomness / noise (no Math.random: renders must be reproducible)
export const mulberry32 = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash2 = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
const sm = (t: number) => t * t * (3 - 2 * t);
export const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return sm(t); };
const vn = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * sm(xf) + (c - a) * sm(yf) + (a - b - c + d) * sm(xf) * sm(yf); };
export const fbm = (x: number, y: number) => 0.55 * vn(x, y) + 0.28 * vn(x * 2.1, y * 2.1) + 0.17 * vn(x * 4.3, y * 4.3);

// ---------- zones along +x (the plane flies +x, sun ahead at the western horizon)
export const ZONE = {monaco: 175, italia: 520, francia: 920, espana: 1320, portugal: 1640};
export const LZ = -24;                       // landmark z (left of the flight line)
export const BRIDGE = {x0: 1580, x1: 1700, y: 15};
const coastMed = (x: number) => 4 + 16 * Math.sin(x * 0.012);
export const coastZ = (x: number) => coastMed(x) + (400 - coastMed(x)) * smooth(640, 820, x);
const oceanEdge = (z: number) => 1790 + 18 * Math.sin(z * 0.045) + 10 * Math.sin(z * 0.13);
const chan = (x: number, z: number) => Math.abs(x - 1640 + 4 * Math.sin(z * 0.08)) - 60;   // >0 outside channel
const edgeDist = (x: number, z: number) => Math.min(coastZ(x) - z, oceanEdge(z) - x, chan(x, z));
const FLAT: {x: number; z: number; r: number; h: number}[] = [
  {x: ZONE.italia, z: LZ, r: 46, h: 7}, {x: ZONE.francia, z: LZ, r: 50, h: 3}, {x: ZONE.espana, z: LZ, r: 50, h: 8}, {x: 1572, z: -24, r: 22, h: 1.6}];
export const zoneW = (x: number) => {
  const a = smooth(270, 390, x), b = smooth(660, 780, x), c = smooth(1060, 1180, x), d = smooth(1440, 1560, x);
  return {mon: 1 - a, ita: a * (1 - b), fra: b * (1 - c), esp: c * (1 - d), por: d};
};
export const H = (x: number, z: number) => {
  const e = edgeDist(x, z);
  if (e < -1) return -3;
  const w = zoneW(x), n = fbm(x * 0.02, z * 0.02), n2 = fbm(x * 0.05 + 9, z * 0.05 + 4);
  const relief = w.mon * (Math.min(e * 1.05, 70) + n * 10) + w.ita * (6 + n * 16 + Math.min(e, 90) * 0.12)
    + w.fra * (4 + n2 * 5) + w.esp * (8 + smooth(0.46, 0.56, n) * 30 * Math.min(1, e / 40) + n2 * 5)
    + w.por * (7 + n * 18 * Math.min(1, e / 30));
  let h = relief * smooth(0, 7, e) - 0.0;
  for (const f of FLAT) { const k = smooth(f.r, f.r * 0.55, Math.hypot(x - f.x, z - f.z)); h = h * (1 - k) + f.h * k; }
  return h;
};

// ---------- geometry builder (flat-shaded low poly, vertex colours, merged)
export class Builder {
  parts: THREE.BufferGeometry[] = [];
  private _m = new THREE.Matrix4(); private _q = new THREE.Quaternion(); private _e = new THREE.Euler();
  add(g: THREE.BufferGeometry, color: string | number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    let geo = g.index ? g.toNonIndexed() : g.clone();
    geo.deleteAttribute('uv');
    this._e.set(rx, ry, rz, 'YZX'); this._q.setFromEuler(this._e);
    this._m.compose(new THREE.Vector3(x, y, z), this._q, new THREE.Vector3(sx, sy, sz));
    geo.applyMatrix4(this._m); geo.computeVertexNormals();
    const c = new THREE.Color(color), n = geo.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    this.parts.push(geo); return this;
  }
  box(w: number, h: number, d: number, color: string, x: number, y: number, z: number, ry = 0, rz = 0) { return this.add(new THREE.BoxGeometry(w, h, d), color, x, y + h / 2, z, 0, ry, rz); }
  cyl(rt: number, rb: number, h: number, seg: number, color: string, x: number, y: number, z: number, ry = 0) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, x, y + h / 2, z, 0, ry, 0); }
  cone(r: number, h: number, seg: number, color: string, x: number, y: number, z: number) { return this.add(new THREE.ConeGeometry(r, h, seg), color, x, y + h / 2, z); }
  ico(r: number, color: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.IcosahedronGeometry(r, 0), color, x, y, z, 0, 0, 0, sx, sy, sz); }
  beam(a: [number, number, number], b: [number, number, number], r0: number, r1: number, color: string) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), len = d.length();
    const g = new THREE.CylinderGeometry(r1, r0, len, 4).toNonIndexed(); g.deleteAttribute('uv');
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(va.clone().add(vb).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))); g.computeVertexNormals();
    const c = new THREE.Color(color), n = g.attributes.position.count, arr = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); this.parts.push(g); return this;
  }
  build() { return mergeGeometries(this.parts, false)!; }
}

// ---------- terrain
const tint = (hex: string, k: number) => { const c = new THREE.Color(hex); c.multiplyScalar(k); return c; };
const patchwork = ['#D9B84A', '#8DB255', '#B58AC9', '#6FA04A', '#E8D36A', '#A9C25E'];
const colourAt = (x: number, z: number, y: number) => {
  const w = zoneW(x), j = 0.9 + hash2(Math.floor(x * 0.37), Math.floor(z * 0.41)) * 0.2;
  if (y < 1.1) return tint('#E9C48B', j);
  if (y < 1.8 && Math.abs(edgeDist(x, z)) < 9) return tint('#E9C48B', j);
  let base: THREE.Color;
  if (w.fra > 0.5) base = new THREE.Color(patchwork[Math.floor(hash2(Math.floor(x / 26), Math.floor(z / 26)) * 6) % 6]);
  else if (w.esp > 0.5) base = new THREE.Color(['#D2A05A', '#C0793F', '#E3B873', '#BD7A44'][Math.floor(hash2(Math.floor(x / 30), Math.floor(z / 30)) * 4) % 4]);
  else if (w.por > 0.5) base = new THREE.Color(y > 22 ? '#A0B46A' : ['#6FA65A', '#8DB76A', '#7DAF5E'][Math.floor(hash2(Math.floor(x / 24), Math.floor(z / 24)) * 3) % 3]);
  else if (w.ita > 0.5) base = new THREE.Color(['#9BB04F', '#7FA043', '#C2B25A', '#6F8F3D'][Math.floor(hash2(Math.floor(x / 28), Math.floor(z / 28)) * 4) % 4]);
  else base = new THREE.Color(y > 48 ? '#A39A8F' : y > 30 ? '#8E9A5A' : '#5E8C4A');
  return base.multiplyScalar(j);
};
export function buildTerrain() {
  const X0 = -260, X1 = 2000, Z0 = -300, Z1 = 380, S = 8, nx = Math.round((X1 - X0) / S), nz = Math.round((Z1 - Z0) / S);
  const g = new THREE.PlaneGeometry(X1 - X0, Z1 - Z0, nx, nz); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (X0 + X1) / 2 + (hash2(i, 1) - 0.5) * S * 0.7, z = p.getZ(i) + (Z0 + Z1) / 2 + (hash2(i, 7) - 0.5) * S * 0.7;
    p.setXYZ(i, x, H(x, z), z);
  }
  const ng = g.toNonIndexed(); ng.deleteAttribute('uv'); ng.computeVertexNormals();
  const pos = ng.attributes.position as THREE.BufferAttribute, col = new Float32Array(pos.count * 3);
  for (let t = 0; t < pos.count; t += 3) {
    const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, cz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3, cy = (pos.getY(t) + pos.getY(t + 1) + pos.getY(t + 2)) / 3;
    const c = colourAt(cx, cz, cy); for (let k = 0; k < 3; k++) { col[(t + k) * 3] = c.r; col[(t + k) * 3 + 1] = c.g; col[(t + k) * 3 + 2] = c.b; }
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); return ng;
}
export function buildWater() {
  const g = new THREE.PlaneGeometry(2600, 1000, 130, 50); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + 870 + (hash2(i, 3) - 0.5) * 12, 0.25 + (hash2(i, 5) - 0.5) * 0.35, p.getZ(i) + 40 + (hash2(i, 9) - 0.5) * 12);
  const ng = g.toNonIndexed(); ng.deleteAttribute('uv'); ng.computeVertexNormals();
  const pos = ng.attributes.position as THREE.BufferAttribute, col = new Float32Array(pos.count * 3), deep = new THREE.Color('#1F5C8C'), shallow = new THREE.Color('#2F8AA6'), gold = new THREE.Color('#FFB964');
  for (let t = 0; t < pos.count; t += 3) {
    const cx = (pos.getX(t) + pos.getX(t + 1) + pos.getX(t + 2)) / 3, cz = (pos.getZ(t) + pos.getZ(t + 1) + pos.getZ(t + 2)) / 3;
    const near = Math.max(0, 1 - Math.max(0, edgeDist(cx, cz)) * -1);   // unused placeholder
    const sunPath = Math.exp(-Math.pow((cz - 2) / 70, 2)), sparkle = hash2(Math.floor(cx / 6), Math.floor(cz / 6));
    const c = deep.clone().lerp(shallow, Math.exp(-Math.abs(edgeDist(cx, cz)) / 30) * 0.8).lerp(gold, sunPath * (0.35 + sparkle * 0.45));
    for (let k = 0; k < 3; k++) { col[(t + k) * 3] = c.r; col[(t + k) * 3 + 1] = c.g; col[(t + k) * 3 + 2] = c.b; }
    void near;
  }
  ng.setAttribute('color', new THREE.BufferAttribute(col, 3)); return ng;
}

// ---------- scatter (trees, clouds) + landmarks
export function buildScenery() {
  const b = new Builder(), r = mulberry32(42);
  // trees
  for (let i = 0; i < 1700; i++) {
    const x = -150 + r() * 2000, z = -220 + r() * 300, y = H(x, z), w = zoneW(x);
    if (y < 2 || y > 60 || edgeDist(x, z) < 6) continue;
    if (w.fra > 0.5 && r() < 0.65) continue;
    if (Math.hypot(x - ZONE.italia, z - LZ) < 38 || Math.hypot(x - ZONE.francia, z - LZ) < 40 || Math.hypot(x - ZONE.espana, z - LZ) < 40) continue;
    const s = 0.8 + r() * 0.9, dry = w.esp > 0.5;
    if (dry) { b.cyl(0.25, 0.3, 1.6 * s, 5, '#7A5A3A', x, y, z); b.ico(1.6 * s, r() < 0.5 ? '#8A9A4A' : '#9DA85A', x, y + 2.2 * s, z, 1, 0.8, 1); }
    else { b.cyl(0.25, 0.3, 1.5 * s, 5, '#6B4A33', x, y, z); b.cone(1.5 * s, 4.2 * s, 6, w.ita > 0.5 && r() < 0.4 ? '#2F5E3A' : '#4B8A45', x, y + 1.2 * s, z); }
  }
  const roof = ['#D9663A', '#C9552E', '#E07A47'], wall = ['#F2E4C9', '#F6D9B0', '#EBCBA0', '#F3C7A5'];
  const house = (x: number, z: number, y: number, s = 1, pastel = false) => { const w = 3 + r() * 2.5, d = 3 + r() * 2.5, h = (2.2 + r() * 2) * s;
    b.box(w, h, d, pastel ? ['#F5D0A9', '#F2B5A0', '#F7E3B5', '#E9C9A6'][Math.floor(r() * 4)] : wall[Math.floor(r() * 4)], x, y, z); b.cone(Math.max(w, d) * 0.78, 1.7, 4, roof[Math.floor(r() * 3)], x, y + h, z); };

  // ===== MONACO: terraced town, harbour with yachts, casino, palace
  { const cx = ZONE.monaco;
    for (let i = 0; i < 150; i++) { const x = cx - 85 + r() * 190, z = -48 + r() * 50, y = H(x, z); if (y < 1.2 || edgeDist(x, z) < 3) continue;
      const w = 2.6 + r() * 3, h = 3.5 + r() * 6.5, pastel = ['#F5D0A9', '#F2B5A0', '#F7E3B5', '#E9C9A6', '#F3A98F'][Math.floor(r() * 5)];
      b.box(w, h, w * (0.8 + r() * 0.5), pastel, x, y, z); b.box(w * 1.05, 0.5, w * 1.1, '#C25B3A', x, y + h, z); }
    b.box(20, 7, 11, '#EBD6A6', cx + 2, H(cx + 2, -6), -6); b.cyl(2.4, 2.4, 3, 8, '#EBD6A6', cx - 6, H(cx + 2, -6) + 7, -6); b.cone(2.7, 3.4, 8, '#3F9E8B', cx - 6, H(cx + 2, -6) + 10, -6);
    b.cyl(2.4, 2.4, 3, 8, '#EBD6A6', cx + 10, H(cx + 2, -6) + 7, -6); b.cone(2.7, 3.4, 8, '#3F9E8B', cx + 10, H(cx + 2, -6) + 10, -6);
    // palace on the rock
    const px = cx + 62, py = Math.max(H(px, 4), 6); b.cone(15, 14, 7, '#B7A58A', px, 0, 8); b.box(14, 6, 8, '#F2E2C4', px, 12, 8); b.cyl(1.6, 1.8, 9, 6, '#F2E2C4', px - 6, 12, 8); b.cone(2, 3, 6, '#C25B3A', px - 6, 21, 8); b.cyl(1.6, 1.8, 7, 6, '#F2E2C4', px + 6, 12, 8); b.cone(2, 3, 6, '#C25B3A', px + 6, 19, 8); void py;
    // yachts
    for (let i = 0; i < 18; i++) { const x = cx - 70 + (i % 6) * 24 - 0 + r() * 6, z = coastZ(x) + 9 + Math.floor(i / 6) * 11 + r() * 4; if (edgeDist(x, z) > -3) continue;
      b.add(new THREE.BoxGeometry(9, 1.5, 2.8), '#F5F3EE', x, 0.9, z); b.add(new THREE.ConeGeometry(1.5, 3, 4), '#F5F3EE', x + 5.8, 0.9, z, 0, 0, -Math.PI / 2);
      b.box(4, 1.4, 2.2, '#E7EAF0', x - 0.8, 1.6, z); b.box(2.4, 0.9, 1.8, '#26337F', x - 0.8, 3, z); b.cyl(0.08, 0.08, 4, 4, '#F5F3EE', x - 2, 3.8, z); }
  }
  // ===== ITALIA: Colosseum + villas + cypresses
  { const cx = ZONE.italia, cz = LZ, y0 = 7, R = 15;
    for (let tier = 0; tier < 3; tier++) for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; if (a > 3.9 && a < 4.5 && tier > 0) continue;
      const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R * 0.82, y = y0 + tier * 4.2;
      b.add(new THREE.BoxGeometry(3.4, 4.2, 1.9), tier === 2 ? '#D3AE7A' : '#DEC08E', x, y + 2.1, z, 0, -a, 0);
      b.add(new THREE.BoxGeometry(1.5, 2.6, 2.1), '#5E4631', x, y + 1.9, z, 0, -a, 0); }
    b.cyl(11, 11, 0.9, 20, '#C9AA74', cx, y0, cz); b.cyl(8, 8, 0.35, 20, '#B88F5A', cx, y0 + 0.9, cz);
    for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = 30 + r() * 24; house(cx + Math.cos(a) * d, cz + Math.sin(a) * d * 0.9, Math.max(H(cx + Math.cos(a) * d, cz + Math.sin(a) * d * 0.9), 2), 1); }
    for (let i = 0; i < 26; i++) { const x = cx - 120 + r() * 240, z = -60 + r() * 120, y = H(x, z); if (y < 2 || Math.hypot(x - cx, z - cz) < 30) continue; b.cone(1.1, 7, 5, '#23472E', x, y, z); }
  }
  // ===== FRANCIA: Eiffel Tower + Paris blocks
  { const cx = ZONE.francia, cz = LZ, y0 = 3, iron = '#7A5F4A';
    const L: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
    for (const [sx, sz] of L) { b.beam([cx + sx * 7.5, y0, cz + sz * 7.5], [cx + sx * 2.2, y0 + 17, cz + sz * 2.2], 1.25, 0.8, iron); b.beam([cx + sx * 2.2, y0 + 17, cz + sz * 2.2], [cx + sx * 0.8, y0 + 31, cz + sz * 0.8], 0.8, 0.5, iron); }
    for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]) b.beam([cx + sx * 5.3 + sz * 5.3, y0 + 6.5, cz + sz * 5.3 + sx * 5.3], [cx + sx * 5.3 - sz * 5.3, y0 + 6.5, cz + sz * 5.3 - sx * 5.3], 0.35, 0.35, '#8E7058');
    b.box(11, 1, 11, iron, cx, y0 + 16.5, cz); b.box(5.2, 0.9, 5.2, iron, cx, y0 + 30.5, cz); b.cyl(0.9, 1.5, 4, 4, iron, cx, y0 + 31.4, cz); b.cone(0.55, 7, 4, '#9A7C60', cx, y0 + 35.4, cz);
    for (let i = 0; i < 150; i++) { const x = cx - 90 + r() * 190, z = -70 + r() * 125; if (Math.hypot(x - cx, z - cz) < 22 || Math.abs(z) < 7) continue; const y = H(x, z), h = 4 + r() * 6;
      b.box(5 + r() * 4, h, 5 + r() * 4, '#EADCC0', x, y, z); b.box(5.4, 1.1, 5.4, '#566077', x, y + h, z); }
    b.box(190, 0.3, 11, '#3E7FB5', cx + 5, 0.5, -32 + 0 * 1);   // Seine ribbon
  }
  // ===== ESPAÑA: Sagrada Familia + cranes + Barcelona grid
  { const cx = ZONE.espana, cz = LZ, y0 = 8, sand = '#DDB77F', hs = [30, 24, 33, 27, 22, 29, 25, 20];
    b.box(30, 11, 12, sand, cx, y0, cz); b.box(10, 17, 10, '#D2AA72', cx + 8, y0, cz);
    for (let i = 0; i < 8; i++) { const x = cx - 16 + i * 4.6, h = hs[i], z = cz + (i % 2 ? 3.4 : -3.4);
      b.cyl(1.35, 1.7, h, 6, sand, x, y0, z); b.cyl(1.7, 1.35, 2, 6, '#E5C48F', x, y0 + h, z); b.cone(1.8, 6, 6, '#E8662F', x, y0 + h + 2, z); b.cone(0.35, 2.2, 4, '#F5E9C8', x, y0 + h + 8, z); }
    b.cyl(2.4, 3, 36, 8, '#E3BD86', cx + 8, y0 + 17, cz); b.cone(3.2, 9, 8, '#3F9E8B', cx + 8, y0 + 53, cz); b.cone(0.5, 3, 4, '#F5E9C8', cx + 8, y0 + 62, cz);
    b.beam([cx - 24, y0, cz + 9], [cx - 24, y0 + 44, cz + 9], 0.35, 0.3, '#F0C419'); b.beam([cx - 24, y0 + 44, cz + 9], [cx - 8, y0 + 42, cz + 9], 0.28, 0.2, '#F0C419');
    for (let i = 0; i < 170; i++) { const x = cx - 130 + r() * 270, z = -120 + r() * 190; if (Math.hypot(x - cx, z - cz) < 34) continue; const y = H(x, z); if (y < 2 || edgeDist(x, z) < 5) continue;
      b.box(4 + r() * 3.5, 3 + r() * 4, 4 + r() * 3.5, ['#E7B88A', '#EFC79A', '#D99B6B', '#F3D3A5'][Math.floor(r() * 4)], Math.round(x / 9) * 9, y, Math.round(z / 9) * 9); }
  }
  // ===== PORTUGAL: 25 de Abril style bridge, Belem tower, Lisbon houses
  { const d = BRIDGE, red = '#D2412F', cxm = (d.x0 + d.x1) / 2;
    b.box(d.x1 - d.x0 + 30, 1.4, 9, '#9AA0AB', cxm, d.y, 0); b.box(d.x1 - d.x0 + 30, 0.5, 9.6, '#7C838F', cxm, d.y - 0.5, 0);
    for (const tx of [d.x0 + 28, d.x1 - 28]) { b.box(2.4, 36, 2.4, red, tx, d.y - 4, -3.6); b.box(2.4, 36, 2.4, red, tx, d.y - 4, 3.6); b.box(2.2, 1.6, 9.6, red, tx, d.y + 17, 0); b.box(2.2, 1.6, 9.6, red, tx, d.y + 28, 0);
      for (const s of [-1, 1]) for (const dir of [-1, 1]) { b.beam([tx, d.y + 31, s * 3.6], [tx + dir * 48, d.y + 1, s * 3.6], 0.14, 0.14, '#E8DED0'); } }
    b.box(10, 1.6, 10, '#C9B795', 1572, 0.2, LZ); b.box(5.4, 13, 5.4, '#EADFC6', 1572, 1.8, LZ); b.box(7, 1, 7, '#E3D6B8', 1572, 8, LZ); b.cyl(1, 1, 3.4, 6, '#EADFC6', 1569, 14.8, LZ - 2.5); b.cone(1.3, 2, 6, '#8C6A4A', 1569, 18.2, LZ - 2.5); b.cyl(1.0, 1.0, 3.2, 6, '#EADFC6', 1575, 14.8, LZ + 2.5);
    for (let i = 0; i < 90; i++) { const x = 1430 + r() * 140, z = -150 + r() * 170, y = H(x, z); if (y < 1.5 || edgeDist(x, z) < 6) continue; house(x, z, y, 1, true); }
    b.cone(2.4, 12, 7, '#F5F3EE', 1738, 0.5, -8); b.box(0.01, 0.01, 0.01, '#fff', 1738, 0, -8);
    b.cyl(2.4, 3, 14, 8, '#F5F3EE', 1738, 0.4, -8); b.cyl(3.2, 3.2, 2.2, 8, '#26337F', 1738, 14.4, -8); b.cone(3.2, 3, 8, '#D2412F', 1738, 16.6, -8);
  }
  return b.build();
}

export function buildClouds() {
  const b = new Builder(), r = mulberry32(7);
  const cc = ['#FF9AA2', '#FFB38A', '#FFC9A0', '#E98AA8'];
  for (let i = 0; i < 46; i++) {
    const cx = -200 + i * 46 + r() * 40, cz = -420 + r() * 840, cy = 85 + r() * 55;
    if (Math.abs(cz) < 38) continue;
    const col = cc[Math.floor(r() * 4)], n = 3 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) b.ico(9 + r() * 7, col, cx + k * 10 - n * 5, cy + r() * 3, cz + (r() - 0.5) * 8, 1.7, 0.55, 1.1);
  }
  return b.build();
}
