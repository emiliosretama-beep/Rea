// Guía para el examen: lógica pura (sin DOM ni base de datos), para poder probarla en Node.
// La guía junta los apuntes que YA existen de un rango de clases; la IA es opcional
// (un solo "panorama" corto), así que casi no gasta Groq.
import { toISO } from './dates.js';
import { addDays, hash } from './study.js';

export const GUIDE_CHARS = 9000; // ~2 800 tokens de apuntes: cabe con margen en 8 000 por minuto
export const MAX_CLAVES = 8;
export const MAX_PREGUNTAS = 8;
export const MAX_REPASAR = 6;

/** Día local (YYYY-MM-DD) en que empezó la clase. */
export const classDay = (cls) => toISO(new Date(cls.startedAt));

const isExam = (i) => i && i.kind === 'examen';
const counts = (i) => i.status === 'confirmed' || i.status === 'done';

/** El examen anterior de la misma materia (con fecha, confirmado o hecho). */
export function previousExam(exam, items) {
  if (!exam || !exam.due) return null;
  return items
    .filter((i) => i.id !== exam.id && isExam(i) && counts(i) && i.subjectId === exam.subjectId && i.due && i.due < exam.due)
    .sort((a, b) => (a.due < b.due ? 1 : a.due > b.due ? -1 : 0))[0] || null;
}

/** Rango por defecto para un examen: desde el día después del examen anterior hasta el día del examen. */
export function examRange(exam, items, today) {
  const prev = previousExam(exam, items);
  return { from: prev ? addDays(prev.due, 1) : null, to: exam.due || today, prev };
}

/**
 * Rango vigente de una guía. Si viene de un examen que sigue existiendo, se calcula con
 * su fecha de hoy (si cambiaron la fecha del examen, la guía se ajusta sola).
 */
export function guideRange(guide, items = [], today) {
  const exam = guide.examId ? items.find((i) => i.id === guide.examId) || null : null;
  if (exam && exam.due) {
    const r = examRange(exam, items, today);
    return { from: r.from, to: r.to, exam, prev: r.prev };
  }
  return { from: guide.from || null, to: guide.to || today, exam, prev: null };
}

/** Clases de la materia dentro del rango (inclusive), de la más vieja a la más nueva. */
export function guideClasses(classes, { subjectId, from, to }) {
  return classes
    .filter((c) => c.status !== 'recording' && c.subjectId === subjectId)
    .filter((c) => {
      const d = classDay(c);
      return (!from || d >= from) && (!to || d <= to);
    })
    .sort((a, b) => a.startedAt - b.startedAt);
}

/** Secciones de la guía (una por clase) y lo que falta. */
export function buildGuide({ classes, notes, items = [] }) {
  const byClass = new Map(notes.filter((n) => n && n.result).map((n) => [n.classId, n]));
  const sections = classes.map((cls) => ({ cls, result: (byClass.get(cls.id) || {}).result || null }));
  const ids = new Set(classes.map((c) => c.id));
  const pending = items
    .filter((i) => ids.has(i.classId) && (i.status === 'confirmed' || i.status === 'done'))
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  const withNotes = sections.filter((s) => s.result);
  return {
    sections,
    pending,
    missing: sections.filter((s) => !s.result).map((s) => s.cls),
    recalco: withNotes.reduce((n, s) => n + (s.result.recalco || []).length, 0),
    // Cambia cuando se agregan clases o se rehacen apuntes: el panorama queda viejo.
    sourceKey: hash(withNotes.map((s) => `${s.cls.id}:${(byClass.get(s.cls.id) || {}).createdAt || 0}`).join('|')),
  };
}

const clip = (s, n) => {
  const t = String(s || '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};

/** Apuntes compactos para el prompt; se recorta por niveles hasta caber en max caracteres. */
export function guideSource(sections, max = GUIDE_CHARS) {
  const withNotes = sections.filter((s) => s.result);
  const render = (level) => withNotes.map((s, i) => {
    const r = s.result;
    const lines = [`### Clase ${i + 1}: ${s.cls.title} (${classDay(s.cls)})`];
    if (r.resumen) lines.push(`Resumen: ${level >= 2 ? clip(r.resumen, 300) : clip(r.resumen, 1200)}`);
    const temas = r.temas || [];
    if (temas.length) {
      lines.push('Temas:');
      for (const t of temas) {
        const puntos = level >= 2 ? [] : (t.puntos || []).slice(0, level >= 1 ? 3 : 8).map((p) => clip(p, level >= 1 ? 100 : 200));
        lines.push(`- ${clip(t.titulo, 120)}${puntos.length ? `: ${puntos.join('; ')}` : ''}`);
      }
    }
    const rec = r.recalco || [];
    if (rec.length) {
      lines.push('Lo que recalcó el profe:');
      for (const x of rec.slice(0, level >= 2 ? 4 : 10)) lines.push(`- ${clip(x.idea, 200)}`);
    }
    return lines.join('\n');
  }).join('\n\n');
  for (const level of [0, 1, 2]) {
    const text = render(level);
    if (text.length <= max) return { text, level, cut: false };
  }
  return { text: render(2).slice(0, max), level: 2, cut: true };
}

/** Prompt del panorama: una sola llamada, solo con los apuntes. */
export function guidePrompt({ subject, examTitle, source }) {
  return [
    `Eres el asistente de estudio de un estudiante. Prepara un panorama para repasar${examTitle ? ` para «${examTitle}»` : ''} de ${subject || 'su materia'}, usando SOLO estos apuntes de sus propias clases.`,
    '',
    'Apuntes (de la clase más vieja a la más nueva):',
    source,
    '',
    'Reglas:',
    '- Responde en español, claro y directo. No agregues datos, fechas ni nombres que no estén en los apuntes.',
    '- "panorama": de 3 a 5 oraciones con el hilo de todo lo visto.',
    `- "claves": de 3 a ${MAX_CLAVES} temas, cada uno con 2 a 5 puntos cortos para memorizar.`,
    `- "preguntas": de 4 a ${MAX_PREGUNTAS} preguntas que probablemente vengan en el examen, según lo visto y lo que recalcó el profe.`,
    `- "repasar": lo que el profe recalcó o dijo que entra (máximo ${MAX_REPASAR}). Si no hay nada así, deja la lista vacía.`,
  ].join('\n');
}

const S = { type: 'string' };
const LIST = { type: 'array', items: S };
export const GUIDE_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['panorama', 'claves', 'preguntas', 'repasar'],
  properties: {
    panorama: S,
    claves: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['tema', 'puntos'], properties: { tema: S, puntos: LIST } } },
    preguntas: LIST,
    repasar: LIST,
  },
};

