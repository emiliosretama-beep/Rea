import * as THREE from "three";
import { Builder } from "./builder";
import { clamp, fbm, hash2, mulberry32, sstep } from "./noise";
import { COAST_M, COAST_P, RIVER_F, colorUD, heightUD, pathX } from "./terrain";

export const CHUNK = 200;
export const D_MIN = -200;
export const D_MAX = 2200;
export const NCH = (D_MAX - D_MIN) / CHUNK;

export type Chunk = {
  terrain: THREE.BufferGeometry;
  sea: THREE.BufferGeometry;
  props: THREE.BufferGeometry | null;
  glow: THREE.BufferGeometry | null;
  bounds: [number, number];
};
export type World = {
  chunks: Chunk[];
  windmills: { x: number; y: number; z: number; ry: number }[];
  lighthouse: { x: number; y: number; z: number };
  balloons: { x: number; y: number; z: number; color: string }[];
  clouds: THREE.BufferGeometry;
};

// ---------------- terreno ----------------
const CS = 10;
const U0 = -420;
const NU = 84;
const vertex = (i: number, j: number): [number, number, number] => {
  const jx = (hash2(i * 3 + 1, j * 7 + 2) - 0.5) * CS * 0.7;
  const jz = (hash2(i * 5 + 3, j * 11 + 4) - 0.5) * CS * 0.7;
  const u = U0 + i * CS + jx;
  const d = D_MIN + j * CS + jz;
  return [u, d, heightUD(u, d)];
};

