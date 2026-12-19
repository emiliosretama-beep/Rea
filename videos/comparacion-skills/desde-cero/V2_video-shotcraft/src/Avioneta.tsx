import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { Scene3D } from './Scene3D';
import { CountryTitle } from './Titles';
import { Hud } from './Hud';
import { Credits, GrainDissolve } from './Outro';
import { AUDIO_START_FRAME, COUNTRIES, DURATION, TITLE_FRAMES, beatF, CREDITS_START } from './timeline';

const ACCENT = ['#ffc857', '#ffc857', '#ffc857', '#ffc857', '#ffc857'];

export const Avioneta: React.FC<{ bgm?: boolean }> = ({ bgm = true }) => {
  const frame = useCurrentFrame();
  // Titulo de Mónaco en el beat 4 (aterrizaje del picado); los demás en la frontera del país
  const vol = (f: number) => interpolate(f, [DURATION - 40, DURATION - 1], [0.9, 0], { extrapolateLeft: 'clamp' });
  return (
    <AbsoluteFill style={{ background: '#1e1d58' }}>
      <Scene3D />
      <Hud />
      {COUNTRIES.map((c, i) => (
        <Sequence key={c.key} from={beatF(c.beat)} durationInFrames={TITLE_FRAMES}>
          <CountryTitle lead={c.name} rest={c.rest} sub={c.sub} accent={ACCENT[i]} />
        </Sequence>
      ))}
      <GrainDissolve />
      <Credits />
      {bgm ? <Audio src={staticFile('audio/house-vibez.mp3')} startFrom={AUDIO_START_FRAME} volume={vol} /> : null}
    </AbsoluteFill>
  );
};
