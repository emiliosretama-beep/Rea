// Modo estudio (solo lógica, sin base de datos: se prueba en Node).
//
// - Tarjetas: las "preguntas de repaso" de los apuntes, con cajas de Leitner.
//   Me la sabía → sube una caja y vuelve más tarde (2, 4, 8, 16 días).
//   No me la sabía → caja 1 y vuelve mañana (y otra vez al final de la sesión).
// - Quiz: las preguntas de opción múltiple de los apuntes, en orden y con
//   opciones barajadas cada vez.
// Las preguntas salen de los apuntes; aquí solo se calcula el avance. Si los
// apuntes se rehacen, una pregunta igual conserva su avance (la llave es el texto).

import { normalize, fromISO, toISO } from './dates.js';

/** Días hasta el próximo repaso según la caja (1 a 5). */
export const INTERVAL = [0, 1, 2, 4, 8, 16];
export const MAX_BOX = 5;
export const SESSION_MAX = 30;
export const QUIZ_MAX = 10;

/** Huella corta y estable de un texto (FNV-1a sobre el texto normalizado). */
export function hash(text) {
  let x = 0x811c9dc5;
  for (const ch of normalize(text)) {
    x ^= ch.codePointAt(0);
    x = Math.imul(x, 0x01000193) >>> 0;
  }
  return x.toString(36);
}

export const cardId = (classId, pregunta) => `card:${classId}:${hash(pregunta)}`;
export const quizQId = (classId, pregunta) => `quizq:${classId}:${hash(pregunta)}`;
/** Récord del quiz de una clase, una materia o de todo. */
export const quizRunId = ({ classId, subjectId, guideId } = {}) => `quiz:${guideId ? `guia:${guideId}` : classId ? `clase:${classId}` : subjectId ? `materia:${subjectId}` : 'todo'}`;

export function addDays(iso, n) {
  const d = fromISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/**
 * Califica una tarjeta y devuelve el registro nuevo (no cambia el que recibe).
 * Una tarjeta nueva cuenta como caja 1.
 */
export function grade(rec, knew, today, now = Date.now()) {
  const from = rec.box || 1;
  const box = knew ? Math.min(from + 1, MAX_BOX) : 1;
  return {
    ...rec,
    box,
    due: addDays(today, INTERVAL[box]),
    right: (rec.right || 0) + (knew ? 1 : 0),
    wrong: (rec.wrong || 0) + (knew ? 0 : 1),
    lastAt: now,
  };
}

/** Clases en orden de fecha, solo las que tienen apuntes terminados. */
function withNotes(classes, notes) {
  const by = new Map(notes.filter((n) => n && n.result).map((n) => [n.classId, n.result]));
  return classes.filter((c) => by.has(c.id)).sort((a, b) => a.startedAt - b.startedAt).map((c) => ({ cls: c, result: by.get(c.id) }));
}

/** Todas las tarjetas de esas clases, con su avance (progress: Map id → registro). */
export function buildDeck({ classes, notes, progress = new Map() }) {
  const out = [];
  for (const { cls, result } of withNotes(classes, notes)) {
    const seen = new Set();
    for (const q of result.preguntas || []) {
      if (!q || !q.pregunta || !q.respuesta) continue;
      const id = cardId(cls.id, q.pregunta);
      if (seen.has(id)) continue;
      seen.add(id);
      const p = progress.get(id);
      out.push({
        id, classId: cls.id, subjectId: cls.subjectId, classTitle: cls.title, q: q.pregunta, a: q.respuesta,
        box: p && p.box ? p.box : 0, due: p && p.due ? p.due : null, hidden: !!(p && p.hidden),
      });
    }
  }
  return out;
}

export const isNew = (c) => !c.due;
export const isDue = (c, today) => !c.hidden && (!c.due || c.due <= today);

/** Lo que toca hoy: primero las que ya tocaban (la más atrasada arriba), luego las nuevas. */
export function sessionQueue(deck, today, max = SESSION_MAX) {
  const due = deck.filter((c) => isDue(c, today));
  const old = due.filter((c) => !isNew(c)).sort((a, b) => a.due.localeCompare(b.due) || a.box - b.box);
  return [...old, ...due.filter(isNew)].slice(0, max);
}

/** El próximo día con tarjetas (después de hoy), o null. */
export function nextDue(deck, today) {
  let best = null;
  for (const c of deck) if (!c.hidden && c.due && c.due > today && (!best || c.due < best)) best = c.due;
  return best;
}

export function deckStats(deck, today) {
  const visible = deck.filter((c) => !c.hidden);
  return {
    total: visible.length,
    due: visible.filter((c) => isDue(c, today)).length,
    fresh: visible.filter(isNew).length,
    learned: visible.filter((c) => c.box >= 4).length,
    hidden: deck.length - visible.length,
    next: nextDue(deck, today),
  };
}

/** Preguntas de quiz de esas clases (hidden: Set de ids quitados). */
export function quizPool({ classes, notes, hidden = new Set() }) {
  const out = [];
  for (const { cls, result } of withNotes(classes, notes)) {
    const seen = new Set();
    for (const q of result.quiz || []) {
      if (!q || !q.pregunta || !Array.isArray(q.opciones) || q.opciones.length < 2 || !Number.isInteger(q.correcta) || !q.opciones[q.correcta]) continue;
      const id = quizQId(cls.id, q.pregunta);
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({ id, classId: cls.id, classTitle: cls.title, pregunta: q.pregunta, opciones: q.opciones, correcta: q.correcta, explicacion: q.explicacion || '', hidden: hidden.has(id) });
    }
  }
  return out;
}

/** Copia barajada (Fisher-Yates). rnd: función 0..1 (para pruebas). */
export function shuffle(list, rnd = Math.random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Un intento de quiz: preguntas al azar (hasta max) y opciones barajadas. */
export function prepareQuiz(pool, { max = QUIZ_MAX, rnd = Math.random } = {}) {
  return shuffle(pool.filter((q) => !q.hidden), rnd).slice(0, max).map((q) => {
    const order = shuffle(q.opciones.map((_, i) => i), rnd);
    return { ...q, opciones: order.map((i) => q.opciones[i]), correcta: order.indexOf(q.correcta) };
  });
}

/** Mensaje según el puntaje. */
export function verdict(score, total) {
  const r = total ? score / total : 0;
  if (r >= 0.9) return '¡Excelente!';
  if (r >= 0.7) return 'Muy bien.';
  if (r >= 0.5) return 'Vas bien: repasa las que fallaste.';
  return 'Toca repasar: vuelve a ver los apuntes de estas preguntas.';
}
