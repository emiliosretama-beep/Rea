// "Pregúntale a tu clase": busca en el dispositivo y pregunta a Groq solo con
// los trozos elegidos. Cada pregunta se guarda (store 'asks'): si falla internet
// o el límite, queda la pregunta con su error y se puede reintentar.

import * as db from './db.js';
import { getClassTranscripts, groupParagraphs } from './transcriber.js';
import { chatJSON, DEFAULT_NOTES_MODEL } from './notes.js';
import { buildPassages, pickSources, askPrompt, checkAnswer, ASK_SCHEMA, NOT_FOUND } from './askCore.js';

export const asksEvents = new EventTarget();
const changed = (rec) => asksEvents.dispatchEvent(new CustomEvent('change', { detail: rec }));

/** scope: { kind: 'clase', classId } | { kind: 'materia', subjectId } | { kind: 'todo' } */
export function scopeKey(scope) {
  if (scope.kind === 'clase') return `clase:${scope.classId}`;
  if (scope.kind === 'materia') return `materia:${scope.subjectId}`;
  return 'todo';
}

async function loadScope(scope) {
  const [allClasses, subjects, allNotes, allPhotos] = await Promise.all([
    db.getAll('classes'), db.getAll('subjects'), db.getAll('notes'), db.getAll('photos'),
  ]);
  const classes = allClasses.filter((c) => (scope.kind === 'clase' ? c.id === scope.classId
    : scope.kind === 'materia' ? c.subjectId === scope.subjectId : true));
  const ids = new Set(classes.map((c) => c.id));
  const paragraphsByClass = new Map();
  for (const c of classes) {
    const rows = await getClassTranscripts(c.id);
    paragraphsByClass.set(c.id, groupParagraphs(rows.flatMap((r) => r.segments || [])));
  }
  return {
    classes, subjects, paragraphsByClass,
    notes: allNotes.filter((n) => ids.has(n.classId)),
    photos: allPhotos.filter((p) => ids.has(p.classId)),
  };
}

/** Preguntas de un alcance, la más nueva primero. */
export async function listAsks(scope) {
  const list = await db.getAll('asks', 'scopeKey', scopeKey(scope));
  return list.sort((a, b) => b.createdAt - a.createdAt);
}

export async function deleteAsk(rec) {
  await db.del('asks', rec.id);
  changed({ ...rec, deleted: true });
}

async function save(rec) {
  await db.put('asks', rec);
  changed(rec);
  return rec;
}

/** Hace (o rehace, con retryOf) una pregunta. Nunca lanza: el error queda guardado en la pregunta. */
export async function ask(scope, question, { retryOf = null } = {}) {
  const q = String(question || '').trim().slice(0, 300);
  if (!q) return null;
  const base = retryOf || {
    id: db.uid(), scopeKey: scopeKey(scope), classId: scope.classId || null, subjectId: scope.subjectId || null,
    question: q, createdAt: Date.now(),
  };
  let rec = await save({ ...base, status: 'working', error: null, startedAt: Date.now() });
  try {
    const data = await loadScope(scope);
    const sources = pickSources(buildPassages(data), q, { singleClass: scope.kind === 'clase' });
    const keep = sources.map(({ n, classId, classTitle, subject, startedAt, kind, atS, photoId, text }) => ({
      n, classId, classTitle, subject, startedAt, kind, atS, photoId: photoId || null, text: text.slice(0, 280),
    }));
    if (!sources.length) {
      // Nada que se parezca: no se gasta Groq.
      return (rec = await save({ ...rec, status: 'done', text: NOT_FOUND, found: false, cited: [], uncited: false, sources: [], local: true, answeredAt: Date.now() }));
    }
    const raw = await chatJSON({ prompt: askPrompt(q, sources), schema: ASK_SCHEMA, name: 'respuesta', maxCompletion: 900, temperature: 0.2 });
    const res = checkAnswer(raw, sources);
    const model = await db.getSetting('notesModel', DEFAULT_NOTES_MODEL);
    return (rec = await save({ ...rec, status: 'done', ...res, sources: keep, local: false, model, answeredAt: Date.now() }));
  } catch (err) {
    return save({ ...rec, status: 'error', error: { message: err.message, kind: err.kind || 'unknown', retryAfterS: err.retryAfterS || null } });
  }
}

/** Una pregunta "pensando" de hace más de 3 min se cortó (app cerrada): cuenta como error. */
export function askState(rec, now = Date.now()) {
  if (rec.status === 'working' && now - (rec.startedAt || rec.createdAt) > 3 * 60_000) {
    return { ...rec, status: 'error', error: { message: 'La pregunta se cortó (¿se cerró la app?). Nada se borró.', kind: 'network' } };
  }
  return rec;
}
