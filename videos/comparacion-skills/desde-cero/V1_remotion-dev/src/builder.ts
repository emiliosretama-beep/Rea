import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hash2 } from "./noise";
import type { RGB } from "./terrain";

// Acumula geometrias de baja poligonizacion con color por vertice y las funde en una sola malla.
export class Builder {
  private geos: THREE.BufferGeometry[] = [];
  private seed = 1;

  private push(g: THREE.BufferGeometry, m: THREE.Matrix4, color: string | RGB, jitter = 0.07) {
    let geo = g.index ? g.toNonIndexed() : g;
    geo.deleteAttribute("uv");
    geo.applyMatrix4(m);
    const pos = geo.getAttribute("position");
    const n = pos.count;
    const col = new Float32Array(n * 3);
    const c = Array.isArray(color) ? new THREE.Color().setRGB(color[0], color[1], color[2], THREE.SRGBColorSpace) : new THREE.Color(color);
    for (let i = 0; i < n; i += 3) {
      // un tono distinto por cara (efecto low poly)
      const s = 1 + (hash2(this.seed++, i) - 0.5) * 2 * jitter;
      for (let k = 0; k < 3; k++) {
        col[(i + k) * 3] = c.r * s;
        col[(i + k) * 3 + 1] = c.g * s;
        col[(i + k) * 3 + 2] = c.b * s;
      }
    }
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.geos.push(geo);
  }

  private mat(x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
    const m = new THREE.Matrix4();
    m.compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")),
      new THREE.Vector3(sx, sy, sz),
    );
    return m;
  }

  // caja con la base en y
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: string | RGB, ry = 0, jitter = 0.07) {
    this.push(new THREE.BoxGeometry(1, 1, 1), this.mat(x, y + h / 2, z, ry, w, h, d), color, jitter);
  }
  // cilindro con la base en y
  cyl(x: number, y: number, z: number, rTop: number, rBot: number, h: number, seg: number, color: string | RGB, ry = 0) {
    this.push(new THREE.CylinderGeometry(rTop, rBot, h, seg), this.mat(x, y + h / 2, z, ry), color);
  }
  cylOpen(x: number, y: number, z: number, r: number, h: number, seg: number, color: string | RGB, start = 0, len = Math.PI * 2) {
    this.push(new THREE.CylinderGeometry(r, r, h, seg, 1, true, start, len), this.mat(x, y + h / 2, z), color);
  }
  cone(x: number, y: number, z: number, r: number, h: number, seg: number, color: string | RGB, ry = 0) {
    this.push(new THREE.ConeGeometry(r, h, seg), this.mat(x, y + h / 2, z, ry), color);
  }
  ball(x: number, y: number, z: number, r: number, color: string | RGB, sy = 1, detail = 0) {
    this.push(new THREE.IcosahedronGeometry(r, detail), this.mat(x, y, z, 0, 1, sy, 1), color);
  }
  // tejado a dos aguas (cumbrera a lo largo de x local)
  roof(x: number, y: number, z: number, w: number, d: number, h: number, color: string | RGB, ry = 0) {
    const g = new THREE.BufferGeometry();
    const a = [-0.5, 0, -0.5], b = [0.5, 0, -0.5], c = [0.5, 0, 0.5], e = [-0.5, 0, 0.5];
    const r1 = [-0.5, 1, 0], r2 = [0.5, 1, 0];
    const tri = [
      ...a, ...r1, ...r2, ...a, ...r2, ...b, // lado -z
      ...e, ...c, ...r2, ...e, ...r2, ...r1, // lado +z
      ...a, ...e, ...r1, // hastial
      ...b, ...r2, ...c,
    ];
    g.setAttribute("position", new THREE.Float32BufferAttribute(tri, 3));
    g.computeVertexNormals();
    this.push(g, this.mat(x, y, z, ry, w, h, d), color);
  }
  // viga entre dos puntos
  beam(a: THREE.Vector3, b: THREE.Vector3, t: number, color: string | RGB) {
    const len = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
    const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(t, t, len));
    this.push(new THREE.BoxGeometry(1, 1, 1), m, color, 0.04);
  }
  merge(): THREE.BufferGeometry | null {
    if (!this.geos.length) return null;
    const g = mergeGeometries(this.geos, false);
    g.computeBoundingSphere();
    return g;
  }
  get count() {
    return this.geos.length;
  }
}
