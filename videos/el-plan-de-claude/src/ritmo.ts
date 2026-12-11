// Tiempos del reel. Los mismos numeros estan en scripts/generar_beat.py.
export const FPS = 30;
export const DURACION = 30 * FPS; // 900 cuadros
export const BPM = 77;
export const BEAT = 60 / BPM; // 0.779 s
export const BAR = 4 * BEAT; // 3.117 s
export const CORO = 14.0; // el coro cae aqui (golpe del beat)
export const T0 = CORO - 4 * BAR; // compas 0 (~1.53 s)
export const FIN_CORO = CORO + 4 * BAR; // ~26.47 s

export const s = (seg: number) => Math.round(seg * FPS);

// Escenas (en segundos)
export const ESC = {
  consola: [0, 3],
  chat: [3, 6],
  bug: [6, 9.4],
  codigo: [9.4, CORO],
  coro: [CORO, FIN_CORO],
  cierre: [FIN_CORO, 30],
} as const;

// Letra palabra por palabra. Lo que va entre parentesis es la segunda voz (ad-lib).
export type Linea = { desde: number; hasta: number; texto: string };
export const LETRA: Linea[] = [
  { desde: 0.25, hasta: 2.85, texto: "Son las tres de la mañana y el juego no corre…" },
  { desde: 3.15, hasta: 5.75, texto: "Abro el chat: “Claude, ¿qué onda?”" },
  { desde: 6.1, hasta: 8.75, texto: "El carro atraviesa la pared, el FPS no empieza" },
  { desde: 8.95, hasta: 11.25, texto: "me dijo “mide primero”, no adivines la sorpresa" },
  { desde: 11.45, hasta: 13.7, texto: "encontró el bug en la línea que nadie revisa" },
  { desde: CORO, hasta: CORO + BAR - 0.08, texto: "Yo solo quiero que compile (que compile)" },
  { desde: CORO + BAR, hasta: CORO + 2 * BAR - 0.08, texto: "que el carro no atraviese la pared (no, no)" },
  { desde: CORO + 2 * BAR, hasta: CORO + 3 * BAR - 0.08, texto: "le pego el error y me lo explica (me lo explica)" },
  { desde: CORO + 3 * BAR, hasta: FIN_CORO - 0.1, texto: "ese es el plan, ese es el plan de Claude" },
  { desde: 26.7, hasta: 29.3, texto: "ERAGames… juégalo gratis… ese es el plan" },
];

export type Palabra = { texto: string; desde: number; hasta: number; ad: boolean };

/** Reparte el tiempo de cada linea entre sus palabras segun su largo (mas letras, mas tiempo). */
export const palabrasDe = (l: Linea): Palabra[] => {
  const crudas = l.texto.split(/\s+/).filter(Boolean);
  let enAd = false;
  const items = crudas.map((t) => {
    if (t.startsWith("(")) enAd = true;
    const ad = enAd;
    if (t.endsWith(")")) enAd = false;
    const letras = t.replace(/[^\p{L}\p{N}]/gu, "").length;
    return { texto: t, ad, peso: 1.2 + letras + (/[,.…:]$/.test(t) ? 2.5 : 0) };
  });
  const total = items.reduce((a, b) => a + b.peso, 0);
  let t = l.desde;
  return items.map((it) => {
    const d = ((l.hasta - l.desde) * it.peso) / total;
    const p = { texto: it.texto, desde: t, hasta: t + d, ad: it.ad };
    t += d;
    return p;
  });
};
