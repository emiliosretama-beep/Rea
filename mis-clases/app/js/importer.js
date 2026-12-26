// Importar audios (Notas de Voz y otros) como una clase.
// Los .m4a/.mp4/.mov largos se cortan en partes de ~10 min sin recodificar
// (mp4.js); los demás formatos se aceptan tal cual si caben en Groq.

import * as db from './db.js';
import { parseIso, planParts, buildPart, Mp4Error } from './mp4.js';
import { enqueueClass } from './transcriber.js';

// Formatos que acepta Groq (docs oficiales, 8-dic-2026).
const GROQ_EXT = ['flac', 'mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'ogg', 'wav', 'webm'];
const ISO_EXT = ['m4a', 'mp4', 'mov', 'm4v', '3gp'];
const MIME_BY_EXT = { flac: 'audio/flac', mp3: 'audio/mpeg', mpeg: 'audio/mpeg', mpga: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', ogg: 'audio/ogg', wav: 'audio/wav', webm: 'audio/webm' };

export const PART_TARGET_SEC = 600; // ~10 min por parte
export const MAX_PART_BYTES = 20 * 1024 * 1024; // margen bajo los 25 MB de Groq (plan gratis)
export const IMPORT_LOCK = 'mis-clases-importando';

const extOf = (name) => ((name || '').toLowerCase().match(/\.([a-z0-9]+)$/) || [])[1] || '';

/**
 * Revisa el archivo sin importarlo. Devuelve:
 * { ok: true, mode: 'split'|'single', durationMs, creationMs, parts, codec, warning }
 * o { ok: false, message }.
 */
export async function inspectFile(file) {
  const ext = extOf(file.name);
  if (file.size === 0) return { ok: false, message: 'El archivo está vacío.' };

  let iso = { kind: 'not-iso' };
  try {
    iso = await parseIso(file);
  } catch (err) {
    if (err instanceof Mp4Error) return { ok: false, message: err.message };
    throw err;
  }

  if (iso.kind === 'no-audio') return { ok: false, message: 'Este archivo no tiene audio.' };

  if (iso.kind === 'ok') {
    const warning = iso.codec === 'alac'
      ? 'Este audio está en calidad "Sin pérdida" (ALAC): pesa mucho y se divide en más partes. En Ajustes › Apps › Notas de Voz › Calidad de audio, elige "Comprimido" para tus próximas clases.'
      : null;
    // .m4a corto y ligero: se guarda tal cual (cero riesgo). Largo, pesado o
    // video (.mp4/.mov): se reescribe solo con la pista de audio, en partes.
    const small = ext === 'm4a' && file.size <= MAX_PART_BYTES && iso.durationMs <= PART_TARGET_SEC * 1.5 * 1000;
    const parts = small ? null : planParts(iso.track, { targetSec: PART_TARGET_SEC, maxBytes: MAX_PART_BYTES });
    return {
      ok: true,
      mode: small ? 'single' : 'split',
      durationMs: iso.durationMs,
      creationMs: iso.creationMs,
      codec: iso.codec,
      parts,
      partCount: small ? 1 : parts.length,
      iso,
      warning,
    };
  }

  // MP4 "fragmentado" (p. ej. grabado en el navegador) u otros formatos: tal cual si caben.
  const fitsGroq = GROQ_EXT.includes(ext) || (iso.kind === 'fragmented' && ISO_EXT.includes(ext));
  if (!fitsGroq) {
    return { ok: false, message: `El formato .${ext || '?'} no lo acepta Groq. Usa m4a, mp3, wav, ogg, flac, webm o mp4.` };
  }
  if (file.size > MAX_PART_BYTES) {
    return { ok: false, message: `Este archivo pesa ${(file.size / 1048576).toFixed(0)} MB y su formato no se puede dividir aquí. Expórtalo desde Notas de Voz (m4a), que sí se divide solo.` };
  }
  const durationMs = await probeDuration(file);
  return { ok: true, mode: 'single', durationMs, creationMs: iso.creationMs || null, partCount: 1, iso, warning: null };
}

/** Duración con un <audio> (para formatos que no son MP4). null si no se sabe. */
function probeDuration(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    const done = (v) => { URL.revokeObjectURL(url); resolve(v); };
    const timer = setTimeout(() => done(null), 8000);
    a.preload = 'metadata';
    a.onloadedmetadata = () => { clearTimeout(timer); done(Number.isFinite(a.duration) ? a.duration * 1000 : null); };
    a.onerror = () => { clearTimeout(timer); done(null); };
    a.src = url;
  });
}

