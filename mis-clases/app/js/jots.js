// Notas escritas durante la clase ("Nota" mientras grabas): lógica pura.
// Una nota es { id, atMs, text, createdAt } y vive en la clase (cls.jots), así que
// viaja sola en el respaldo.

export const JOT_MAX = 500;

/** Limpia el texto de una nota: sin espacios de más y con tope de largo. '' si queda vacía. */
export function cleanJot(text) {
  return String(text || '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, JOT_MAX);
}

/** Notas de la clase de la más vieja a la más nueva (por minuto). */
export const sortJots = (jots) => (Array.isArray(jots) ? jots.slice().sort((a, b) => a.atMs - b.atMs || a.createdAt - b.createdAt) : []);

/**
 * Reparte las notas en los párrafos del texto: cada una va al último párrafo que ya
 * había empezado cuando se escribió (la idea suele ir con lo que se acaba de decir).
 * Devuelve Map(índice de párrafo → [notas]).
 */
export function jotsByParagraph(paragraphs, jots) {
  const out = new Map();
  if (!paragraphs.length) return out;
  for (const j of sortJots(jots)) {
    const t = j.atMs / 1000;
    let idx = 0;
    for (let i = 0; i < paragraphs.length; i++) if (paragraphs[i].start <= t) idx = i;
    if (!out.has(idx)) out.set(idx, []);
    out.get(idx).push(j);
  }
  return out;
}
