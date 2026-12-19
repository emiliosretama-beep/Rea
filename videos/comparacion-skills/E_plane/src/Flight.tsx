import React, {useMemo} from 'react';
import {AbsoluteFill, Interactive, staticFile, useCurrentFrame, useVideoConfig, interpolate, Easing} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Audio} from '@remotion/media';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {Builder, buildTerrain, buildWater, buildScenery, buildClouds, H, smooth, ZONE} from './world';

const FOG = '#F6A870', SPEED = 50, X0 = -60, T_END = 40;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------------- flight path (precomputed, smoothed)
type P = {x: number; y: number; z: number; yaw: number; pitch: number; roll: number; th: number};
const buildPath = (): P[] => {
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
const sample = (path: P[], t: number): P => { const f = Math.min(path.length - 2, Math.max(0, t * 30)), i = Math.floor(f), k = f - i, a = path[i], b = path[i + 1];
  return {x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), yaw: lerp(a.yaw, b.yaw, k), pitch: lerp(a.pitch, b.pitch, k), roll: lerp(a.roll, b.roll, k), th: lerp(a.th, b.th, k)}; };

// camera keys in plane-local frame: [t, f,u,s, lf,lu,ls]
const KEYS: number[][] = [
  [5.0, -20, 4.5, 8, 8, 3.2, 0], [7.0, -10, 4, 26, 10, 2, -8], [9.5, -12, 3, 30, 10, 1, -14], [13.8, -12, 3, 28, 10, 1, -12],
  [15.8, -22, 5, 9, 8, 3, 0], [17.2, -18, 4.5, 9, 8, 3, 0], [18.6, 26, 3.5, 12, -6, 1.5, -2], [21.6, 28, 3.5, 14, -6, 1.5, -4],
  [23.6, -22, 5, 9, 8, 3, 0], [25.4, -8, 4, 36, 8, 4, -12], [29.4, -8, 4, 34, 8, 4, -12], [31.2, -20, 5, 10, 10, 3.5, 0],
  [33.2, -28, 5.5, 13, 10, 3.2, 0], [35.2, -26, 7, 9, 16, 4, 0], [40, -40, 9, 7, 34, 6, 0]];
const keyAt = (t: number) => { if (t <= KEYS[0][0]) return KEYS[0].slice(1); for (let i = 0; i < KEYS.length - 1; i++) { const a = KEYS[i], b = KEYS[i + 1]; if (t <= b[0]) { const k = smooth(a[0], b[0], t); return a.slice(1).map((v, j) => lerp(v, b[j + 1], k)); } } return KEYS[KEYS.length - 1].slice(1); };

// ---------------- plane
const buildPlane = () => {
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
const Plane: React.FC<{p: P; frame: number}> = ({p, frame}) => {
  const geo = useMemo(buildPlane, []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: 0.75, metalness: 0.05}), []);
  const blade = useMemo(() => new THREE.BoxGeometry(0.08, 2.7, 0.3), []);
  const ang = frame * 1.37;
  return (
    <group position={[p.x, p.y, p.z]} rotation={[p.roll, p.yaw, p.pitch, 'YZX']}>
      <mesh geometry={geo} material={mat} />
      <group position={[2.95, 0, 0]} rotation={[ang, 0, 0]}>
        <mesh geometry={blade}><meshStandardMaterial color="#26252B" flatShading /></mesh>
        <mesh geometry={blade} rotation={[Math.PI / 2, 0, 0]}><meshStandardMaterial color="#26252B" flatShading /></mesh>
      </group>
      <mesh position={[2.93, 0, 0]} rotation={[0, Math.PI / 2, 0]}><circleGeometry args={[1.35, 24]} /><meshBasicMaterial color="#FFD9A8" transparent opacity={0.16} depthWrite={false} side={THREE.DoubleSide} /></mesh>
    </group>
  );
};

// ---------------- sky
const skyGeo = () => { const g = new THREE.SphereGeometry(2400, 32, 20), p = g.attributes.position, col = new Float32Array(p.count * 3);
  const stops: [number, string][] = [[-0.25, '#F9B26B'], [0, '#FFC27A'], [0.06, '#FFA25E'], [0.16, '#F2686F'], [0.32, '#B2478F'], [0.55, '#5A3A8E'], [1, '#1E1E55']];
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 2400; let c = new THREE.Color(stops[stops.length - 1][1]);
    for (let k = 0; k < stops.length - 1; k++) if (h <= stops[k + 1][0]) { const t = Math.min(1, Math.max(0, (h - stops[k][0]) / (stops[k + 1][0] - stops[k][0]))); c = new THREE.Color(stops[k][1]).lerp(new THREE.Color(stops[k + 1][1]), t); break; }
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g; };

