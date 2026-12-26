import React from "react";
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { AZUL_ERA, FUENTE, MONO, NARANJA, NOCHE, NOCHE2, ROJO_ERROR, VERDE } from "./marca";
import { BEAT, ESC, FPS, s } from "./ritmo";

const cl = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sombra = "0 4px 0 #000, 0 0 5px #000";

/** Velo oscuro arriba para que la letra se lea sobre el juego. */
export const VeloLetra: React.FC = () => (
  <AbsoluteFill
    style={{
      background: "linear-gradient(180deg, rgba(6,9,22,0.82) 0%, rgba(6,9,22,0.55) 30%, rgba(6,9,22,0) 46%)",
    }}
  />
);

// ---------------------------------------------------------------- 0-3 s: consola con error
const ERROR = [
  { t: 0.15, txt: "✖ Uncaught TypeError: Cannot read", c: ROJO_ERROR },
  { t: 0.15, txt: "  properties of undefined (reading 'bar')", c: ROJO_ERROR },
  { t: 0.7, txt: "    at collide (index.html:4461)", c: "#ff9c9c" },
  { t: 0.95, txt: "    at tick (index.html:4400)", c: "#ff9c9c" },
  { t: 1.2, txt: "    at frame (index.html:5331)", c: "#ff9c9c" },
];

export const Consola: React.FC = () => {
  const f = useCurrentFrame();
  const zoom = interpolate(f, [0, s(3)], [1.0, 1.09]);
  const flash = interpolate(f, [0, 5], [0.55, 0], cl);
  const pulso = 0.5 + 0.5 * Math.sin((f / FPS) * Math.PI * 2 * (1 / BEAT));
  return (
    <AbsoluteFill style={{ backgroundColor: "#06070c" }}>
      <AbsoluteFill style={{ scale: String(zoom) }}>
        {/* reloj de las 3 a.m. */}
        <div style={{ position: "absolute", top: 760, left: 0, right: 0, textAlign: "center" }}>
          <div style={{ fontFamily: FUENTE, fontSize: 150, color: "#e9ecf5", letterSpacing: -4, textShadow: sombra }}>
            3:00
            <span style={{ fontSize: 60, color: "#8a90a8", marginLeft: 14 }}>a. m.</span>
          </div>
        </div>
        {/* consola */}
        <div
          style={{
            position: "absolute",
            top: 1000,
            left: 60,
            right: 60,
            borderRadius: 26,
            background: "#11131c",
            border: `3px solid rgba(255,77,79,${0.35 + 0.4 * pulso})`,
            boxShadow: `0 0 ${50 + 40 * pulso}px rgba(255,40,40,${0.25 + 0.2 * pulso})`,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "18px 26px",
              background: "#1a1d29",
              fontFamily: MONO,
              fontSize: 26,
              color: "#9aa0b8",
            }}
          >
            <span style={{ width: 18, height: 18, borderRadius: 9, background: "#555b70" }} />
            <span style={{ width: 18, height: 18, borderRadius: 9, background: "#555b70" }} />
            <span style={{ flex: 1, marginLeft: 10 }}>Consola · born-to-rally</span>
            <span style={{ color: ROJO_ERROR }}>FPS: 0</span>
          </div>
          <div style={{ padding: "26px 28px 34px", background: "rgba(255,40,40,0.08)" }}>
            {ERROR.map((l, i) => {
              const a = s(l.t);
              const n = Math.floor(interpolate(f, [a, a + 10], [0, l.txt.length], cl));
              return (
                <div key={i} style={{ fontFamily: MONO, fontSize: 31, lineHeight: 1.45, color: l.c, whiteSpace: "pre" }}>
                  {l.txt.slice(0, n)}
                </div>
              );
            })}
          </div>
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: ROJO_ERROR, opacity: flash }} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 3-6 s: chat (interfaz generica)
const Burbuja: React.FC<{ lado: "izq" | "der"; aparece: number; children: React.ReactNode }> = ({
  lado,
  aparece,
  children,
}) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [aparece, aparece + 7], [0, 1], cl);
  const der = lado === "der";
  return (
    <div
      style={{
        alignSelf: der ? "flex-end" : "flex-start",
        maxWidth: 820,
        padding: "26px 32px",
        borderRadius: 36,
        borderBottomRightRadius: der ? 10 : 36,
        borderBottomLeftRadius: der ? 36 : 10,
        background: der ? NARANJA : "#ffffff",
        color: der ? "#fff" : NOCHE,
        fontFamily: FUENTE,
        fontSize: 46,
        lineHeight: 1.2,
        opacity: k,
        translate: `0 ${(1 - k) * 30}px`,
        scale: String(0.94 + 0.06 * k),
        boxShadow: "0 18px 40px rgba(0,0,0,0.35)",
      }}
    >
      {children}
    </div>
  );
};

