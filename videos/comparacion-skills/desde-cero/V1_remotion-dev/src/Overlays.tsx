import React from "react";
import { Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COUNTRIES, type Country } from "./countries";

export const SERIF = "'Playfair', serif";
export const SANS = "'Montserrat', sans-serif";

export const Flag: React.FC<{ c: Country; w: number; h: number }> = ({ c, w, h }) => (
  <div style={{ width: w, height: h, display: "flex", flexDirection: c.vertical ? "row" : "column", borderRadius: 4, overflow: "hidden", boxShadow: "0 2px 10px rgba(0,0,0,.45)", outline: "1px solid rgba(255,255,255,.35)" }}>
    {c.stripes.map(([col, f], i) => (
      <div key={i} style={{ flex: f, background: col }} />
    ))}
  </div>
);

// Titulo de pais: entra con mascara + resorte, sale subiendo. Todo depende solo de useCurrentFrame().
export const CountryTitle: React.FC<{ country: Country; index: number }> = ({ country, index }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const out = interpolate(frame, [durationInFrames - 0.6 * fps, durationInFrames], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const letters = country.name.split("");
  const lineW = interpolate(frame, [0, 0.7 * fps], [0, 1], { extrapolateRight: "clamp", easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const subIn = spring({ frame: frame - 0.55 * fps, fps, config: { damping: 200 } });
  return (
    <div style={{ position: "absolute", left: 120, top: 150, opacity: 1 - out, translate: `0px ${-out * 40}px` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 6, opacity: subIn }}>
        <Flag c={country} w={84} h={56} />
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 30, letterSpacing: 9, color: country.accent, textShadow: "0 2px 12px rgba(20,0,30,.7)" }}>
          PAÍS 0{index + 1} / 05
        </div>
      </div>
      <div style={{ display: "flex", overflow: "hidden", paddingBottom: 12, paddingTop: 8 }}>
        {letters.map((ch, i) => {
          const s = spring({ frame: frame - 4 - i * 2, fps, config: { damping: 18, stiffness: 120, mass: 0.8 } });
          return (
            <span
              key={i}
              style={{
                fontFamily: SERIF,
                fontWeight: 800,
                fontSize: 210,
                lineHeight: 1,
                color: "#fff6e6",
                letterSpacing: 4,
                translate: `0px ${(1 - s) * 230}px`,
                textShadow: "0 6px 40px rgba(60,10,40,.75), 0 0 80px rgba(255,150,70,.35)",
              }}
            >
              {ch}
            </span>
          );
        })}
      </div>
      <div style={{ height: 5, width: 640 * lineW, background: `linear-gradient(90deg, ${country.accent}, rgba(255,255,255,0))`, borderRadius: 3, marginTop: 4 }} />
      <div style={{ marginTop: 18, opacity: subIn, translate: `0px ${(1 - subIn) * 16}px`, fontFamily: SANS, fontWeight: 500, fontSize: 40, letterSpacing: 4, color: "#ffe9cf", textShadow: "0 2px 14px rgba(20,0,30,.8)" }}>
        {country.sub}
        <span style={{ marginLeft: 28, fontSize: 30, letterSpacing: 5, opacity: 0.85 }}>{country.coord}</span>
      </div>
    </div>
  );
};

// Ruta abajo: cinco paradas, la actual iluminada, y la avioneta avanzando.
export const RouteTracker: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const W = 1180;
  const cur = Math.min(4, Math.floor(progress * 5));
  const vis = interpolate(t, [0.4, 1.2, 36.2, 36.9], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: (1920 - W) / 2, bottom: 62, width: W, height: 90, opacity: vis }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 30, height: 4, background: "rgba(255,240,220,.28)", borderRadius: 2 }} />
      <div style={{ position: "absolute", left: 0, width: W * progress, top: 30, height: 4, background: "#ffb24a", borderRadius: 2, boxShadow: "0 0 14px rgba(255,170,70,.9)" }} />
      {COUNTRIES.map((c, i) => {
        const x = (i / 4) * W;
        const active = i === cur;
        const done = i < cur;
        return (
          <div key={c.id} style={{ position: "absolute", left: x - 60, top: 0, width: 120, textAlign: "center" }}>
            <div style={{ margin: "21px auto 0", width: active ? 24 : 16, height: active ? 24 : 16, marginTop: active ? 20 : 24, borderRadius: 99, background: active || done ? c.accent : "rgba(255,240,220,.5)", boxShadow: active ? `0 0 22px ${c.accent}` : "none", border: "2px solid rgba(20,5,30,.5)" }} />
            <div style={{ marginTop: 12, fontFamily: SANS, fontWeight: 700, fontSize: active ? 30 : 26, letterSpacing: 5, color: active ? "#fff6e6" : "rgba(255,240,220,.62)", textShadow: "0 2px 10px rgba(20,0,30,.8)" }}>{c.code}</div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: W * progress - 17, top: 7, width: 0, height: 0, borderLeft: "17px solid transparent", borderRight: "17px solid transparent", borderBottom: "30px solid #fff6e6", filter: "drop-shadow(0 2px 6px rgba(0,0,0,.6))" }} />
    </div>
  );
};