export type CamOut = {pos: THREE.Vector3; tgt: THREE.Vector3; fov?: number};
export type CamFn = (t: number, pl: P) => CamOut;
export const localPt = (pl: P, a: number, b: number, c: number) => { const f = new THREE.Vector3(Math.cos(pl.th), 0, Math.sin(pl.th)), r = new THREE.Vector3(-Math.sin(pl.th), 0, Math.cos(pl.th)); return new THREE.Vector3(pl.x, pl.y, pl.z).addScaledVector(f, a).addScaledVector(new THREE.Vector3(0, 1, 0), b).addScaledVector(r, c); };
const Rig: React.FC<{t: number; path: P[]; camFn?: CamFn}> = ({t, path, camFn}) => {
  const {camera} = useThree();
  const pl = sample(path, t), k = keyAt(t), w = smooth(3.0, 5.0, t);
  const f = new THREE.Vector3(Math.cos(pl.th), 0, Math.sin(pl.th)), r = new THREE.Vector3(-Math.sin(pl.th), 0, Math.cos(pl.th)), up = new THREE.Vector3(0, 1, 0);
  const local = (a: number, b: number, c: number) => new THREE.Vector3(pl.x, pl.y, pl.z).addScaledVector(f, a).addScaledVector(up, b).addScaledVector(r, c);
  const fixed = new THREE.Vector3(64, 9, 38);
  const chase = local(k[0], k[1], k[2]);
  const pos = fixed.clone().lerp(chase, w);
  pos.y = Math.max(pos.y, H(pos.x, pos.z) + 3);
  const look = local(k[3], k[4], k[5]);
  const planeV = new THREE.Vector3(pl.x, pl.y + 0.5, pl.z);
  const tgt = planeV.clone().lerp(look, w);
  let fov = 55, P2 = pos, T2 = tgt;
  if (camFn) { const o = camFn(t, pl); P2 = o.pos; T2 = o.tgt; fov = o.fov ?? 55; P2.y = Math.max(P2.y, H(P2.x, P2.z) + 3); }
  (camera as THREE.PerspectiveCamera).fov = fov;
  camera.position.copy(P2); camera.lookAt(T2); camera.updateProjectionMatrix();
  const sky = useMemo(skyGeo, []);
  const sunQ = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-1, -0.07, 0).normalize()), []);
  const D = new THREE.Vector3(Math.cos(0.075), Math.sin(0.075), 0);
  return (
    <group position={[P2.x, P2.y, P2.z]}>
      <mesh geometry={sky}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>
      <group position={D.clone().multiplyScalar(2000).toArray()} quaternion={sunQ}>
        <mesh><circleGeometry args={[70, 40]} /><meshBasicMaterial color="#FFF4D0" fog={false} depthWrite={false} /></mesh>
        <mesh position={[0, 0, -1]}><circleGeometry args={[210, 40]} /><meshBasicMaterial color="#FFB55E" transparent opacity={0.42} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
        <mesh position={[0, 0, -2]}><circleGeometry args={[560, 40]} /><meshBasicMaterial color="#FF8A4A" transparent opacity={0.22} fog={false} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      </group>
    </group>
  );
};