export const Chat: React.FC = () => {
  const f = useCurrentFrame(); // relativo a la escena (0 = 3 s)
  const respuesta = "Mide primero. No adivines: vamos a encontrar el bug.";
  const aResp = s(1.9);
  const n = Math.floor(interpolate(f, [aResp, aResp + s(0.9)], [0, respuesta.length], cl));
  const puntos = f >= s(1.15) && f < aResp;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${NOCHE} 0%, ${NOCHE2} 100%)` }}>
      <div
        style={{
          position: "absolute",
          top: 760,
          left: 50,
          right: 50,
          display: "flex",
          flexDirection: "column",
          gap: 26,
        }}
      >
        <Burbuja lado="der" aparece={0}>
          Claude, ¿qué onda?
          <div
            style={{
              marginTop: 18,
              padding: "16px 20px",
              borderRadius: 18,
              background: "rgba(0,0,0,0.28)",
              fontFamily: MONO,
              fontSize: 26,
              lineHeight: 1.4,
              whiteSpace: "pre",
            }}
          >
            {"TypeError: Cannot read properties\nof undefined (reading 'bar')\n  at collide (index.html:4461)"}
          </div>
        </Burbuja>
        <Sequence from={s(1.15)} layout="none">
          <Burbuja lado="izq" aparece={0}>
            <div style={{ fontSize: 26, color: NARANJA, marginBottom: 8, letterSpacing: 2 }}>CLAUDE</div>
            {puntos ? (
              <span style={{ letterSpacing: 10 }}>
                {[0, 1, 2].map((i) => (
                  <span key={i} style={{ opacity: 0.3 + 0.7 * Math.max(0, Math.sin(f / 4 - i)) }}>
                    •
                  </span>
                ))}
              </span>
            ) : (
              respuesta.slice(0, n)
            )}
          </Burbuja>
        </Sequence>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 6-9.4 s: el bug (copia con la colision apagada)
// bug.mp4: 80 cuadros grabados en una COPIA del juego con la colision apagada. Del 0 al 27 el carro
// se va contra la fachada; en el 27 queda medio tragado por la pared: ahi se congela (bug-final.jpg).
const IMPACTO = 27;
const CARRO = "34% 62%"; // donde queda el carro en el cuadro congelado (para el zoom)
export const Bug: React.FC = () => {
  const f = useCurrentFrame(); // 0 = 6 s
  const congelado = f >= IMPACTO;
  const dentro = f >= IMPACTO && f < IMPACTO + 10;
  const temblor = dentro ? (random(`x${f}`) - 0.5) * 40 : 0;
  const temblorY = dentro ? (random(`y${f}`) - 0.5) * 40 : 0;
  const rojo = interpolate(f, [IMPACTO, IMPACTO + 3, IMPACTO + 16], [0, 0.5, 0.14], cl);
  const zoom = congelado ? interpolate(f, [IMPACTO, IMPACTO + 75], [1.08, 1.42], cl) : 1.04;
  const parpadeo = congelado && random(`g${Math.floor(f / 3)}`) > 0.45;
  const glitch = parpadeo ? 8 + 16 * random(`h${Math.floor(f / 3)}`) : 0;
  const sello = interpolate(f, [IMPACTO + 8, IMPACTO + 13], [2.2, 1], cl);
  const full: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" };
  return (
    <AbsoluteFill style={{ backgroundColor: "#000", overflow: "hidden" }}>
      <AbsoluteFill style={{ translate: `${temblor}px ${temblorY}px`, scale: String(zoom), transformOrigin: CARRO }}>
        <Sequence durationInFrames={IMPACTO} layout="none">
          <OffthreadVideo src={staticFile("clips/bug.mp4")} muted style={full} />
        </Sequence>
        {congelado && (
          <>
            <Img src={staticFile("clips/bug-final.jpg")} style={full} />
            {glitch > 0 && (
              <>
                <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.55, translate: `${glitch}px 0` }}>
                  <Img src={staticFile("clips/bug-final.jpg")} style={{ ...full, filter: "sepia(1) saturate(8) hue-rotate(-50deg)" }} />
                </AbsoluteFill>
                <AbsoluteFill style={{ mixBlendMode: "screen", opacity: 0.45, translate: `${-glitch}px 0` }}>
                  <Img src={staticFile("clips/bug-final.jpg")} style={{ ...full, filter: "sepia(1) saturate(8) hue-rotate(160deg)" }} />
                </AbsoluteFill>
              </>
            )}
          </>
        )}
      </AbsoluteFill>
      <AbsoluteFill style={{ backgroundColor: ROJO_ERROR, opacity: rojo, mixBlendMode: "multiply" }} />
      <VeloLetra />
      {f >= IMPACTO + 8 && (
        <div style={{ position: "absolute", top: 1180, left: 560, right: 40, display: "flex", justifyContent: "center" }}>
          <div
            style={{
              fontFamily: FUENTE,
              fontSize: 120,
              color: "#fff",
              background: ROJO_ERROR,
              padding: "6px 38px 12px",
              borderRadius: 18,
              rotate: "-6deg",
              scale: String(sello),
              boxShadow: "0 16px 50px rgba(0,0,0,0.5)",
              letterSpacing: 4,
            }}
          >
            BUG
          </div>
        </div>
      )}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 9.4-14 s: el codigo REAL del juego
const CODIGO: { n: number; txt: string; marca?: boolean }[] = [
  { n: 4459, txt: "function collide(car){" },
  { n: 4460, txt: "  const items=S.decor.items,win=S.decor.win||42;" },
  { n: 4461, txt: "  if(S.decor.bar)collideBar(car);", marca: true },
  { n: 4462, txt: "  collideSlope(car);" },
  { n: 4463, txt: "  if(S.decor.sgrid)collideSolids(car);", marca: true },
  { n: 4464, txt: "  for(let i=lowerBound(items,car.y-win);i<items.length…" },
];

const colorea = (txt: string) => {
  // resaltado sencillo: palabras clave, funciones y numeros
  const partes = txt.split(/(\bfunction\b|\bconst\b|\bif\b|\bfor\b|\blet\b|[A-Za-z_]+(?=\()|\b\d+\b)/g);
  return partes.map((p, i) => {
    let c = "#d8dcf0";
    if (/^(function|const|if|for|let)$/.test(p)) c = "#ff8a65";
    else if (/^\d+$/.test(p)) c = "#ffd166";
    else if (/^[A-Za-z_]+$/.test(p) && txt.includes(p + "(")) c = "#7cc4ff";
    return (
      <span key={i} style={{ color: c }}>
        {p}
      </span>
    );
  });
};

export const Codigo: React.FC = () => {
  const f = useCurrentFrame(); // 0 = 9.4 s
  const t = f / FPS + ESC.codigo[0];
  const entrada = interpolate(f, [0, 8], [0, 1], cl);
  // "mide primero": una barra recorre las lineas; luego se marca la linea culpable
  const barrido = interpolate(t, [9.7, 11.5], [0, CODIGO.length - 1], cl);
  const encontrado = t >= 11.9;
  const arreglado = t >= 13.15;
  const pulso = 0.5 + 0.5 * Math.sin(f / 3);
  const lineaAlto = 64;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${NOCHE} 0%, #070a18 100%)` }}>
      <div
        style={{
          position: "absolute",
          top: 790,
          left: 36,
          right: 36,
          borderRadius: 28,
          background: "#0f1530",
          border: `2px solid ${AZUL_ERA}`,
          overflow: "hidden",
          opacity: entrada,
          translate: `0 ${(1 - entrada) * 40}px`,
          boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            padding: "18px 26px",
            background: "#151d40",
            fontFamily: MONO,
            fontSize: 26,
            color: "#aeb6dc",
          }}
        >
          <span>born-to-rally / index.html</span>
          <span style={{ color: arreglado ? VERDE : encontrado ? ROJO_ERROR : "#aeb6dc" }}>
            {arreglado ? "✓ colisión OK" : encontrado ? "● bug" : "midiendo…"}
          </span>
        </div>
        <div style={{ position: "relative", padding: "18px 0 22px" }}>
          {!encontrado && (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 18 + barrido * lineaAlto,
                height: lineaAlto,
                background: "rgba(124,196,255,0.14)",
                borderLeft: "6px solid #7cc4ff",
              }}
            />
          )}
          {CODIGO.map((l) => {
            const marcada = encontrado && l.marca;
            const fondo = marcada
              ? arreglado
                ? "rgba(61,220,132,0.20)"
                : `rgba(255,77,79,${0.18 + 0.14 * pulso})`
              : "transparent";
            const borde = marcada ? (arreglado ? VERDE : ROJO_ERROR) : "transparent";
            return (
              <div
                key={l.n}
                style={{
                  position: "relative",
                  height: lineaAlto,
                  display: "flex",
                  alignItems: "center",
                  background: fondo,
                  borderLeft: `6px solid ${borde}`,
                  fontFamily: MONO,
                  fontSize: 28,
                  whiteSpace: "pre",
                  overflow: "hidden",
                }}
              >
                <span style={{ width: 104, textAlign: "right", paddingRight: 20, color: "#5d6794" }}>{l.n}</span>
                <span>{colorea(l.txt)}</span>
              </div>
            );
          })}
        </div>
      </div>
      {encontrado && (
        <div
          style={{
            position: "absolute",
            top: 1310,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: FUENTE,
            fontSize: 54,
            color: arreglado ? VERDE : "#ffffff",
            textShadow: sombra,
            scale: String(interpolate(f, [s(11.9 - ESC.codigo[0]), s(11.9 - ESC.codigo[0]) + 6], [1.3, 1], cl)),
          }}
        >
          {arreglado ? "Colisión de vuelta ✓" : "Ahí está: la colisión con la pared"}
        </div>
      )}
      <div
        style={{
          position: "absolute",
          top: 1395,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: MONO,
          fontSize: 24,
          color: "#6f78a3",
        }}
      >
        código real de Born to Rally
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- 14-26.5 s: coro con el juego arreglado
// Un corte cada 2 tiempos (1.56 s), alternando dos tramos. Golpe de zoom en cada corte y destello en cada compas.
const CORTES: { clip: string; desde: number }[] = [
  { clip: "bosque", desde: 0 },
  { clip: "finlandia", desde: 0 },
  { clip: "bosque", desde: 60 },
  { clip: "finlandia", desde: 50 },
  { clip: "bosque", desde: 130 },
  { clip: "finlandia", desde: 100 },
  { clip: "bosque", desde: 200 },
  { clip: "bosque", desde: 275 },
];

