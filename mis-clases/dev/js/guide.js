// Guía para el examen: guardar guías (store guides), cargarlas con sus clases y
// hacer el panorama con IA (una sola llamada a Groq, opcional).
import * as db from './db.js';
import { chatJSON, DEFAULT_NOTES_MODEL } from './notes.js';
import { todayISO } from './items.js';
import {
  guideRange, examRange, guideClasses, buildGuide, guideSource, guidePrompt, GUIDE_SCHEMA, cleanOverview,
} from './guideCore.js';

export const guidesEvents = new EventTarget();
const changed = (id) => guidesEvents.dispatchEvent(new CustomEvent('change', { detail: { id } }));

async function save(rec) {
  await db.put('guides', rec);
  changed(rec.id);
  return rec;
}

/** Guías guardadas, la más nueva primero. */
export async function listGuides() {
  return (await db.getAll('guides')).sort((a, b) => b.createdAt - a.createdAt);
}

export function createGuide({ subjectId, from = null, to = null, examId = null }) {
  return save({ id: db.uid(), subjectId, from, to, examId, createdAt: Date.now(), overview: null });
}

export async function deleteGuide(id) {
  await db.del('guides', id);
  changed(id);
}

/** Materia de un pendiente: la suya o la de su clase. */
async function subjectOf(item) {
  if (item.subjectId) return item.subjectId;
  const cls = item.classId ? await db.get('classes', item.classId) : null;
  return cls ? cls.subjectId : null;
}

/** La guía de un examen: la que ya existe o una nueva. null si el examen no tiene materia. */
export async function guideForExam(examId) {
  const found = (await db.getAll('guides', 'examId', examId))[0];
  if (found) return found;
  const items = await db.getAll('items');
  const exam = items.find((i) => i.id === examId);
  if (!exam) return null;
  const subjectId = await subjectOf(exam);
  if (!subjectId) return null;
  const r = examRange({ ...exam, subjectId }, items, todayISO());
  return createGuide({ subjectId, from: r.from, to: r.to, examId });
}

export const guideTitle = (range, subject) => (range.exam ? range.exam.title : `Repaso de ${subject ? subject.name : 'la materia'}`);

/** Todo lo que pinta la página de la guía. */
export async function loadGuide(id) {
  const guide = await db.get('guides', id);
  if (!guide) return null;
  const [items, classes, subjects, notes, study] = await Promise.all([
    db.getAll('items'), db.getAll('classes'), db.getAll('subjects'), db.getAll('notes'), db.getAll('study'),
  ]);
  // Un examen sin materia propia toma la de la guía.
  const fixed = items.map((i) => (i.id === guide.examId && !i.subjectId ? { ...i, subjectId: guide.subjectId } : i));
  const range = guideRange(guide, fixed, todayISO());
  const subject = subjects.find((s) => s.id === guide.subjectId) || null;
  const cls = guideClasses(classes, { subjectId: guide.subjectId, from: range.from, to: range.to });
  const ids = new Set(cls.map((c) => c.id));
  const own = notes.filter((n) => ids.has(n.classId) && n.result);
  return {
    guide, subject, range, classes: cls, notes: own,
    progress: new Map(study.map((r) => [r.id, r])),
    content: buildGuide({ classes: cls, notes: own, items }),
    title: guideTitle(range, subject),
  };
}

/** Un panorama "haciéndose" de hace más de 3 min se cortó (app cerrada): cuenta como error. */
export function overviewState(ov, now = Date.now()) {
  if (!ov) return 'none';
  if (ov.status === 'working' && now - (ov.startedAt || 0) > 3 * 60_000) return 'error';
  return ov.status;
}

/** Hace (o rehace) el panorama. Nunca lanza: un error queda guardado y el panorama anterior se conserva. */
export async function makeOverview(id) {
  const data = await loadGuide(id);
  if (!data || !data.notes.length) return null;
  const prev = data.guide.overview || {};
  const rec = await save({ ...data.guide, overview: { ...prev, status: 'working', startedAt: Date.now(), error: null } });
  try {
    const src = guideSource(data.content.sections);
    const raw = await chatJSON({
      prompt: guidePrompt({ subject: data.subject && data.subject.name, examTitle: data.range.exam && data.range.exam.title, source: src.text }),
      schema: GUIDE_SCHEMA, name: 'panorama', maxCompletion: 1800, temperature: 0.3,
    });
    const result = cleanOverview(raw);
    const model = await db.getSetting('notesModel', DEFAULT_NOTES_MODEL);
    return save({ ...rec, overview: { status: 'done', result, sourceKey: data.content.sourceKey, cut: src.cut, model, at: Date.now(), error: null } });
  } catch (err) {
    return save({ ...rec, overview: { ...prev, status: 'error', error: { message: err.message, kind: err.kind || 'unknown', retryAfterS: err.retryAfterS || null } } });
  }
}
