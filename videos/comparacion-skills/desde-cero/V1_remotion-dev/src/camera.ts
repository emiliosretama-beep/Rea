import { clamp, lerp } from "./noise";
import { SPEED, flightY, heightXZ, pathDDX, pathDX, pathX } from "./terrain";

export const FPS = 30;
export const DURATION = 1200;

// Posiciones de camara relativas a la avioneta, en su marco local (+x derecha, +z atras):
// [t, dx, dy, dz, adelanteMirada, fov]
const KEYS: number[][] = [
  [0.0, 20, 7, 19, 9, 54],
  [2.6, 21, 6, 15, 6, 52],
  [5.2, 14, 6, 17, 7, 52],
  [9.0, 13, 4.5, 11, 4, 52],
  [13.4, -13, 3.2, 9, 0, 50],
  [16.6, 8, 7, 22, 8, 54],
  [20.0, 16, 6, 24, 5, 52],
  [23.4, 10, 3.2, -8, 0, 48],
  [26.6, -10, 5, 18, 6, 52],
  [30.0, -12, 5.5, 14, 3, 50],
  [33.2, 14, 5, 16, 6, 52],
  [35.0, 10, 7, 18, 8, 54],
  [37.5, -7, 4.5, 17, 3, 52],
  [40.0, -20, 11, 36, 8, 56],
];

const hermite = (p0: number, p1: number, m0: number, m1: number, s: number) => {
  const s2 = s * s;
  const s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * p0 + (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) * p1 + (s3 - s2) * m1;
};

const camRel = (t: number): number[] => {
  const n = KEYS.length;
  let i = 0;
  while (i < n - 2 && t > KEYS[i + 1][0]) i++;
  const k0 = KEYS[Math.max(i - 1, 0)];
  const k1 = KEYS[i];
  const k2 = KEYS[i + 1];
  const k3 = KEYS[Math.min(i + 2, n - 1)];
  const dt = k2[0] - k1[0];
  const s = clamp((t - k1[0]) / dt, 0, 1);
  const out: number[] = [];
  for (let c = 1; c <= 5; c++) {
    const m1 = (k2[c] - k0[c]) / (k2[0] - k0[0]) * dt;
    const m2 = (k3[c] - k1[c]) / (k3[0] - k1[0]) * dt;
    out.push(hermite(k1[c], k2[c], i === 0 ? 0 : m1, i + 1 === n - 1 ? 0 : m2, s));
  }
  return out;
};

export type Pose = {
  plane: [number, number, number];
  yaw: number;
  pitch: number;
  roll: number;
  cam: [number, number, number];
  look: [number, number, number];
  fov: number;
  d: number;
  sun: [number, number, number];
};

// Toda la animacion es una funcion pura del fotograma (determinista).
export const poseAt = (frame: number): Pose => {
  const t = frame / FPS;
  const d = SPEED * t;
  const x = pathX(d);
  const y = flightY(d) + 0.9 * Math.sin(t * 1.3) + 0.4 * Math.sin(t * 3.1);
  const z = -d;
  const yaw = -Math.atan(pathDX(d));
  const roll = clamp(-pathDDX(d) * 22, -0.55, 0.55) + 0.045 * Math.sin(t * 0.9) + 0.02 * Math.sin(t * 2.3);
  const dy = flightY(d + 6) - flightY(d - 6);
  const pitch = clamp(Math.atan2(dy, 12), -0.25, 0.25) * 0.8 + 0.018 * Math.sin(t * 1.7);

  const [rdx, rcy, rdz, ahead, fov] = camRel(t);
  const dx = rdx * 1.3;
  const cy = rcy * 1.2;
  const dz = rdz * 1.3;
  const cs = Math.cos(yaw);
  const sn = Math.sin(yaw);
  // marco local -> mundo (la avioneta mira hacia -z girado por yaw)
  const wx = x + dx * cs + dz * sn;
  const wz = z - dx * sn + dz * cs;
  let wy = y + cy;
  wy = Math.max(wy, heightXZ(wx, wz) + 6);
  const fx = -sn;
  const fz = -cs;
  const SHIFT = lerp(11, 7, clamp((t - 6) / 5, 0, 1)); // la avioneta queda a la derecha del cuadro, los titulos van a la izquierda
  const look: [number, number, number] = [x + fx * ahead - SHIFT * cs, y + 1.6 + 0.07 * ahead, z + fz * ahead + SHIFT * sn];
  const elev = lerp(0.19, 0.075, t / 40);
  const sun: [number, number, number] = [0.57, elev, -0.82];
  const L = Math.hypot(...sun);
  return {
    plane: [x, y, z],
    yaw,
    pitch,
    roll,
    cam: [wx, wy, wz],
    look,
    fov,
    d,
    sun: [sun[0] / L, sun[1] / L, sun[2] / L],
  };
};