const texts = (list, max, n = 300) => (Array.isArray(list) ? list : []).map((x) => clip(x, n)).filter(Boolean).slice(0, max);

/** Limpia lo que devuelve el modelo (listas vacías, de más o con basura). */
export function cleanOverview(raw) {
  const r = raw || {};
  const claves = (Array.isArray(r.claves) ? r.claves : [])
    .map((c) => ({ tema: clip(c && c.tema, 140), puntos: texts(c && c.puntos, 6, 240) }))
    .filter((c) => c.tema)
    .slice(0, MAX_CLAVES);
  const out = { panorama: clip(r.panorama, 1500), claves, preguntas: texts(r.preguntas, MAX_PREGUNTAS), repasar: texts(r.repasar, MAX_REPASAR) };
  if (!out.panorama && !claves.length && !out.preguntas.length) throw Object.assign(new Error('La respuesta llegó vacía. Intenta de nuevo.'), { kind: 'empty' });
  return out;
}

const fmtDay = (iso) => {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d, 12));
};

/** "del 3 dic al 10 dic", "hasta el 10 dic"… */
export function rangeText({ from, to }) {
  if (from && to) return from === to ? `el ${fmtDay(from)}` : `del ${fmtDay(from)} al ${fmtDay(to)}`;
  if (to) return `hasta el ${fmtDay(to)}`;
  if (from) return `desde el ${fmtDay(from)}`;
  return 'todas las clases';
}

/** Documento para .md (mismos bloques que exporter.js: h1, h2, h3, meta, p, ul, note). */
export function guideDoc({ title, subject, range, guide, overview }) {
  const doc = [{ t: 'h1', text: title }, { t: 'meta', text: [subject, rangeText(range), `${guide.sections.length} clase${guide.sections.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ') }];
  if (overview) {
    doc.push({ t: 'h2', text: 'Panorama' }, { t: 'p', text: overview.panorama });
    if (overview.repasar.length) doc.push({ t: 'h3', text: 'Lo que más hay que repasar' }, { t: 'ul', items: overview.repasar.map((text) => ({ text })) });
    if (overview.claves.length) doc.push({ t: 'h3', text: 'Ideas clave' }, { t: 'ul', items: overview.claves.map((c) => ({ text: c.tema, sub: c.puntos })) });
    if (overview.preguntas.length) doc.push({ t: 'h3', text: 'Preguntas que pueden venir' }, { t: 'ul', items: overview.preguntas.map((text) => ({ text })) });
    doc.push({ t: 'note', text: 'Panorama hecho con IA a partir de tus apuntes: revísalo.' });
  }
  for (const s of guide.sections) {
    doc.push({ t: 'h2', text: `${s.cls.title} (${fmtDay(classDay(s.cls))})` });
    if (!s.result) {
      doc.push({ t: 'note', text: 'Esta clase todavía no tiene apuntes.' });
      continue;
    }
    if (s.result.resumen) doc.push({ t: 'p', text: s.result.resumen });
    if ((s.result.temas || []).length) doc.push({ t: 'ul', items: s.result.temas.map((t) => ({ text: t.titulo, sub: t.puntos || [] })) });
    if ((s.result.recalco || []).length) doc.push({ t: 'h3', text: 'Lo que recalcó' }, { t: 'ul', items: s.result.recalco.map((x) => ({ text: x.idea })) });
  }
  if (guide.pending.length) {
    doc.push({ t: 'h2', text: 'Entregas y exámenes' }, { t: 'ul', items: guide.pending.map((i) => ({ text: `${i.title}${i.due ? ` (${fmtDay(i.due)})` : ''}` })) });
  }
  return doc;
}