// ---------------- overlay titles
const COUNTRIES = [
  {name: 'MÓNACO', sub: 'Monte Carlo', a: 0.9, b: 5.2, flag: ['#CE1126', '#F5F3EE']},
  {name: 'ITALIA', sub: 'El Coliseo', a: 9.4, b: 13.6, flag: ['#009246', '#F5F3EE', '#CE2B37']},
  {name: 'FRANCIA', sub: 'La Torre Eiffel', a: 17.4, b: 21.6, flag: ['#0055A4', '#F5F3EE', '#EF4135']},
  {name: 'ESPAÑA', sub: 'La Sagrada Familia', a: 25.4, b: 29.6, flag: ['#AA151B', '#F1BF00', '#AA151B']},
  {name: 'PORTUGAL', sub: 'Puente 25 de Abril', a: 31.9, b: 36.6, flag: ['#006600', '#FF0000']},
];
const Title: React.FC<{c: (typeof COUNTRIES)[number]; t: number}> = ({c, t}) => {
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const inn = interpolate(t, [c.a, c.a + 0.9], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  const out = interpolate(t, [c.b - 0.6, c.b], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const sub = interpolate(t, [c.a + 0.35, c.a + 1.2], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  if (t < c.a || t > c.b) return null;
  return (
    <Interactive.Div name={`Title ${c.name}`} style={{position: 'absolute', left: 130, bottom: 150, opacity: out}}>
      <div style={{display: 'flex', height: 12, width: 150 * inn, marginBottom: 22, overflow: 'hidden', borderRadius: 6}}>{c.flag.map((f, i) => <div key={i} style={{flex: 1, background: f}} />)}</div>
      <div style={{fontFamily: 'Inter, "DejaVu Sans", sans-serif', fontWeight: 900, fontSize: 118, letterSpacing: 6, color: '#FFF6E8', textShadow: '0 4px 30px rgba(60,20,40,.55)', translate: `0px ${(1 - inn) * 40}px`, opacity: inn, lineHeight: 1}}>{c.name}</div>
      <div style={{fontFamily: 'Inter, "DejaVu Sans", sans-serif', fontWeight: 500, fontSize: 40, letterSpacing: 3, color: '#FFD7A3', marginTop: 14, textShadow: '0 2px 18px rgba(60,20,40,.6)', translate: `0px ${(1 - sub) * 24}px`, opacity: sub}}>{c.sub}</div>
    </Interactive.Div>
  );
};

export const Flight: React.FC<{clean?: boolean; camFn?: CamFn; overlay?: (t: number, frame: number) => React.ReactNode; audio?: string; titles?: boolean; fadeOverlay?: boolean}> = ({clean = false, camFn, overlay, audio = 'music.wav', titles = true, fadeOverlay = true}) => {
  const frame = useCurrentFrame();
  const {width, height, fps} = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(buildPath, []);
  const terrain = useMemo(buildTerrain, []);
  const water = useMemo(buildWater, []);
  const scenery = useMemo(buildScenery, []);
  const clouds = useMemo(buildClouds, []);
  const pl = sample(path, t);
  const fade = Math.min(interpolate(frame, [0, 24], [0, 1], {extrapolateRight: 'clamp'}), interpolate(frame, [T_END * fps - 40, T_END * fps], [1, 0], {extrapolateLeft: 'clamp'}));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {!clean && audio && <Audio src={staticFile(audio)} />}
      <ThreeCanvas width={width} height={height} camera={{fov: 55, near: 0.5, far: 4000, position: [0, 30, 0]}}>
        <color attach="background" args={[FOG]} />
        <fog attach="fog" args={[FOG, 90, 1500]} />
        <hemisphereLight args={['#B79AE0', '#7A5468', 1.6]} />
        <directionalLight position={[1000, 80, 40]} intensity={2.9} color="#FFB36E" />
        <directionalLight position={[-700, 260, 220]} intensity={1.5} color="#FFC7A2" />
        <mesh geometry={terrain}><meshStandardMaterial vertexColors flatShading roughness={0.95} metalness={0} /></mesh>
        <mesh geometry={water}><meshStandardMaterial vertexColors flatShading roughness={0.35} metalness={0.15} /></mesh>
        <mesh geometry={scenery}><meshStandardMaterial vertexColors flatShading roughness={0.9} metalness={0} /></mesh>
        <mesh geometry={clouds}><meshStandardMaterial vertexColors flatShading roughness={1} emissive="#7A3A55" emissiveIntensity={0.55} /></mesh>
        <Plane p={pl} frame={frame} />
        <Rig t={t} path={path} camFn={camFn} />
      </ThreeCanvas>
      {!clean && <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 55%, rgba(40,10,40,.38) 100%)'}} />}
      {!clean && titles && COUNTRIES.map((c) => <Title key={c.name} c={c} t={t} />)}
      {!clean && fadeOverlay && <AbsoluteFill style={{background: '#14081E', opacity: 1 - fade}} />}
      {overlay ? overlay(t, frame) : null}
    </AbsoluteFill>
  );
};
