import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { COUNTRIES, OUTRO_START, ZONE_BEATS, beatF, zoneAt } from './timeline';

const SANS = '"Inter Display", Inter, Arial, sans-serif';
const FLAGS: Record<string, string> = {
  monaco: 'linear-gradient(180deg,#ce1126 50%,#ffffff 50%)',
  italia: 'linear-gradient(90deg,#009246 33.3%,#ffffff 33.3% 66.6%,#ce2b37 66.6%)',
  francia: 'linear-gradient(90deg,#0055a4 33.3%,#ffffff 33.3% 66.6%,#ef4135 66.6%)',
  espana: 'linear-gradient(180deg,#aa151b 25%,#f1bf00 25% 75%,#aa151b 75%)',
  portugal: 'linear-gradient(90deg,#006600 40%,#ff0000 40%)',
};
// Ruta inferior: 5 paradas, la actual se enciende; el avioncito avanza por zonas (movimiento continuo)
export const Hud: React.FC = () => {
  const f = useCurrentFrame();
  const vis = interpolate(f, [beatF(5), beatF(6)], [0, 1], { extrapolateRight: 'clamp', extrapolateLeft: 'clamp' }) * interpolate(f, [OUTRO_START - 12, OUTRO_START], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  if (vis <= 0) return null;
  const z = zoneAt(f);
  const b = ((f / 30) - 0.0045) / 0.4917963;
  const prog = Math.max(0, Math.min(1, b / ZONE_BEATS[4]));
  const W = 1160;
  return (
    <AbsoluteFill style={{ opacity: vis, fontFamily: SANS, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: 80, top: 64, display: 'flex', alignItems: 'center', gap: 22, padding: '14px 28px 14px 18px', borderRadius: 18, background: 'rgba(46,16,56,0.55)', border: '2px solid rgba(255,220,180,0.35)' }}>
        <div style={{ width: 70, height: 48, borderRadius: 8, background: FLAGS[COUNTRIES[z].key], border: '2px solid rgba(255,255,255,0.7)' }} />
        <div style={{ color: '#fff7ea', fontSize: 44, fontWeight: 700, letterSpacing: '0.02em' }}>{COUNTRIES[z].name.toUpperCase()}</div>
      </div>
      <div style={{ position: 'absolute', left: (1920 - W) / 2, bottom: 54, width: W }}>
        <div style={{ position: 'relative', height: 8, borderRadius: 4, background: 'rgba(255,240,220,0.3)' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${prog * 100}%`, borderRadius: 4, background: '#ffc857' }} />
          <div style={{ position: 'absolute', left: `${prog * 100}%`, top: -9, width: 26, height: 26, marginLeft: -13, borderRadius: 13, background: '#fff7ea', boxShadow: '0 0 18px #ffc857' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 16 }}>
          {COUNTRIES.map((c, i) => (
            <div key={c.key} style={{ fontSize: 32, fontWeight: i === z ? 700 : 500, color: i === z ? '#ffc857' : 'rgba(255,247,234,0.8)', textShadow: '0 2px 12px rgba(46,16,56,0.9)', letterSpacing: '0.03em' }}>{c.name.toUpperCase()}</div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
