import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { FPS, LETRA, palabrasDe } from "./ritmo";
import { FUENTE, NARANJA } from "./marca";

const LINEAS = LETRA.map((l) => ({ ...l, palabras: palabrasDe(l) }));

// Contorno + sombra: se lee sobre cielo, pared o pantalla oscura
const contorno = "0 5px 0 #000, 0 0 6px #000, 0 8px 26px rgba(0,0,0,0.7)";

/**
 * Subtitulos karaoke palabra por palabra.
 * Zona: banda superior-central (y 300-720). Arriba de 260 px lo tapa la interfaz de Instagram
 * y abajo de 1490 px la descripcion y los botones.
 */
export const Karaoke: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const idx = LINEAS.findIndex((l, i) => {
    const sig = LINEAS[i + 1];
    return t >= l.desde - 0.12 && t < Math.min(l.hasta + 0.35, sig ? sig.desde - 0.12 : 99);
  });
  if (idx < 0) return null;
  const l = LINEAS[idx];
  const fIn = (l.desde - 0.12) * FPS;
  const entrada = interpolate(f, [fIn, fIn + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const salida = interpolate(f, [(l.hasta + 0.2) * FPS, (l.hasta + 0.35) * FPS], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: 70,
        right: 70,
        top: 300,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        alignContent: "flex-start",
        columnGap: 30,
        rowGap: 4,
        fontFamily: FUENTE,
        fontSize: 88,
        lineHeight: 1.08,
        letterSpacing: -1,
        textAlign: "center",
        opacity: entrada * salida,
        translate: `0 ${interpolate(entrada, [0, 1], [26, 0])}px`,
      }}
    >
      {l.palabras.map((p, i) => {
        const a = p.desde * FPS;
        const b = p.hasta * FPS;
        const cantada = f >= a;
        const actual = f >= a && f < b + 2;
        const pop = interpolate(f, [a, a + 3, a + 7], [1, 1.08, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const color = actual ? NARANJA : cantada ? (p.ad ? "#ffd3c4" : "#ffffff") : "rgba(255,255,255,0.34)";
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              color,
              fontSize: p.ad ? 64 : 88,
              alignSelf: "center",
              fontStyle: p.ad ? "italic" : "normal",
              textShadow: contorno,
              scale: String(actual ? pop : 1),
            }}
          >
            {p.texto}
          </span>
        );
      })}
    </div>
  );
};
