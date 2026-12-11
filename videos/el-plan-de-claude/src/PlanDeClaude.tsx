import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from "remotion";
import "./marca";
import { Karaoke } from "./Karaoke";
import { Bug, Chat, Cierre, Codigo, Consola, Coro } from "./Escenas";
import { ESC, s } from "./ritmo";

export type Props = { musica: boolean };

const tramo = (k: keyof typeof ESC) => ({ from: s(ESC[k][0]), durationInFrames: s(ESC[k][1]) - s(ESC[k][0]) });

export const PlanDeClaude: React.FC<Props> = ({ musica }) => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    <Sequence {...tramo("consola")}><Consola /></Sequence>
    <Sequence {...tramo("chat")}><Chat /></Sequence>
    <Sequence {...tramo("bug")}><Bug /></Sequence>
    <Sequence {...tramo("codigo")}><Codigo /></Sequence>
    <Sequence {...tramo("coro")}><Coro /></Sequence>
    <Sequence {...tramo("cierre")}><Cierre /></Sequence>
    <Karaoke />
    {musica && (
      <Audio
        src={staticFile("musica.wav")}
        volume={(f) => interpolate(f, [s(29.4), s(30)], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
      />
    )}
  </AbsoluteFill>
);
