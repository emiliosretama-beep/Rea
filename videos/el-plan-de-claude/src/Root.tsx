import React from "react";
import { Composition } from "remotion";
import { PlanDeClaude } from "./PlanDeClaude";
import { DURACION, FPS } from "./ritmo";

export const Root: React.FC = () => (
  <>
    <Composition id="PlanDeClaude" component={PlanDeClaude} durationInFrames={DURACION} fps={FPS} width={1080} height={1920} defaultProps={{ musica: true }} />
    <Composition id="PlanDeClaudeSinMusica" component={PlanDeClaude} durationInFrames={DURACION} fps={FPS} width={1080} height={1920} defaultProps={{ musica: false }} />
  </>
);
