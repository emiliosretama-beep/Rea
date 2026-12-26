// Texto que sigue al audio: lógica pura (sin DOM), para poder probarla en Node.

/**
 * Índice del párrafo que suena en el segundo t de la clase: el último que ya empezó
 * (con 0.25 s de margen, porque los tiempos del texto vienen redondeados). -1 antes del primero.
 */
export function paragraphAt(paragraphs, t) {
  if (!paragraphs.length || !(t >= 0)) return -1;
  let lo = 0;
  let hi = paragraphs.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (paragraphs[mid].start <= t + 0.25) {
      found = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return found;
}

/** Segundo de la clase que suena: inicio de la parte + posición en su audio. */
export const classTime = (seg, audioTime) => (seg.startOffsetMs || 0) / 1000 + (audioTime || 0);

/**
 * ¿Mover la pantalla al nuevo párrafo? Solo si la persona va siguiendo la lectura:
 * el párrafo anterior seguía (al menos en parte) a la vista. Si se fue a otra parte, no se le jala.
 */
export function shouldFollow(prevRect, viewportH) {
  if (!prevRect) return true;
  return prevRect.bottom > 0 && prevRect.top < viewportH;
}
