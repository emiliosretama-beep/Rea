// Cierre: tarjeta "grain-dissolve" (video-shotcraft, outro) adaptada + tarjeta de creditos.
// grain-dissolve: filtro feTurbulence(seed por cuadro)+feDisplacementMap+bloom,砂粒 deterministas, linea -> marca corta.
// Cambios: texto propio, fondo = el mundo 3D que se oscurece (no fondo negro propio), sin HUD de esquinas.
import React, { useId } from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from 'remotion';
import { mulberry } from './world';
import { CREDITS_START, OUTRO_START } from './timeline';

const SANS = '"Inter Display", Inter, Arial, sans-serif';
const seg = (t: number, a: number, b: number, e: (x: number) => number = (x) => x) => e(Math.max(0, Math.min(1, (t - a) / (b - a))));
const E = { outCubic: Easing.out(Easing.cubic), inCubic: Easing.in(Easing.cubic), inOutCubic: Easing.inOut(Easing.cubic), inQuart: Easing.in(Easing.poly(4)) };

const LINE = '{ Portugal. Fin del viaje }';
const MARK = 'Fin del viaje';
const BX = 128, BY = 148, BW = 384, BH = 62;
const HATCH: number[] = [];
for (let x = BX - BH; x < BX + BW; x += 34) HATCH.push(x);
const SAND = (() => {
  const r = mulberry(77);
  return Array.from({ length: 150 }, () => {
    const hx = 140 + r() * 360, hy = 168 + r() * 26, ang = r() * Math.PI * 2;
    return { hx, hy, dx: Math.cos(ang) * (8 + r() * 26), dy: Math.sin(ang) * (5 + r() * 14), tx: 150 + r() * 340, ty: 170 + r() * 28, size: 0.35 + r() * 0.75, alpha: 0.25 + r() * 0.6, lag: r() * 0.05, ph: r() * Math.PI * 2 };
  });
})();
const Handle: React.FC<{ x: number; y: number }> = ({ x, y }) => (
  <g transform={`translate(${x - 5},${y - 5})`} fill="#d6d9e0"><rect width={5} height={5} /><rect x={5} y={5} width={5} height={5} /></g>
);

