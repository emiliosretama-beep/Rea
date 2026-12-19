// Adaptado de la tarjeta "lead-word-zoom-assemble" (video-shotcraft, typography).
// Mantiene: 2.3x inicial, push 6%, hold 12f, recede 12f + slide 24f con la misma curva ZOOM_EASE,
// palabras empujadas 0.5em con stagger 4f, soporte de pivote medido (centro de la 1a palabra + linea base),
// subtitulo en la misma ventana que el lift. Cambios: sin crash-zoom final (fade suave porque hay mundo 3D detras),
// sin fondo propio (va sobre el vuelo) y con scrim de legibilidad.
import React, { Fragment, useEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, Easing, interpolate, useCurrentFrame } from 'remotion';
import { TITLE_FRAMES } from './timeline';

const FONT_SIZE = 92;
const INITIAL_SCALE = 2.3;
const INTRO = 6, HOLD = 12, RECEDE = 12, ASSEMBLE = 24, WORD_DELAY = 6, WORD_STAGGER = 4, WORD_DURATION = 12, WORD_PUSH = 0.5, WORD_FADE = 2;
const PUSH_SCALE = 1.06;
const LIFT: [number, number] = [32, 46];
const LIFT_DISTANCE = -50;
const SANS = '"Inter Display", Inter, "Helvetica Neue", Arial, sans-serif';
const PUSH_EASE = Easing.bezier(0.25, 1, 0.5, 1);
const ZOOM_EASE = Easing.bezier(0.5, 0, 0.05, 1);
const WORD_EASE = Easing.bezier(0.22, 0.8, 0.36, 1);

const lineScale = (f: number) =>
  interpolate(f, [0, HOLD], [INITIAL_SCALE, INITIAL_SCALE * PUSH_SCALE], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: PUSH_EASE }) +
  interpolate(f, [HOLD, HOLD + RECEDE], [0, 1 - INITIAL_SCALE * PUSH_SCALE], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ZOOM_EASE });

const TextReveal: React.FC<{ lead: string; rest: string; accent: string }> = ({ lead, rest, accent }) => {
  const frame = useCurrentFrame();
  const lineRef = useRef<HTMLSpanElement>(null);
  const leadRef = useRef<HTMLSpanElement>(null);
  const baseRef = useRef<HTMLSpanElement>(null);
  const [handle] = useState(() => delayRender('titles: measure'));
  const [m, setM] = useState<{ lineWidth: number; leadRatio: number; baseline: number } | null>(null);
  useEffect(() => {
    const line = lineRef.current, ld = leadRef.current;
    if (!line || !ld) { continueRender(handle); return; }
    setM({ lineWidth: line.offsetWidth, leadRatio: (ld.offsetLeft + ld.offsetWidth / 2) / line.offsetWidth, baseline: baseRef.current?.offsetTop ?? line.offsetHeight * 0.8 });
  }, [handle]);
  useEffect(() => { if (m) continueRender(handle); }, [m, handle]);

  const words = [lead, ...rest.split(' ').filter(Boolean)];
  const leadRatio = m?.leadRatio ?? 0.15, lineWidth = m?.lineWidth ?? 1200, baseline = m?.baseline ?? FONT_SIZE * 0.88;
  const slide = lineWidth * (0.5 - leadRatio);
  const introBlur = interpolate(frame, [0, INTRO], [8 / INITIAL_SCALE, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const v = Math.abs(lineScale(frame + 0.5) - lineScale(frame - 0.5));
  const blur = Math.min(3.5, v * 10) + introBlur;
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center' }}>
      <span
        ref={lineRef}
        style={{
          position: 'relative', display: 'inline-block', fontSize: FONT_SIZE, fontWeight: 700, color: '#fff7ea', letterSpacing: '-0.03em', lineHeight: 1.1, whiteSpace: 'nowrap', fontFamily: SANS,
          transformOrigin: `${leadRatio * 100}% ${baseline}px`, scale: lineScale(frame),
          filter: blur > 0.05 ? `blur(${blur.toFixed(2)}px)` : undefined,
          translate: `${interpolate(frame, [HOLD, HOLD + ASSEMBLE], [slide, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ZOOM_EASE })}px`,
          opacity: m ? 1 : 0, textShadow: '0 6px 36px rgba(60,14,48,0.65), 0 1px 3px rgba(60,14,48,0.5)', textRendering: 'geometricPrecision',
        }}
      >
        {words.map((w, i) => {
          const isLead = i === 0;
          const ps = HOLD + WORD_DELAY + (i - 1) * WORD_STAGGER;
          const opacity = isLead
            ? interpolate(frame, [0, INTRO], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
            : interpolate(frame, [ps, ps + WORD_FADE], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
          return (
            <Fragment key={i}>
              <span ref={isLead ? leadRef : undefined} style={{ display: 'inline-block', opacity, color: isLead ? accent : undefined, translate: isLead ? undefined : `${interpolate(frame, [ps, ps + WORD_DURATION], [WORD_PUSH * FONT_SIZE, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: WORD_EASE })}px` }}>{w}</span>
              {i < words.length - 1 ? ' ' : null}
            </Fragment>
          );
        })}
        <span ref={baseRef} style={{ display: 'inline-block', width: 0, height: 0 }} />
      </span>
    </AbsoluteFill>
  );
};

export const CountryTitle: React.FC<{ lead: string; rest: string; sub: string; accent: string }> = ({ lead, rest, sub, accent }) => {
  const frame = useCurrentFrame();
  const lift = interpolate(frame, LIFT, [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic) });
  const out = interpolate(frame, [TITLE_FRAMES - 12, TITLE_FRAMES - 1], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.in(Easing.quad) });
  const scrim = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: 'clamp' }) * (1 - out);
  return (
    <AbsoluteFill style={{ opacity: 1 - out * 0.9 }}>
      <AbsoluteFill style={{ opacity: scrim, background: 'radial-gradient(1100px 560px at 50% 50%, rgba(52,16,64,0.62) 0%, rgba(52,16,64,0.38) 55%, rgba(52,16,64,0) 100%)' }} />
      <AbsoluteFill style={{ transform: `translateY(${lift * LIFT_DISTANCE}px) scale(${1 + out * 0.04})` }}>
        <TextReveal lead={lead} rest={rest} accent={accent} />
      </AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', marginTop: 52, textAlign: 'center', fontFamily: SANS, fontSize: 40, fontWeight: 500, letterSpacing: '0.02em', color: '#ffe9cf', textShadow: '0 3px 18px rgba(60,14,48,0.8)', opacity: lift, transform: `translateY(${(1 - lift) * 16 + 0}px)` }}>
        {sub}
      </div>
    </AbsoluteFill>
  );
};