export const Coro: React.FC = () => {
  const f = useCurrentFrame(); // 0 = 14 s
  const largo = 2 * BEAT * FPS;
  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {CORTES.map((c, i) => {
        const a = Math.round(i * largo);
        const b = Math.round((i + 1) * largo);
        const rel = f - a;
        const punch = interpolate(rel, [0, 9], [1.16, 1.03], cl);
        return (
          <Sequence key={i} from={a} durationInFrames={b - a} layout="none">
            <AbsoluteFill style={{ scale: String(punch) }}>
              <OffthreadVideo
                src={staticFile(`clips/${c.clip}.mp4`)}
                startFrom={c.desde}
                muted
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      <Destellos />
      <VeloLetra />
      <div
        style={{
          position: "absolute",
          top: 1380,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: FUENTE,
            fontSize: 34,
            color: "#fff",
            background: "rgba(11,16,36,0.72)",
            border: `2px solid ${NARANJA}`,
            padding: "10px 26px",
            borderRadius: 40,
            letterSpacing: 2,
          }}
        >
          BORN TO RALLY · ARREGLADO ✓
        </div>
      </div>
    </AbsoluteFill>
  );
};

const Destellos: React.FC = () => {
  const f = useCurrentFrame();
  const bar = 4 * BEAT * FPS;
  const k = f % bar;
  const o = interpolate(k, [0, 6], [0.55, 0], cl);
  return <AbsoluteFill style={{ backgroundColor: "#fff", opacity: f < 2 ? 0.9 : o }} />;
};

// ---------------------------------------------------------------- 26.5-30 s: cierre ERAGames
export const Cierre: React.FC = () => {
  const f = useCurrentFrame(); // 0 = 26.47 s
  const k = interpolate(f, [0, 10], [0, 1], cl);
  const pill = interpolate(f, [12, 20], [0, 1], cl);
  return (
    <AbsoluteFill style={{ backgroundColor: NOCHE }}>
      <AbsoluteFill style={{ opacity: 0.45 }}>
        <Img
          src={staticFile("clips/fondo-cierre.jpg")}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "blur(14px) saturate(1.2)", scale: "1.1" }}
        />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `linear-gradient(180deg, rgba(11,16,36,0.9) 0%, rgba(11,16,36,0.55) 50%, rgba(11,16,36,0.92) 100%)` }} />
      <div
        style={{
          position: "absolute",
          top: 790,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 30,
          opacity: k,
          scale: String(0.9 + 0.1 * k),
        }}
      >
        {/* el logo ERA no se recolorea: va sobre placa blanca */}
        <div style={{ background: "#fff", borderRadius: 34, padding: "26px 40px", boxShadow: "0 24px 60px rgba(0,0,0,0.45)" }}>
          <Img src={staticFile("era-logo-original.png")} style={{ width: 300, display: "block" }} />
        </div>
        <div style={{ fontFamily: FUENTE, fontSize: 112, color: "#fff", letterSpacing: -3, textShadow: sombra }}>
          ERA<span style={{ color: NARANJA }}>Games</span>
        </div>
        <div style={{ fontFamily: FUENTE, fontSize: 46, color: "#c9cfea", letterSpacing: 6, marginTop: -16 }}>
          BORN TO RALLY
        </div>
        <div
          style={{
            marginTop: 14,
            fontFamily: FUENTE,
            fontSize: 50,
            color: "#fff",
            background: NARANJA,
            padding: "22px 44px",
            borderRadius: 60,
            opacity: pill,
            scale: String(0.85 + 0.15 * pill),
            boxShadow: "0 18px 40px rgba(240,78,35,0.45)",
          }}
        >
          Juégalo gratis en itch.io
        </div>
      </div>
    </AbsoluteFill>
  );
};

