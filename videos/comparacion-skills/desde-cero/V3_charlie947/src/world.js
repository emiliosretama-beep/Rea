import * as THREE from 'three';

// ---------- seeded utils ----------
export function rng32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash(i, j, s) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vn(x, z, s) { const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz); const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, z, s = 0) { return (0.5 * vn(x, z, s) + 0.25 * vn(x * 2.03, z * 2.03, s + 1) + 0.125 * vn(x * 4.1, z * 4.1, s + 2) + 0.0625 * vn(x * 8.3, z * 8.3, s + 3)) / 0.9375; }
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const C = (h) => new THREE.Color(h);

export const SPEED = 60;          // unidades/s
export const SEG = 7.4 * SPEED;   // 444 unidades por pais
export const pathX = (u) => 18 * Math.sin(u / 310) + 9 * Math.sin(u / 130 + 1.3);
export const alt = (t) => 18.5 + 2.2 * Math.sin(t * 0.45 + 0.4);

// ---------- zonas ----------
function ZW(u) {
  const w = []; const bs = [-1e9, SEG, 2 * SEG, 3 * SEG, 4 * SEG, 1e9];
  for (let i = 0; i < 5; i++) {
    const a = i === 0 ? 1 : sstep(bs[i] - 50, bs[i] + 50, u);
    const b = i === 4 ? 0 : sstep(bs[i + 1] - 50, bs[i + 1] + 50, u);
    w.push(Math.max(0, a - b));
  }
  return w;
}
const sf = (u) => 1 - sstep(680, 880, u) + sstep(1700, 1850, u);
const offc = (u) => mix(-480, 14 + 12 * Math.sin(u / 140 + 0.5), Math.min(1, sf(u)));
const MAMP = [58, 16, 7, 26, 14], MD0 = [16, 40, 150, 70, 50], BASE = [2.5, 3, 3, 3.5, 4];
const riverX = (u) => pathX(u) + 6 + 8 * Math.sin(u / 90);

// sitios aplanados {u, ox (offset desde pathX), r, h}
export const SITES = [
  { n: 'casino', u: 215, ox: 42, r: 26, h: 4 },
  { n: 'rock', u: 335, ox: 24, r: 22, h: 13 },
  { n: 'colosseo', u: 625, ox: 54, r: 44, h: 3.5 },
  { n: 'pisa', u: 790, ox: 50, r: 26, h: 3 },
  { n: 'paris', u: 1110, ox: 70, r: 125, h: 3.2 },
  { n: 'sagrada', u: 1525, ox: 62, r: 78, h: 3.5 },
  { n: 'wm0', u: 1650, ox: 40, r: 14, h: 9 }, { n: 'wm1', u: 1690, ox: 54, r: 14, h: 10 },
  { n: 'wm2', u: 1728, ox: 38, r: 14, h: 9 }, { n: 'wm3', u: 1766, ox: 52, r: 14, h: 10 },
  { n: 'lisboa', u: 1890, ox: 90, r: 75, h: 7 },
  { n: 'cristo', u: 2065, ox: 130, r: 16, h: 15 },
  { n: 'belem', u: 2125, ox: 16, r: 11, h: 1.6 },
  { n: 'faro', u: 2185, ox: 36, r: 16, h: 9 },
];
export const site = (n) => { const s = SITES.find(q => q.n === n); return { x: pathX(s.u) + s.ox, z: -s.u, ...s }; };
const SX = SITES.map(s => ({ x: pathX(s.u) + s.ox, z: -s.u, r: s.r, h: s.h }));
export const BR_U = 1995;

export function terrainH(x, z) {
  const u = -z, w = ZW(u), px = pathX(u);
  const d = x - (px + offc(u));
  let amp = 0, d0 = 0, bs = 0;
  for (let i = 0; i < 5; i++) { amp += w[i] * MAMP[i]; d0 += w[i] * MD0[i]; bs += w[i] * BASE[i]; }
  const n = fbm(x * 0.012, z * 0.012, 3), n2 = fbm(x * 0.03, z * 0.03, 9);
  const ridge = 1 - Math.abs(2 * fbm(x * 0.007, z * 0.007, 5) - 1);
  const mount = amp * sstep(d0, d0 + 110, d) * (0.3 + 0.7 * ridge) * (0.1 + 0.9 * sstep(30, 170, Math.abs(x - px)));
  const hl = bs * (0.6 + 0.8 * n) * sstep(0, 12, d) + mount + 3 * n2 * sstep(5, 40, d) + 1.2;
  let h = mix(-6, hl, sstep(-2, 6, d));
  for (const s of SX) { const dd = Math.hypot(x - s.x, z - s.z); if (dd < s.r + 20) h = mix(h, s.h, sstep(s.r + 20, s.r * 0.8, dd)); }
  // rio Sena
  const wr = w[2];
  if (wr > 0.01) { const dr = Math.abs(x - riverX(u)); h = mix(h, Math.min(h, -1.2), sstep(24, 6, dr) * wr); }
  // canal del Tajo
  const dc = Math.abs(u - BR_U);
  if (dc < 50 && d > -6) { const k = sstep(36, 26, dc) * w[4]; h = mix(h, Math.min(h, -3), k); }
  return h;
}

