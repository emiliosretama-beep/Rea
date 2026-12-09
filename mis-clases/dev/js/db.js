// IndexedDB: única fuente de verdad de Mis Clases.
// El audio vive aparte de los metadatos (store "audio") para que las listas
// no carguen megas de audio. Se guarda como ArrayBuffer: Safari lo maneja
// mejor que los Blob dentro de IndexedDB.

// El canal dev usa otra base de datos para no mezclar pruebas con clases reales
// (todas las páginas de emiliosretama-beep.github.io comparten origen).
// (typeof location: el módulo también se importa en las pruebas de Node, sin navegador)
export const DB_NAME = typeof location !== 'undefined' && location.pathname.includes('/dev/') ? 'mis-clases-dev' : 'mis-clases';
const DB_VERSION = 6;

let dbPromise = null;

export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      const old = e.oldVersion;
      // Cada versión solo AGREGA: nunca se borran datos al actualizar.
      if (old < 1) createV1(db);
      if (old < 2) {
        const tr = db.createObjectStore('transcripts', { keyPath: 'segmentId' });
        tr.createIndex('classId', 'classId');
        req.transaction.objectStore('segments').createIndex('transcriptStatus', 'transcriptStatus');
      }
      if (old < 3) {
        // Apuntes de cada clase (uno por clase), pendientes y progreso de estudio.
        db.createObjectStore('notes', { keyPath: 'classId' }).createIndex('status', 'status');
        const items = db.createObjectStore('items', { keyPath: 'id' });
        items.createIndex('classId', 'classId');
        items.createIndex('status', 'status');
        db.createObjectStore('study', { keyPath: 'id' }).createIndex('classId', 'classId');
      }
      if (old < 4) {
        // Fotos del pizarrón: la miniatura va en el registro; la foto grande, aparte.
        db.createObjectStore('photos', { keyPath: 'id' }).createIndex('classId', 'classId');
        db.createObjectStore('photoBlobs', { keyPath: 'photoId' });
      }
      if (old < 5) {
        // Preguntas a tus clases (y sus respuestas con fuentes).
        const asks = db.createObjectStore('asks', { keyPath: 'id' });
        asks.createIndex('scopeKey', 'scopeKey');
        asks.createIndex('classId', 'classId');
      }
      if (old < 6) {
        // Guías para el examen (rango de clases de una materia y su panorama con IA).
        db.createObjectStore('guides', { keyPath: 'id' }).createIndex('examId', 'examId');
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      // Si otra pestaña actualiza la versión, cerramos para no bloquearla.
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('La base de datos está bloqueada por otra pestaña de Mis Clases. Ciérrala y vuelve a intentar.'));
  });
  return dbPromise;
}

function createV1(db) {
  const subjects = db.createObjectStore('subjects', { keyPath: 'id' });
  subjects.createIndex('createdAt', 'createdAt');

  const classes = db.createObjectStore('classes', { keyPath: 'id' });
  classes.createIndex('subjectId', 'subjectId');
  classes.createIndex('startedAt', 'startedAt');
  classes.createIndex('status', 'status');

  const segments = db.createObjectStore('segments', { keyPath: 'id' });
  segments.createIndex('classId', 'classId');
  segments.createIndex('status', 'status');

  db.createObjectStore('audio', { keyPath: 'segmentId' });

  const chunks = db.createObjectStore('chunks', { keyPath: 'id', autoIncrement: true });
  chunks.createIndex('segmentId', 'segmentId');

  db.createObjectStore('settings', { keyPath: 'key' });
}

function reqToPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Transacción cancelada'));
  });
}

export async function get(store, key) {
  const db = await openDB();
  return reqToPromise(db.transaction(store).objectStore(store).get(key));
}

export async function getAll(store, indexName, query) {
  const db = await openDB();
  const os = db.transaction(store).objectStore(store);
  const src = indexName ? os.index(indexName) : os;
  return reqToPromise(src.getAll(query));
}

export async function getAllKeys(store) {
  const db = await openDB();
  return reqToPromise(db.transaction(store).objectStore(store).getAllKeys());
}

export async function put(store, value) {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).put(value);
  await txDone(tx);
  return value;
}

export async function del(store, key) {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  tx.objectStore(store).delete(key);
  await txDone(tx);
}

/** Ejecuta fn(tx) dentro de una transacción de varias stores y espera a que termine. */
export async function withTx(stores, mode, fn) {
  const db = await openDB();
  const tx = db.transaction(stores, mode);
  const result = fn(tx);
  await txDone(tx);
  return result;
}

/**
 * Lee, modifica y guarda un registro en UNA transacción, para que dos
 * actualizaciones simultáneas no se pisen. fn recibe el registro y devuelve
 * el nuevo (o null para no cambiar nada).
 */
export async function update(store, key, fn) {
  const db = await openDB();
  const tx = db.transaction(store, 'readwrite');
  const os = tx.objectStore(store);
  const current = await reqToPromise(os.get(key));
  let next = null;
  if (current) {
    next = fn(current);
    if (next) os.put(next);
  }
  await txDone(tx);
  return next;
}

// ---------- Ajustes ----------
export async function getSetting(key, fallback = null) {
  const row = await get('settings', key);
  return row ? row.value : fallback;
}

export async function setSetting(key, value) {
  await put('settings', { key, value });
}