const buildTerrain = (k: number) => {
  const j0 = (k * CHUNK) / CS;
  const j1 = ((k + 1) * CHUNK) / CS;
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const tri = (a: number[], b: number[], cc: number[], fi: number) => {
    const cu = (a[0] + b[0] + cc[0]) / 3;
    const cd = (a[1] + b[1] + cc[1]) / 3;
    const ch = (a[2] + b[2] + cc[2]) / 3;
    const rgb = colorUD(cu, cd, ch);
    c.setRGB(rgb[0], rgb[1], rgb[2], THREE.SRGBColorSpace);
    const s = 1 + (hash2(fi, 91) - 0.5) * 0.14;
    for (const v of [a, cc, b]) {
      pos.push(pathX(v[1]) + v[0], v[2], -v[1]);
      col.push(c.r * s, c.g * s, c.b * s);
    }
  };
  for (let j = j0; j < j1; j++) {
    for (let i = 0; i < NU; i++) {
      const a = vertex(i, j), b = vertex(i + 1, j), cc = vertex(i, j + 1), d = vertex(i + 1, j + 1);
      const fi = j * 1000 + i;
      if ((i + j) % 2 === 0) {
        tri(a, cc, b, fi * 2);
        tri(b, cc, d, fi * 2 + 1);
      } else {
        tri(a, cc, d, fi * 2);
        tri(a, d, b, fi * 2 + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
};

const SC = 22;
const buildSea = (k: number) => {
  const j0 = (k * CHUNK) / SC;
  const j1 = Math.ceil(((k + 1) * CHUNK) / SC);
  const pos: number[] = [];
  const col: number[] = [];
  const c = new THREE.Color();
  const v = (i: number, j: number): [number, number, number] => {
    const u = -900 + i * SC;
    const d = D_MIN + j * SC;
    const x = pathX(d) + u;
    return [x, (hash2(i, j) - 0.5) * 0.9, -d];
  };
  for (let j = j0; j < j1; j++) {
    for (let i = 0; i < 82; i++) {
      const a = v(i, j), b = v(i + 1, j), cc = v(i, j + 1), d = v(i + 1, j + 1);
      for (const t of [[a, cc, b], [b, cc, d]]) {
        const s = 1 + (hash2(i * 13 + j, t[0][0] | 0) - 0.5) * 0.28;
        c.set("#2582b6");
        for (const p of [t[0], t[2], t[1]]) {
          pos.push(p[0], p[1], p[2]);
          col.push(c.r * s, c.g * s, c.b * s);
        }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
};

// ---------------- props ----------------
const PASTEL = ["#f2e4c8", "#f0b38a", "#eaa59c", "#e3bd6a", "#f5efe4", "#e8a073", "#d9c3a0"];
const TERRA = ["#c4552f", "#b94a28", "#d06a3a"];

export const buildWorld = (): World => {
  const props: Builder[] = [];
  const glow: Builder[] = [];
  for (let i = 0; i < NCH; i++) {
    props.push(new Builder());
    glow.push(new Builder());
  }
  const chunkOf = (d: number) => clamp(Math.floor((d - D_MIN) / CHUNK), 0, NCH - 1);
  const P = (d: number) => props[chunkOf(d)];
  const G = (d: number) => glow[chunkOf(d)];
  const wx = (u: number, d: number) => pathX(d) + u;
  const H = (u: number, d: number) => heightUD(u, d);
  const rng = mulberry32(2024);
  const rr = (a: number, b: number) => a + (b - a) * rng();
  const pick = <T,>(a: T[]) => a[Math.floor(rng() * a.length) % a.length];

  const windmills: World["windmills"] = [];
  const balloons: World["balloons"] = [];

  // ----- utilidades de construccion -----
  const window3 = (d: number, x: number, y: number, z: number, w: number, h: number, dd: number, ry: number, rows: number, p = 0.6) => {
    // ventanas encendidas en las caras +z y +x (mirando hacia la camara y al sol poniente)
    const cs = Math.cos(ry), sn = Math.sin(ry);
    for (let r = 0; r < rows; r++) {
      const yy = y + 1.8 + r * 2.6;
      if (yy + 1 > y + h - 0.4) break;
      const nx = Math.max(1, Math.floor(w / 2.2));
      for (let i = 0; i < nx; i++) {
        if (rng() > p) continue;
        const lx = -w / 2 + (i + 0.5) * (w / nx);
        const lz = dd / 2 + 0.06;
        G(d).box(x + lx * cs + lz * sn, yy, z - lx * sn + lz * cs, 0.9, 1.1, 0.12, "#ffcf7a", ry, 0.15);
      }
    }
  };
  const house = (u: number, d: number, w: number, h: number, dd: number, wall: string, roofC: string | null, ry: number, rows = 0) => {
    const x = wx(u, d), z = -d;
    const c = Math.cos(ry), s = Math.sin(ry);
    let hmin = Infinity;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const lu = u + (a * w * c + b * dd * s) / 2;
      const ld = d + (-a * w * s + b * dd * c) / 2 * -1;
      hmin = Math.min(hmin, H(lu, ld));
    }
    const base = hmin - 6;
    const hc = H(u, d);
    const tot = h + (hc - base);
    P(d).box(x, base, z, w, tot, dd, wall, ry);
    const top = base + tot;
    if (roofC) P(d).roof(x, top, z, w + 0.5, dd + 0.5, Math.min(w, dd) * 0.45, roofC, ry);
    else P(d).box(x, top, z, w + 0.3, 0.35, dd + 0.3, "#d8cbb4", ry);
    if (rows > 0) window3(d, x, base + (hc - base), z, w, h, dd, ry, rows);
    return top;
  };
  const tree = (kind: string, u: number, d: number, s = 1) => {
    const x = wx(u, d), z = -d, y = H(u, d) - 0.3;
    const B = P(d);
    switch (kind) {
      case "round":
        B.cyl(x, y, z, 0.25 * s, 0.35 * s, 2.2 * s, 5, "#6b4a2f");
        B.ball(x, y + 3.2 * s, z, 1.7 * s, pick(["#4f8a3c", "#5c9a45", "#477f37"]), 1.05, 0);
        break;
      case "pine":
        B.cyl(x, y, z, 0.2 * s, 0.3 * s, 1.6 * s, 5, "#5b3f2a");
        B.cone(x, y + 1.2 * s, z, 1.6 * s, 3.2 * s, 6, "#2f6a3a");
        B.cone(x, y + 3.2 * s, z, 1.2 * s, 2.8 * s, 6, "#357541");
        break;
      case "cypress":
        B.cone(x, y, z, 0.95 * s, 8.5 * s, 6, "#2d5a31");
        break;
      case "olive":
        B.cyl(x, y, z, 0.2 * s, 0.3 * s, 1.2 * s, 5, "#6e5a44");
        B.ball(x, y + 1.9 * s, z, 1.5 * s, pick(["#8b9a5c", "#7e8f54", "#97a56a"]), 0.8, 0);
        break;
      case "palm":
        B.cyl(x, y, z, 0.22 * s, 0.34 * s, 6.5 * s, 5, "#8b6a45");
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          B.box(x + Math.cos(a) * 1.4 * s, y + 6.4 * s, z + Math.sin(a) * 1.4 * s, 3.2 * s, 0.2, 0.9 * s, "#3f8a3a", -a);
        }
        break;
    }
  };
  const flag = (u: number, d: number, stripes: [string, number][], vertical: boolean, fw = 13, fh = 8.5, mast = 30) => {
    const x = wx(u, d), z = -d, y = H(u, d) - 0.5;
    const B = P(d);
    B.cyl(x, y, z, 0.18, 0.26, mast, 6, "#d8d4cc");
    B.ball(x, y + mast + 0.4, z, 0.45, "#e8c45a");
    let off = 0;
    for (const [c, f] of stripes) {
      if (vertical) {
        const w = fw * f;
        B.box(x + 0.2 + off + w / 2, y + mast - fh - 0.5, z, w, fh, 0.35, c, 0, 0.02);
        off += w;
      } else {
        const h = fh * f;
        B.box(x + 0.2 + fw / 2, y + mast - 0.5 - off - h, z, fw, h, 0.35, c, 0, 0.02);
        off += h;
      }
    }
  };
  const lamp = (d: number, x: number, y: number, z: number, s = 0.5, color = "#ffd27a") => G(d).box(x, y, z, s, s, s, color, 0, 0.1);

  // =====================================================
  // MONACO (d 0..400): ciudad pastel en ladera, puerto con yates, palacio, casino
  // =====================================================
  for (let d = -40; d < 460; d += 8.5) {
    for (let u = -90; u < 60; u += 9.5) {
      const uu = u + rr(-3, 3), dd = d + rr(-3, 3);
      const cu = COAST_M(dd);
      if (uu > cu - 27) continue;
      const h = H(uu, dd);
      if (h < 2.5 || h > 80) continue;
      if (Math.hypot(H(uu + 4, dd) - H(uu - 4, dd), H(uu, dd + 4) - H(uu, dd - 4)) / 8 > 0.42) continue;
      const near = 1 - sstep(8, 75, h);
      if (rng() > 0.18 + 0.8 * near) continue;
      const wall = pick(PASTEL);
      const bh = rr(6, 13) + near * rr(0, 14);
      house(uu, dd, rr(6.5, 10), bh, rr(6.5, 10), wall, rng() < 0.7 ? pick(TERRA) : null, pick([0, 0.1, -0.1, 0.25]), 5);
      if (rng() < 0.22) tree("palm", uu + rr(4, 7), dd + rr(-4, 4), rr(0.9, 1.2));
    }
  }
  // rascacielos modernos (Fontvieille)
  for (let i = 0; i < 6; i++) {
    const dd = 60 + i * 55 + rr(-10, 10);
    const uu = COAST_M(dd) - 30 - rr(0, 5);
    house(uu, dd, 9, rr(18, 28), 9, "#ece6da", null, 0, 12);
  }
  // Casino de Monte Carlo
  {
    const d = 150, u = COAST_M(d) - 36;
    house(u, d, 30, 11, 15, "#f3ead2", "#7a8f86", 0, 3);
    for (const sx of [-1, 1]) {
      const x = wx(u + sx * 12, d - 4), z = -(d - 4);
      const y = H(u + sx * 12, d - 4);
      P(d).cyl(x, y - 1, z, 3.4, 3.8, 21, 8, "#f3ead2");
      P(d).cone(x, y + 20, z, 4.2, 5, 8, "#3f9a8a");
      lamp(d, x, y + 12, z + 3.5, 0.8);
    }
    for (let i = 0; i < 10; i++) lamp(d, wx(u - 13.5 + i * 3, d + 1), H(u, d) + 6, -(d + 8), 0.45);
  }
  // Palacio del Principe sobre la roca
  {
    const d = 285, u = COAST_M(d) - 26;
    const h = H(u, d);
    P(d).box(wx(u, d), h - 1, -d, 36, 7, 20, "#d9b98f", 0);
    P(d).box(wx(u, d), h + 6, -d, 30, 8, 15, "#f1ddc3", 0);
    P(d).roof(wx(u, d), h + 14, -d, 31, 16, 3, "#c4552f");
    P(d).cyl(wx(u - 12, d - 2), h + 14, -(d - 2), 3, 3.4, 15, 8, "#ead3b5");
    P(d).cone(wx(u - 12, d - 2), h + 29, -(d - 2), 4, 4.5, 8, "#b94a28");
    for (let i = 0; i < 8; i++) P(d).box(wx(u - 14 + i * 4, d), h + 14.2, -(d - 8), 2, 1.6, 0.8, "#ead3b5");
    for (let i = 0; i < 6; i++) lamp(d, wx(u - 10 + i * 4, d), h + 8.5, -(d - 7.7), 0.7);
    flag(u + 8, d + 6, [["#d1202f", 0.5], ["#ffffff", 0.5]], false, 12, 8, 24);
  }
  // Puerto Hercules: yates y botes
  for (let i = 0; i < 26; i++) {
    const dd = rr(20, 400), uu = COAST_M(dd) + rr(14, 70);
    if (H(uu, dd) > -3) continue;
    const x = wx(uu, dd), z = -dd, ry = rr(-0.5, 0.5);
    P(dd).box(x, 0, z, 3.4, 1.2, 11, "#f7f4ee", ry);
    P(dd).box(x - Math.sin(ry) * -0.5, 1.2, z, 2.6, 1.3, 5, "#ffffff", ry);
    P(dd).box(x, 1.6, z + 1, 2, 0.5, 2.2, "#2a4a63", ry);
    if (i % 3 === 0) P(dd).box(x, 0.2, z + 6.3, 1, 0.4, 1.8, "#e5463a", ry);
  }
  // muelle y farolas en el puerto
  for (let d = 30; d < 380; d += 10) {
    const u = COAST_M(d) - 25;
    lamp(d, wx(u, d), H(u, d) + 3.4, -d, 0.5);
  }

  // =====================================================
  // ITALIA (d 400..800): colinas doradas, cipreses, villas, Coliseo, Torre de Pisa
  // =====================================================
  for (let d = 380; d < 840; d += 7) {
    for (let u = -170; u < 170; u += 14) {
      const uu = u + rr(-5, 5), dd = d + rr(-3, 3);
      const h = H(uu, dd);
      if (h < 3) continue;
      const r = rng();
      if (r < 0.2) tree("cypress", uu, dd, rr(0.8, 1.25));
      else if (r < 0.3) tree("olive", uu, dd);
      else if (r < 0.34) tree("pine", uu, dd, 1.2);
    }
  }
  // hileras de cipreses (avenidas)
  for (const [u0, d0] of [[-60, 450], [70, 640], [-95, 740]] as [number, number][]) {
    for (let i = 0; i < 14; i++) tree("cypress", u0 + i * 1.5, d0 + i * 7, 1.15);
  }
  // villas toscanas
  for (let n = 0; n < 34; n++) {
    const d = rr(400, 830), u = rr(-150, 150);
    if (Math.abs(u) < 14 || H(u, d) < 3) continue;
    const wall = pick(["#efe0b8", "#e9cf9a", "#f1e7d0"]);
    const w = rr(8, 13);
    house(u, d, w, rr(5, 7), rr(6, 8), wall, pick(TERRA), rr(-0.4, 0.4), 2);
    if (rng() < 0.6) P(d).cyl(wx(u + w * 0.5, d), H(u, d) - 1, -d, 1.5, 1.7, rr(9, 12), 7, wall);
    for (let k = 0; k < 4; k++) tree("cypress", u + rr(-9, 9), d + rr(-9, 9), 1.1);
  }
  // pueblo en la ladera
  for (let n = 0; n < 60; n++) {
    const d = 600 + rr(-70, 70) + 150 * (n % 2), u = 90 + rr(-24, 24);
    if (H(u, d) < 3) continue;
    house(u, d, rr(5, 8), rr(5, 9), rr(5, 8), pick(["#efdcb0", "#e6c28a", "#f3e9d3", "#e9b98a"]), pick(TERRA), rr(-0.3, 0.3), 2);
  }
  // Coliseo
  {
    const d = 560, u = -44;
    const x = wx(u, d), z = -d, y = H(u, d) - 1;
    P(d).cylOpen(x, y, z, 21, 17, 44, "#d9bd8e", 0.3, Math.PI * 2 - 1.4);
    P(d).cylOpen(x, y, z, 16, 13, 36, "#bfa076", 0.3, Math.PI * 2 - 1.4);
    P(d).cyl(x, y + 0.1, z, 15.8, 15.8, 0.3, 28, "#c79a5a");
    for (let t = 0; t < 3; t++) {
      for (let i = 0; i < 44; i++) {
        const a = 0.3 + (i / 44) * (Math.PI * 2 - 1.4);
        const rad = 21.1;
        P(d).box(x + Math.sin(a) * rad, y + 1 + t * 5.3, z + Math.cos(a) * rad, 2.2, 3.4, 0.4, "#6b4a35", a, 0.05);
      }
    }
    for (let i = 0; i < 20; i++) {
      const a = 0.3 + (i / 20) * (Math.PI * 2 - 1.4);
      lamp(d, x + Math.sin(a) * 16.2, y + 5 + (i % 2) * 5, z + Math.cos(a) * 16.2, 0.5);
    }
    flag(u + 26, d + 8, [["#2b9a4a", 1 / 3], ["#ffffff", 1 / 3], ["#d6252f", 1 / 3]], true, 12, 8, 26);
    // foro romano: columnas
    for (let i = 0; i < 10; i++) P(d).cyl(x + 26 + (i % 5) * 4, y, z - 20 - Math.floor(i / 5) * 5, 0.6, 0.7, 7, 6, "#e6dcc8");
  }
  // Torre de Pisa, catedral y baptisterio
  {
    const d = 690, u = 26;
    const x0 = wx(u, d), z0 = -d, y0 = H(u, d) - 1;
    for (let t = 0; t < 8; t++) {
      P(d).cyl(x0 + t * 0.45, y0 + t * 3.1, z0, 3.6, 3.8, 3.15, 12, t % 2 ? "#ece3d0" : "#f6efe0");
      if (t > 0 && t < 7) P(d).cyl(x0 + t * 0.45, y0 + t * 3.1 + 0.2, z0, 3.95, 3.95, 0.5, 12, "#cbbd9f");
    }
    P(d).cyl(x0 + 8 * 0.45, y0 + 8 * 3.1, z0, 2.4, 2.8, 3, 10, "#d9ccb0");
    P(d).cone(x0 + 8 * 0.45 + 0.1, y0 + 8 * 3.1 + 3, z0, 2.5, 2.2, 10, "#9a8a70");
    house(u - 18, d - 4, 36, 14, 10, "#f3ecdc", "#b0a58f", 0, 3);
    P(d).cyl(wx(u - 12, d + 16), H(u, d) - 1, -(d + 16), 5, 5.5, 11, 14, "#f1e8d4");
    P(d).ball(wx(u - 12, d + 16), H(u, d) + 11, -(d + 16), 5, "#a9c0b4", 0.8, 1);
    for (let i = 0; i < 6; i++) lamp(d, x0 - 22 + i * 4, y0 + 7, z0 - 5.6, 0.7);
  }

  // =====================================================
  // FRANCIA (d 800..1200): Paris, Torre Eiffel, Arco del Triunfo, Sena, lavanda, globos
  // =====================================================
  for (let d = 790; d < 1220; d += 7) {
    for (let u = -190; u < 190; u += 16) {
      const uu = u + rr(-6, 6), dd = d + rr(-3, 3);
      if (H(uu, dd) < 1.5) continue;
      const r = rng();
      if (r < 0.1) tree("round", uu, dd, rr(0.9, 1.3));
      else if (r < 0.13) tree("pine", uu, dd, 1.1);
    }
  }
  // alamos alineados y setos
  for (let i = 0; i < 20; i++) {
    tree("cypress", 100, 840 + i * 7, 0.9);
    tree("cypress", -105, 1090 + i * 5, 0.9);
  }
  // Paris: manzanas con mansardas
  for (let d = 930; d < 1100; d += 15) {
    for (let u = -130; u < 90; u += 15) {
      const uu = u + rr(-2, 2), dd = d + rr(-2, 2);
      const rv = RIVER_F(dd);
      if (Math.abs(uu - rv) < 30) continue;
      if (Math.hypot(uu - (RIVER_F(1000) - 62), dd - 1000) < 34) continue;
      if (H(uu, dd) < 1.5) continue;
      const w = 12, dep = 12;
      house(uu, dd, w, rr(8, 12), dep, pick(["#f1e6cf", "#eadcc0", "#f4efe3"]), "#93a3b8", 0, 3);
    }
  }
  // Torre Eiffel
  {
    const d = 1000, u = RIVER_F(1000) - 62;
    const cx = wx(u, d), cz = -d, y0 = H(u, d) - 1;
    const B = P(d);
    const V = (x: number, y: number, z: number) => new THREE.Vector3(cx + x, y0 + y, cz + z);
    const col = "#7a6048";
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        B.beam(V(sx * 13, 0, sz * 13), V(sx * 6.2, 26, sz * 6.2), 1.5, col);
        B.beam(V(sx * 11.5, 0, sz * 11.5), V(sx * 5.6, 26, sz * 5.6), 0.9, col);
        B.beam(V(sx * 6.2, 26, sz * 6.2), V(sx * 2.4, 56, sz * 2.4), 1.1, col);
        B.beam(V(sx * 2.4, 56, sz * 2.4), V(0, 90, 0), 0.7, col);
      }
    }
    // arcos de la base
    for (const s of [-1, 1]) {
      let prev = V(s * 13, 0, 0);
      for (let i = 1; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        const p = V(s * (13 - 6.8 * (i / 8)), 7 + 12 * Math.sin(a), 0);
        B.beam(prev, p, 0.7, col);
        prev = p;
      }
      let prev2 = V(0, 0, s * 13);
      for (let i = 1; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        const p = V(0, 7 + 12 * Math.sin(a), s * (13 - 6.8 * (i / 8)));
        B.beam(prev2, p, 0.7, col);
        prev2 = p;
      }
    }
    // cruces
    for (const sx of [-1, 1]) {
      B.beam(V(sx * 9.4, 12, -9.4), V(sx * 9.4, 12, 9.4), 0.5, col);
      B.beam(V(-9.4, 12, sx * 9.4), V(9.4, 12, sx * 9.4), 0.5, col);
      B.beam(V(sx * 4, 40, -4), V(sx * 4, 40, 4), 0.5, col);
      B.beam(V(-4, 40, sx * 4), V(4, 40, sx * 4), 0.5, col);
    }
    B.box(cx, y0 + 25.5, cz, 14, 1.6, 14, "#8a6c50");
    B.box(cx, y0 + 55.5, cz, 7.4, 1.4, 7.4, "#8a6c50");
    B.box(cx, y0 + 70, cz, 3, 1.2, 3, "#8a6c50");
    B.cone(cx, y0 + 74, cz, 0.7, 20, 5, "#6e553e");
    // luces doradas
    const g = G(d);
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        const y = t * 55;
        const rad = t < 0.47 ? 13 - 6.8 * (y / 26) : 6.2 - 3.8 * ((y - 26) / 30);
        g.box(cx + sx * (rad - 0.4), y0 + y, cz + sz * (rad - 0.4), 0.7, 0.7, 0.7, "#ffc55a", 0, 0.1);
      }
    }
    g.box(cx, y0 + 94, cz, 1.4, 1.4, 1.4, "#ffe9a8");
    g.box(cx, y0 + 26.6, cz + 7.2, 12, 0.5, 0.2, "#ffd27a");
    flag(u + 30, d + 14, [["#1f3f9a", 1 / 3], ["#ffffff", 1 / 3], ["#d6252f", 1 / 3]], true, 12, 8, 26);
    // Campo de Marte: jardines
    for (let i = 0; i < 12; i++) tree("round", u + 24 + (i % 2) * 5, d - 30 + i * 8, 1);
  }
  // Arco del Triunfo
  {
    const d = 960, u = RIVER_F(960) + 95;
    const x = wx(u, d), z = -d, y = H(u, d) - 1;
    P(d).box(x - 5, y, z, 4, 14, 8, "#e9dcc2");
    P(d).box(x + 5, y, z, 4, 14, 8, "#e9dcc2");
    P(d).box(x, y + 10, z, 14, 5, 8, "#eadfc6");
    P(d).box(x, y + 15, z, 15, 1, 9, "#d6c9ad");
    lamp(d, x, y + 7, z + 4.2, 0.9);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; lamp(d, x + Math.cos(a) * 20, y + 1.6, z + Math.sin(a) * 20, 0.5); }
  }
  // granjas, pajares y casas de piedra
  for (let n = 0; n < 40; n++) {
    const d = rr(1070, 1210), u = rr(-170, 170);
    if (Math.abs(u - RIVER_F(d)) < 30 || H(u, d) < 1.5) continue;
    house(u, d, rr(8, 12), rr(5, 7), rr(7, 9), pick(["#e9dcc0", "#d9c9a6"]), "#5d6b7a", rr(-0.3, 0.3), 2);
    P(d).cyl(wx(u + 11, d), H(u, d), -d, 2.3, 2.4, 3.2, 8, "#e0c26a");
    P(d).cone(wx(u + 11, d), H(u, d) + 3.2, -d, 2.6, 2.2, 8, "#c9a24d");
  }
  for (let n = 0; n < 30; n++) {
    const d = rr(1080, 1200), u = rr(-190, 190);
    if (H(u, d) < 2) continue;
    P(d).cyl(wx(u, d), H(u, d) - 0.3, -d, 1.8, 1.9, 2.2, 7, "#d7b865");
  }
  // globos aerostaticos
  const BALL = ["#e5463a", "#f2b632", "#3a8fd0", "#ea6a9c", "#4cae6a", "#f58a2a"];
  [[-40, 1080, 60], [38, 1115, 74], [-95, 1150, 52], [95, 1130, 66], [10, 1050, 85], [-20, 1190, 58]].forEach(([u, d, y], i) => {
    balloons.push({ x: wx(u, d), y: y + H(u, d) * 0.2, z: -d, color: BALL[i % BALL.length] });
  });

  // =====================================================
  // ESPANA (d 1200..1600): mesetas, molinos, Sagrada Familia, plaza de toros
  // =====================================================
  for (let d = 1190; d < 1640; d += 6.5) {
    for (let u = -190; u < 190; u += 12) {
      const uu = u + rr(-5, 5), dd = d + rr(-3, 3);
      if (H(uu, dd) < 4) continue;
      const g = fbm(uu * 0.02 + 50, dd * 0.02);
      if (g > 0.62 && rng() < 0.7) tree("olive", uu, dd, rr(0.8, 1.2));
      else if (rng() < 0.03) tree("cypress", uu, dd, 1);
    }
  }
  // molinos de viento (Don Quijote) en la cresta
  [[-70, 1285], [-40, 1310], [-100, 1335], [-62, 1268], [-85, 1358]].forEach(([u, d]) => {
    const x = wx(u, d), z = -d, y = H(u, d) - 1;
    P(d).cyl(x, y, z, 2.4, 3.6, 12, 9, "#f2ede2");
    P(d).cone(x, y + 12, z, 3.6, 4.2, 9, "#8a5a38");
    P(d).box(x, y + 2, z + 3.4, 1.2, 2, 0.3, "#5a3c28");
    windmills.push({ x, y: y + 11, z: z + 3.3, ry: 0 });
  });
  // La Sagrada Familia
  {
    const d = 1435, u = 8;
    const x0 = wx(u, d), z0 = -d, y0 = H(u, d) - 1;
    const stone = "#dcb98a", stone2 = "#cfa673";
    P(d).box(x0, y0, z0, 34, 14, 22, stone);
    P(d).roof(x0, y0 + 14, z0, 34, 22, 6, "#a8896a");
    const tw = [[-13, -7, 28], [-8, -7, 34], [-3, -7, 38], [3, -7, 38], [8, -7, 34], [13, -7, 28], [-10, 7, 30], [10, 7, 30]];
    tw.forEach(([ox, oz, th], i) => {
      P(d).cyl(x0 + ox, y0 + 10, z0 + oz, 1.4, 2.0, th, 8, i % 2 ? stone : stone2);
      P(d).cyl(x0 + ox, y0 + 10 + th, z0 + oz, 0.6, 1.5, 3, 8, stone2);
      P(d).ball(x0 + ox, y0 + 10 + th + 4.2, z0 + oz, 1.3, i % 3 === 0 ? "#e1853a" : "#e6c75a", 1.3, 0);
      lamp(d, x0 + ox, y0 + 10 + th * 0.6, z0 + oz + 2.1, 0.6);
    });
    // torre central
    P(d).cyl(x0, y0 + 12, z0 + 1, 2.2, 3.4, 42, 8, stone);
    P(d).cone(x0, y0 + 54, z0 + 1, 2.6, 12, 8, "#d8c27a");
    P(d).box(x0, y0 + 66, z0 + 1, 0.4, 5, 0.4, "#f2e9c6");
    P(d).box(x0, y0 + 69.5, z0 + 1, 3, 0.4, 0.4, "#f2e9c6");
    for (let i = 0; i < 5; i++) lamp(d, x0 - 10 + i * 5, y0 + 6, z0 + 11.3, 1.0);
    flag(u - 36, d + 8, [["#c8202b", 0.25], ["#f4c430", 0.5], ["#c8202b", 0.25]], false, 14, 9, 28);
  }
  // ciudad blanca con tejados rojos alrededor
  for (let n = 0; n < 150; n++) {
    const d = 1435 + rr(-120, 120), u = 8 + rr(-110, 110);
    if (Math.abs(u - 8) < 28 && Math.abs(d - 1435) < 22) continue;
    if (H(u, d) < 4) continue;
    house(u, d, rr(6, 10), rr(5, 10), rr(6, 10), pick(["#f6f0e4", "#f1e2c8", "#f0d4a8", "#e9c08b"]), pick(["#c0482a", "#b13e22", "#cf5a30"]), pick([0, 0, 0.15, -0.15]), 3);
  }
  // plaza de toros
  {
    const d = 1520, u = 70;
    const x = wx(u, d), z = -d, y = H(u, d) - 1;
    P(d).cyl(x, y, z, 17, 18, 11, 26, "#d99a5c");
    P(d).cyl(x, y + 11, z, 18.4, 18.4, 1.2, 26, "#b8532f");
    P(d).cyl(x, y + 10.5, z, 13.5, 13.5, 0.4, 24, "#d6b074");
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; lamp(d, x + Math.sin(a) * 18.2, y + 7, z + Math.cos(a) * 18.2, 0.6); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; P(d).box(x + Math.sin(a) * 18.1, y + 2, z + Math.cos(a) * 18.1, 2.4, 4, 0.5, "#8a3a26", a); }
  }

  // =====================================================
  // PORTUGAL (d 1600..2000): faro, Torre de Belem, puente 25 de Abril, Lisboa, oceano
  // =====================================================
  for (let d = 1590; d < 1930; d += 7) {
    for (let u = -140; u < 200; u += 14) {
      const uu = u + rr(-5, 5), dd = d + rr(-3, 3);
      if (H(uu, dd) < 4) continue;
      const r = rng();
      if (r < 0.14) tree("pine", uu, dd, rr(1, 1.5));
      else if (r < 0.18) tree("round", uu, dd, 1);
    }
  }
  // Faro
  {
    const d = 1640, u = COAST_P(d) + 22;
    const x = wx(u, d), z = -d, y = H(u, d) - 1;
    for (let t = 0; t < 5; t++) P(d).cyl(x, y + t * 5, z, 2.9 - t * 0.2, 3.2 - t * 0.2, 5.05, 10, t % 2 ? "#f6f1e6" : "#d6392e");
    P(d).cyl(x, y + 25, z, 3.9, 3.6, 1, 10, "#2a2a2f");
    P(d).cyl(x, y + 26, z, 1.8, 1.9, 3.2, 10, "#ffe6a0");
    P(d).cone(x, y + 29.2, z, 2.8, 3, 10, "#d6392e");
    G(d).cyl(x, y + 26, z, 1.7, 1.7, 3, 10, "#ffe9a8");
    P(d).box(x + 8, y - 0.5, z + 3, 9, 5, 7, "#f6f1e6");
    P(d).roof(x + 8, y + 4.5, z + 3, 9.8, 7.8, 3, "#c4552f");
    flag(u + 24, d - 6, [["#0b6b3a", 0.4], ["#d6252f", 0.6]], true, 14, 9, 26);
  }
  // Torre de Belem
  {
    const d = 1668, u = COAST_P(d) + 6;
    const x = wx(u, d), z = -d, y = Math.max(0, H(u, d)) - 0.5;
    P(d).box(x, y - 2, z, 12, 5, 12, "#e6d7b3");
    P(d).box(x, y + 3, z, 8, 14, 8, "#efe2c2");
    P(d).box(x, y + 17, z, 9.4, 1, 9.4, "#d8c8a3");
    P(d).cyl(x, y + 18, z, 2.4, 2.6, 4, 8, "#efe2c2");
    P(d).cone(x, y + 22, z, 2.8, 3, 8, "#c9a86a");
    for (const [ox, oz] of [[-4.4, -4.4], [4.4, -4.4], [4.4, 4.4], [-4.4, 4.4]]) {
      P(d).cyl(x + ox, y + 17, z + oz, 1, 1.2, 3, 6, "#efe2c2");
      P(d).cone(x + ox, y + 20, z + oz, 1.3, 1.6, 6, "#c9a86a");
    }
    for (let i = 0; i < 5; i++) lamp(d, x - 3.2 + i * 1.6, y + 9, z + 4.1, 0.6);
    P(d).box(x - 8, y - 1.2, z + 12, 3, 2, 18, "#d9c8a0", 0.4); // pasarela
  }
  // Puente 25 de Abril (suspension, rojo) a lo largo del recorrido
  {
    const dA = 1672, dB = 1825, deckY = 17;
    const uc = (_d: number) => -40; // pasillo cerca del centro
    const red = "#d6392e";
    const cx = (d: number) => wx(uc(d), d);
    for (let d = dA; d < dB; d += 7) {
      const B = P(d);
      B.box(cx(d), deckY, -d - 3.5, 15, 1.1, 8, "#5b5a60");
      B.box(cx(d), deckY + 0.55, -d - 3.5, 0.5, 0.2, 7.5, "#f1d070");
      B.box(cx(d) - 7.5, deckY + 1, -d - 3.5, 0.5, 1.1, 8, red);
      B.box(cx(d) + 7.5, deckY + 1, -d - 3.5, 0.5, 1.1, 8, red);
    }
    const towers = [1712, 1782];
    for (const dt of towers) {
      const B = P(dt);
      for (const sx of [-1, 1]) {
        B.box(cx(dt) + sx * 8.5, 2, -dt, 1.9, 56, 1.9, red);
      }
      for (const yy of [24, 42, 56]) B.box(cx(dt), yy, -dt, 17, 1.4, 1.6, red);
      B.beam(new THREE.Vector3(cx(dt) - 8.5, 3, -dt), new THREE.Vector3(cx(dt) + 8.5, 24, -dt), 0.7, red);
      B.beam(new THREE.Vector3(cx(dt) + 8.5, 3, -dt), new THREE.Vector3(cx(dt) - 8.5, 24, -dt), 0.7, red);
      lamp(dt, cx(dt) - 8.5, 58.4, -dt, 1.0, "#ff6a4a");
      lamp(dt, cx(dt) + 8.5, 58.4, -dt, 1.0, "#ff6a4a");
    }
    // cables principales: parabola entre torres y anclajes
    const cableAt = (d: number) => {
      const [t0, t1] = towers;
      if (d <= t0) { const k = (d - dA) / (t0 - dA); return 56 - (56 - deckY) * (1 - k) ** 2 * 0.9 - 4 * (1 - k); }
      if (d >= t1) { const k = (dB - d) / (dB - t1); return 56 - (56 - deckY) * (1 - k) ** 2 * 0.9 - 4 * (1 - k); }
      const k = (d - t0) / (t1 - t0);
      return deckY + 2.5 + (56 - deckY - 2.5) * (2 * k - 1) ** 2;
    };
    for (let d = dA; d < dB - 5; d += 5) {
      for (const sx of [-1, 1]) {
        const a = new THREE.Vector3(cx(d) + sx * 8.5, cableAt(d), -d);
        const b = new THREE.Vector3(cx(d + 5) + sx * 8.5, cableAt(d + 5), -(d + 5));
        P(d).beam(a, b, 0.45, red);
        if (Math.round(d) % 10 < 5 && cableAt(d) > deckY + 3) P(d).beam(new THREE.Vector3(cx(d) + sx * 8.5, cableAt(d), -d), new THREE.Vector3(cx(d) + sx * 7.7, deckY + 1, -d), 0.14, "#b52d24");
        if (Math.round(d) % 10 < 5) lamp(d, a.x, a.y + 0.4, a.z, 0.35, "#ffd58a");
      }
    }
    for (let d = dA; d < dB; d += 12) lamp(d, cx(d) - 7.2, deckY + 2.4, -d, 0.45, "#ffd58a");
    // pilas del puente
    for (const dd of [1700, 1745, 1790]) for (const sx of [-1, 1]) P(dd).cyl(cx(dd) + sx * 6, -6, -dd, 1.5, 1.8, deckY + 6, 6, "#a8a198");
  }
  // Lisboa: casas de azulejo y tejados naranja en colinas
  for (let n = 0; n < 230; n++) {
    const d = rr(1790, 1935), u = rr(-60, 190);
    const h = H(u, d);
    if (h < 3 || d > 1925) continue;
    const walls = ["#f4efe4", "#f2d37a", "#9fc7d8", "#f0b6a6", "#e9e3d2", "#8db9cf"];
    house(u, d, rr(6, 9), rr(5, 9), rr(6, 9), pick(walls), pick(["#d45a2c", "#c4482a", "#e06e38"]), pick([0, 0.2, -0.2]), 3);
  }
  for (let n = 0; n < 40; n++) {
    const d = rr(1590, 1665), u = rr(COAST_P(d) + 28, 140);
    if (H(u, d) < 3) continue;
    house(u, d, rr(6, 9), rr(4, 7), rr(6, 9), pick(["#f4efe4", "#f2d37a", "#9fc7d8", "#f0b6a6"]), pick(["#d45a2c", "#c4482a"]), rr(-0.3, 0.3), 2);
  }
  // veleros en el estuario y el oceano
  for (let i = 0; i < 24; i++) {
    const d = rr(1700, 2080);
    const u = rr(-220, 220);
    if (H(u, d) > -3) continue;
    const x = wx(u, d), z = -d, ry = rr(-0.8, 0.8);
    P(d).box(x, 0, z, 2.2, 1, 7.5, "#f3eee4", ry);
    P(d).box(x, 1, z, 0.25, 9, 0.25, "#d8d1c2", ry);
    P(d).cone(x + Math.sin(ry) * 0.1, 1.5, z - 0.2, 3.2, 8, 3, i % 2 ? "#ffffff" : "#fbd9a8", ry + 0.5);
  }

  // ----- nubes (compartidas, estilizadas) -----
  const clouds = new Builder();
  const crng = mulberry32(777);
  const cr = (a: number, b: number) => a + (b - a) * crng();
  for (let i = 0; i < 70; i++) {
    const d = cr(-100, 2150);
    const side = crng() < 0.5 ? -1 : 1;
    const u0 = side * cr(60, 520) * (crng() < 0.25 ? 0.35 : 1);
    const u = Math.abs(u0) < 170 && crng() > 0.5 ? u0 * 1.9 : u0;
    const lowC = Math.abs(u) > 190 && crng() > 0.6;
    const y = lowC ? cr(70, 90) : cr(95, 210);
    const cx = wx(u, d), cz = -d;
    const top = pick(["#ffd0b0", "#ffc4a4", "#ffb9b3", "#f6c8d8"]);
    const n = 3 + Math.floor(crng() * 4);
    for (let k = 0; k < n; k++) {
      clouds.ball(cx + (k - n / 2) * cr(14, 22), y + cr(-4, 5), cz + cr(-12, 12), cr(14, 26), top, cr(0.38, 0.55), 1);
    }
  }

  const chunks: Chunk[] = [];
  for (let k = 0; k < NCH; k++) {
    chunks.push({
      terrain: buildTerrain(k),
      sea: buildSea(k),
      props: props[k].merge(),
      glow: glow[k].merge(),
      bounds: [D_MIN + k * CHUNK, D_MIN + (k + 1) * CHUNK],
    });
  }
  const lhd = 1640;
  const lhu = COAST_P(lhd) + 22;
  return {
    chunks,
    windmills,
    lighthouse: { x: wx(lhu, lhd), y: H(lhu, lhd) + 27.6, z: -lhd },
    balloons,
    clouds: clouds.merge()!,
  };
};
