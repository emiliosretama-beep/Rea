import React from 'react';
import {AbsoluteFill, Easing, Interactive, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';

// End card required by the comparison: which skill was really used and what it did.
// Own component with its own useCurrentFrame (remotion-markup rule: keep frame subscriptions small).
export const Credits: React.FC<{skill: string; lines: string[]; from?: number; accent?: string}> = ({skill, lines, from = 37, accent = '#F04E23'}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  if (frame < from * fps) return null;
  return (
    <AbsoluteFill style={{justifyContent: 'center', paddingLeft: 150, fontFamily: 'Inter, "DejaVu Sans", sans-serif', color: '#F5F3EE'}}>
      <AbsoluteFill style={{background: '#14081E', opacity: interpolate(frame, [from * fps, from * fps + 0.6 * fps], [0, 0.82], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
      <Interactive.Div name="Credits" style={{position: 'relative', opacity: interpolate(frame, [from * fps + 0.2 * fps, from * fps + 0.9 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)}), translate: interpolate(frame, [from * fps + 0.2 * fps, from * fps + 0.9 * fps], ['0px 30px', '0px 0px'], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.bezier(0.16, 1, 0.3, 1)})}}>
        <div style={{fontSize: 34, letterSpacing: 6, fontWeight: 600, color: accent}}>SKILL USADA</div>
        <div style={{fontSize: 96, fontWeight: 900, lineHeight: 1.05, marginTop: 8}}>{skill}</div>
        <div style={{marginTop: 34, fontSize: 36, lineHeight: 1.45, fontWeight: 500, color: '#FFE2C2'}}>{lines.map((l) => <div key={l}>· {l}</div>)}</div>
      </Interactive.Div>
    </AbsoluteFill>
  );
};
