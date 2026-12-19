import React from 'react';
import {AbsoluteFill, Easing, spring, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import * as THREE from 'three';
import {Flight, localPt, CamFn} from './Flight';
import {Credits} from './Credits';

// V2 — grammar from the video-shotcraft skill, applied to the same flight.
// Cards used (references/shots): camera/crash-zoom-punch (impact variant), effects/slam-entrance-moves (B score-slam),
// effects/brand-frame-snap, rhythm grid from references/music-beat-sync.md.
//  - music_shot.wav measured with librosa: 120.01 BPM, t0 offset 16 ms -> grid beat(n) = n * 0.5 s. Every cut, slam and flip lands on a beat.
//  - each country = 16 beats: A chase (6) -> B side (6, or 7 when it carries the crash zoom) -> C hero (4 / 3)
//  - crash-zoom-punch: 2 per film max (card) -> France and Spain. Pre-pull 7f, 6f ease-in push, impact shake 14px*e^(-t/1.8), 6f, no bounce.
//    >=30f establishing before the push, >=45f hold after it.
//  - slam titles: B score-slam motion on all five (hover 9f 2.75->2.6 blurred -> 6f ease-in(quad) -> 0.965 -> spring d14/s260),
//    impact kit (ring + shards) only twice (card: <=2 slams); screen shake + flash only on the Portugal finale.
//    Screen-level impacts in the film = 2 crash zooms + 1 slam = 3 (aesthetic-rules R4).
//  - brand-frame-snap: 60px ERAGames frame grows first (19f snappy), ONE hard colour flip on the cut into Spain
//    (chapter RIVIERA blue -> IBERIA orange), 3f radial white flash, thickness bounce e^(-0.24t)cos(0.95t)*12px, label swaps the same frame.
//  - SFX written in code (sfx_shot.wav) pinned to the same frames: whoosh into each crash zoom, hit on landings, click on the flip.
const BLUE = '#26337F', ORG = '#F04E23', INK = '#F5F3EE', FONT = 'Inter, "DejaVu Sans", sans-serif';
const BEAT = 0.5;
const BLOCKS = [0, 8, 16, 24, 32];
const NAMES = [['MÓNACO', 'Monte Carlo', ['#CE1126', '#F5F3EE']], ['ITALIA', 'El Coliseo', ['#009246', '#F5F3EE', '#CE2B37']], ['FRANCIA', 'La Torre Eiffel', ['#0055A4', '#F5F3EE', '#EF4135']], ['ESPAÑA', 'La Sagrada Familia', ['#AA151B', '#F1BF00', '#AA151B']], ['PORTUGAL', 'Puente 25 de Abril', ['#006600', '#FF0000']]] as [string, string, string[]][];
export const ZOOMS = [41 * BEAT, 57 * BEAT];        // 20.5 s (France), 28.5 s (Spain): push starts on the beat
const ZOOM_BLOCKS = [2, 3];
export const FLIP = 48 * BEAT;                      // 24.0 s: cut into Spain = chapter change
const FULL_SLAM = 4, RING_SLAMS = [0, 4];           // impact kit only twice; shake+flash only on the finale
const EASE_IN_QUAD = Easing.bezier(0.55, 0.085, 0.68, 0.53), SNAPPY = Easing.bezier(0.16, 1, 0.3, 1);
const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const FOV = 55, FOV_ZOOM = 17;

// screen-space shake in px (crash impact: 14px, tau 1.8f, 6f; finale slam: 18px e^(-0.85t), 5f, mostly vertical)
const shakePx = (frame: number) => {
  for (const z of ZOOMS) { const tt = frame - Math.round((z + 0.2) * 30); if (tt >= 0 && tt < 6) { const a = 14 * Math.exp(-tt / 1.8); return {x: a * (rnd(frame * 7 + 1) * 2 - 1), y: a * (tt === 0 ? 1 : rnd(frame * 13 + 2) * 2 - 1)}; } }
  const land = Math.round((BLOCKS[FULL_SLAM] + 1) * 30), tt = frame - land;
  if (tt >= 0 && tt < 5) { const a = 18 * Math.exp(-tt * 0.85); return {x: a * 0.4 * (rnd(frame * 7 + 1) * 2 - 1), y: a * (tt === 0 ? 1 : rnd(frame * 13 + 2) * 2 - 1)}; }
  return {x: 0, y: 0};
};

export const shotCam: CamFn = (t, pl) => {
  const bi = Math.min(4, Math.floor(t / 8)), rel = t - BLOCKS[bi], last = bi === 4, zb = ZOOM_BLOCKS.includes(bi);
  const bEnd = zb ? 6.5 : 6;
  let pos: THREE.Vector3, tgt: THREE.Vector3;
  if (rel < 3) {
    if (bi === 0) { pos = new THREE.Vector3(64, 9, 38); tgt = new THREE.Vector3(pl.x, pl.y + 0.5, pl.z); }
    else { pos = localPt(pl, (last ? -24 : -20) + rel, last ? 5.5 : 4.5, last ? 12 : 8); tgt = localPt(pl, 8, 3.2, 0); }
  } else if (rel < bEnd) { const k = rel - 3; pos = localPt(pl, last ? -14 : -10, 4, 30 - k * 0.8); tgt = localPt(pl, 10, 2, last ? -2 : -12); }
  else { const k = rel - bEnd; if (last) { pos = localPt(pl, -36 - k, 9, 7); tgt = localPt(pl, 34, 6, 0); } else { pos = localPt(pl, 24 - k, 3.2, 12); tgt = localPt(pl, -6, 1.5, -3); } }
  let fov = FOV;
  const planeC = new THREE.Vector3(pl.x, pl.y + 0.4, pl.z);
  for (const z of ZOOMS) {
    const bs = Math.floor(z / 8) * 8 + 3;                          // B shot start of that block
    if (t >= bs && t < z - 0.24) fov = FOV - 1.4 * seg(t, bs, z - 0.24);                       // ~2.5% creep while establishing
    else if (t >= z - 0.24 && t < z) fov = FOV - 1.4 + 2.2 * Math.sin(Math.PI / 2 * seg(t, z - 0.24, z));  // 7f pre-pull (~4%)
    else if (t >= z && t < z + 2.0) { const k = EASE_IN_QUAD(seg(t, z, z + 0.2)); fov = mix(FOV + 0.8, FOV_ZOOM, k); tgt = tgt.clone().lerp(planeC, k); }
  }
  // shake in screen px -> world offset at the target distance
  const s = shakePx(Math.round(t * 30));
  if (s.x || s.y) {
    const d = pos.distanceTo(tgt), wpp = (2 * d * Math.tan((fov * Math.PI) / 360)) / 1080;
    const fwd = tgt.clone().sub(pos).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(right, fwd);
    tgt = tgt.clone().addScaledVector(right, s.x * wpp).addScaledVector(up, s.y * wpp);
  }
  return {pos, tgt, fov};
};

const SHARDS = Array.from({length: 14}, (_, i) => ({ang: (i / 14) * Math.PI * 2 + (rnd(i + 3) - 0.5) * 0.5, dist: 280 + rnd(i + 11) * 300, size: 10 + rnd(i + 21) * 14, rot: rnd(i + 31) * 360}));

const Slam: React.FC<{frame: number; i: number}> = ({frame, i}) => {
  const b = BLOCKS[i], IMPACT = Math.round((b + 1) * 30), S0 = IMPACT - 6, H0 = IMPACT - 15, [name, sub, flag] = NAMES[i];
  const endF = Math.round((b + 4.6) * 30);
  if (frame < H0 || frame > endF) return null;
  const hover = seg(frame, H0, S0), drop = EASE_IN_QUAD(seg(frame, S0, IMPACT));
  const settle = frame < IMPACT ? 0 : spring({frame: frame - IMPACT, fps: 30, config: {damping: 14, stiffness: 260}});
  const scale = frame < IMPACT ? mix(mix(2.75, 2.6, hover), 0.965, drop) : mix(0.965, 1, settle);
  const rot = frame < IMPACT ? mix(5, 0, drop) : 0, blur = frame < IMPACT ? 10 * (1 - drop) : 0, op = frame < IMPACT ? mix(0.6, 1, drop) : 1;
  const out = seg(frame, endF - 12, endF), sub1 = SNAPPY(seg(frame, IMPACT + 9, IMPACT + 21));
  const ring = RING_SLAMS.includes(i) && frame >= IMPACT && frame < IMPACT + 16, rT = SNAPPY(seg(frame, IMPACT, IMPACT + 16)), rL = seg(frame, IMPACT, IMPACT + 16);
  const shards = i === FULL_SLAM && frame >= IMPACT && frame < IMPACT + 20, shT = Easing.out(Easing.cubic)(seg(frame, IMPACT, IMPACT + 20)), shL = seg(frame, IMPACT, IMPACT + 20);
  return (
    <div style={{position: 'absolute', left: 150, bottom: 170, opacity: 1 - out, translate: `${-out * 80}px 0px`}}>
      {ring && <div style={{position: 'absolute', left: 300 - mix(120, 1500, rT) / 2, top: 80 - mix(120, 1500, rT) / 2, width: mix(120, 1500, rT), height: mix(120, 1500, rT), borderRadius: '50%', border: `${mix(9, 1.5, rT)}px solid rgba(255,255,255,.95)`, boxShadow: `0 0 24px 6px rgba(255,190,110,.55), inset 0 0 24px 6px rgba(255,190,110,.4)`, opacity: rL < 0.6 ? mix(1, 0.65, rL / 0.6) : mix(0.65, 0, (rL - 0.6) / 0.4)}} />}
      {shards && SHARDS.map((s, k) => <div key={k} style={{position: 'absolute', left: 300 + Math.cos(s.ang) * s.dist * shT, top: 80 + Math.sin(s.ang) * s.dist * shT, width: s.size, height: s.size * 0.6, background: k % 2 ? '#FFD38A' : INK, clipPath: 'polygon(0 0,100% 30%,60% 100%)', rotate: `${s.rot + shT * 200}deg`, opacity: 1 - shL}} />)}
      <div style={{display: 'flex', height: 12, width: 150 * seg(frame, IMPACT, IMPACT + 9), marginBottom: 22, borderRadius: 6, overflow: 'hidden'}}>{flag.map((c, k) => <div key={k} style={{flex: 1, background: c}} />)}</div>
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 124, letterSpacing: 6, lineHeight: 1, color: INK, opacity: op, filter: blur ? `blur(${blur}px)` : undefined, scale: String(scale), rotate: `${rot}deg`, transformOrigin: '0% 60%', textShadow: '0 4px 30px rgba(40,10,40,.55)', whiteSpace: 'nowrap'}}>{name}</div>
      <div style={{fontFamily: FONT, fontWeight: 600, fontSize: 40, letterSpacing: 3, color: '#FFD7A3', marginTop: 14, opacity: sub1, translate: `0px ${(1 - sub1) * 20}px`}}>{sub}</div>
    </div>
  );
};

