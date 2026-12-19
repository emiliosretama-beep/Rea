import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useCurrentFrame, interpolate, Easing } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { BY_KIND, Kind } from './props';
import { FPS, SPEED, DIVE, planeZ } from './timeline';
import { terrainH, groundColor, pathX, pathY, lerp, smoothstep, clamp01 } from './world';

const SUN_DIR = new THREE.Vector3(-0.55, 0.2, -0.82).normalize();

// ---------- instanciados ----------
const GEOS: Record<Kind, () => THREE.BufferGeometry> = {
  box: () => new THREE.BoxGeometry(1, 1, 1),
  cyl: () => new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cone: () => new THREE.ConeGeometry(0.5, 1, 6),
  pyr: () => new THREE.ConeGeometry(0.7071, 1, 4),
  sph: () => new THREE.IcosahedronGeometry(0.5, 1),
  lamp: () => new THREE.BoxGeometry(1, 1, 1),
};
const Instanced: React.FC<{ kind: Kind }> = ({ kind }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const list = useMemo(() => BY_KIND(kind), [kind]);
  const geo = useMemo(() => GEOS[kind](), [kind]);
  useLayoutEffect(() => {
    const m = ref.current!;
    const d = new THREE.Object3D();
    const col = new THREE.Color();
    list.forEach((it, i) => {
      d.position.set(it.x, it.y, it.z);
      d.rotation.set(it.rx ?? 0, it.ry ?? 0, it.rz ?? 0, 'YXZ');
      d.scale.set(it.sx, it.sy, it.sz);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, col.set(it.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [list]);
  if (list.length === 0) return null;
  return (
    <instancedMesh ref={ref} args={[geo, undefined, list.length]} frustumCulled={false}>
      {kind === 'lamp' ? <meshBasicMaterial toneMapped={false} /> : <meshStandardMaterial flatShading roughness={0.85} metalness={0.02} />}
    </instancedMesh>
  );
};

// ---------- terreno (ventana que sigue al avión, anclada a la rejilla) ----------
const CELL = 22, NX = 96, NZ = 150;
const Terrain: React.FC<{ pz: number }> = ({ pz }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const n = NX * NZ * 6;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    return g;
  }, []);
  const z0 = Math.round((pz + 380) / CELL) * CELL; // borde cercano (detras del avion)
  useMemo(() => {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const col = geo.getAttribute('color') as THREE.BufferAttribute;
    const hs = new Float32Array((NX + 1) * (NZ + 1));
    const xs = (i: number) => (i - NX / 2) * CELL + Math.round(pathX(pz) / CELL) * CELL * 0;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) hs[j * (NX + 1) + i] = terrainH(xs(i), z0 - j * CELL);
    let p = 0;
    const put = (i: number, j: number, c: [number, number, number]) => {
      const x = xs(i), z = z0 - j * CELL, h = hs[j * (NX + 1) + i];
      pos.setXYZ(p, x, h, z);
      col.setXYZ(p, c[0], c[1], c[2]);
      p++;
    };
    for (let j = 0; j < NZ; j++)
      for (let i = 0; i < NX; i++) {
        const xm = xs(i) + CELL / 2, zm = z0 - j * CELL - CELL / 2;
        const hm = (hs[j * (NX + 1) + i] + hs[(j + 1) * (NX + 1) + i + 1] + hs[j * (NX + 1) + i + 1] + hs[(j + 1) * (NX + 1) + i]) / 4;
        const c = groundColor(xm, zm, hm);
        // dos triángulos con sentido antihorario visto desde +Y
        put(i, j, c); put(i + 1, j, c); put(i, j + 1, c);
        put(i + 1, j, c); put(i + 1, j + 1, c); put(i, j + 1, c);
      }
    pos.needsUpdate = true; col.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
  }, [geo, z0, pz]);
  return (
    <mesh geometry={geo} frustumCulled={false}>
      <meshStandardMaterial vertexColors flatShading roughness={0.95} metalness={0} />
    </mesh>
  );
};

// ---------- mar ----------
const WCELL = 40, WNX = 90, WNZ = 130;
const Water: React.FC<{ pz: number; t: number }> = ({ pz, t }) => {
  const z0 = Math.round((pz + 400) / WCELL) * WCELL;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(WNX * WNZ * 18), 3));
    return g;
  }, []);
  useMemo(() => {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const hh = (x: number, z: number) => 0.9 * Math.sin(x * 0.045 + z * 0.021 + t * 1.1) + 0.7 * Math.sin(x * 0.027 - z * 0.05 + t * 0.8) + 0.4 * Math.sin((x + z) * 0.11 + t * 1.6);
    let p = 0;
    const put = (i: number, j: number) => {
      const x = (i - WNX / 2) * WCELL, z = z0 - j * WCELL;
      pos.setXYZ(p++, x, hh(x, z), z);
    };
    for (let j = 0; j < WNZ; j++) for (let i = 0; i < WNX; i++) { put(i, j); put(i + 1, j); put(i, j + 1); put(i + 1, j); put(i + 1, j + 1); put(i, j + 1); }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, z0, t]);
  return (
    <mesh geometry={geo} frustumCulled={false}>
      <meshStandardMaterial color="#1d86b0" emissive="#123f6e" emissiveIntensity={0.5} roughness={0.35} metalness={0} flatShading />
    </mesh>
  );
};