export async function deleteSetting(key) {
  await del('settings', key);
}

// ---------- Segmentos y trozos de audio ----------

/** Guarda un trozo de audio recién grabado (cada pocos segundos). */
export async function addChunk(segmentId, seq, atMs, data) {
  const db = await openDB();
  const tx = db.transaction('chunks', 'readwrite');
  tx.objectStore('chunks').add({ segmentId, seq, atMs, data });
  await txDone(tx);
}

/**
 * Une los trozos de un segmento en un solo archivo de audio, lo guarda en
 * "audio", actualiza el segmento y borra los trozos. Todo en una transacción:
 * o queda el archivo completo o quedan los trozos, nunca ninguno.
 * Devuelve el segmento actualizado, o null si no había audio.
 */
export async function finalizeSegment(segmentId, { status = 'saved', durationMs = null } = {}) {
  const db = await openDB();
  const tx = db.transaction(['chunks', 'audio', 'segments'], 'readwrite');
  const chunksStore = tx.objectStore('chunks');
  const segStore = tx.objectStore('segments');
  let updated = null;

  const [seg, rows, keys] = await Promise.all([
    reqToPromise(segStore.get(segmentId)),
    reqToPromise(chunksStore.index('segmentId').getAll(segmentId)),
    reqToPromise(chunksStore.index('segmentId').getAllKeys(segmentId)),
  ]);

  if (seg) {
    rows.sort((a, b) => a.seq - b.seq);
    const total = rows.reduce((n, r) => n + r.data.byteLength, 0);
    if (total === 0) {
      segStore.delete(segmentId);
    } else {
      const merged = new Uint8Array(total);
      let off = 0;
      for (const r of rows) {
        merged.set(new Uint8Array(r.data), off);
        off += r.data.byteLength;
      }
      const lastAt = rows.length ? rows[rows.length - 1].atMs : 0;
      updated = {
        ...seg,
        status,
        sizeBytes: total,
        durationMs: durationMs ?? lastAt,
        durationApprox: durationMs == null,
        savedAt: Date.now(),
      };
      tx.objectStore('audio').put({ segmentId, data: merged.buffer });
      segStore.put(updated);
    }
    for (const k of keys) chunksStore.delete(k);
  }
  await txDone(tx);
  return updated;
}

export async function getSegmentsOfClass(classId) {
  const segs = await getAll('segments', 'classId', classId);
  return segs.sort((a, b) => a.index - b.index);
}

export async function getSegmentAudio(segmentId) {
  const row = await get('audio', segmentId);
  return row ? row.data : null;
}

// ---------- Fotos del pizarrón ----------

/** Fotos de una clase, en orden de minuto. */
export async function getPhotosOfClass(classId) {
  const list = await getAll('photos', 'classId', classId);
  return list.sort((a, b) => a.atMs - b.atMs || a.createdAt - b.createdAt);
}

export async function getPhotoBlob(photoId) {
  const row = await get('photoBlobs', photoId);
  return row ? row.data : null;
}

/** Guarda la foto y su imagen grande juntas: entran las dos o ninguna. */
export function addPhoto(rec, data) {
  return withTx(['photos', 'photoBlobs'], 'readwrite', (tx) => {
    tx.objectStore('photos').put(rec);
    tx.objectStore('photoBlobs').put({ photoId: rec.id, data });
  });
}

export function deletePhoto(photoId) {
  return withTx(['photos', 'photoBlobs'], 'readwrite', (tx) => {
    tx.objectStore('photos').delete(photoId);
    tx.objectStore('photoBlobs').delete(photoId);
  });
}

/** Borra una clase con todos sus segmentos, audio, trozos, texto, apuntes, pendientes, tarjetas, fotos y preguntas. */
export async function deleteClass(classId) {
  const segs = await getAll('segments', 'classId', classId);
  const chunkKeys = [];
  for (const s of segs) {
    const db = await openDB();
    chunkKeys.push(...(await reqToPromise(db.transaction('chunks').objectStore('chunks').index('segmentId').getAllKeys(s.id))));
  }
  const [items, cards, photoKeys, asks] = await Promise.all([
    getAll('items', 'classId', classId), getAll('study', 'classId', classId),
    getAll('photos', 'classId', classId).then((l) => l.map((x) => x.id)), getAll('asks', 'classId', classId),
  ]);
  await withTx(['classes', 'segments', 'audio', 'chunks', 'transcripts', 'notes', 'items', 'study', 'photos', 'photoBlobs', 'asks'], 'readwrite', (tx) => {
    for (const a of asks) tx.objectStore('asks').delete(a.id);
    for (const k of photoKeys) {
      tx.objectStore('photos').delete(k);
      tx.objectStore('photoBlobs').delete(k);
    }
    for (const s of segs) {
      tx.objectStore('segments').delete(s.id);
      tx.objectStore('audio').delete(s.id);
      tx.objectStore('transcripts').delete(s.id);
    }
    for (const k of chunkKeys) tx.objectStore('chunks').delete(k);
    tx.objectStore('notes').delete(classId);
    for (const it of items) tx.objectStore('items').delete(it.id);
    for (const c of cards) tx.objectStore('study').delete(c.id);
    tx.objectStore('classes').delete(classId);
  });
}

export function uid() {
  return crypto.randomUUID();
}
