import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { useThree } from "@react-three/fiber";
import { Plane } from "./Plane";
import { buildWorld, type World } from "./world";
import { poseAt } from "./camera";

let WORLD: World | null = null;
const getWorld = () => (WORLD ??= buildWorld());

export const FOG = "#f0985f";

const skyMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      sunDir: { value: new THREE.Vector3(0.57, 0.15, -0.82) },
      cHorizon: { value: new THREE.Color(FOG) },
      cMid: { value: new THREE.Color("#f0607a") },
      cHigh: { value: new THREE.Color("#7a4a98") },
      cZen: { value: new THREE.Color("#1d2760") },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vDir; uniform vec3 sunDir; uniform vec3 cHorizon; uniform vec3 cMid; uniform vec3 cHigh; uniform vec3 cZen;
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 c = mix(cHorizon, cMid, smoothstep(0.0, 0.16, h));
        c = mix(c, cHigh, smoothstep(0.12, 0.42, h));
        c = mix(c, cZen, smoothstep(0.38, 0.95, h));
        c = mix(c, cHorizon, smoothstep(0.02, -0.05, h));
        vec3 sd = normalize(sunDir); float s = max(dot(d, sd), 0.0);
        c += vec3(1.0, 0.50, 0.16) * pow(s, 5.0) * 0.55;
        c += vec3(1.0, 0.72, 0.38) * pow(s, 36.0) * 0.8;
        float disc = smoothstep(0.99935, 0.99965, s);
        c = mix(c, vec3(4.0, 3.2, 2.2), disc);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

const Camera: React.FC<{ pose: ReturnType<typeof poseAt> }> = ({ pose }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  camera.fov = pose.fov;
  camera.position.set(...pose.cam);
  camera.lookAt(...pose.look);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return null;
};

export const Scene3D: React.FC = () => {
  const frame = useCurrentFrame();
  const pose = poseAt(frame);
  const world = getWorld();
  const sky = useMemo(skyMat, []);
  const target = useMemo(() => new THREE.Object3D(), []);
  sky.uniforms.sunDir.value.set(...pose.sun);

  const terrainMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, metalness: 0, color: new THREE.Color(1.3, 1.3, 1.3) }), []);
  const propsMat = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), []);
  const glowMat = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  const seaMat = useMemo(
    () =>
      new THREE.MeshPhongMaterial({
        vertexColors: true,
        flatShading: true,
        specular: new THREE.Color("#ff9a55"),
        shininess: 110,
        emissive: new THREE.Color("#6a4a92"),
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.93,
      }),
    [],
  );
  const cloudMat = useMemo(
    () => new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, emissive: new THREE.Color("#6a2f55"), emissiveIntensity: 0.55 }),
    [],
  );

  const [px, py, pz] = pose.plane;
  const sunV = new THREE.Vector3(...pose.sun);
  // centro de la sombra: delante de la avioneta, ajustado a una rejilla para que no parpadee
  const cx = Math.round((px - Math.sin(pose.yaw) * 120) / 4) * 4;
  const cz = Math.round((pz - 120) / 4) * 4;
  const cy = Math.max(10, py - 25);
  target.position.set(cx, cy, cz);
  target.updateMatrixWorld();
  const lightPos: [number, number, number] = [cx + sunV.x * 900, cy + sunV.y * 900, cz + sunV.z * 900];

  const t = frame / 30;
  return (
    <>
      <Camera pose={pose} />
      <fog attach="fog" args={[FOG, 220, 1250]} />
      <ambientLight intensity={0.4} color="#c8a0d8" />
      <hemisphereLight args={["#a888d8", "#e08a58", 1.6]} />
      <directionalLight
        position={lightPos}
        target={target}
        color="#ffae66"
        intensity={2.7}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-300}
        shadow-camera-right={300}
        shadow-camera-top={170}
        shadow-camera-bottom={-170}
        shadow-camera-near={10}
        shadow-camera-far={2000}
        shadow-bias={-0.0004}
        shadow-normalBias={0.5}
      />
      <primitive object={target} />
      <directionalLight position={[-pose.sun[0] * 400 + px, 160, -pose.sun[2] * 400 + pz]} target={target} color="#ff9c78" intensity={1.3} />

      <mesh position={pose.cam} material={sky} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[3200, 32, 16]} />
      </mesh>

      {world.chunks.map((c, i) => {
        if (c.bounds[1] < pose.d - 330 || c.bounds[0] > pose.d + 1500) return null;
        return (
          <group key={i}>
            <mesh geometry={c.terrain} material={terrainMat} castShadow receiveShadow />
            <mesh geometry={c.sea} material={seaMat} />
            {c.props ? <mesh geometry={c.props} material={propsMat} castShadow receiveShadow /> : null}
            {c.glow ? <mesh geometry={c.glow} material={glowMat} /> : null}
          </group>
        );
      })}
      <mesh geometry={world.clouds} material={cloudMat} />

      {/* molinos: aspas girando con el fotograma */}
      {world.windmills.map((w, i) => (
        <group key={i} position={[w.x, w.y, w.z]} rotation={[0, 0.25, 0]}>
          <group rotation={[0, 0, t * 0.9 + i]}>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} rotation={[0, 0, (k * Math.PI) / 2]} position={[0, 0, 0]}>
                <boxGeometry args={[0.7, 9.5, 0.12]} />
                <meshStandardMaterial color="#f1e8d6" flatShading />
              </mesh>
            ))}
          </group>
        </group>
      ))}

      {/* globos aerostaticos */}
      {world.balloons.map((b, i) => (
        <group key={i} position={[b.x, b.y + Math.sin(t * 0.8 + i * 1.7) * 1.2, b.z]} rotation={[0, t * 0.15 + i, 0]}>
          <mesh castShadow position={[0, 4.5, 0]} scale={[1, 1.15, 1]}>
            <icosahedronGeometry args={[4.5, 1]} />
            <meshStandardMaterial color={b.color} flatShading emissive={b.color} emissiveIntensity={0.18} />
          </mesh>
          <mesh position={[0, -1.4, 0]}>
            <boxGeometry args={[1.5, 1.2, 1.5]} />
            <meshStandardMaterial color="#7a5636" flatShading />
          </mesh>
          <mesh position={[0, 0, 0]}>
            <cylinderGeometry args={[2.4, 1.0, 1.4, 8]} />
            <meshStandardMaterial color="#f4ead6" flatShading />
          </mesh>
          <mesh position={[0, -3.2, 0]}>
            <sphereGeometry args={[0.7, 6, 4]} />
            <meshBasicMaterial color="#ffb85a" />
          </mesh>
        </group>
      ))}

      {/* haz del faro, gira con el fotograma */}
      <group position={[world.lighthouse.x, world.lighthouse.y, world.lighthouse.z]} rotation={[0, t * 1.3, 0]}>
        <mesh position={[0, 0, -45]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[7, 90, 8, 1, true]} />
          <meshBasicMaterial color="#ffe3a0" transparent opacity={0.13} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0, 45]} rotation={[-Math.PI / 2, 0, 0]}>
          <coneGeometry args={[7, 90, 8, 1, true]} />
          <meshBasicMaterial color="#ffe3a0" transparent opacity={0.13} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
        </mesh>
      </group>

      <group position={pose.plane} rotation={[pose.pitch, pose.yaw, pose.roll, "YXZ"]}>
        <Plane />
      </group>
    </>
  );
};
