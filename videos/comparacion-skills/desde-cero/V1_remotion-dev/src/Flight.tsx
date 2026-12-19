import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import { Scene3D } from "./Scene3D";
import { COUNTRIES, TITLE_LEN } from "./countries";
import { CountryChip, CountryTitle, Credits, RouteTracker } from "./Overlays";
import { SPEED } from "./terrain";

// Capa de color/vineta/degradados; solo depende del fotograma.
const Grade: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fadeIn = interpolate(frame, [0, 0.5 * fps], [1, 0], { extrapolateRight: "clamp" });
  const fadeOut = interpolate(frame, [durationInFrames - 0.4 * fps, durationInFrames], [0, 1], { extrapolateLeft: "clamp", easing: Easing.in(Easing.quad) });
  return (
    <>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 55%, rgba(0,0,0,0) 55%, rgba(34,8,50,.5) 100%)" }} />
      <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(30,8,44,.55) 0%, rgba(30,8,44,0) 22%)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 15% 22%, rgba(30,8,44,.42) 0%, rgba(30,8,44,0) 46%)" }} />
      <AbsoluteFill style={{ background: "#1a0828", opacity: Math.max(fadeIn, fadeOut) }} />
    </>
  );
};

const Hud: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = Math.min(1, (SPEED * (frame / fps)) / 2000);
  return (
    <>
      <CountryChip progress={progress} />
      <RouteTracker progress={progress} />
    </>
  );
};

export const Flight: React.FC = () => {
  const { width, height, fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: "#f0985f" }}>
      <ThreeCanvas width={width} height={height} shadows camera={{ fov: 50, near: 0.5, far: 6000, position: [0, 60, 0] }} gl={{ antialias: true, toneMappingExposure: 0.95 }}>
        <Scene3D />
      </ThreeCanvas>
      <Grade />
      <Hud />
      <Sequence name="Título Mónaco" from={Math.round(COUNTRIES[0].start * fps)} durationInFrames={Math.round(TITLE_LEN * fps)}>
        <CountryTitle country={COUNTRIES[0]} index={0} />
      </Sequence>
      <Sequence name="Título Italia" from={Math.round(COUNTRIES[1].start * fps)} durationInFrames={Math.round(TITLE_LEN * fps)}>
        <CountryTitle country={COUNTRIES[1]} index={1} />
      </Sequence>
      <Sequence name="Título Francia" from={Math.round(COUNTRIES[2].start * fps)} durationInFrames={Math.round(TITLE_LEN * fps)}>
        <CountryTitle country={COUNTRIES[2]} index={2} />
      </Sequence>
      <Sequence name="Título España" from={Math.round(COUNTRIES[3].start * fps)} durationInFrames={Math.round(TITLE_LEN * fps)}>
        <CountryTitle country={COUNTRIES[3]} index={3} />
      </Sequence>
      <Sequence name="Título Portugal" from={Math.round(COUNTRIES[4].start * fps)} durationInFrames={Math.round(TITLE_LEN * fps)}>
        <CountryTitle country={COUNTRIES[4]} index={4} />
      </Sequence>
      <Sequence name="Créditos" from={Math.round(36.9 * fps)} durationInFrames={Math.round(3.1 * fps)}>
        <Credits />
      </Sequence>
      <Audio src={staticFile("music.mp3")} volume={0.9} name="Música (generada en código)" />
    </AbsoluteFill>
  );
};