// ---------- geometry builder ----------
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
export class B {
  constructor() { this.p = []; this.c = []; this.M = new THREE.Matrix4(); this.st = []; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.st.push(this.M.clone()); _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e); _m.compose(_v.set(x, y, z), _q, _s.set(s, s, s)); this.M.multiply(_m); return this; }
  pop() { this.M = this.st.pop(); }
  V(a) { _v.set(a[0], a[1], a[2]).applyMatrix4(this.M); this.p.push(_v.x, _v.y, _v.z); }
  tri(a, b, c, k) { this.V(a); this.V(b); this.V(c); this.c.push(k.r, k.g, k.b, k.r, k.g, k.b, k.r, k.g, k.b); }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  box(x, y, z, w, h, d, k) {
    const x0 = x - w / 2, x1 = x + w / 2, y0 = y, y1 = y + h, z0 = z - d / 2, z1 = z + d / 2;
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    for (const f of [[4, 5, 6, 7], [1, 0, 3, 2], [0, 4, 7, 3], [5, 1, 2, 6], [3, 7, 6, 2]]) this.quad(P[f[0]], P[f[1]], P[f[2]], P[f[3]], k);
  }
  frustum(x, y, z, rb, rt, h, n, k, rot = 0, cap = true) {
    for (let i = 0; i < n; i++) {
      const a0 = rot + i / n * Math.PI * 2, a1 = rot + (i + 1) / n * Math.PI * 2;
      const b0 = [x + Math.cos(a0) * rb, y, z + Math.sin(a0) * rb], b1 = [x + Math.cos(a1) * rb, y, z + Math.sin(a1) * rb];
      const t0 = [x + Math.cos(a0) * rt, y + h, z + Math.sin(a0) * rt], t1 = [x + Math.cos(a1) * rt, y + h, z + Math.sin(a1) * rt];
      if (rt > 0.001) this.quad(b0, b1, t1, t0, k); else this.tri(b0, b1, t0, k);
      if (cap && rt > 0.001) this.tri([x, y + h, z], t1, t0, k);
    }
  }
  gable(x, y, z, w, d, h, k, k2) {
    const o = 0.35, x0 = x - w / 2 - o, x1 = x + w / 2 + o, z0 = z - d / 2 - o, z1 = z + d / 2 + o;
    this.quad([x0, y, z0], [x1, y, z0], [x1, y + h, z], [x0, y + h, z], k);
    this.quad([x1, y, z1], [x0, y, z1], [x0, y + h, z], [x1, y + h, z], k);
    this.tri([x0 + o, y, z0 + o], [x0 + o, y, z1 - o], [x0 + o, y + h * .92, z], k2 || k);
    this.tri([x1 - o, y, z0 + o], [x1 - o, y, z1 - o], [x1 - o, y + h * .92, z], k2 || k);
  }
  beam(p1, p2, t, k) {
    const a = new THREE.Vector3(...p1), b = new THREE.Vector3(...p2); const dir = b.clone().sub(a); const len = dir.length(); dir.normalize();
    _q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); const mid = a.clone().add(b).multiplyScalar(0.5);
    this.st.push(this.M.clone()); _m.compose(mid, _q, _s.set(1, 1, 1)); this.M.multiply(_m);
    this.box(0, -len / 2, 0, t, len, t, k); this.pop();
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); g.computeBoundingSphere(); return g; }
}

// ---------- paletas ----------
const PAST = ['#f2c9a0', '#e8b07a', '#f0d9b5', '#d98c6a', '#e9a8a0', '#c9b8d6', '#f4e2c0', '#b9c7d9'].map(C);
const WARMS = ['#ffcf7a', '#ffb347', '#ffe6a8', '#ffc060'].map(C);
const ROOFT = ['#b5502f', '#c4623a', '#a8452c', '#c9703f'].map(C);

