// Lógica pura de la sincronización (sin red ni IndexedDB): se prueba en Node.
//
// Cómo funciona:
// - Cada registro (una clase, una parte, un pendiente…) tiene una clave
//   "store:id" y una huella (hash de su JSON con las claves ordenadas).
// - La "base" guarda, por clave, la huella que tenía en el repo (r) y en este
//   dispositivo (l) la última vez que quedaron iguales.
// - Comparando la base con lo de aquí y lo del repo se sabe quién cambió
//   (fusión a tres bandas). Si cambiaron los dos, gana el cambio más reciente;
//   si uno borró y el otro editó, gana la edición: nunca se pierde lo editado.
// - Lo que está "en proceso" (grabando, transcribiendo, haciendo apuntes…)
//   no se sube ni se pisa hasta que termina.

// Cada canal usa su propia carpeta en el repo de datos, para que la DEV y la
// estable no se mezclen aunque las conectes al mismo repositorio. La DEV se
// queda con "mis-clases" (la que ya usaba): cambiarla haría creer a quien ya
// sincronizaba que todo se borró en el repo.
export const IS_DEV = typeof location !== 'undefined' && location.pathname.includes('/dev/');
export const ROOT = IS_DEV ? 'mis-clases' : 'mis-clases-estable';
export const FORMAT = 1;

/** Stores que viajan (todo menos el audio, sus trozos y los ajustes de cada dispositivo). */
export const STORES = ['subjects', 'classes', 'segments', 'transcripts', 'notes', 'items', 'study', 'photos', 'asks', 'guides'];
export const KEY_PATH = { subjects: 'id', classes: 'id', segments: 'id', transcripts: 'segmentId', notes: 'classId', items: 'id', study: 'id', photos: 'id', asks: 'id', guides: 'id' };
/** Ajustes que son datos tuyos (no del dispositivo). */
export const SYNCED_SETTINGS = ['schedule'];
/** Orden para aplicar lo que llega: primero lo que otros registros necesitan. */
export const APPLY_ORDER = ['settings', 'subjects', 'classes', 'segments', 'transcripts', 'notes', 'items', 'study', 'photos', 'photoBlob', 'asks', 'guides'];

export function keyOf(store, rec) {
  if (store === 'settings') return `settings:${rec.key}`;
  return `${store}:${rec[KEY_PATH[store]]}`;
}

export function splitKey(key) {
  const i = key.indexOf(':');
  return { store: key.slice(0, i), id: key.slice(i + 1) };
}

/** Archivo del repo donde vive un registro. */
export function fileOf(store, rec) {
  if (store === 'photoBlob') return `${ROOT}/fotos/${rec.photoId}.jpg`;
  if (store === 'classes') return `${ROOT}/clases/${rec.id}.json`;
  if (rec && rec.classId && store !== 'subjects' && store !== 'guides' && store !== 'settings') return `${ROOT}/clases/${rec.classId}.json`;
  return `${ROOT}/general.json`;
}

export const isPhotoPath = (p) => p.startsWith(`${ROOT}/fotos/`) && p.endsWith('.jpg');
export const isDataPath = (p) => p.startsWith(`${ROOT}/`) && p.endsWith('.json');
export const photoIdOfPath = (p) => p.slice(`${ROOT}/fotos/`.length, -4);

/** ¿Está a medias? (no se sube ni se reemplaza hasta que termine) */
export function isTransient(store, rec) {
  if (!rec) return false;
  switch (store) {
    case 'classes': return rec.status === 'recording' || rec.status === 'importing';
    case 'segments': return rec.status === 'open' || rec.transcriptStatus === 'queued' || rec.transcriptStatus === 'working';
    case 'notes': return rec.status === 'queued' || rec.status === 'working';
    case 'asks': return rec.status === 'working';
    case 'guides': return !!(rec.overview && rec.overview.status === 'working');
    case 'photos': return !!(rec.reading && rec.reading.status === 'working');
    default: return false;
  }
}

/** JSON con las claves ordenadas: el mismo registro da el mismo texto en cualquier dispositivo. */
export function stableStringify(value) {
  return JSON.stringify(value, (_k, v) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const out = {};
      for (const k of Object.keys(v).sort()) out[k] = v[k];
      return out;
    }
    return v;
  });
}

/** Huella rápida de 53 bits (cyrb53) en hexadecimal. */
export function hashString(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

export const hashRecord = (rec) => hashString(stableStringify(rec));
/** Las fotos nunca cambian de contenido: basta saber si están. */
export const PHOTO_HASH = 'foto';

/** Texto del archivo de datos (ordenado: mismo contenido, mismo archivo). */
export function buildFile(entries) {
  const registros = [...entries].sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0)).map((e) => ({ k: e.k, t: e.t, d: e.d }));
  return `${JSON.stringify({ app: 'mis-clases', formato: FORMAT, registros }, null, 0)}\n`;
}

/** Lee un archivo de datos del repo. Devuelve [] si no es nuestro o es de un formato más nuevo. */
export function parseFile(text) {
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Un archivo del repositorio está dañado (no es JSON válido).'); }
  if (!data || data.app !== 'mis-clases' || !Array.isArray(data.registros)) throw new Error('El repositorio tiene archivos que no son de Mis Clases.');
  if (data.formato > FORMAT) throw new Error('Tus datos se guardaron con una versión más nueva de Mis Clases. Actualiza la app en este dispositivo.');
  return data.registros.filter((r) => r && typeof r.k === 'string' && r.d && typeof r.d === 'object');
}