const BAND = 60;
const Frame: React.FC<{frame: number}> = ({frame}) => {
  const flipF = Math.round(FLIP * 30), since = frame - flipF, iberia = since >= 0;
  const color = iberia ? ORG : BLUE;
  let th = BAND * SNAPPY(seg(frame, 0, 19));
  if (since >= 0) th = BAND + 12 * Math.exp(-0.24 * since) * Math.cos(0.95 * since);
  const label = {position: 'absolute' as const, fontFamily: FONT, fontWeight: 800, fontSize: 30, letterSpacing: 5, color: INK, lineHeight: `${th}px`, opacity: seg(frame, 12, 22)};
  const flash = since >= 0 && since < 3 ? 0.6 - since * 0.2 : 0;
  return (
    <>
      {[{left: 0, top: 0, width: 1920, height: th}, {left: 0, bottom: 0, width: 1920, height: th}, {left: 0, top: 0, width: th, height: 1080}, {right: 0, top: 0, width: th, height: 1080}].map((st, i) => <div key={i} style={{position: 'absolute', background: `linear-gradient(180deg, rgba(255,255,255,.10), rgba(0,0,0,.12)), ${color}`, ...st}} />)}
      {/* 22px rounded inner corners */}
      {[[0, 0], [1, 0], [0, 1], [1, 1]].map(([rx, ry], i) => <div key={'c' + i} style={{position: 'absolute', width: 22, height: 22, left: rx ? undefined : th, right: rx ? th : undefined, top: ry ? undefined : th, bottom: ry ? th : undefined, background: `radial-gradient(circle at ${rx ? '0% ' : '100% '}${ry ? '0%' : '100%'}, transparent 21px, ${color} 22px)`}} />)}
      <div style={{...label, left: 84, top: 0}}>{iberia ? 'CAPÍTULO 2 · IBERIA' : 'CAPÍTULO 1 · RIVIERA'}</div>
      <div style={{...label, right: 84, top: 0}}>ERAGAMES</div>
      {flash > 0 && <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(255,255,255,${flash * 0.35}) 40%, rgba(255,255,255,${flash}) 100%)`}} />}
    </>
  );
};

const Overlay: React.FC = () => {
  const frame = useCurrentFrame();
  const zoomLand = ZOOMS.map((z) => frame - Math.round((z + 0.2) * 30)).find((d) => d >= 0 && d < 2);
  const finale = frame - Math.round((BLOCKS[FULL_SLAM] + 1) * 30), fl = finale >= 0 && finale < 3 ? [0.22, 0.12, 0.04][finale] : 0;
  const fadeIn = 1 - seg(frame, 0, 10), fadeOut = seg(frame, 1168, 1200);
  return (
    <>
      <Frame frame={frame} />
      {BLOCKS.map((_, i) => <Slam key={i} frame={frame} i={i} />)}
      {zoomLand !== undefined ? <AbsoluteFill style={{background: `rgba(255,236,210,${zoomLand === 0 ? 0.45 : 0.18})`}} /> : null}
      {fl > 0 ? <AbsoluteFill style={{background: `rgba(255,255,255,${fl})`}} /> : null}
      <AbsoluteFill style={{background: '#14081E', opacity: Math.max(fadeOut, fadeIn)}} />
    </>
  );
};

export const FlightShot: React.FC = () => (
  <>
    <Flight camFn={shotCam} overlay={() => <><Overlay /><Credits skill="Vincentwei1021/video-shotcraft" accent={ORG} lines={[
      'Rejilla de 120 BPM medida con librosa (music-beat-sync): cada corte cae en un beat',
      'crash-zoom-punch ×2 (Francia, España): impacto con sacudida de 14 px',
      'slam-entrance-moves (score-slam) en los 5 títulos; anillo solo 2 veces',
      'brand-frame-snap: marco de 60 px, un cambio de color al pasar a Iberia',
      'Reglas de la skill: ≤2 zooms, ≤2 slams, ≤3 impactos de pantalla',
    ]} /></>} audio="music_shot.wav" titles={false} fadeOverlay={false} />
    <Audio src={staticFile('sfx_shot.wav')} />
  </>
);