// Chip superior izquierdo con el pais actual (cruce suave entre paises)
export const CountryChip: React.FC<{ progress: number }> = ({ progress }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const vis = interpolate(t, [0.4, 1.2, 36.2, 36.9], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const f = progress * 5;
  return (
    <div style={{ position: "absolute", left: 90, top: 70, opacity: vis, display: "flex", flexDirection: "column", gap: 0 }}>
      <div style={{ position: "relative", height: 60, width: 520 }}>
        {COUNTRIES.map((c, i) => {
          const mid = i + 0.5;
          const dist = Math.abs(f - mid);
          const o = interpolate(dist, [0.42, 0.5], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          if (o <= 0) return null;
          return (
            <div key={c.id} style={{ position: "absolute", left: 0, top: 0, display: "flex", alignItems: "center", gap: 18, opacity: o, translate: `${(1 - o) * -24}px 0px` }}>
              <Flag c={c} w={62} h={42} />
              <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 34, letterSpacing: 8, color: "#fff6e6", textShadow: "0 2px 12px rgba(20,0,30,.85)" }}>{c.name}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Tarjeta final de creditos (ultimos 3 s)
export const Credits: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const a = interpolate(frame, [0, 0.5 * fps], [0, 1], { extrapolateRight: "clamp", easing: ease });
  const row = (i: number) => interpolate(frame, [0.35 * fps + i * 4, 0.35 * fps + i * 4 + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });
  const Item: React.FC<{ i: number; children: React.ReactNode }> = ({ i, children }) => (
    <div style={{ opacity: row(i), translate: `0px ${(1 - row(i)) * 18}px`, marginTop: 16, display: "flex", gap: 16 }}>
      <span style={{ color: "#ffb24a" }}>▸</span>
      <span>{children}</span>
    </div>
  );
  const colStyle: React.CSSProperties = { fontFamily: SANS, fontWeight: 500, fontSize: 31, lineHeight: 1.28, color: "#fff0dc", width: 770 };
  const head: React.CSSProperties = { fontFamily: SANS, fontWeight: 700, fontSize: 28, letterSpacing: 7, marginBottom: 6 };
  return (
    <div style={{ position: "absolute", inset: 0, opacity: a, background: "radial-gradient(ellipse at 50% 45%, rgba(38,12,56,.86) 0%, rgba(22,8,40,.94) 100%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 32, letterSpacing: 14, color: "#ffb24a" }}>SKILL USADA</div>
      <div style={{ fontFamily: SERIF, fontWeight: 800, fontSize: 118, color: "#fff6e6", marginTop: 6, textShadow: "0 0 60px rgba(255,150,70,.4)" }}>remotion-dev/skills</div>
      <div style={{ width: 1100, height: 3, background: "linear-gradient(90deg, rgba(255,178,74,0), #ffb24a, rgba(255,178,74,0))", margin: "22px 0 30px" }} />
      <div style={{ display: "flex", gap: 90 }}>
        <div style={colStyle}>
          <div style={{ ...head, color: "#7fe0a8" }}>LO QUE HIZO LA SKILL</div>
          <Item i={0}>Estructura del proyecto: Root, composición 1920×1080 · 30 fps · 1200 cuadros</Item>
          <Item i={1}>Reglas de 3D: ThreeCanvas con ancho y alto, todo animado solo con useCurrentFrame()</Item>
          <Item i={2}>Audio con &lt;Audio&gt;, secuencias para los títulos, render con --frames</Item>
        </div>
        <div style={colStyle}>
          <div style={{ ...head, color: "#ff9a8a" }}>LO QUE NO CUBRÍA</div>
          <Item i={3}>El diseño: mundo low poly, avioneta, cámara y títulos los decidí yo</Item>
          <Item i={4}>La música: generada aparte en código (Python)</Item>
          <Item i={5}>Render con Chrome del sistema, no con el navegador de Remotion</Item>
        </div>
      </div>
    </div>
  );
};
