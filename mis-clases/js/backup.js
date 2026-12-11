// Respaldo completo en un .zip: data.json (materias, clases, partes, texto,
// apuntes, pendientes, estudio, fotos con su miniatura) + audio/<parte>.<ext>
// + photos/<foto>.jpg (las fotos van siempre: pesan poco comparadas con el audio).
// - La clave de Groq y los ajustes NO van en el respaldo (salvo el horario semanal).
// - Restaurar solo AGREGA lo que falta: nunca reemplaza ni borra nada.

import * as db from './db.js';
import { makeZip, readZip, readEntry } from './zip.js';
import { VERSION } from './version.js';
import { mergeSchedule } from './scheduleCore.js';

export const FORMAT = 1;
const NO_AUDIO = 'no-audio';
const STORES = ['subjects', 'classes', 'segments', 'transcripts', 'notes', 'items', 'study', 'photos'];
const KEY = { subjects: 'id', classes: 'id', segments: 'id', transcripts: 'segmentId', notes: 'classId', items: 'id', study: 'id', photos: 'id' };
const photoName = (ph) => `photos/${ph.id}.jpg`;
const audioName = (seg) => `audio/${seg.id}.${(seg.ext || 'm4a').replace(/[^a-z0-9]/gi, '')}`;

/** Lo que entraría en el respaldo (todo o una materia). */
export async function collect(subjectId = null) {
  const all = Object.fromEntries(await Promise.all(STORES.map(async (s) => [s, await db.getAll(s)])));
  // Las clases que se están grabando todavía no tienen su audio completo.
  const classes = all.classes.filter((c) => c.status !== 'recording' && (!subjectId || c.subjectId === subjectId));
  const ids = new Set(classes.map((c) => c.id));
  const ofClass = (r) => ids.has(r.classId);
  return {
    subjects: subjectId ? all.subjects.filter((s) => s.id === subjectId) : all.subjects,
    classes,
    segments: all.segments.filter((s) => ofClass(s) && s.status !== 'open'),
    transcripts: all.transcripts.filter(ofClass),
    notes: all.notes.filter(ofClass),
    items: all.items.filter((i) => ofClass(i) || (!i.classId && (!subjectId || i.subjectId === subjectId))),
    study: all.study.filter((x) => ofClass(x) || (!x.classId && (!subjectId || x.subjectId === subjectId))),
    photos: all.photos.filter(ofClass),
  };
}

export async function estimate(subjectId = null, withAudio = true) {
  const d = await collect(subjectId);
  const audio = withAudio ? d.segments.reduce((n, s) => n + (s.sizeBytes || 0), 0) : 0;
  const photos = d.photos.reduce((n, p) => n + (p.bytes || 0), 0);
  return { classes: d.classes.length, items: d.items.length, photos: d.photos.length, bytes: audio + photos + JSON.stringify(d).length };
}