export function buildWorld(scene) {
  const R = rng32(20260101);
  const rr = (a, b) => a + (b - a) * R();
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  const land = new B(), glow = new B();
  const out = { anim: {} };

  // ---- terreno ----
  {
    const CS = 6, X0 = -620, X1 = 560, Z0 = 120, Z1 = -2760;
    const nx = Math.ceil((X1 - X0) / CS) + 1, nz = Math.ceil((Z0 - Z1) / CS) + 1;
    const PX = new Float32Array(nx * nz), PZ = new Float32Array(nx * nz), H = new Float32Array(nx * nz);
    const Rj = rng32(77);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; const x = X0 + i * CS + (Rj() - 0.5) * CS * 0.7, z = Z0 - j * CS + (Rj() - 0.5) * CS * 0.7;
      PX[k] = x; PZ[k] = z; H[k] = terrainH(x, z);
    }
    const pos = new Float32Array((nx - 1) * (nz - 1) * 18), col = new Float32Array((nx - 1) * (nz - 1) * 18);
    let o = 0; const k0 = new THREE.Color();
    const Rc = rng32(5);
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      const tris = (((i + j) & 1) ? [[a, c, b], [b, c, d]] : [[a, c, d], [a, d, b]]);
      for (const t of tris) {
        const hs = (H[t[0]] + H[t[1]] + H[t[2]]) / 3, cx = (PX[t[0]] + PX[t[1]] + PX[t[2]]) / 3, cz = (PZ[t[0]] + PZ[t[1]] + PZ[t[2]]) / 3;
        const sl = Math.max(Math.abs(H[t[0]] - H[t[1]]), Math.abs(H[t[1]] - H[t[2]]), Math.abs(H[t[0]] - H[t[2]])) / CS;
        terrainColor(k0, cx, cz, hs, sl, Rc());
        for (const v of t) { pos[o] = PX[v]; pos[o + 1] = H[v]; pos[o + 2] = PZ[v]; col[o] = k0.r; col[o + 1] = k0.g; col[o + 2] = k0.b; o += 3; }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
    out.terrain = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }));
  }

  // ---- edificios ----
  function bld(x, z, w, d, hh, col, o = {}) {
    const ry = o.ry || 0, h0 = terrainH(x, z);
    let hmin = h0, hmax = h0;
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const hq = terrainH(x + dx * w / 2, z + dz * d / 2); hmin = Math.min(hmin, hq); hmax = Math.max(hmax, hq); }
    if (hmin < 0.2) return false;
    const y0 = hmin - 1.2, H = hh + (hmax - hmin) + 1.2;
    land.push(x, 0, z, 0, ry, 0); glow.push(x, 0, z, 0, ry, 0);
    land.box(0, y0, 0, w, H, d, col);
    const rf = o.roof || 'gable', ytop = y0 + H;
    if (rf === 'gable') { const rc = o.rcol || pick(ROOFT); if (w >= d) land.gable(0, ytop, 0, w, d, Math.min(w, d) * 0.45, rc); else { land.push(0, 0, 0, 0, Math.PI / 2, 0); land.gable(0, ytop, 0, d, w, Math.min(w, d) * 0.45, rc); land.pop(); } }
    else if (rf === 'pyr') land.frustum(0, ytop, 0, Math.max(w, d) * 0.78, 0, Math.max(w, d) * 0.6, 4, o.rcol || pick(ROOFT), Math.PI / 4);
    else if (rf === 'mansard') { land.frustum(0, ytop, 0, Math.max(w, d) * 0.74, Math.max(w, d) * 0.55, 2.2, 4, o.rcol, Math.PI / 4); }
    else land.box(0, ytop, 0, w + 0.4, 0.5, d + 0.4, o.rcol || col.clone().multiplyScalar(0.7));
    const p = o.win ?? rr(0.3, 0.75), wc = pick(WARMS);
    for (const f of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const alongX = f[1] !== 0, fw = alongX ? w : d, cols = Math.floor(fw / 2.2), rows = Math.floor((H - y0 + y0 - (hmin - 1.2 - y0)) / 3.2);
      const nr = Math.max(1, Math.floor((hh - 0.5) / 3));
      for (let r = 0; r < nr; r++) for (let c = 0; c < cols; c++) {
        if (R() > p) continue;
        const u0 = -fw / 2 + (c + 0.5) * fw / cols, yy = hmin + 1.2 + r * 3 + (hmax - hmin);
        const k = wc.clone().multiplyScalar(rr(1.4, 2.2));
        const off = (alongX ? d : w) / 2 + 0.04;
        if (alongX) { const zz = f[1] * off; glow.quad([u0 - 0.45, yy, zz], [u0 + 0.45, yy, zz], [u0 + 0.45, yy + 1.3, zz], [u0 - 0.45, yy + 1.3, zz], k); }
        else { const xx = f[0] * off; glow.quad([xx, yy, u0 - 0.45], [xx, yy, u0 + 0.45], [xx, yy + 1.3, u0 + 0.45], [xx, yy + 1.3, u0 - 0.45], k); }
      }
    }
    land.pop(); glow.pop();
    return true;
  }
  const far = (x, z, lst, m = 0) => lst.every(s => Math.hypot(x - s.x, z - s.z) > s.r + m);

  // ---- arboles ----
  function tree(x, z, type) {
    const h = terrainH(x, z); if (h < 1.2) return;
    const g = 0.8 + R() * 0.4;
    if (type === 'cypress') { land.frustum(x, h - .3, z, .35, .25, 1.2, 5, C('#4a3a2a')); land.frustum(x, h + .8, z, 1.3 * g, 0, 9 * g, 6, C('#2f4a2c').multiplyScalar(g)); }
    else if (type === 'pine') { land.frustum(x, h - .3, z, .3, .3, 1.5, 5, C('#4a3a2a')); land.frustum(x, h + 1, z, 2.3 * g, 0, 4 * g, 6, C('#2d5a38').multiplyScalar(g)); land.frustum(x, h + 3, z, 1.7 * g, 0, 3.5 * g, 6, C('#336a40').multiplyScalar(g)); }
    else if (type === 'poplar') { land.frustum(x, h - .3, z, .3, .3, 1.5, 5, C('#4a3a2a')); land.frustum(x, h + 1, z, 1.1 * g, .7 * g, 6, 6, C('#7aa23c').multiplyScalar(g)); land.frustum(x, h + 7, z, .7 * g, 0, 2, 6, C('#7aa23c').multiplyScalar(g)); }
    else if (type === 'olive') { land.frustum(x, h - .2, z, .3, .25, 1.3, 5, C('#5a4632')); land.frustum(x, h + 1, z, 1.7 * g, 1, 1.7 * g, 6, C('#7d8a55').multiplyScalar(g)); land.frustum(x, h + 2.6, z, 1.2 * g, 0, 1 * g, 6, C('#8a9660').multiplyScalar(g)); }
    else { land.frustum(x, h - .3, z, .3, .3, 1.5, 5, C('#4a3a2a')); land.frustum(x, h + 1, z, 2 * g, 1.2 * g, 2 * g, 6, C('#5d8a3c').multiplyScalar(g)); land.frustum(x, h + 3, z, 1.4 * g, 0, 1.4 * g, 6, C('#69973f').multiplyScalar(g)); }
  }
  const TYPES = [['pine', 'olive', 'cypress'], ['cypress', 'cypress', 'olive', 'pine'], ['round', 'poplar', 'round'], ['olive', 'olive', 'pine'], ['pine', 'pine', 'olive', 'round']];

  // ---- MONACO ----
  const ex = SX.slice();
  const casino = site('casino');
  {
    // ciudad escalonada en la ladera
    let cnt = 0;
    for (let tries = 0; tries < 900 && cnt < 190; tries++) {
      const u = rr(20, 440), px = pathX(u), x = px + offc(u) + rr(8, 105), z = -u;
      if (!far(x, z, ex.slice(0, 2), 3)) continue;
      const col = pick(PAST).clone().multiplyScalar(rr(0.88, 1.05));
      if (bld(x, z, rr(7, 12), rr(7, 11), rr(5, 15), col, { ry: Math.round(R() * 2) * 0.1, roof: R() < 0.6 ? 'gable' : 'flat' })) cnt++;
    }
    // casino
    const cx = casino.x, cz = casino.z, cc = C('#f0d7b0');
    land.push(cx, 0, cz); glow.push(cx, 0, cz);
    land.box(0, 3.4, 0, 22, 10, 14, cc); land.box(0, 13.4, 0, 18, 1, 11, C('#d9b992'));
    for (const sx of [-1, 1]) { land.box(sx * 9, 3.4, 8, 4.4, 20, 4.4, cc); land.frustum(sx * 9, 23.4, 8, 3.4, 0.2, 7, 8, C('#4fa386')); land.box(sx * 9, 23.4, 8, 5, 0.6, 5, C('#d9b992')); }
    land.frustum(0, 14.4, 0, 6.5, 0.4, 7, 10, C('#4fa386'));
    land.box(0, 3.4, 9, 12, 1, 3, C('#e6c79d')); for (let i = -2; i <= 2; i++) land.box(i * 2.4, 3.4, 10.4, 0.7, 6, 0.7, C('#f4e4c4'));
    for (let i = -4; i <= 4; i++) for (const r of [0, 1]) glow.quad([i * 2.3 - .5, 5 + r * 4, 7.55], [i * 2.3 + .5, 5 + r * 4, 7.55], [i * 2.3 + .5, 7.3 + r * 4, 7.55], [i * 2.3 - .5, 7.3 + r * 4, 7.55], WARMS[i & 1].clone().multiplyScalar(1.9));
    // jardines
    for (let i = 0; i < 14; i++) { const a = i * 0.45, rx = Math.cos(a) * 17, rz = 17 + Math.sin(a) * 4; tree(cx + rx - 4, cz + rz - 10, 'round'); }
    land.pop(); glow.pop();
    // roca / palacio
    const rk = site('rock');
    land.frustum(rk.x, 0, rk.z, 30, 17, 11, 9, C('#b59f86'));
    land.box(rk.x, 12, rk.z, 22, 5, 14, C('#f0d2a8')); land.gable(rk.x, 17, rk.z, 22, 14, 3, C('#b5502f'));
    for (const [dx, dz] of [[-10, -6], [10, -6], [10, 6], [-10, 6]]) { land.box(rk.x + dx, 12, rk.z + dz, 4, 11, 4, C('#e6c79d')); land.frustum(rk.x + dx, 23, rk.z + dz, 3, 0, 4, 4, C('#b5502f'), Math.PI / 4); }
    for (let i = 0; i < 7; i++) glow.quad([rk.x - 9 + i * 3, 13, rk.z + 7.1], [rk.x - 8 + i * 3, 13, rk.z + 7.1], [rk.x - 8 + i * 3, 15, rk.z + 7.1], [rk.x - 9 + i * 3, 15, rk.z + 7.1], WARMS[1].clone().multiplyScalar(2));
  }
  // yates y veleros en el puerto
  {
    const hull = [C('#f5f3ee'), C('#e8e4da'), C('#1f2a5c'), C('#f5f3ee')];
    for (let i = 0; i < 26; i++) {
      const u = rr(80, 400), x = pathX(u) + offc(u) - rr(14, 70), z = -u, ry = (R() - 0.5) * 0.5 + Math.PI / 2 * Math.round(R());
      if (terrainH(x, z) > -1) continue;
      land.push(x, 0, z, 0, ry, 0); glow.push(x, 0, z, 0, ry, 0);
      const L = rr(7, 14), sail = R() < 0.4;
      land.box(0, 0.1, 0, L, 1.3, 3.2, pick(hull)); land.box(0, 1.4, 0, L * .35, .8, 2.6, C('#f5f3ee'));
      land.box(-L * .5, 0.3, 0, 0.6, 1, 3, C('#1f2a5c'));
      if (sail) { land.box(0, 1.4, 0, .25, 12, .25, C('#cccccc')); land.tri([0.4, 2.5, 0], [0.4, 12, 0], [L * 0.45, 2.5, 0], C('#fbe8cf')); land.tri([-0.4, 2.5, 0], [-0.4, 11, 0], [-L * 0.4, 2.5, 0], C('#f3b98a')); }
      else land.box(0, 2.2, 0, L * .2, .8, 2, C('#f5f3ee'));
      glow.quad([-0.3, 2.6, 0], [0.3, 2.6, 0], [0.3, 3.1, 0], [-0.3, 3.1, 0], C('#ffd9a0').multiplyScalar(2.5));
      land.pop(); glow.pop();
    }
  }

  // ---- ITALIA ----
  {
    const cq = site('colosseo'); const a = 33, b = 27, n = 52;
    const trav = [C('#e0b88a'), C('#d6ab7c'), C('#e6c498')];
    land.push(cq.x, 0, cq.z); glow.push(cq.x, 0, cq.z);
    land.frustum(0, 0.2, 0, 22, 22, 0.4, 24, C('#d4b178'), 0);
    for (let i = 0; i < n; i++) {
      const th = i / n * Math.PI * 2, nx = Math.cos(th) / a, nz = Math.sin(th) / b, nl = Math.hypot(nx, nz), ry = Math.atan2(nx / nl, nz / nl);
      const ruined = th > 1.1 && th < 2.5;
      const tiers = ruined ? (th > 1.6 && th < 2.1 ? 0 : 1) : 3;
      const ax = Math.cos(th) * a, az = Math.sin(th) * b;
      land.push(ax, 0, az, 0, ry, 0);
      for (let t = 0; t < tiers; t++) {
        const y = 2 + t * 6.6, col = trav[(i + t) % 3];
        land.box(0, y, 0, 4.4, 6.6, 3.2, col);
        land.box(0, y - 0.1, 0, 4.6, 0.4, 3.4, C('#c49a6a'));
        land.quad([-1.1, y, 1.63], [1.1, y, 1.63], [1.1, y + 4.4, 1.63], [-1.1, y + 4.4, 1.63], C('#2c1e2c'));
        land.frustum(0, y + 4.4, 1.62, 1.1, 1.1, 0.01, 6, C('#2c1e2c'));
        if (R() < 0.7) glow.quad([-0.8, y + 0.4, 1.66], [0.8, y + 0.4, 1.66], [0.8, y + 3.6, 1.66], [-0.8, y + 3.6, 1.66], WARMS[(i + t) % 4].clone().multiplyScalar(rr(1.2, 2.2)));
      }
      if (tiers === 3) land.box(0, 2 + 19.8, 0, 4.4, 4, 3.2, C('#cfa574'));
      // anillo interior más bajo
      if (i % 2 === 0) { land.push(-Math.sin(0) , 0, -4.5); land.box(0, 2, 0, 4.4, 10 + (ruined ? 0 : 6), 2.4, trav[(i) % 3].clone().multiplyScalar(0.92)); land.pop(); }
      land.pop();
    }
    land.pop(); glow.pop();
    // Pisa
    const ps = site('pisa');
    land.push(ps.x, 0, ps.z, 0, 0, 0.07);
    for (let l = 0; l < 8; l++) { land.frustum(0, 2 + l * 2.7, 0, 3.4, 3.4, 2.7, 14, l % 2 ? C('#e9dfc9') : C('#f3ecda')); land.frustum(0, 2 + l * 2.7 + 2.3, 0, 3.7, 3.7, 0.35, 14, C('#cbbfa5')); }
    land.frustum(0, 23.6, 0, 2.5, 2.5, 3, 14, C('#d9cdb4')); land.frustum(0, 26.6, 0, 2.8, 0, 1.4, 14, C('#a0583a'));
    for (let l = 0; l < 7; l++) for (let k = 0; k < 4; k++) { const ang = k * Math.PI / 2 + 0.3; glow.quad([Math.cos(ang) * 3.5 - .3, 3 + l * 2.7, Math.sin(ang) * 3.5 - .3], [Math.cos(ang) * 3.5 + .3, 3 + l * 2.7, Math.sin(ang) * 3.5 + .3], [Math.cos(ang) * 3.5 + .3, 4.6 + l * 2.7, Math.sin(ang) * 3.5 + .3], [Math.cos(ang) * 3.5 - .3, 4.6 + l * 2.7, Math.sin(ang) * 3.5 - .3], WARMS[l & 3].clone().multiplyScalar(1.6)); }
    land.pop();
    // catedral y baptisterio
    land.box(ps.x - 4, 2, ps.z + 22, 12, 9, 30, C('#f0e8d6')); land.gable(ps.x - 4, 11, ps.z + 22, 12, 30, 3.5, C('#b9ad96')); land.frustum(ps.x - 4, 11, ps.z + 22, 3.6, 2.8, 5, 12, C('#b86a45'));
    land.frustum(ps.x + 12, 2, ps.z + 36, 7, 5.5, 11, 14, C('#f0e8d6')); land.frustum(ps.x + 12, 13, ps.z + 36, 5.5, 0, 5, 14, C('#b86a45'));
    // aldeas de terracota + cipreses
    let cnt = 0;
    for (let t = 0; t < 1200 && cnt < 140; t++) {
      const u = rr(455, 880), px = pathX(u), x = px + offc(u) + rr(24, 200), z = -u;
      if (!far(x, z, ex.slice(2, 4), 6)) continue;
      // aldeas agrupadas
      const vx = Math.floor(u / 90), vf = hash(vx, 1, 4);
      if (vf < 0.4 && R() < 0.8) continue;
      if (bld(x, z, rr(6, 10), rr(6, 9), rr(4, 8), pick(['#e8c9a0', '#d9a679', '#efd5b0', '#e0b890']).constructor === String ? C(pick(['#e8c9a0', '#d9a679', '#efd5b0', '#e0b890'])) : C('#e8c9a0'), { ry: R() * 3.14, roof: R() < 0.8 ? 'gable' : 'pyr', rcol: pick(ROOFT) })) cnt++;
    }
  }

  // ---- FRANCIA ----
  const eiff = { x: pathX(1075) + 105, z: -1075 };
  {
    // Torre Eiffel
    const L = [0, 14, 26, 40, 56, 72, 84], Wd = [18, 14.2, 10.2, 7, 4.2, 2, 0.9];
    const iron = C('#3b2d2e'), ironL = C('#6a4a3c'), amb = new THREE.Color(3, 1.5, 0.5);
    land.push(eiff.x, 0.8, eiff.z, 0, 0.4, 0, 0.85);
    const cors = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (let l = 0; l < L.length - 1; l++) {
      for (let ci = 0; ci < 4; ci++) {
        const [sx, sz] = cors[ci], [nx2, nz2] = cors[(ci + 1) % 4];
        const p0 = [sx * Wd[l], L[l], sz * Wd[l]], p1 = [sx * Wd[l + 1], L[l + 1], sz * Wd[l + 1]];
        land.beam(p0, p1, l < 2 ? 1.5 : l < 4 ? 1.0 : 0.6, iron);
        const q0 = [nx2 * Wd[l], L[l], nz2 * Wd[l]], q1 = [nx2 * Wd[l + 1], L[l + 1], nz2 * Wd[l + 1]];
        land.beam(p0, q1, 0.45, ironL); land.beam(q0, p1, 0.45, ironL);
        land.beam(p1, q1, 0.5, iron);
        if (l < 2) { const m0 = [(sx + nx2) / 2 * Wd[l] * .7, L[l] + (L[l + 1] - L[l]) * .55, (sz + nz2) / 2 * Wd[l] * .7]; }
      }
      land.box(0, L[l + 1], 0, Wd[l + 1] * 2 + 0.6, 0.6, Wd[l + 1] * 2 + 0.6, iron);
    }
    for (const [yy, ww] of [[26, 10.2], [56, 4.4]]) { land.box(0, yy - .3, 0, ww * 2 + 3, 1.6, ww * 2 + 3, C('#4a3a38')); for (let k = -4; k <= 4; k++) for (const f of [-1, 1]) { glow.quad([k * ww * .22 - .5, yy + .3, f * (ww + 1.52)], [k * ww * .22 + .5, yy + .3, f * (ww + 1.52)], [k * ww * .22 + .5, yy + 1.2, f * (ww + 1.52)], [k * ww * .22 - .5, yy + 1.2, f * (ww + 1.52)], amb); glow.quad([f * (ww + 1.52), yy + .3, k * ww * .22 - .5], [f * (ww + 1.52), yy + .3, k * ww * .22 + .5], [f * (ww + 1.52), yy + 1.2, k * ww * .22 + .5], [f * (ww + 1.52), yy + 1.2, k * ww * .22 - .5], amb); } }
    land.beam([0, 84, 0], [0, 94, 0], 0.5, iron);
    glow.push(eiff.x, 0.8, eiff.z, 0, 0.4, 0, 0.85);
    glow.quad([-.7, 93, 0], [.7, 93, 0], [.7, 95, 0], [-.7, 95, 0], new THREE.Color(6, 3, 1.2)); glow.quad([0, 93, -.7], [0, 93, .7], [0, 95, .7], [0, 95, -.7], new THREE.Color(6, 3, 1.2));
    for (let l = 1; l < 5; l++) for (const [sx, sz] of cors) { const x = sx * (Wd[l] - 0.2), z = sz * (Wd[l] - 0.2); glow.quad([x - .35, L[l], z], [x + .35, L[l], z], [x + .35, L[l] + 5, z], [x - .35, L[l] + 5, z], amb.clone().multiplyScalar(.9)); }
    glow.pop();
    land.pop();
    // Paris: manzanas haussmannianas
    const ps = site('paris'); const cream = ['#ebdcc2', '#e2d0b3', '#efe3cc'].map(C);
    for (let gx = -4; gx <= 4; gx++) for (let gz = -4; gz <= 4; gz++) {
      const bx = ps.x + gx * 34 - 8, bz = ps.z + gz * 34;
      const u = -bz; if (Math.hypot(bx - ps.x, bz - ps.z) > 128) continue;
      if (Math.abs(bx - riverX(u)) < 22 || bx < pathX(u) + 20) continue;
      if (Math.hypot(bx - eiff.x, bz - eiff.z) < 46) continue;
      const hh = rr(9, 13), cc = pick(cream), mans = C('#8a8ea8');
      const arc = site('paris');
      // 4 edificios en el perímetro de la manzana
      for (const [dx, dz, w, d] of [[0, -11, 26, 7], [0, 11, 26, 7], [-9.5, 0, 7, 15], [9.5, 0, 7, 15]]) bld(bx + dx, bz + dz, w, d, hh, cc, { roof: 'mansard', rcol: mans, win: 0.65 });
    }
    // Arco del Triunfo
    const ax = ps.x + 12, az = -1190;
    land.push(ax, 0, az); glow.push(ax, 0, az);
    land.box(0, 3, 0, 15, 15, 8, C('#e9d9bb')); land.box(0, 18, 0, 16, 2.4, 9, C('#dcc8a4'));
    land.quad([-3, 3, 4.03], [3, 3, 4.03], [3, 14, 4.03], [-3, 14, 4.03], C('#2c1e2c')); land.quad([-3, 3, -4.03], [3, 3, -4.03], [3, 14, -4.03], [-3, 14, -4.03], C('#2c1e2c'));
    glow.quad([-2, 3.2, 4.06], [2, 3.2, 4.06], [2, 11, 4.06], [-2, 11, 4.06], new THREE.Color(1.9, 1.0, .35));
    land.pop(); glow.pop();
    // lavanda y globos se manejan en color / escena
    for (let t = 0; t < 700; t++) { const u = rr(900, 1330), x = pathX(u) + rr(-120, 250), z = -u; if (!far(x, z, ex.slice(4, 5), 0)) continue; if (Math.abs(x - riverX(u)) < 14) continue; const f = hash(Math.floor(x / 38), Math.floor(z / 46), 21); if (f > 0.75) tree(x, z, f > 0.9 ? 'poplar' : 'round'); }
  }

  // ---- ESPAÑA ----
  {
    const sg = site('sagrada');
    const sand = [C('#d3b48c'), C('#c9a47a'), C('#dcc29c')];
    // eixample
    const ca = ['#e8b98a', '#e6a77a', '#f0cfa0', '#d98e66'].map(C);
    for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
      const bx = sg.x + gx * 34 - 6, bz = sg.z + gz * 34;
      if (Math.hypot(bx - sg.x, bz - sg.z) > 105) continue;
      if (Math.hypot(bx - sg.x, bz - sg.z) < 36 || bx < pathX(-bz) + 34) continue;
      const hh = rr(10, 17), cc = pick(ca);
      for (const [dx, dz, w, d] of [[0, -10, 26, 8], [0, 10, 26, 8], [-9, 0, 8, 12], [9, 0, 8, 12]]) bld(bx + dx, bz + dz, w, d, hh, cc, { roof: 'flat', rcol: C('#b86e4a'), win: 0.65 });
    }
    // Sagrada Familia
    land.push(sg.x, 0, sg.z); glow.push(sg.x, 0, sg.z);
    land.box(0, 3, 0, 24, 14, 16, sand[0]); land.box(0, 3, 12, 26, 22, 8, sand[1]);
    for (let i = 0; i < 8; i++) { const x = -10.5 + i * 3, hgt = (i === 3 || i === 4) ? 38 : 30 + (i % 3) * 3; land.frustum(x, 3, 12, 1.5, 0.9, hgt, 8, sand[i % 3]); land.frustum(x, 3 + hgt, 12, 1.15, 0.2, 5, 8, C('#6fa88a')); land.frustum(x, 3 + hgt + 4, 12, .6, 0, 2.5, 8, C('#f0cfa0')); }
    for (const [x, z, hh] of [[-6, 0, 52], [6, 0, 52], [0, -4, 62], [-6, -8, 46], [6, -8, 46]]) { land.frustum(x, 3, z, 2.4, 1.4, hh, 10, sand[1]); land.frustum(x, 3 + hh, z, 1.8, 0.2, 8, 10, sand[2]); land.frustum(x, 3 + hh + 8, z, .5, 0, 3, 6, C('#e86a3a')); }
    land.frustum(0, 17, 0, 9, 0.5, 14, 12, sand[0]);
    for (let i = 0; i < 8; i++) for (const r of [0, 1, 2, 3]) glow.quad([-10.5 + i * 3 - .45, 6 + r * 4.3, 16.03], [-10.5 + i * 3 + .45, 6 + r * 4.3, 16.03], [-10.5 + i * 3 + .45, 8.6 + r * 4.3, 16.03], [-10.5 + i * 3 - .45, 8.6 + r * 4.3, 16.03], WARMS[(i + r) & 3].clone().multiplyScalar(rr(1.6, 2.3)));
    land.pop(); glow.pop();
    // molinos
    out.mills = [];
    for (let i = 0; i < 4; i++) {
      const s = site('wm' + i), h = terrainH(s.x, s.z), sc = 2.1;
      land.push(s.x, h - 0.6, s.z, 0, 0.25, 0, sc);
      land.frustum(0, 0, 0, 3.3, 2.2, 9, 10, C('#f1e8d6')); land.frustum(0, 9, 0, 3.0, 0.1, 3.4, 10, C('#6a4a3a'));
      land.box(0, 0.2, 2.4, 1.3, 2.4, 0.4, C('#6a4a3a'));
      glow.push(s.x, h - 0.6, s.z, 0, 0.25, 0, sc); glow.quad([-0.5, 3.5, 2.9], [0.5, 3.5, 2.9], [0.5, 4.8, 2.9], [-0.5, 4.8, 2.9], new THREE.Color(2.4, 1.3, .45)); glow.pop();
      land.pop();
      out.mills.push({ x: s.x, y: h - 0.6 + 8 * sc, z: s.z + 2.7 * sc * Math.cos(0.25) , ph: i * 0.9, sc, ry: 0.25 });
    }
    // olivos
    for (let t = 0; t < 900; t++) { const u = rr(1340, 1780), x = pathX(u) + rr(-60, 260), z = -u; if (!far(x, z, ex.slice(5, 10), 4)) continue; if (hash(Math.floor(x / 30), Math.floor(z / 30), 7) > 0.45) tree(x, z, 'olive'); }
    // pueblos blancos
    let cnt = 0;
    for (let t = 0; t < 1000 && cnt < 90; t++) { const u = rr(1345, 1780), x = pathX(u) + rr(20, 190), z = -u; if (!far(x, z, ex.slice(5, 10), 6)) continue; if (hash(Math.floor(u / 100), 3, 8) < 0.5) continue; if (bld(x, z, rr(6, 9), rr(6, 9), rr(4, 7), C(pick(['#f3ebdc', '#efe0c8', '#f6efe2'])), { roof: R() < 0.5 ? 'flat' : 'gable', ry: R() * 3 })) cnt++; }
  }

  // ---- PORTUGAL ----
  {
    const lb = site('lisboa');
    let cnt = 0;
    const cols = ['#f2e6d0', '#efd5a8', '#e8b98a', '#d9a6a0', '#bfd0d6', '#f0c9a0'].map(C);
    for (let t = 0; t < 1500 && cnt < 200; t++) {
      const u = rr(1795, 1960), x = pathX(u) + offc(u) + rr(6, 170), z = -u;
      if (!far(x, z, ex.slice(10, 11).concat([]), -20)) { }
      if (bld(x, z, rr(6, 10), rr(6, 9), rr(5, 11), pick(cols), { ry: (R() - 0.5) * 0.5, roof: 'gable', rcol: pick(ROOFT) })) cnt++;
    }
    for (let t = 0; t < 700 && cnt < 260; t++) {
      const u = rr(2035, 2110), x = pathX(u) + offc(u) + rr(6, 120), z = -u;
      if (bld(x, z, rr(6, 10), rr(6, 9), rr(5, 9), pick(cols), { ry: (R() - 0.5) * 0.5, roof: 'gable', rcol: pick(ROOFT) })) cnt++;
    }
    // casitas costeras
    for (let t = 0; t < 700 && cnt < 330; t++) {
      const u = rr(2120, 2230), x = pathX(u) + offc(u) + rr(6, 90), z = -u;
      if (!far(x, z, [site('belem'), site('faro')], 6)) continue;
      if (bld(x, z, rr(6, 9), rr(6, 8), rr(4, 8), pick(cols), { ry: (R() - 0.5) * 0.5, roof: 'gable', rcol: pick(ROOFT) })) cnt++;
    }
    // tranvia amarillo
    for (let i = 0; i < 5; i++) { const u = rr(1830, 1940), x = pathX(u) + offc(u) + rr(14, 60), z = -u, h = terrainH(x, z); if (h < 1) continue; land.box(x, h + 1.4, z, 2.6, 2.2, 6, C('#f2c230')); land.box(x, h + 3.6, z, 2.2, .3, 5.4, C('#f5f3ee')); glow.quad([x - 1.32, h + 2.2, z - 2], [x - 1.32, h + 2.2, z + 2], [x - 1.32, h + 3.2, z + 2], [x - 1.32, h + 3.2, z - 2], new THREE.Color(2.2, 1.7, .7)); }
    // puente 25 de abril
    const bx0 = pathX(BR_U), bz = -BR_U, red = C('#c63a2b'), steel = C('#8a8fa6');
    land.push(bx0, 0, bz); glow.push(bx0, 0, bz);
    land.box(55, 7, 0, 340, 2, 14, steel); land.box(55, 6, 0, 340, 1, 15, C('#c63a2b'));
    const TA = -34, TB = 104;
    for (const tx of [TA, TB]) { for (const zz of [-6.5, 6.5]) { land.box(tx, -6, zz, 2.6, 56, 2.6, red); } for (const yy of [30, 44, 52]) land.box(tx, yy, 0, 2.2, 1.6, 15.5, red); }
    for (const zz of [-6.5, 6.5]) {
      const cab = (x) => { if (x <= TA) return 52 - (TA - x) * 0.30 * (x < TA ? 1 : 0); if (x >= TB) return 52 - (x - TB) * 0.30; const m = (TA + TB) / 2, k = (x - m) / ((TB - TA) / 2); return 24 + (52 - 24) * k * k; };
      let px_ = TA - 80, py_ = cab(px_);
      for (let x = TA - 80 + 6; x <= TB + 90; x += 6) { const y = cab(x); land.beam([px_, py_, zz], [x, y, zz], 0.6, red); px_ = x; py_ = y; }
      for (let x = TA - 78; x <= TB + 88; x += 9) { if (Math.abs(x) < 9) continue; const yc = cab(x); if (yc > 8.5) land.beam([x, 8, zz], [x, yc, zz], 0.18, C('#d9534a')); }
    }
    for (let x = -20; x <= 90; x += 10) glow.quad([x - 0.4, 8.1, -6.8], [x + 0.4, 8.1, -6.8], [x + 0.4, 9, -6.8], [x - 0.4, 9, -6.8], new THREE.Color(3, 1.8, .7));
    land.pop(); glow.pop();
    // Cristo Rei
    const cr = site('cristo'), ch = terrainH(cr.x, cr.z);
    land.push(cr.x, ch - 0.5, cr.z);
    land.box(0, 0, 0, 10, 3, 10, C('#d9c9ae')); land.box(0, 3, 0, 7, 22, 7, C('#e2d4ba')); land.box(0, 25, 0, 8, 1.6, 8, C('#cfbfa3'));
    land.box(0, 26.6, 0, 2.8, 12, 2, C('#efe6d4')); land.box(0, 36, 0, 14, 1.6, 2, C('#efe6d4')); land.box(0, 38.4, 0, 2.2, 2.4, 2.2, C('#efe6d4'));
    land.pop();
    // Torre de Belem
    const bl = site('belem');
    land.push(bl.x, 0, bl.z, 0, 0.2, 0); glow.push(bl.x, 0, bl.z, 0, 0.2, 0);
    land.box(0, 0.5, 0, 11, 6, 8, C('#e6d3aa')); land.box(0, 6.5, 0, 7, 12, 7, C('#eadcb8'));
    for (const [x, z] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) { land.box(x, 18.5, z, 1.6, 1.4, 1.6, C('#e6d3aa')); land.frustum(x, 19.9, z, 1.2, 0, 1.8, 6, C('#c9a572')); }
    land.frustum(0, 18.5, 0, 2.6, 0, 5, 8, C('#c9a572'));
    glow.quad([-1, 8, 3.55], [1, 8, 3.55], [1, 11, 3.55], [-1, 11, 3.55], new THREE.Color(2.4, 1.5, .55));
    land.pop(); glow.pop();
    // Faro
    const fr = site('faro'), fh = terrainH(fr.x, fr.z);
    land.push(fr.x, fh - 0.5, fr.z);
    for (let i = 0; i < 6; i++) land.frustum(0, i * 4.2, 0, 3.6 - i * 0.2, 3.4 - i * 0.2, 4.2, 10, i % 2 ? C('#d6392b') : C('#f5f3ee'));
    land.frustum(0, 25.2, 0, 4.6, 4.6, 0.6, 10, C('#2a2a3a')); land.frustum(0, 25.8, 0, 2.2, 2.2, 2.6, 10, new THREE.Color(0, 0, 0));
    land.frustum(0, 28.4, 0, 3.2, 0, 2.6, 10, C('#d6392b'));
    land.pop();
    glow.frustum(fr.x, fh - 0.5 + 25.8, fr.z, 2.3, 2.3, 2.6, 10, new THREE.Color(5, 3.2, 1.0));
    out.faro = { x: fr.x, y: fh - 0.5 + 27, z: fr.z };
    // veleros
    for (let i = 0; i < 22; i++) {
      const u = rr(1780, 2230), x = pathX(u) + offc(u) - rr(10, 80), z = -u, ry = R() * 6.28;
      if (terrainH(x, z) > -1) continue;
      land.push(x, 0, z, 0, ry, 0);
      land.box(0, 0.1, 0, 7, 1.2, 2.4, C('#f5f3ee')); land.box(0, 1.2, 0, .25, 10, .25, C('#ccc')); land.tri([0.4, 2.2, 0], [0.4, 10.4, 0], [3.2, 2.2, 0], C(pick(['#fbe8cf', '#f3b98a', '#f04e23', '#fbe8cf'])));
      land.pop();
    }
  }

  // ---- arboles generales ----
  for (let i = 0; i < 6500; i++) {
    const u = rr(10, 2400), x = pathX(u) + rr(-90, 230), z = -u;
    const w = ZW(u); let bi = 0; for (let k = 1; k < 5; k++) if (w[k] > w[bi]) bi = k;
    if (!far(x, z, SX, 4)) continue;
    const dens = bi === 2 ? 0.25 : bi === 3 ? 0.2 : 0.55;
    if (R() > dens) continue;
    const dpt = x - (pathX(u) + offc(u)); if (dpt < 4) continue;
    tree(x, z, pick(TYPES[bi]));
  }

  // ---- nubes ----
  {
    const cl = new B(), Rn = rng32(99);
    const sd = new THREE.Vector3(-0.53, 0.1, -0.84).normalize();
    const ico = new THREE.IcosahedronGeometry(1, 0).toNonIndexed(); const ip = ico.attributes.position;
    const top = C('#ffb89a'), mid = C('#e8789a'), bot = C('#6c4a8c');
    for (let i = 0; i < 120; i++) {
      const u = Rn() * 2700 - 150, x = pathX(u) + (Rn() < .5 ? -1 : 1) * (60 + Rn() * 520), y = 55 + Rn() * 70, z = -u, sz = 16 + Rn() * 24;
      const parts = 4 + Math.floor(Rn() * 4);
      for (let p = 0; p < parts; p++) {
        const ox = (Rn() - .5) * sz * 1.6, oy = (Rn() - .5) * sz * .12, oz = (Rn() - .5) * sz * .7, s = sz * (0.4 + Rn() * 0.5);
        cl.push(x + ox, y + oy, z + oz, 0, Rn() * 6, 0); cl.M.multiply(new THREE.Matrix4().makeScale(s, s * 0.28, s * 0.62));
        for (let f = 0; f < ip.count; f += 3) {
          const a = new THREE.Vector3().fromBufferAttribute(ip, f), b = new THREE.Vector3().fromBufferAttribute(ip, f + 1), c = new THREE.Vector3().fromBufferAttribute(ip, f + 2);
          const nrm = b.clone().sub(a).cross(c.clone().sub(a)).normalize(); const ny = nrm.y, lit = Math.max(0, nrm.x * sd.x + nrm.z * sd.z) * 0.6 + Math.max(0, ny) * 0.5;
          const col = bot.clone().lerp(mid, Math.min(1, lit * 1.4)).lerp(top, Math.max(0, Math.min(1, lit * 1.6 - 0.5)));
          cl.tri([a.x, a.y, a.z], [b.x, b.y, b.z], [c.x, c.y, c.z], col);
        }
        cl.pop();
      }
    }
    out.clouds = new THREE.Mesh(cl.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  }

  out.land = new THREE.Mesh(land.geo(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
  out.glow = new THREE.Mesh(glow.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  out.eiff = eiff;
  return out;
}

// ---------- color del terreno ----------
const PAL = {
  sand: C('#d8b98a'), foam: C('#f6e8d6'), seabed: C('#5a4a58'),
  m_green: C('#4d6b3a'), m_rock: C('#a38c6f'), m_high: C('#8f8794'),
  i_gold: C('#b99c4a'), i_olive: C('#728240'), i_terra: C('#9c6446'),
  f_green: C('#5f8f3e'), f_lav: C('#7b57a8'), f_wheat: C('#d3b04c'), f_sun: C('#e2a826'), f_dark: C('#43702f'),
  s_ochre: C('#c9823f'), s_red: C('#a24a2c'), s_olive: C('#707a39'),
  p_green: C('#5a8c4a'), p_ochre: C('#cba45d'), p_cliff: C('#b4562f'),
};
const _c1 = new THREE.Color(), _c2 = new THREE.Color();
function palCountry(i, out, x, z, h, sl, d, r) {
  switch (i) {
    case 0: out.copy(PAL.m_green).lerp(PAL.m_rock, Math.min(1, sstep(4, 22, h) + sl * 0.6)); if (h > 40) out.lerp(PAL.m_high, sstep(40, 60, h)); break;
    case 1: { const s = Math.sin(x * 0.35 + z * 0.22) > 0.1 ? 1 : 0; out.copy(PAL.i_gold).lerp(PAL.i_olive, s * 0.8 + fbm(x * .02, z * .02, 4) * .3); out.lerp(PAL.i_terra, sstep(12, 30, h) + sl * .5); break; }
    case 2: { const f = hash(Math.floor(x / 38), Math.floor(z / 46), 21); const st = Math.sin(x * 0.9) > 0 ? 1 : 0.82; if (f > 0.72) out.copy(PAL.f_lav).multiplyScalar(st); else if (f > 0.5) out.copy(PAL.f_wheat); else if (f > 0.4) out.copy(PAL.f_sun); else if (f > 0.2) out.copy(PAL.f_green); else out.copy(PAL.f_dark); break; }
    case 3: { const q = hash(Math.floor(x / 26), Math.floor(z / 34), 31); out.copy(q > 0.7 ? C('#e3b35e') : q > 0.45 ? PAL.s_ochre : q > 0.25 ? PAL.s_olive : PAL.s_red).lerp(PAL.s_red, fbm(x * .015, z * .015, 8) * 0.5); if (Math.sin(z * 0.5 + x * 0.1) > 0.5) out.lerp(PAL.s_olive, 0.45); out.lerp(PAL.s_red, sl * 0.8); break; }
    default: out.copy(PAL.p_green).lerp(PAL.p_ochre, fbm(x * .02, z * .02, 2) * 0.9); if (d < 28 && h > 2.5) out.lerp(PAL.p_cliff, 0.8); out.lerp(PAL.p_cliff, sl * 0.6);
  }
}
function terrainColor(out, x, z, h, sl, r) {
  const u = -z, w = ZW(u), d = x - (pathX(u) + offc(u));
  if (h < -0.6) { out.copy(PAL.seabed); return; }
  if (h < 0.5) { out.copy(PAL.foam).lerp(PAL.sand, sstep(-0.2, 0.5, h)); return; }
  out.setRGB(0, 0, 0);
  for (let i = 0; i < 5; i++) { if (w[i] < 0.01) continue; palCountry(i, _c1, x, z, h, sl, d, r); out.r += _c1.r * w[i]; out.g += _c1.g * w[i]; out.b += _c1.b * w[i]; }
  if (h < 1.7 && w[2] < 0.5) out.lerp(PAL.sand, sstep(1.7, 0.7, h) * 0.9);
  // sitios urbanos: tierra clara
  for (const s of SX) { const dd = Math.hypot(x - s.x, z - s.z); if (dd < s.r) out.lerp(C('#8a7660'), 0.45 * sstep(s.r, s.r * .5, dd)); }
  out.multiplyScalar(1.12 * (0.86 + r * 0.26));
}