/**
 * Importa el archivo como clase nueva. Cada parte se guarda en cuanto está
 * lista (audio + metadatos en una transacción). onProgress(hechas, total).
 */
export async function importFile(file, info, { subjectId, title, startedAt }, onProgress = () => {}) {
  const run = async () => {
    const ext = extOf(file.name);
    const cls = {
      id: db.uid(),
      subjectId,
      title,
      startedAt,
      endedAt: startedAt + (info.durationMs || 0),
      durationMs: 0,
      segmentCount: 0,
      status: 'importing',
      source: 'import',
      fileName: file.name,
      importedAt: Date.now(),
    };
    await db.put('classes', cls);
    const total = info.partCount;
    onProgress(0, total);
    let durationSum = 0;
    try {

    if (info.mode === 'single') {
      const data = await file.arrayBuffer();
      const segExt = GROQ_EXT.includes(ext) ? ext : 'm4a';
      await saveSegment(cls, 0, 0, info.durationMs, data, file.type || MIME_BY_EXT[segExt] || 'audio/mp4', segExt, info.durationMs == null);
      durationSum = info.durationMs || 0;
      onProgress(1, total);
    } else {
      for (const [i, part] of info.parts.entries()) {
        const bytes = await buildPart(file, info.iso.track, part);
        // Inicio y fin redondeados desde el tiempo exacto acumulado: las partes
        // quedan pegadas sin huecos ni solapes por redondeo.
        const start = Math.round(part.startMs);
        const end = Math.round(part.startMs + part.durationMs);
        await saveSegment(cls, i, start, end - start, bytes.buffer, 'audio/mp4', 'm4a', false);
        durationSum = end;
        onProgress(i + 1, total);
      }
    }
    } catch (err) {
      // Nada se borra: la clase queda con las partes ya guardadas.
      const segs = await db.getSegmentsOfClass(cls.id).catch(() => []);
      await db.update('classes', cls.id, (c) => ({
        ...c, status: 'interrupted', importIncomplete: true, segmentCount: segs.length,
        durationMs: segs.reduce((n, s) => n + (s.durationMs || 0), 0),
      })).catch(() => {});
      throw err;
    }

    const done = await db.update('classes', cls.id, (c) => ({ ...c, status: 'done', durationMs: Math.round(durationSum), segmentCount: total }));
    if ((await db.getSetting('autoTranscribe', 'end')) !== 'manual') {
      enqueueClass(cls.id).catch((e) => console.error(e));
    }
    return done;
  };
  // El candado indica "importación en curso" para que la recuperación no la toque.
  return navigator.locks ? navigator.locks.request(IMPORT_LOCK, run) : run();
}

async function saveSegment(cls, index, startMs, durationMs, data, mime, ext, approx) {
  const seg = {
    id: db.uid(),
    classId: cls.id,
    index,
    startedAt: cls.startedAt + Math.round(startMs),
    startOffsetMs: Math.round(startMs),
    status: 'saved',
    mime,
    ext,
    sizeBytes: data.byteLength,
    durationMs: durationMs == null ? 0 : Math.round(durationMs),
    durationApprox: approx,
    transcriptStatus: 'none',
    savedAt: Date.now(),
  };
  await db.withTx(['segments', 'audio'], 'readwrite', (tx) => {
    tx.objectStore('segments').put(seg);
    tx.objectStore('audio').put({ segmentId: seg.id, data });
  });
}

/** Al abrir la app: una importación que iOS cortó queda marcada (sin borrar nada). */
export async function recoverImports() {
  const run = async () => {
    const stuck = await db.getAll('classes', 'status', 'importing');
    for (const c of stuck) {
      const segs = await db.getSegmentsOfClass(c.id);
      await db.update('classes', c.id, (x) => ({
        ...x,
        status: 'interrupted',
        importIncomplete: true,
        segmentCount: segs.length,
        durationMs: segs.reduce((n, s) => n + (s.durationMs || 0), 0),
      }));
    }
    return stuck.length;
  };
  if (navigator.locks) return navigator.locks.request(IMPORT_LOCK, { ifAvailable: true }, (lock) => (lock ? run() : 0));
  return run();
}
