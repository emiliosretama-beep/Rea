import React from 'react';
import {Composition} from 'remotion';
import {Flight} from './Flight';
import {FlightShot} from './Shot';
import {Credits} from './Credits';
export const FPS = 30, DURATION = 40 * FPS;

// V1: same flight, built following the remotion-dev skills (3d.md, markup, media, render)
const FlightV1: React.FC = () => (
  <Flight overlay={() => <Credits skill="remotion-dev/skills" lines={[
    '3d.md: ThreeCanvas con width/height, todo animado con useCurrentFrame (sin useFrame)',
    'remotion-markup: títulos como Interactive.Div con translate; créditos en su propio componente',
    '<Audio> de @remotion/media (instalado con npx remotion add)',
    'remotion-render: render por CLI con --concurrency=2',
  ]} />} />
);

export const Root: React.FC = () => (
  <>
    <Composition id="Flight" component={FlightV1} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="Clean" component={Flight} defaultProps={{clean: true}} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
    <Composition id="Shot" component={FlightShot} durationInFrames={DURATION} fps={FPS} width={1920} height={1080} />
  </>
);