export const GrainDissolve: React.FC = () => {
  const frame = useCurrentFrame() - OUTRO_START;
  const t = Math.max(0, Math.min(1, frame / 60));
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fid = `gd-${uid}`, cid = `gc-${uid}`, sid = `gs-${uid}`;
  const burst = seg(t, 0.13, 0.28, E.outCubic), cond = seg(t, 0.6, 0.71, E.inOutCubic), lock = seg(t, 0.68, 0.9, E.outCubic), settle = seg(t, 0.88, 1, E.outCubic);
  const glow = Math.max(0, burst * 0.3 + cond * 0.7 - settle * 0.45);
  const boxOut = seg(t, 0.55, 0.64, E.inCubic), boxOpen = burst * (1 - boxOut * 0.35), boxOp = Math.min(1, burst * 1.4) * (1 - boxOut);
  const markScale = 1 + 0.06 * (1 - lock);
  const streak = cond * (1 - seg(t, 0.74, 0.92, E.outCubic));
  const boil = Math.floor(t * 46);
  // el mundo se apaga a dusk durante los primeros 14 cuadros
  const dim = interpolate(frame, [0, 14], [0, 0.86], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (frame < 0) return null;
  const toCredits = interpolate(frame, [CREDITS_START - OUTRO_START - 6, CREDITS_START - OUTRO_START], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ opacity: Math.max(toCredits, frame < 60 ? 1 : 0) }}>
      <AbsoluteFill style={{ background: `radial-gradient(900px 600px at 50% 52%, rgba(40,18,56,${dim * 0.95}) 0%, rgba(10,8,22,${dim}) 100%)` }} />
      <svg viewBox="0 0 640 360" width={1920} height={1080} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id={fid} x="-40%" y="-150%" width="180%" height="400%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency={0.9 + burst * 0.4} numOctaves={2} seed={boil} result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale={burst * 52 * (1 - lock)} xChannelSelector="R" yChannelSelector="G" result="d" />
            <feGaussianBlur in="d" stdDeviation={burst * 1.1 * (1 - lock)} result="core" />
            <feGaussianBlur in="core" stdDeviation={1.2 + glow * 1.6} result="g1" />
            <feColorMatrix in="g1" type="matrix" result="g1c" values={`0 0 0 0 1  0 0 0 0 0.8  0 0 0 0 0.55  0 0 0 ${(0.15 + glow * 0.95).toFixed(3)} 0`} />
            <feGaussianBlur in="core" stdDeviation={5 + glow * 6} result="g2" />
            <feColorMatrix in="g2" type="matrix" result="g2c" values={`0 0 0 0 1  0 0 0 0 0.5  0 0 0 0 0.35  0 0 0 ${(glow * 0.75).toFixed(3)} 0`} />
            <feMerge><feMergeNode in="g2c" /><feMergeNode in="g1c" /><feMergeNode in="core" /></feMerge>
          </filter>
          <linearGradient id={sid} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="#ffb070" stopOpacity="0" /><stop offset="0.5" stopColor="#fff0dc" stopOpacity="1" /><stop offset="1" stopColor="#ffb070" stopOpacity="0" /></linearGradient>
        </defs>
        {boxOp > 0.002 && (
          <g opacity={boxOp} transform={`translate(320 0) scale(${(0.2 + 0.8 * boxOpen).toFixed(4)} 1) translate(-320 0)`}>
            <clipPath id={cid}><rect x={BX} y={BY} width={BW} height={BH} /></clipPath>
            <rect x={BX} y={BY} width={BW} height={BH} fill="rgba(255,190,140,0.05)" />
            <g clipPath={`url(#${cid})`}>{HATCH.map((x) => <line key={x} x1={x} y1={BY + BH} x2={x + BH} y2={BY} stroke="#5a3a48" strokeWidth={0.8} />)}</g>
            <rect x={BX} y={BY} width={BW} height={BH} fill="none" stroke="#a3808a" strokeWidth={0.7} vectorEffect="non-scaling-stroke" />
            <Handle x={BX} y={BY} /><Handle x={BX + BW} y={BY} /><Handle x={BX} y={BY + BH} /><Handle x={BX + BW} y={BY + BH} />
          </g>
        )}
        {streak > 0.002 && (<g opacity={streak}><ellipse cx={320} cy={182} rx={250} ry={7} fill={`url(#${sid})`} opacity={0.12} /><ellipse cx={320} cy={182} rx={230} ry={0.7} fill={`url(#${sid})`} opacity={0.7} /></g>)}
        <g>
          {SAND.map((s, i) => {
            const pull = seg(t, 0.56 + s.lag, 0.71 + s.lag * 0.4, E.inQuart);
            const jit = Math.sin(boil * 1.7 + s.ph) * 1.2 * burst * (1 - pull);
            const sx = s.hx + s.dx * burst, sy = s.hy + s.dy * burst + jit;
            const a = s.alpha * burst * (1 - seg(t, 0.66, 0.8, E.outCubic)) * (0.55 + 0.45 * Math.abs(Math.sin(boil * 0.9 + s.ph)));
            if (a < 0.01) return null;
            return <circle key={i} cx={sx + (s.tx - sx) * pull} cy={sy + (s.ty - sy) * pull} r={s.size * (1 - 0.4 * pull)} fill="#ffe9cf" opacity={a} />;
          })}
        </g>
        <g filter={`url(#${fid})`}>
          <text x={320} y={191} textAnchor="middle" opacity={1 - cond} style={{ fill: '#fff1e0', font: `500 26px ${SANS}`, letterSpacing: '1.2px' }}>{LINE}</text>
          <text x={320} y={198} textAnchor="middle" opacity={cond} transform={`translate(320 180) scale(${markScale.toFixed(4)}) translate(-320 -180)`} style={{ fill: '#ffffff', font: `750 44px ${SANS}`, letterSpacing: '1.5px' }}>{MARK}</text>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

export const Credits: React.FC = () => {
  const f = useCurrentFrame() - CREDITS_START;
  if (f < 0) return null;
  const a = interpolate(f, [0, 8], [0, 1], { extrapolateRight: 'clamp' });
  const up = (d: number) => ({ opacity: interpolate(f, [d, d + 8], [0, 1], { extrapolateRight: 'clamp' }), transform: `translateY(${interpolate(f, [d, d + 10], [14, 0], { extrapolateRight: 'clamp' })}px)` });
  const li: React.CSSProperties = { fontSize: 38, lineHeight: 1.25, color: '#f3e6d6', margin: '0 0 16px 0', fontWeight: 500 };
  return (
    <AbsoluteFill style={{ opacity: a, background: 'radial-gradient(1300px 800px at 50% 40%, #2a1638 0%, #0d0a1c 100%)', fontFamily: SANS, color: '#fff7ea' }}>
      <div style={{ position: 'absolute', left: 120, right: 120, top: 110 }}>
        <div style={{ ...up(0), fontSize: 34, fontWeight: 700, letterSpacing: '0.18em', color: '#ff8a3d' }}>SKILL USADA</div>
        <div style={{ ...up(2), fontSize: 92, fontWeight: 750, letterSpacing: '-0.02em', marginTop: 6 }}>Vincentwei1021/video-shotcraft</div>
        <div style={{ display: 'flex', gap: 80, marginTop: 70 }}>
          <div style={{ flex: 1.05, ...up(10) }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: '#ffc857', letterSpacing: '0.08em', marginBottom: 22 }}>LO QUE HIZO LA SKILL</div>
            <p style={li}>Modo creación libre autónoma (pipeline de 8 etapas)</p>
            <p style={li}>Tarjetas de toma: drone-dive-landing (apertura), lead-word-zoom-assemble (5 títulos), grain-dissolve (cierre)</p>
            <p style={li}>Reglas: ritmo, un papel por técnica, cámara estable</p>
            <p style={li}>Música: House Vibez (Mixkit), 122.0 BPM medidos con librosa</p>
          </div>
          <div style={{ flex: 0.95, ...up(18) }}>
            <div style={{ fontSize: 34, fontWeight: 700, color: '#8fd3ff', letterSpacing: '0.08em', marginBottom: 22 }}>LO QUE NO HIZO</div>
            <p style={li}>Mundo 3D, avioneta, cámara de crucero y paisajes: código propio</p>
            <p style={li}>Sin efectos de sonido (sin clave de Freesound)</p>
            <p style={li}>Sin capturas de página ni plantilla Ink Press</p>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
