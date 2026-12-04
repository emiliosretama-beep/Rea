// Reel "Mi Claude Wrapped 2026" (ERAGames). Tarjetas tipo Wrapped sobre fondos 3D.
// Colores ERA: naranja #f04e23 y azul noche. Todo se anima con useCurrentFrame.
// Zona de texto de la tarjeta: 280-1150 px. Debajo van los subtitulos (~1290 px).
import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import type { PropsEscena } from "../tipos";
import { Brillo, Camara, Escena3D, FUENTE, Particulas, azar, progreso, rebote, respira } from "../kit";

type V3 = [number, number, number];
const NARANJA = "#f04e23";
const NOCHE = "#0b1433";
const CREMA = "#fff4e8";
const F_NOCHE = { arriba: "#13235a", abajo: "#040816", brillo: "#f04e23" };
const F_NARANJA = { arriba: "#ff7a45", abajo: "#b8260c", brillo: "#ffd9a8" };

// ------------------------------------------------------------ piezas 3D

/** Formas que flotan y giran detras de la tarjeta (anillos, esferas, cubos). */
const Formas: React.FC<{ semilla: number; colores: string[]; cantidad?: number }> = ({ semilla, colores, cantidad = 7 }) => {
  const frame = useCurrentFrame();
  return (
    <group>
      {Array.from({ length: cantidad }).map((_, i) => {
        const r = (k: number) => azar(semilla * 31 + i * 7 + k);
        const lado = r(1) < 0.5 ? -1 : 1;
        const x = lado * (1.5 + r(7) * 1.4); // fuera de la columna central de texto
        const y = (r(2) - 0.5) * 7.5 + respira(frame + i * 20, 120 + r(3) * 60, 0.25);
        const z = -3.5 - r(4) * 4;
        const rot = frame * (0.01 + r(5) * 0.02);
        const s = 0.28 + r(6) * 0.4;
        const color = colores[i % colores.length];
        const tipo = i % 3;
        return (
          <mesh key={i} position={[x, y, z]} rotation={[rot, rot * 1.3, rot * 0.7]} scale={s}>
            {tipo === 0 ? <torusGeometry args={[1, 0.32, 24, 64]} /> : tipo === 1 ? <sphereGeometry args={[0.9, 32, 32]} /> : <boxGeometry args={[1.2, 1.2, 1.2]} />}
            <meshStandardMaterial color={color} roughness={0.35} metalness={0.15} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Sol de ERA: esfera naranja con halo. */
const Sol: React.FC<{ posicion: V3; radio?: number }> = ({ posicion, radio = 1 }) => (
  <group position={posicion}>
    <mesh>
      <sphereGeometry args={[radio, 48, 48]} />
      <meshBasicMaterial color="#ff6a35" toneMapped={false} />
    </mesh>
    <Brillo color="#ff7a3d" tamano={radio * 5} opacidad={0.8} />
    <Brillo color="#ffb070" tamano={radio * 10} opacidad={0.3} />
  </group>
);

// ------------------------------------------------------------ piezas 2D

/** Cortinilla: un panel que barre la pantalla al empezar la escena (transicion rapida). */
const Cortinilla: React.FC<{ color: string }> = ({ color }) => {
  const frame = useCurrentFrame();
  const t = progreso(frame, 0, 9);
  if (t >= 1) return null;
  return <div style={{ position: "absolute", inset: 0, background: color, transform: `translateY(${-t * 100}%)` }} />;
};

const Texto: React.FC<{
  children: React.ReactNode;
  y: number;
  tamano: number;
  color?: string;
  desde?: number;
  peso?: number;
  mayus?: boolean;
  sombra?: boolean;
}> = ({ children, y, tamano, color = CREMA, desde = 0, peso = 900, mayus = true, sombra = true }) => {
  const frame = useCurrentFrame();
  const s = rebote(frame, desde, 12);
  const op = progreso(frame, desde, 6);
  return (
    <div
      style={{
        position: "absolute",
        left: 60,
        right: 60,
        top: y,
        textAlign: "center",
        fontFamily: FUENTE,
        fontWeight: peso,
        fontSize: tamano,
        lineHeight: 0.98,
        letterSpacing: "-0.03em",
        textTransform: mayus ? "uppercase" : "none",
        color,
        opacity: op,
        transform: `scale(${0.7 + 0.3 * s})`,
        textShadow: sombra ? "0 8px 30px rgba(0,0,0,0.35)" : "none",
      }}
    >
      {children}
    </div>
  );
};

/** Etiqueta superior tipo Wrapped ("TU 2026 CON CLAUDE"). */
const Kicker: React.FC<{ texto: string; color?: string; fondo?: string }> = ({ texto, color = NOCHE, fondo = CREMA }) => {
  const frame = useCurrentFrame();
  const t = progreso(frame, 3, 10);
  return (
    <div style={{ position: "absolute", top: 300, width: "100%", display: "flex", justifyContent: "center" }}>
      <div
        style={{
          fontFamily: FUENTE,
          fontWeight: 900,
          fontSize: 42,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          color,
          background: fondo,
          padding: "14px 30px",
          borderRadius: 999,
          opacity: t,
          transform: `translateY(${(1 - t) * -30}px)`,
        }}
      >
        {texto}
      </div>
    </div>
  );
};

/** Numero grande que cuenta desde 0. */
const Cuenta: React.FC<{ hasta: number; y: number; tamano?: number; color?: string; desde?: number; decimales?: number; sufijo?: string }> = ({
  hasta,
  y,
  tamano = 420,
  color = CREMA,
  desde = 6,
  decimales = 0,
  sufijo = "",
}) => {
  const frame = useCurrentFrame();
  const t = progreso(frame, desde, 24);
  const v = (hasta * t).toFixed(decimales);
  return (
    <Texto y={y} tamano={tamano} color={color} desde={desde}>
      {v}
      {sufijo}
    </Texto>
  );
};

const Chip: React.FC<{ texto: string; x: number; y: number; desde: number; color?: string; fondo?: string; tamano?: number }> = ({
  texto,
  x,
  y,
  desde,
  color = CREMA,
  fondo = "rgba(255,255,255,0.12)",
  tamano = 40,
}) => {
  const frame = useCurrentFrame();
  const s = rebote(frame, desde, 10);
  if (frame < desde) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%,-50%) scale(${s})`,
        fontFamily: FUENTE,
        fontWeight: 900,
        fontSize: tamano,
        color,
        background: fondo,
        border: `4px solid ${color}`,
        padding: "12px 26px",
        borderRadius: 999,
        whiteSpace: "nowrap",
      }}
    >
      {texto}
    </div>
  );
};

const NotaFuente: React.FC<{ texto: string; color?: string }> = ({ texto, color = "rgba(255,244,232,0.75)" }) => (
  <div style={{ position: "absolute", top: 1145, width: "100%", textAlign: "center", fontFamily: FUENTE, fontWeight: 900, fontSize: 28, color, letterSpacing: "0.02em" }}>
    {texto}
  </div>
);

// ------------------------------------------------------------ escenas

const Intro: React.FC<PropsEscena> = ({ frames }) => {
  const frame = useCurrentFrame();
  const radio = interpolate(progreso(frame, 0, 20), [0, 1], [0.2, 1.15]);
  return (
    <Escena3D
      frames={frames}
      fondo={F_NOCHE}
      bloom={1.0}
      fundido={false}
      frente={
        <>
          <Kicker texto="ERAGames presenta" fondo={NARANJA} color={CREMA} />
          <Texto y={430} tamano={150} desde={4}>Mi Claude</Texto>
          <Texto y={580} tamano={150} desde={8} color={NARANJA}>Wrapped</Texto>
          <Texto y={860} tamano={240} desde={16}>2026</Texto>
        </>
      }
    >
      <Camara tipo="dolly" desde={[0, 0, 11]} hasta={[0, 0, 9.5]} frames={frames} />
      <Sol posicion={[1.5, 2.9, -3]} radio={radio * 0.6} />
      <Particulas cantidad={140} radio={0.035} zona={[7, 9, 4]} centro={[0, 0, -2]} colores={[NARANJA, "#ffb070", "#ffffff"]} modo="flotar" brillo={1.6} semilla={3} />
    </Escena3D>
  );
};

const Sesiones: React.FC<PropsEscena> = ({ frames }) => (
  <Escena3D
    frames={frames}
    fondo={F_NARANJA}
    bloom={0.5}
    fundido={false}
    frente={
      <>
        <Cortinilla color={NOCHE} />
        <Kicker texto="Sesiones de Claude Code" />
        <Cuenta hasta={44} y={420} tamano={440} color={NOCHE} />
        <Texto y={880} tamano={70} desde={20} color={CREMA}>del 11 de octubre</Texto>
        <Texto y={960} tamano={70} desde={24} color={CREMA}>al 3 de diciembre</Texto>
      </>
    }
  >
    <Camara tipo="orbita" radio={10} vueltas={0.06} frames={frames} />
    <Formas semilla={2} colores={[NOCHE, "#ffd2b0", "#1f3a8a"]} />
  </Escena3D>
);

const Mes: React.FC<PropsEscena> = ({ frames }) => {
  const frame = useCurrentFrame();
  const datos = [
    { mes: "OCT", n: 13 },
    { mes: "NOV", n: 24 },
    { mes: "DIC", n: 7 },
  ];
  const alto = 520;
  return (
    <Escena3D
      frames={frames}
      fondo={F_NOCHE}
      bloom={0.7}
      fundido={false}
      frente={
        <>
          <Cortinilla color={NARANJA} />
          <Kicker texto="Mes más activo" fondo={NARANJA} color={CREMA} />
          <div style={{ position: "absolute", top: 420, left: 140, right: 140, height: alto + 160, display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            {datos.map((d, i) => {
              const t = progreso(frame, 6 + i * 5, 20);
              const top = d.n === 24;
              return (
                <div key={d.mes} style={{ width: 210, display: "flex", flexDirection: "column", alignItems: "center", fontFamily: FUENTE, fontWeight: 900 }}>
                  <div style={{ fontSize: top ? 96 : 70, color: top ? NARANJA : CREMA, opacity: t }}>{Math.round(d.n * t)}</div>
                  <div style={{ width: "100%", height: (alto * d.n * t) / 24, background: top ? NARANJA : "rgba(255,244,232,0.25)", borderRadius: "22px 22px 0 0", boxShadow: top ? "0 0 60px rgba(240,78,35,0.6)" : "none" }} />
                  <div style={{ fontSize: 60, color: CREMA, marginTop: 14 }}>{d.mes}</div>
                </div>
              );
            })}
          </div>
        </>
      }
    >
      <Camara tipo="dolly" desde={[0, 0, 10]} hasta={[0, 0.3, 9]} frames={frames} />
      <Formas semilla={5} colores={["#1f3a8a", NARANJA]} cantidad={5} />
    </Escena3D>
  );
};

const Temas: React.FC<PropsEscena> = ({ frames }) => {
  const frame = useCurrentFrame();
  const lista = [
    { n: "1", t: "Juegos", s: "ERAGames · ~11 sesiones" },
    { n: "2", t: "Videos y reels", s: "~11 sesiones" },
    { n: "3", t: "ERA y ERA Studio", s: "~10 sesiones" },
  ];
  return (
    <Escena3D
      frames={frames}
      fondo={F_NARANJA}
      bloom={0.5}
      fundido={false}
      frente={
        <>
          <Cortinilla color={NOCHE} />
          <Kicker texto="Tu top 3 de temas" />
          {lista.map((x, i) => {
            const t = progreso(frame, 8 + i * 9, 14);
            return (
              <div
                key={x.n}
                style={{
                  position: "absolute",
                  top: 440 + i * 230,
                  left: 80,
                  right: 80,
                  display: "flex",
                  alignItems: "center",
                  gap: 34,
                  fontFamily: FUENTE,
                  fontWeight: 900,
                  opacity: t,
                  transform: `translateX(${(1 - t) * 300}px)`,
                }}
              >
                <div style={{ fontSize: 170, color: NOCHE, width: 120, textAlign: "center" }}>{x.n}</div>
                <div>
                  <div style={{ fontSize: 76, color: CREMA, textTransform: "uppercase", letterSpacing: "-0.02em", lineHeight: 1 }}>{x.t}</div>
                  <div style={{ fontSize: 38, color: NOCHE, marginTop: 8 }}>{x.s}</div>
                </div>
              </div>
            );
          })}
          <NotaFuente texto="Clasificado por título de sesión · aproximado" color={NOCHE} />
        </>
      }
    >
      <Camara tipo="orbita" radio={10} vueltas={-0.05} frames={frames} />
      <Formas semilla={8} colores={[NOCHE, "#ffd2b0"]} cantidad={5} />
    </Escena3D>
  );
};

const Modelo: React.FC<PropsEscena> = ({ frames }) => {
  const frame = useCurrentFrame();
  const pulso = 1 + 0.03 * Math.sin(frame / 4) * (1 - progreso(frame, 0, 40));
  return (
    <Escena3D
      frames={frames}
      fondo={F_NOCHE}
      bloom={1.1}
      fundido={false}
      frente={
        <>
          <Cortinilla color={NARANJA} />
          <Kicker texto="El modelo que más te cargó" fondo={NARANJA} color={CREMA} />
          <div style={{ transform: `scale(${pulso})`, position: "absolute", inset: 0 }}>
            <Texto y={440} tamano={230} desde={4}>Opus</Texto>
            <Texto y={660} tamano={260} desde={9} color={NARANJA}>5.5</Texto>
          </div>
          <Chip texto="42 de 43 sesiones" x={540} y={1000} desde={22} fondo={NARANJA} tamano={52} />
          <NotaFuente texto="La otra: Fable 5.2 · 1 sesión" />
        </>
      }
    >
      <Camara tipo="dolly" desde={[0, 0, 12]} hasta={[0, 0, 9]} frames={frames} />
      <Formas semilla={23} colores={[NARANJA, "#1f3a8a"]} cantidad={5} />
      <Particulas cantidad={220} radio={0.03} zona={[8, 10, 6]} centro={[0, 0, -3]} colores={[NARANJA, "#ffffff"]} modo="explotar" brillo={1.8} semilla={11} />
    </Escena3D>
  );
};

const Skills: React.FC<PropsEscena> = ({ frames }) => {
  const nombres = ["eragames-dev", "logo-pro", "mockups-pro", "debug-sistematico", "relevo", "avisar-era"];
  return (
    <Escena3D
      frames={frames}
      fondo={F_NARANJA}
      bloom={0.5}
      fundido={false}
      frente={
        <>
          <Cortinilla color={NOCHE} />
          <Kicker texto="Skills propias" />
          <Cuenta hasta={13} y={380} tamano={380} color={NOCHE} />
          {nombres.map((n, i) => (
            <Chip key={n} texto={n} x={i % 2 ? 760 : 320} y={760 + Math.floor(i / 2) * 80} desde={14 + i * 3} tamano={32} color={NOCHE} fondo="rgba(255,244,232,0.55)" />
          ))}
          <Chip texto="★ web-pro-empresas" x={540} y={1060} desde={30} fondo={NOCHE} tamano={52} />
          <NotaFuente texto="La más trabajada (v1 → v2)" color={NOCHE} />
        </>
      }
    >
      <Camara tipo="orbita" radio={10} vueltas={0.06} frames={frames} />
      <Formas semilla={41} colores={[NOCHE, "#ffd2b0", "#1f3a8a"]} cantidad={5} />
    </Escena3D>
  );
};

const Proyecto: React.FC<PropsEscena> = ({ frames }) => {
  const frame = useCurrentFrame();
  return (
    <Escena3D
      frames={frames}
      fondo={{ arriba: "#1a0f2e", abajo: "#050308", brillo: NARANJA }}
      bloom={1.0}
      fundido={false}
      frente={
        <>
          <Cortinilla color={NARANJA} />
          <Kicker texto="Proyecto estrella" fondo={NARANJA} color={CREMA} />
          <Texto y={470} tamano={190} desde={4}>Born</Texto>
          <Texto y={650} tamano={130} desde={8} color={NARANJA}>to Rally</Texto>
          <Chip texto="11 tramos · copiloto que canta curvas" x={540} y={990} desde={20} tamano={36} />
        </>
      }
    >
      <Camara tipo="grua" desde={[0, -1, 10]} hasta={[0, 0.5, 9]} miraDesde={[0, 0, 0]} miraHasta={[0, 0.3, 0]} frames={frames} />
      {/* rayas de velocidad: particulas que pasan rapido de derecha a izquierda */}
      <Particulas
        cantidad={160}
        radio={0.03}
        colores={[NARANJA, "#ffd2b0", "#ffffff"]}
        brillo={1.8}
        semilla={21}
        posicion={(i, f, r) => [3.5 - (((f * (0.12 + r(1) * 0.2) + r(2) * 7) % 7)), (r(3) - 0.5) * 8, -1 - r(4) * 4]}
      />
      <mesh position={[0, -2.6, -2]} rotation={[-Math.PI / 2.4, 0, frame * 0.01]}>
        <torusGeometry args={[2.4, 0.08, 16, 96]} />
        <meshBasicMaterial color={NARANJA} toneMapped={false} />
      </mesh>
    </Escena3D>
  );
};

const Curioso: React.FC<PropsEscena> = ({ frames }) => (
  <Escena3D
    frames={frames}
    fondo={F_NARANJA}
    bloom={0.5}
    fundido={false}
    frente={
      <>
        <Cortinilla color={NOCHE} />
        <Kicker texto="Dato curioso" />
        <Cuenta hasta={13.5} decimales={1} sufijo="M" y={420} tamano={300} color={NOCHE} />
        <Texto y={740} tamano={66} desde={16}>tokens escritos</Texto>
        <Texto y={815} tamano={66} desde={18}>por Claude</Texto>
        <Chip texto="1 sola sesión = 27 %" x={540} y={1030} desde={34} fondo={NOCHE} tamano={52} />
      </>
    }
  >
    <Camara tipo="orbita" radio={10} vueltas={-0.06} frames={frames} />
    <Formas semilla={17} colores={[NOCHE, "#ffd2b0"]} cantidad={6} />
  </Escena3D>
);

const Cierre: React.FC<PropsEscena> = ({ frames }) => {
  const frame = useCurrentFrame();
  const flecha = respira(frame, 20, 18);
  return (
    <Escena3D
      frames={frames}
      fondo={F_NOCHE}
      bloom={1.0}
      fundido={false}
      frente={
        <>
          <Cortinilla color={NARANJA} />
          <Texto y={340} tamano={110} desde={4}>¿Y a ti</Texto>
          <Texto y={460} tamano={110} desde={8}>qué modelo</Texto>
          <Texto y={580} tamano={110} desde={12} color={NARANJA}>te cargó?</Texto>
          <div style={{ position: "absolute", top: 760 + flecha, width: "100%", textAlign: "center", fontFamily: FUENTE, fontWeight: 900, fontSize: 150, color: CREMA, opacity: progreso(frame, 16, 8) }}>
            ↓
          </div>
          <Texto y={960} tamano={84} desde={30}>ERAGames</Texto>
          <NotaFuente texto="Datos reales: mis sesiones de Claude Code · oct–dic 2026" />
        </>
      }
    >
      <Camara tipo="dolly" desde={[0, 0, 10]} hasta={[0, 0, 11]} frames={frames} />
      <Sol posicion={[0, 3.4, -5]} radio={0.9} />
      <Particulas cantidad={120} radio={0.035} zona={[7, 9, 4]} centro={[0, 0, -2]} colores={[NARANJA, "#ffffff"]} modo="flotar" brillo={1.6} semilla={29} />
    </Escena3D>
  );
};

export default {
  intro: Intro,
  sesiones: Sesiones,
  mes: Mes,
  temas: Temas,
  modelo: Modelo,
  skills: Skills,
  proyecto: Proyecto,
  curioso: Curioso,
  cierre: Cierre,
};
