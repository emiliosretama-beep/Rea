import React from "react";
import { useCurrentFrame } from "remotion";

const BODY = "#f7efe0";
const RED = "#d8403a";
const ORANGE = "#f08a2c";
const DARK = "#2c3040";

// Avioneta low poly. Proa hacia -z. La helice gira solo con useCurrentFrame().
export const Plane: React.FC = () => {
  const frame = useCurrentFrame();
  const spin = frame * 0.83;
  const m = { flatShading: true, roughness: 0.55, metalness: 0.05 } as const;
  return (
    <group scale={1.1}>
      {/* fuselaje */}
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.2]}>
        <cylinderGeometry args={[0.3, 0.62, 4.4, 8]} />
        <meshStandardMaterial color={BODY} {...m} />
      </mesh>
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0.02, 0.4]}>
        <cylinderGeometry args={[0.315, 0.635, 0.5, 8]} />
        <meshStandardMaterial color={RED} {...m} />
      </mesh>
      {/* capo y espinaca */}
      <mesh castShadow rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -2.2]}>
        <cylinderGeometry args={[0.66, 0.66, 0.5, 8]} />
        <meshStandardMaterial color={DARK} {...m} />
      </mesh>
      <mesh castShadow rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2.75]}>
        <coneGeometry args={[0.4, 0.8, 8]} />
        <meshStandardMaterial color={ORANGE} {...m} />
      </mesh>
      {/* alas */}
      <mesh castShadow position={[0, -0.12, -0.25]}>
        <boxGeometry args={[5.4, 0.13, 1.8]} />
        <meshStandardMaterial color={BODY} {...m} />
      </mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh castShadow position={[s * 3.55, -0.1, -0.05]}>
            <boxGeometry args={[1.9, 0.11, 1.35]} />
            <meshStandardMaterial color={BODY} {...m} />
          </mesh>
          <mesh castShadow position={[s * 4.55, -0.08, 0.02]}>
            <boxGeometry args={[0.45, 0.1, 1.05]} />
            <meshStandardMaterial color={ORANGE} {...m} />
          </mesh>
          <mesh position={[s * 2.2, -0.045, -1.1]}>
            <boxGeometry args={[3.6, 0.04, 0.32]} />
            <meshStandardMaterial color={RED} {...m} />
          </mesh>
          {/* tren de aterrizaje */}
          <mesh castShadow position={[s * 0.75, -0.75, -0.7]} rotation={[0, 0, s * 0.25]}>
            <boxGeometry args={[0.08, 1.1, 0.12]} />
            <meshStandardMaterial color={DARK} {...m} />
          </mesh>
          <mesh castShadow position={[s * 0.85, -1.3, -0.7]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.3, 0.3, 0.16, 8]} />
            <meshStandardMaterial color="#1b1c22" {...m} />
          </mesh>
        </group>
      ))}
      {/* cola */}
      <mesh castShadow position={[0, 0.2, 2.1]}>
        <boxGeometry args={[3.2, 0.1, 0.95]} />
        <meshStandardMaterial color={BODY} {...m} />
      </mesh>
      <mesh castShadow position={[0, 0.2 + 0.7, 2.25]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.12, 1.5, 1.0]} />
        <meshStandardMaterial color={RED} {...m} />
      </mesh>
      {/* cabina */}
      <mesh castShadow position={[0, 0.55, -0.35]} scale={[0.82, 0.7, 1.6]}>
        <icosahedronGeometry args={[0.62, 1]} />
        <meshStandardMaterial color="#8fd8ff" emissive="#34607e" emissiveIntensity={0.5} flatShading roughness={0.15} metalness={0.3} />
      </mesh>
      {/* helice */}
      <group position={[0, 0, -3.2]}>
        <mesh>
          <circleGeometry args={[1.35, 20]} />
          <meshBasicMaterial color="#fff2d8" transparent opacity={0.16} side={2} depthWrite={false} />
        </mesh>
        <group rotation={[0, 0, spin]}>
          <mesh castShadow>
            <boxGeometry args={[0.22, 2.7, 0.06]} />
            <meshStandardMaterial color={DARK} {...m} />
          </mesh>
          <mesh castShadow rotation={[0, 0, Math.PI / 2]}>
            <boxGeometry args={[0.22, 2.7, 0.06]} />
            <meshStandardMaterial color={DARK} {...m} />
          </mesh>
        </group>
      </group>
      {/* luz de navegacion */}
      <mesh position={[-4.75, -0.05, 0.1]}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <meshBasicMaterial color="#ff4a3a" />
      </mesh>
      <mesh position={[4.75, -0.05, 0.1]}>
        <boxGeometry args={[0.18, 0.18, 0.18]} />
        <meshBasicMaterial color="#58ff8a" />
      </mesh>
    </group>
  );
};