// ---------- cielo + sol ----------
const Sky: React.FC<{ at: THREE.Vector3 }> = ({ at }) => {
  const geo = useMemo(() => {
    const g = new THREE.SphereGeometry(4200, 36, 24);
    const pos = g.getAttribute('position');
    const cols = new Float32Array(pos.count * 3);
    const stops: [number, string][] = [[-0.25, '#d9744a'], [0, '#ffb067'], [0.05, '#ff9a5e'], [0.16, '#f0707a'], [0.38, '#a24a86'], [0.65, '#4d3a86'], [1, '#1e1d58']];
    const c = new THREE.Color(), a = new THREE.Color(), b = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 4200;
      let k = 0;
      while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
      const t = clamp01((y - stops[k][0]) / (stops[k + 1][0] - stops[k][0]));
      a.set(stops[k][1]); b.set(stops[k + 1][1]);
      c.copy(a).lerp(b, t);
      cols.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  }, []);
  const glow = useMemo(() => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256;
    const x = cv.getContext('2d')!;
    const gr = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.12, 'rgba(255,225,150,0.95)'); gr.addColorStop(0.3, 'rgba(255,160,80,0.45)'); gr.addColorStop(1, 'rgba(255,110,60,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);
  return (
    <group position={at}>
      <mesh geometry={geo} frustumCulled={false}>
        <meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} />
      </mesh>
      <sprite position={SUN_DIR.clone().multiplyScalar(3900)} scale={[1500, 1500, 1]}>
        <spriteMaterial map={glow} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <sprite position={SUN_DIR.clone().multiplyScalar(3880)} scale={[3600, 1200, 1]}>
        <spriteMaterial map={glow} transparent depthWrite={false} fog={false} opacity={0.35} blending={THREE.AdditiveBlending} />
      </sprite>
    </group>
  );
};