/** Arma el .zip. onProgress(hechas, total) mientras lee el audio. */
export async function createBackup({ subjectId = null, withAudio = true, onProgress = () => {} } = {}) {
  const data = await collect(subjectId);
  const now = new Date();
  // El horario va aparte de los stores (vive en ajustes); uno por materia lleva solo sus bloques.
  const subjectIds = new Set(data.subjects.map((s) => s.id));
  const schedule = ((await db.getSetting('schedule', [])) || []).filter((s) => s && subjectIds.has(s.subjectId));
  const manifest = { app: 'mis-clases', format: FORMAT, appVersion: VERSION, createdAt: now.getTime(), withAudio, subjectId, stores: data, schedule };
  const entries = [{ name: 'data.json', data: new TextEncoder().encode(JSON.stringify(manifest)), date: now }];
  if (withAudio) {
    let i = 0;
    for (const seg of data.segments) {
      onProgress(i++, data.segments.length);
      const buf = await db.getSegmentAudio(seg.id);
      if (buf) entries.push({ name: audioName(seg), data: new Uint8Array(buf), date: new Date(seg.startedAt || now) });
    }
    onProgress(data.segments.length, data.segments.length);
  }
  for (const ph of data.photos) {
    const buf = await db.getPhotoBlob(ph.id);
    if (buf) entries.push({ name: photoName(ph), data: new Uint8Array(buf), date: new Date(ph.createdAt || now) });
  }
  const blob = makeZip(entries);
  const p = (n) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  const who = subjectId ? (data.subjects[0] ? ` ${data.subjects[0].name}` : '') : '';
  return new File([blob], `Mis Clases respaldo${who} ${stamp}${withAudio ? '' : ' (sin audio)'}.zip`.replace(/[\\/:*?"<>|]/g, '-'), { type: 'application/zip' });
}

/** Lee el respaldo y cuenta qué falta en este dispositivo (sin escribir nada). */
export async function inspectBackup(file) {
  const entries = await readZip(file);
  const dataEntry = entries.find((e) => e.name === 'data.json');
  if (!dataEntry) throw Object.assign(new Error('Este .zip no es un respaldo de Mis Clases (no tiene data.json).'), { kind: 'invalid' });
  let manifest;
  try { manifest = JSON.parse(new TextDecoder().decode(await readEntry(file, dataEntry))); } catch (err) {
    throw Object.assign(new Error(err.kind === 'invalid' ? err.message : 'El respaldo está dañado (data.json ilegible).'), { kind: 'invalid' });
  }
  if (!manifest || manifest.app !== 'mis-clases' || !manifest.stores) throw Object.assign(new Error('Este .zip no es un respaldo de Mis Clases.'), { kind: 'invalid' });
  if (manifest.format > FORMAT) throw Object.assign(new Error('Este respaldo es de una versión más nueva de Mis Clases. Actualiza la app y vuelve a intentar.'), { kind: 'invalid' });
  const counts = {};
  for (const s of STORES) {
    const list = Array.isArray(manifest.stores[s]) ? manifest.stores[s] : [];
    const have = new Set(await db.getAllKeys(s));
    counts[s] = { total: list.length, missing: list.filter((r) => r && r[KEY[s]] != null && !have.has(r[KEY[s]])).length };
  }
  const audio = new Map(entries.filter((e) => e.name.startsWith('audio/')).map((e) => [e.name, e]));
  // El audio también cuenta: un respaldo con audio sirve aunque antes se restauró uno sin audio.
  const haveAudio = new Set(await db.getAllKeys('audio'));
  const segs = (Array.isArray(manifest.stores.segments) ? manifest.stores.segments : []).filter((s) => s && s.id != null && audio.has(audioName(s)));
  counts.audio = { total: segs.length, missing: segs.filter((s) => !haveAudio.has(s.id)).length };
  const photoFiles = new Map(entries.filter((e) => e.name.startsWith('photos/')).map((e) => [e.name, e]));
  const incoming = Array.isArray(manifest.schedule) ? manifest.schedule : [];
  const known = new Set([...(await db.getAllKeys('subjects')), ...(Array.isArray(manifest.stores.subjects) ? manifest.stores.subjects.map((s) => s && s.id) : [])]);
  counts.schedule = { total: incoming.length, missing: mergeSchedule((await db.getSetting('schedule', [])) || [], incoming, new Map(), known).added };
  return { file, manifest, counts, audio, photoFiles };
}

/** Agrega lo que falta, clase por clase (cada clase en una transacción: entra completa o no entra). */
export async function restoreBackup({ file, manifest, audio, photoFiles = new Map() }, onProgress = () => {}) {
  const st = manifest.stores;
  const list = (s) => (Array.isArray(st[s]) ? st[s].filter((r) => r && r[KEY[s]] != null) : []);
  const have = Object.fromEntries(await Promise.all([...STORES, 'audio'].map(async (s) => [s, new Set(await db.getAllKeys(s))])));
  const added = Object.fromEntries(STORES.map((s) => [s, 0]));
  added.audio = 0;
  const missing = (s, r) => !have[s].has(r[KEY[s]]);

  // 1) Materias
  const subs = list('subjects').filter((r) => missing('subjects', r));
  if (subs.length) await db.withTx('subjects', 'readwrite', (tx) => { for (const r of subs) tx.objectStore('subjects').put(r); });
  added.subjects = subs.length;

  // 2) Cada clase con lo suyo
  const classes = list('classes');
  const byClass = (s) => {
    const m = new Map();
    for (const r of list(s)) { if (!m.has(r.classId)) m.set(r.classId, []); m.get(r.classId).push(r); }
    return m;
  };
  const rel = Object.fromEntries(['segments', 'transcripts', 'notes', 'items', 'study', 'photos'].map((s) => [s, byClass(s)]));
  let done = 0;
  for (const cls of classes) {
    onProgress(done++, classes.length);
    const recs = { classes: missing('classes', cls) ? [cls] : [] };
    for (const s of Object.keys(rel)) recs[s] = (rel[s].get(cls.id) || []).filter((r) => missing(s, r));
    // Audio de las partes que no lo tienen en este dispositivo
    const audioRecs = [];
    for (const seg of rel.segments.get(cls.id) || []) {
      if (have.audio.has(seg.id)) continue;
      const e = audio.get(audioName(seg));
      if (e) {
        const u8 = await readEntry(file, e);
        audioRecs.push({ segmentId: seg.id, data: u8.byteOffset === 0 && u8.byteLength === u8.buffer.byteLength ? u8.buffer : u8.slice().buffer });
      }
    }
    // Imagen grande de las fotos nuevas (si el .zip la trae; si no, queda la miniatura)
    const photoRecs = [];
    for (const ph of recs.photos) {
      const e = photoFiles.get(photoName(ph));
      if (e) {
        const u8 = await readEntry(file, e);
        photoRecs.push({ photoId: ph.id, data: u8.byteOffset === 0 && u8.byteLength === u8.buffer.byteLength ? u8.buffer : u8.slice().buffer });
      }
    }
    const withAudio = new Set(audioRecs.map((a) => a.segmentId));
    recs.segments = recs.segments.map((seg) => (withAudio.has(seg.id) || have.audio.has(seg.id) || seg.transcriptStatus === 'done' ? seg
      : { ...seg, transcriptStatus: 'error', transcriptError: { message: 'El respaldo no traía el audio de esta parte.', kind: NO_AUDIO, at: Date.now() } }));
    recs.notes = recs.notes.map((n) => (n.status === 'working' ? { ...n, status: 'queued' } : n));
    const n = Object.values(recs).reduce((a, r) => a + r.length, 0) + audioRecs.length;
    if (!n) continue;
    await db.withTx([...STORES.filter((s) => s !== 'subjects'), 'audio', 'photoBlobs'], 'readwrite', (tx) => {
      for (const [s, rs] of Object.entries(recs)) for (const r of rs) tx.objectStore(s).put(r);
      for (const a of audioRecs) tx.objectStore('audio').put(a);
      for (const b of photoRecs) tx.objectStore('photoBlobs').put(b);
    });
    for (const [s, rs] of Object.entries(recs)) added[s] += rs.length;
    added.audio += audioRecs.length;
    // Partes que antes llegaron sin audio: ya se pueden transcribir.
    const fresh = new Set(recs.segments.map((x) => x.id));
    for (const a of audioRecs) {
      if (fresh.has(a.segmentId)) continue;
      await db.update('segments', a.segmentId, (x) => (x.transcriptStatus === 'error' && x.transcriptError && x.transcriptError.kind === NO_AUDIO
        ? { ...x, transcriptStatus: 'none', transcriptError: null, transcriptAttempts: 0 } : null));
    }
  }
  onProgress(classes.length, classes.length);

  // 3) Pendientes y tarjetas sin clase
  const classIds = new Set(classes.map((c) => c.id));
  for (const s of ['items', 'study']) {
    const loose = list(s).filter((r) => !classIds.has(r.classId) && missing(s, r));
    if (loose.length) await db.withTx(s, 'readwrite', (tx) => { for (const r of loose) tx.objectStore(s).put(r); });
    added[s] += loose.length;
  }

  // 4) Horario: se agregan los bloques que no estén (lo tuyo no cambia).
  const merged = mergeSchedule((await db.getSetting('schedule', [])) || [], manifest.schedule, new Map(), new Set(await db.getAllKeys('subjects')));
  if (merged.added) await db.setSetting('schedule', merged.slots);
  added.schedule = merged.added;
  return added;
}