/**
 * Decide qué hacer con cada registro.
 * local:  Map clave → { store, rec, h, file, transient }
 * remote: Map clave → { store, rec|undefined, h, t, file }   (rec undefined = no descargado)
 * base:   { clave: [hRepo, hLocal, archivo] }
 * seen:   { clave: momento en que se vio el cambio local por primera vez }
 * Devuelve { apply, push, del, keep, conflicts }:
 *  - apply: registros del repo que se guardan aquí (o se borran aquí si rec es null)
 *  - push:  registros de aquí que se suben (rec null = se borran del repo)
 *  - same:  claves iguales en los dos lados (solo actualizar la base)
 *  - drop:  claves borradas en los dos lados (solo quitar de la base)
 */
export function plan({ local, remote, base, seen = {}, now = Date.now(), blocked = new Set() }) {
  const keys = new Set([...local.keys(), ...remote.keys(), ...Object.keys(base)]);
  const apply = [];
  const push = [];
  const same = [];
  const drop = [];
  let conflicts = 0;
  for (const k of keys) {
    const L = local.get(k);
    const R = remote.get(k);
    const B = base[k];
    // A medias aquí, o de una clase que se está grabando: esperar a que termine.
    if ((L && L.transient) || blocked.has(k)) continue;
    const lChanged = L ? !B || L.h !== B[1] : !!B;
    const rChanged = R ? !B || R.h !== B[0] : !!B;
    if (!lChanged && !rChanged) continue;
    if (lChanged && !rChanged) { push.push({ k, L }); continue; }
    if (!lChanged && rChanged) { apply.push({ k, R }); continue; }
    // Cambiaron los dos.
    if (!L && !R) { drop.push(k); continue; }
    if (L && R && L.h === R.h) { same.push({ k, L, R }); continue; }
    conflicts++;
    if (!L) { apply.push({ k, R }); continue; } // aquí se borró, allá se editó: gana la edición
    if (!R) { push.push({ k, L }); continue; } // allá se borró, aquí se editó: gana la edición
    const lt = seen[k] || now;
    const rt = R.t || 0;
    if (rt > lt) apply.push({ k, R });
    else push.push({ k, L });
  }
  return { apply, push, same, drop, conflicts };
}

/**
 * Arma el contenido nuevo de los archivos que hay que reescribir.
 * remoteFiles: Map archivo → Map clave → { d, t }  (contenido actual del repo, ya descargado)
 * Devuelve Map archivo → texto | null (null = borrar el archivo).
 */
export function buildChangedFiles({ push, remote, remoteFiles, base, seen = {}, now = Date.now() }) {
  const touched = new Set();
  const moved = new Map(); // clave → archivo destino (o null si se borra)
  for (const { k, L } of push) {
    if (k.startsWith('photoBlob:')) continue;
    if (L) touched.add(L.file);
    const R = remote.get(k);
    if (R) touched.add(R.file);
    else if (base[k] && base[k][2]) touched.add(base[k][2]);
    moved.set(k, L || null);
  }
  const out = new Map();
  for (const file of touched) {
    const entries = new Map();
    const current = remoteFiles.get(file);
    if (current) for (const [k, e] of current) entries.set(k, { k, t: e.t, d: e.d });
    for (const [k, L] of moved) {
      if (!L) { entries.delete(k); continue; }
      if (L.file === file) entries.set(k, { k, t: seen[k] || now, d: L.rec });
      else entries.delete(k); // se movió a otro archivo (p. ej. una foto que cambió de clase)
    }
    out.set(file, entries.size ? buildFile(entries.values()) : null);
  }
  return out;
}

/** Archivos cuyo contenido del repo hace falta para reescribirlos. */
export function filesNeeded({ push, remote, base }) {
  const need = new Set();
  for (const { k, L } of push) {
    if (k.startsWith('photoBlob:')) continue;
    if (L) need.add(L.file);
    const R = remote.get(k);
    if (R) need.add(R.file);
    else if (base[k] && base[k][2]) need.add(base[k][2]);
  }
  return need;
}

/** Base nueva tras una sincronización completa. */
export function nextBase({ base, apply, push, same, drop, skipped = new Set() }) {
  const out = { ...base };
  for (const { k, R } of apply) {
    if (skipped.has(k)) continue;
    if (R) out[k] = [R.h, R.h, R.file];
    else delete out[k];
  }
  for (const { k, L } of push) {
    if (skipped.has(k)) continue;
    if (L) out[k] = [L.h, L.h, L.file];
    else delete out[k];
  }
  for (const { k, L } of same) out[k] = [L.h, L.h, L.file];
  for (const k of drop) delete out[k];
  return out;
}

/** "usuario/repositorio" (acepta también el enlace completo de GitHub). */
export function parseRepo(text) {
  const t = String(text || '').trim().replace(/\/+$/, '').replace(/\.git$/i, '');
  const m = t.match(/^(?:https?:\/\/)?(?:www\.)?(?:github\.com\/)?([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100})$/);
  if (!m) return null;
  return { owner: m[1], repo: m[2], full: `${m[1]}/${m[2]}` };
}

/** Revisión rápida del formato de la llave (no comprueba que sirva). */
export function tokenLooksValid(token) {
  const t = String(token || '').trim();
  return /^(github_pat_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,})$/.test(t);
}

/** Reparte los archivos en lotes que no pasen de ~maxBytes por petición. */
export function batchBySize(items, size, maxBytes) {
  const out = [];
  let cur = [];
  let n = 0;
  for (const it of items) {
    const s = size(it);
    if (cur.length && n + s > maxBytes) { out.push(cur); cur = []; n = 0; }
    cur.push(it);
    n += s;
  }
  if (cur.length) out.push(cur);
  return out;
}
