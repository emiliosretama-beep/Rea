import * as THREE from 'three';
import {Builder, H, smooth} from '../E_plane/src/world';
export const FOG = '#F6A870', SPEED = 50, X0 = -60, T_END = 40;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export type P = {x: number; y: number; z: number; yaw: number; pitch: number; roll: number; th: number};
export const buildPath = (): P[] => {
  const N = Math.round(T_END * 30) + 40, dt = 1 / 30, raw: {x: number; y: number; z: number}[] = [];
  for (let i = 0; i < N; i++) { const t = i * dt, x = X0 + SPEED * t, z = 9 * Math.sin(0.43 * t + 0.4) + 4 * Math.sin(0.9 * t) - 3 * smooth(34, 40, t);
    raw.push({x, z, y: Math.max(27 + 4 * Math.sin(0.5 * t), H(x, z) + 15, 19)}); }
  const ys = raw.map((p) => p.y); let cur = ys;
  for (let k = 0; k < 3; k++) { const nxt = cur.slice(); for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let j = -22; j <= 22; j++) { const q = cur[Math.min(N - 1, Math.max(0, i + j))]; s += q; c++; } nxt[i] = s / c; } cur = nxt; }
  // keep above terrain even after smoothing, then re-smooth lightly
  for (let i = 0; i < N; i++) cur[i] = Math.max(cur[i], H(raw[i].x, raw[i].z) + 13);
  const out: P[] = [];
  for (let i = 0; i < N; i++) { const a = raw[Math.max(0, i - 1)], b = raw[Math.min(N - 1, i + 1)], dx = b.x - a.x, dz = b.z - a.z, dy = cur[Math.min(N - 1, i + 1)] - cur[Math.max(0, i - 1)];
    out.push({x: raw[i].x, y: cur[i], z: raw[i].z, th: Math.atan2(dz, dx), yaw: -Math.atan2(dz, dx), pitch: Math.atan2(dy, Math.hypot(dx, dz)), roll: 0}); }
  for (let i = 0; i < N; i++) { const a = out[Math.max(0, i - 6)].th, b = out[Math.min(N - 1, i + 6)].th; out[i].roll = Math.max(-0.5, Math.min(0.5, (b - a) * 14)); }
  return out;
};
export const sample = (path: P[], t: number): P => { const f = Math.min(path.length - 2, Math.max(0, t * 30)), i = Math.floor(f), k = f - i, a = path[i], b = path[i + 1];
  return {x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), yaw: lerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), roll: lerp(a.roll, b.roll, k), th: lerp(a.th, b.th, k)}; };


export const buildPlane = () => {
  const b = new Builder(), cream = '#F5F3EE', blue = '#26337F', org = '#F04E23', dark = '#1B2036';
  b.add(new THREE.CylinderGeometry(0.62, 0.52, 2.2, 7), cream, 0.9, 0, 0, 0, 0, -Math.PI / 2);
  b.add(new THREE.CylinderGeometry(0.52, 0.3, 2.6, 7), blue, -1.5, 0.05, 0, 0, 0, -Math.PI / 2);
  b.add(new THREE.ConeGeometry(0.62, 0.9, 7), org, 2.45, 0, 0, 0, 0, -Math.PI / 2);
  b.box(1.5, 0.5, 1.0, dark, 0.7, 0.45, 0); b.box(0.6, 0.45, 1.05, dark, 1.55, 0.38, 0, 0, -0.5);
  b.box(1.5, 0.12, 9.4, cream, 0.5, 0.82, 0); b.box(1.5, 0.125, 0.9, org, 0.5, 0.82, 4.25); b.box(1.5, 0.125, 0.9, org, 0.5, 0.82, -4.25);
  b.box(0.12, 1.1, 0.12, '#D9D4CA', 0.9, -0.1, 1.5, 0, 0.45); b.box(0.12, 1.1, 0.12, '#D9D4CA', 0.9, -0.1, -1.5, 0, -0.45);
  b.box(1.0, 0.09, 3.4, cream, -2.5, 0.2, 0); b.box(1.05, 1.15, 0.09, org, -2.4, 0.45, 0, 0, 0.18); b.box(0.6, 0.35, 0.09, blue, -2.7, 1.5, 0);
  for (const s of [-1, 1]) { b.box(0.1, 0.9, 0.1, '#2B2B33', 1.3, -0.95, s * 0.8); b.add(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 8), '#222', 1.3, -1.45, s * 0.85, Math.PI / 2, 0, 0); }
  b.box(0.1, 0.7, 0.1, '#2B2B33', -2.35, -0.25, 0); b.add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 6), '#222', -2.35, -0.6, 0, Math.PI / 2, 0, 0);
  return b.build();
};

export const skyGeo = () => { const g = new THREE.SphereGeometry(2400, 32, 20), p = g.attributes.position, col = new Float32Array(p.count * 3);
  const stops: [number, string][] = [[-0.25, '#F9B26B'], [0, '#FFC27A'], [0.06, '#FFA25E'], [0.16, '#F2686F'], [0.32, '#B2478F'], [0.55, '#5A3A8E'], [1, '#1E1E55']];
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 2400; let c = new THREE.Color(stops[stops.length - 1][1]);
    for (let k = 0; k < stops.length - 1; k++) if (h <= stops[k + 1][0]) { const t = Math.min(1, Math.max(0, (h - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))); c = new THREE.Color(stops[k][1]).lerp(new THREE.Color(stops[k + 1][1]), t); break; }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };

