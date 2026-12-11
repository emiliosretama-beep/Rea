// La grabación en curso vive aquí (no en una pantalla), para que puedas
// moverte por la app sin cortarla.

import * as db from './db.js';
import { ClassRecorder } from './recorder.js';
import { fmtShortDate } from './ui.js';
import { enqueueSegment, enqueueClass } from './transcriber.js';
import { maybeAutoNotes } from './notes.js';
import { cleanJot } from './jots.js';

export const session = new EventTarget();
session.recorder = null;
session.classId = null;
session.interruption = null; // { reason, elapsedMs } si iOS cortó la grabación
session.warning = null;

function emit() {
  session.dispatchEvent(new Event('change'));
}

async function segmentMsSetting() {
  const min = await db.getSetting('segmentMinutes', 5);
  // Ventana de pruebas: ?segundos=N acorta los segmentos (solo para Playwright).
  const test = new URLSearchParams(location.search).get('segundos');
  return test ? Number(test) * 1000 : min * 60_000;
}

function wire(rec, classId) {
  rec.addEventListener('segment', async (e) => {
    // "Mientras grabo": cada parte se manda a transcribir en cuanto se guarda.
    if ((await db.getSetting('autoTranscribe', 'end')) === 'live' && e.detail && e.detail.id) {
      enqueueSegment(e.detail.id).catch((err) => console.error(err));
    }
    const segs = await db.getSegmentsOfClass(classId);
    await db.update('classes', classId, (cls) => ({
      ...cls,
      durationMs: segs.filter((s) => s.status !== 'open').reduce((n, s) => n + (s.durationMs || 0), 0),
      segmentCount: segs.length,
    }));
  });
  rec.addEventListener('warning', (e) => {
    session.warning = e.detail.message;
    emit();
  });
  rec.addEventListener('interrupted', async (e) => {
    session.interruption = e.detail;
    emit();
    await db.update('classes', classId, (cls) => ({ ...cls, status: 'interrupted', interruptions: (cls.interruptions || 0) + 1 }));
  });
  rec.addEventListener('state', emit);
}

/** Crea la clase y empieza a grabar. */
export async function startClass({ subjectId, title }) {
  if (session.recorder && ['recording', 'paused', 'stopping'].includes(session.recorder.state)) {
    throw new Error('Ya hay una grabación en curso.');
  }
  const now = Date.now();
  const cls = {
    id: db.uid(),
    subjectId,
    title: title || `Clase del ${fmtShortDate(now)}`,
    startedAt: now,
    endedAt: null,
    durationMs: 0,
    segmentCount: 0,
    status: 'recording',
    source: 'recording',
  };
  await db.put('classes', cls);
  const rec = new ClassRecorder({ classId: cls.id, segmentMs: await segmentMsSetting() });
  wire(rec, cls.id);
  session.recorder = rec;
  session.classId = cls.id;
  session.interruption = null;
  session.warning = null;
  try {
    await rec.start();
  } catch (err) {
    // Sin micrófono no queda nada grabado: borramos la clase vacía.
    await db.deleteClass(cls.id);
    session.recorder = null;
    session.classId = null;
    emit();
    throw err;
  }
  emit();
  return cls;
}

/** Después de una interrupción: seguir grabando en la MISMA clase. */
export async function continueClass(classId = session.classId) {
  const cls = await db.get('classes', classId);
  if (!cls) throw new Error('La clase ya no existe.');
  const segs = await db.getSegmentsOfClass(classId);
  const rec = new ClassRecorder({
    classId,
    segmentMs: await segmentMsSetting(),
    startIndex: segs.length ? segs[segs.length - 1].index + 1 : 0,
    startElapsedMs: segs.reduce((n, s) => n + (s.durationMs || 0), 0),
  });
  wire(rec, classId);
  await rec.start(); // si falla, la clase queda como estaba (interrumpida)
  await db.update('classes', classId, (c) => ({ ...c, status: 'recording' }));
  session.recorder = rec;
  session.classId = classId;
  session.interruption = null;
  session.warning = null;
  emit();
}

/** Termina la clase (grabando, en pausa o interrumpida). */
export async function finishClass() {
  const classId = session.classId;
  const rec = session.recorder;
  if (rec && ['recording', 'paused'].includes(rec.state)) await rec.stop();
  let cls = null;
  if (classId) {
    const segs = await db.getSegmentsOfClass(classId);
    if (segs.length === 0) {
      await db.deleteClass(classId); // nada que guardar
    } else {
      cls = await db.update('classes', classId, (c) => ({
        ...c,
        durationMs: segs.reduce((n, s) => n + (s.durationMs || 0), 0),
        segmentCount: segs.length,
        endedAt: Date.now(),
        status: 'done',
      }));
      if ((await db.getSetting('autoTranscribe', 'end')) !== 'manual') {
        enqueueClass(classId).catch((err) => console.error(err));
      }
      // Si ya se transcribió todo mientras grababas, los apuntes empiezan ya.
      maybeAutoNotes(classId).catch((err) => console.error(err));
    }
  }
  session.recorder = null;
  session.classId = null;
  session.interruption = null;
  session.warning = null;
  emit();
  return cls;
}

/**
 * Marca "Importante" en el minuto actual de la grabación. Se guarda al
 * instante en la clase (escritura atómica, no compite con otras).
 */
export async function addMark() {
  const rec = session.recorder;
  if (!rec || !['recording', 'paused'].includes(rec.state) || !session.classId) return null;
  const mark = { id: db.uid(), atMs: Math.round(rec.elapsedMs), createdAt: Date.now() };
  const cls = await db.update('classes', session.classId, (c) => ({ ...c, marks: [...(c.marks || []), mark] }));
  if (!cls) return null;
  session.dispatchEvent(new CustomEvent('mark', { detail: { mark, count: cls.marks.length } }));
  return { mark, count: cls.marks.length };
}

/**
 * Nota escrita (0.15). El minuto y la clase son los del toque en "Nota", no los de
 * terminar de escribir: así la nota queda junto a lo que se estaba diciendo.
 */
export async function addJot({ classId, atMs, text }) {
  const clean = cleanJot(text);
  if (!clean || !classId) return null;
  const jot = { id: db.uid(), atMs: Math.max(0, Math.round(atMs || 0)), text: clean, createdAt: Date.now() };
  const cls = await db.update('classes', classId, (c) => ({ ...c, jots: [...(c.jots || []), jot] }));
  if (!cls) return null;
  session.dispatchEvent(new CustomEvent('jot', { detail: { classId, jot, count: cls.jots.length } }));
  return { jot, count: cls.jots.length };
}

export function isActive() {
  const r = session.recorder;
  return !!r && (['recording', 'paused', 'stopping'].includes(r.state) || !!session.interruption);
}
