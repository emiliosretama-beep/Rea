// Línea de tiempo en compases. Fuente única: BPM medido con librosa (analysis/house-vibez.json).
export const FPS = 30;
export const DURATION = 1200;
export const SOURCE_BEAT0 = 7.937831658733913; // t0 del análisis (s en el mp3)
export const BEAT_INT = 0.4917963230091378; // 122.0017 BPM
export const AUDIO_START_FRAME = 238; // el mp3 se arranca en el cuadro 238 (7.933 s) => beat 0 ~ video t=0.0045 s
export const OUTPUT_OFFSET = SOURCE_BEAT0 - AUDIO_START_FRAME / FPS; // 0.0045 s
export const beatT = (n: number) => OUTPUT_OFFSET + n * BEAT_INT;
export const beatF = (n: number) => Math.round(beatT(n) * FPS);

export const COUNTRIES = [
  { key: 'monaco', name: 'Mónaco', rest: 'y la Riviera dorada', sub: 'Principado · Costa Azul', beat: 4 },
  { key: 'italia', name: 'Italia', rest: 'entre cipreses y ruinas', sub: 'Roma · Pisa · Toscana', beat: 16 },
  { key: 'francia', name: 'Francia', rest: 'de torres y lavanda', sub: 'París · Provenza', beat: 32 },
  { key: 'espana', name: 'España', rest: 'de molinos y torres', sub: 'Barcelona · La Mancha', beat: 48 },
  { key: 'portugal', name: 'Portugal', rest: 'al borde del Atlántico', sub: 'Lisboa · Belém', beat: 64 },
] as const;
// Frontera visual de cada país (para HUD y mundo): los títulos de Italia..Portugal caen justo en ella.
export const ZONE_BEATS = [0, 16, 32, 48, 64, 82];
export const TITLE_FRAMES = 84;

export const SPEED = 110; // unidades/s a lo largo de -Z
export const planeZ = (f: number) => -SPEED * (f / FPS);
export const ZONE_LEN = SPEED * BEAT_INT * 16; // ~865.6
export const zoneAt = (f: number) => {
  const t = f / FPS;
  let b = (t - OUTPUT_OFFSET) / BEAT_INT;
  for (let i = ZONE_BEATS.length - 2; i >= 0; i--) if (b >= ZONE_BEATS[i]) return i;
  return 0;
};

export const DIVE = { start: 14, end: 39, land: beatF(4) }; // card drone-dive: pre 14f, picado 25f, colchón 20f -> aterriza en beat 4
export const OUTRO_START = 1030; // grain-dissolve (60f) 1030-1090
export const CREDITS_START = 1096; // tarjeta de creditos 3.5 s