// ---------- avioneta low poly ----------
const Plane: React.FC<{ pos: THREE.Vector3; yaw: number; bank: number; pitch: number; frame: number }> = ({ pos, yaw, bank, pitch, frame }) => {
  const prop = frame * 1.7; // rad
  return (
    <group position={pos} rotation={[pitch, yaw, bank, 'YXZ']} scale={1.2}>
      {/* fuselaje (nariz hacia -Z) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.85, 0.55, 6.2, 7]} /><meshStandardMaterial color="#ffffff" flatShading roughness={0.5} /></mesh>
      <mesh position={[0, 0, -3.5]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.85, 1.4, 7]} /><meshStandardMaterial color="#e0263a" flatShading roughness={0.45} /></mesh>
      <mesh position={[0, 0, -0.9]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.88, 0.86, 0.5, 7]} /><meshStandardMaterial color="#e0263a" flatShading /></mesh>
      {/* alas */}
      <mesh position={[0, 0.05, -0.6]}><boxGeometry args={[9.6, 0.16, 1.8]} /><meshStandardMaterial color="#ffffff" flatShading roughness={0.5} /></mesh>
      <mesh position={[4.4, 0.05, -0.6]}><boxGeometry args={[1.0, 0.18, 1.95]} /><meshStandardMaterial color="#e0263a" flatShading /></mesh>
      <mesh position={[-4.4, 0.05, -0.6]}><boxGeometry args={[1.0, 0.18, 1.95]} /><meshStandardMaterial color="#e0263a" flatShading /></mesh>
      {/* cabina */}
      <mesh position={[0, 0.62, -0.9]} scale={[1, 0.8, 1.7]}><icosahedronGeometry args={[0.7, 0]} /><meshStandardMaterial color="#6fc3e8" emissive="#2a6a96" emissiveIntensity={0.5} flatShading roughness={0.15} metalness={0.4} /></mesh>
      {/* cola */}
      <mesh position={[0, 0.9, 2.7]}><boxGeometry args={[0.14, 1.8, 1.4]} /><meshStandardMaterial color="#e0263a" flatShading /></mesh>
      <mesh position={[0, 0.2, 2.8]}><boxGeometry args={[3.8, 0.12, 1.0]} /><meshStandardMaterial color="#ffffff" flatShading /></mesh>
      {/* tren fijo */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.9, -0.85, -1.2]} rotation={[0, 0, s * 0.25]}><boxGeometry args={[0.1, 1.0, 0.12]} /><meshStandardMaterial color="#444" flatShading /></mesh>
          <mesh position={[s * 1.0, -1.3, -1.2]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.38, 0.38, 0.2, 8]} /><meshStandardMaterial color="#222" flatShading /></mesh>
        </group>
      ))}
      {/* hélice */}
      <group position={[0, 0, -4.25]} rotation={[0, 0, prop]}>
        <mesh><boxGeometry args={[0.2, 3.6, 0.07]} /><meshStandardMaterial color="#2c2430" flatShading /></mesh>
        <mesh><boxGeometry args={[3.6, 0.2, 0.07]} /><meshStandardMaterial color="#2c2430" flatShading transparent opacity={0.25} /></mesh>
      </group>
      <mesh position={[0, 0, -4.3]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[0.3, 0.5, 6]} /><meshStandardMaterial color="#ffd24a" flatShading /></mesh>
      {/* luz de navegación */}
      <mesh position={[4.9, 0.1, -0.6]}><sphereGeometry args={[0.14, 6, 6]} /><meshBasicMaterial color="#ff4a3a" toneMapped={false} /></mesh>
      <mesh position={[-4.9, 0.1, -0.6]}><sphereGeometry args={[0.14, 6, 6]} /><meshBasicMaterial color="#5aff9a" toneMapped={false} /></mesh>
    </group>
  );
};

