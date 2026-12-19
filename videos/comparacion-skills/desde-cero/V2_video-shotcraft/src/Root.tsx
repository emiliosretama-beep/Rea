import React from 'react';
import { Composition } from 'remotion';
import { Avioneta } from './Avioneta';
import { DURATION, FPS } from './timeline';

export const Root: React.FC = () => (
  <Composition id="Avioneta" component={Avioneta} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
);