// ---------- estela de vapor (determinista: función del tiempo) ----------
const Trails: React.FC<{ frame: number }> = ({ frame }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const N = 36;
  useLayoutEffect(() => {
    const m = ref.current!; const d = new THREE.Object3D();
    let i = 0;
    for (const side of [-1, 1]) for (let k = 0; k < N; k++) {
      const f = frame - (k + 1) * 1.4;
      const z = planeZ(f) + 0;
      const bankPhase = Math.sin(f * 0.02) * 0.0;
      d.position.set(pathX(z) + side * 7.2 * 1.0 * 0.9 + 0 * bankPhase, pathY(z) - 0.3, z + 0.8);
      const s = 0.22 * (1 - k / N) + 0.03;
      d.scale.set(s * 1.3, s * 1.3, 5.6); d.rotation.set(0, 0, 0); d.updateMatrix();
      m.setMatrixAt(i++, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [frame]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, N * 2]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial color="#ffe3c8" transparent opacity={0.4} toneMapped={false} />
    </instancedMesh>
  );
};

// ---------- cámara ----------
// card drone-dive-landing: una sola p (0..1) manda posicion; 82% en picado (Easing.in cubic), 18% colchon (Easing.out poly5)
const SHARE = 0.82, PRE = 0.025;
const diveP = (f: number) => {
  const { start, end, land } = DIVE;
  const pre = -PRE * smoothstep(2, start - 2, f);
  if (f < start) return pre;
  if (f < end) return interpolate(f, [start, end], [-PRE, SHARE], { easing: Easing.in(Easing.cubic) });
  return SHARE + interpolate(f, [end, land], [0, 1 - SHARE], { extrapolateRight: 'clamp', easing: Easing.out(Easing.poly(5)) });
};

export const planePose = (f: number) => {
  const z = planeZ(f);
  const x = pathX(z);
  const y = pathY(z);
  const z2 = planeZ(f + 6), z1 = planeZ(f - 6);
  const dx = pathX(z2) - pathX(z1), dz = z2 - z1;
  const yaw = Math.atan2(-dx, -dz); // 0 = hacia -Z
  const yawNext = Math.atan2(-(pathX(planeZ(f + 18)) - pathX(planeZ(f + 6))), -(planeZ(f + 18) - planeZ(f + 6)));
  const bank = THREE.MathUtils.clamp((yaw - yawNext) * 26, -0.5, 0.5) * 1 + 0.05 * Math.sin(f * 0.045);
  const pitch = Math.atan2(pathY(z2) - pathY(z1), 12 * SPEED / FPS * 0.5) * 0.8;
  return { pos: new THREE.Vector3(x, y, z), yaw, bank, pitch };
};

const Rig: React.FC<{ frame: number }> = ({ frame }) => {
  const { camera } = useThree();
  const { pos, yaw } = planePose(frame);
  const t = frame / FPS;
  // órbita lenta y constante alrededor del avión (sin sacudidas)
  const az = -(0.42 + 0.4 * Math.sin(t * 0.38 + 0.9) + 0.12 * Math.sin(t * 0.17));
  const el = 0.12 + 0.07 * Math.sin(t * 0.29 + 0.5);
  const dist = 30 + 5 * Math.sin(t * 0.21 + 1.2);
  const ang = yaw + az; // detrás del avión (+Z es atrás), az<0 = cámara a la izquierda
  const rig = new THREE.Vector3(pos.x + Math.sin(ang) * dist * Math.cos(el), pos.y + dist * Math.sin(el) + 4, pos.z + Math.cos(ang) * dist * Math.cos(el));
  const look = new THREE.Vector3(pos.x - Math.sin(yaw) * 16, pos.y + 3, pos.z - Math.cos(yaw) * 16);
  // dron: p entre posición alta cenital y rig
  const p = diveP(frame);
  const high = new THREE.Vector3(pos.x + 100, pos.y + 230, pos.z + 150);
  const camPos = rig.clone().lerp(high, 1 - clamp01(p) + (p < 0 ? -p : 0));
  const lk = look.clone().lerp(new THREE.Vector3(pos.x + 60, pos.y - 40, pos.z - 90), (1 - clamp01(p)) * 0.9);
  // no atravesar el terreno
  const gy = Math.max(1, terrainH(camPos.x, camPos.z)) + 9;
  camPos.y = Math.max(camPos.y, gy);
  camera.position.copy(camPos);
  camera.up.set(0, 1, 0);
  camera.lookAt(lk);
  (camera as THREE.PerspectiveCamera).fov = 52;
  (camera as THREE.PerspectiveCamera).near = 1;
  (camera as THREE.PerspectiveCamera).far = 6000;
  camera.updateProjectionMatrix();
  return null;
};

export const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  const pose = planePose(frame);
  const fog = useMemo(() => new THREE.Fog('#f08a68', 150, 1800), []);
  return (
    <ThreeCanvas width={1920} height={1080} camera={{ fov: 48, near: 1, far: 6000, position: [0, 80, 100] }} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }} style={{ position: 'absolute', inset: 0 }}>
      <fog attach="fog" args={[fog.color, fog.near, fog.far]} />
      <Rig frame={frame} />
      <hemisphereLight args={['#ffa27a', '#3a2a70', 1.0]} />
      <directionalLight color="#ffb06a" intensity={3.6} position={[pose.pos.x + SUN_DIR.x * 800, pose.pos.y + SUN_DIR.y * 800 + 40, pose.pos.z + SUN_DIR.z * 800]} target-position={[pose.pos.x, pose.pos.y, pose.pos.z]} />
      <directionalLight color="#6a5ad0" intensity={0.35} position={[pose.pos.x + 500, pose.pos.y + 300, pose.pos.z + 400]} />
      <Sky at={pose.pos} />
      <Terrain pz={pose.pos.z} />
      <Water pz={pose.pos.z} t={frame / FPS} />
      {(['box', 'cyl', 'cone', 'pyr', 'sph', 'lamp'] as Kind[]).map((k) => <Instanced key={k} kind={k} />)}
      <Trails frame={frame} />
      <Plane pos={pose.pos} yaw={pose.yaw} bank={pose.bank} pitch={pose.pitch} frame={frame} />
    </ThreeCanvas>
  );
};
