// Sincronización entre tus dispositivos usando TU repositorio privado de GitHub.
// - La llave (token) y el nombre del repositorio se guardan solo en este
//   dispositivo (ajustes de IndexedDB). Nunca van en el código ni en el repo.
// - Viaja todo menos el audio: materias, clases, texto, apuntes, pendientes,
//   estudio, fotos, preguntas, guías y el horario.
// - Cada sincronización es un solo commit: archivos JSON por clase
//   (<carpeta>/clases/<id>.json), uno general y las fotos (<carpeta>/fotos/).
//   La carpeta es ROOT (syncCore.js): una por canal, la DEV y la estable no se mezclan.
// - Si falla internet o GitHub pone límite, no se borra nada: se reintenta.
// Documentación usada (REST de GitHub, API de Git): refs, commits, trees, blobs y contents.

import * as db from './db.js';
import {
  ROOT, STORES, SYNCED_SETTINGS, APPLY_ORDER, keyOf, splitKey, fileOf, isTransient, hashRecord, PHOTO_HASH,
  isDataPath, isPhotoPath, photoIdOfPath, parseFile, plan, filesNeeded, buildChangedFiles, nextBase, parseRepo, batchBySize,
} from './syncCore.js';

const API = 'https://api.github.com';
const LOCK = 'mis-clases-sincronizando';
const MAX_PHOTOS_PER_SYNC = 30; // GitHub limita las peticiones que crean contenido (80 por minuto)
const TREE_BATCH_BYTES = 1_500_000;
const REPO_CHECK_MS = 6 * 3600_000;

export const syncEvents = new EventTarget();

export class SyncError extends Error {
  constructor(message, kind, retryAfterMs = 0) {
    super(message);
    this.kind = kind;
    this.retryAfterMs = retryAfterMs;
  }
}

// ---------- Ajustes (solo en este dispositivo) ----------

export async function getConfig() {
  const [repo, token] = await Promise.all([db.getSetting('syncRepo', ''), db.getSetting('syncToken', '')]);
  const r = parseRepo(repo);
  return r && token ? { ...r, token } : null;
}

export async function getStatus() {
  return db.getSetting('syncStatus', null);
}

async function setStatus(status) {
  await db.setSetting('syncStatus', status);
  syncEvents.dispatchEvent(new CustomEvent('change', { detail: status }));
}

/** Guarda la conexión después de comprobar que el repositorio existe, es privado y la llave puede escribir. */
export async function connect({ repo, token }) {
  const r = parseRepo(repo);
  if (!r) throw new SyncError('Escribe el repositorio como usuario/nombre (por ejemplo emilio/mis-clases-datos).', 'config');
  const t = String(token || '').trim();
  if (!t) throw new SyncError('Pega tu llave de acceso de GitHub.', 'config');
  const api = client(t, r);
  const info = await api.get('');
  if (info.private !== true) throw new SyncError('Ese repositorio es público: cualquiera podría leer tus clases. Hazlo privado en GitHub (Settings → Danger Zone → Change visibility) o usa otro.', 'public');
  // Si los datos guardados eran de otro repositorio, se empieza de cero con este.
  const prev = await db.getSetting('syncState', null);
  if (prev && prev.repo !== r.full) await db.deleteSetting('syncState');
  await db.setSetting('syncRepo', r.full);
  await db.setSetting('syncToken', t);
  configured = true;
  return r.full;
}

/** Quita la llave de este dispositivo. Tus datos se quedan aquí y en el repositorio. */
export async function disconnect() {
  clearTimeout(timer);
  await db.deleteSetting('syncToken');
  await db.deleteSetting('syncState');
  await db.deleteSetting('syncSeen');
  await db.deleteSetting('syncStatus');
  configured = false;
  syncEvents.dispatchEvent(new CustomEvent('change', { detail: null }));
}

// ---------- Cliente de la API de GitHub ----------

function client(token, { owner, repo }) {
  const base = `${API}/repos/${owner}/${repo}`;
  async function call(method, path, body, { allow = [] } = {}) {
    let res;
    try {
      res = await fetch(base + path, {
        method,
        cache: 'no-store', // nunca una copia vieja de la rama
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      throw new SyncError('Sin conexión con GitHub. Se reintentará solo.', 'network');
    }
    if (allow.includes(res.status)) return { status: res.status };
    if (res.ok) return res.status === 204 ? {} : res.json();
    let msg = '';
    try { msg = (await res.json()).message || ''; } catch { /* sin cuerpo */ }
    const retry = Number(res.headers.get('retry-after')) * 1000;
    const reset = Number(res.headers.get('x-ratelimit-reset')) * 1000;
    if (res.status === 401) throw new SyncError('GitHub no aceptó la llave: puede estar mal copiada o vencida. Crea una nueva y pégala en Ajustes.', 'auth');
    if (res.status === 429 || (res.status === 403 && (res.headers.get('x-ratelimit-remaining') === '0' || retry || /rate limit/i.test(msg)))) {
      const wait = retry || (reset ? Math.max(60_000, reset - Date.now()) : 60_000);
      throw new SyncError('GitHub pidió esperar un poco (límite de uso). Se reintentará solo.', 'rate', wait);
    }
    if (res.status === 403) throw new SyncError('La llave no tiene permiso para escribir en ese repositorio. Revisa que tenga "Contents: Read and write" y que el repositorio esté elegido.', 'forbidden');
    if (res.status === 404 && path === '') throw new SyncError('No encuentro ese repositorio. Revisa el nombre, o que la llave tenga acceso a él.', 'notfound');
    if (res.status === 409 || res.status === 422) throw new SyncError(`GitHub rechazó el cambio (${res.status}${msg ? `: ${msg}` : ''}).`, 'conflict');
    if (res.status >= 500) throw new SyncError('GitHub tiene problemas en este momento. Se reintentará solo.', 'server');
    throw new SyncError(`GitHub respondió ${res.status}${msg ? `: ${msg}` : ''}.`, 'http');
  }
  return {
    get: (p, o) => call('GET', p, null, o),
    post: (p, b, o) => call('POST', p, b, o),
    patch: (p, b, o) => call('PATCH', p, b, o),
    put: (p, b, o) => call('PUT', p, b, o),
  };
}

// ---------- Utilidades ----------

const enc = new TextEncoder();
const dec = new TextDecoder();

export function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(b64) {
  const s = atob(String(b64).replace(/\s+/g, ''));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** El mismo identificador que Git le da a un archivo (SHA-1 de "blob <tamaño>\0<contenido>"). */
export async function gitBlobSha(bytes) {
  const head = enc.encode(`blob ${bytes.length}\0`);
  const all = new Uint8Array(head.length + bytes.length);
  all.set(head);
  all.set(bytes, head.length);
  const d = new Uint8Array(await crypto.subtle.digest('SHA-1', all));
  return [...d].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function pool(list, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => {
    while (i < list.length) await fn(list[i++]);
  }));
}

// Cede el turno a la pantalla de vez en cuando mientras se revisan muchos registros.
let lastYield = 0;
async function breathe() {
  if (performance.now() - lastYield < 30) return;
  await new Promise((r) => setTimeout(r, 0));
  lastYield = performance.now();
}

const LEEME = `# Datos de Mis Clases

Este repositorio guarda tus clases para tenerlas en todos tus dispositivos.
Lo escribe la app Mis Clases: no edites estos archivos a mano.

- \`clases/\`: una clase por archivo (texto, apuntes, pendientes, fotos…).
- \`general.json\`: materias, horario, guías y lo que no es de una sola clase.
- \`fotos/\`: las fotos del pizarrón.

El audio no se sube: se queda en el dispositivo donde grabaste.
Mantén este repositorio **privado**.
`;

// ---------- Lo de este dispositivo ----------

async function scanLocal() {
  const all = {};
  for (const s of STORES) all[s] = await db.getAll(s);
  const blockedClasses = new Set(all.classes.filter((c) => isTransient('classes', c)).map((c) => c.id));
  const busyPhotos = new Set(all.photos.filter((p) => isTransient('photos', p) || blockedClasses.has(p.classId)).map((p) => p.id));
  const local = new Map();
  for (const store of STORES) {
    for (const rec of all[store]) {
      const transient = isTransient(store, rec) || (store !== 'classes' && rec.classId && blockedClasses.has(rec.classId));
      local.set(keyOf(store, rec), { store, rec, h: hashRecord(rec), file: fileOf(store, rec), transient: !!transient });
      await breathe();
    }
  }
  for (const key of SYNCED_SETTINGS) {
    const row = await db.get('settings', key);
    if (row) local.set(keyOf('settings', row), { store: 'settings', rec: row, h: hashRecord(row), file: fileOf('settings', row), transient: false });
  }
  for (const id of await db.getAllKeys('photoBlobs')) {
    const rec = { photoId: id };
    local.set(`photoBlob:${id}`, { store: 'photoBlob', rec, h: PHOTO_HASH, file: fileOf('photoBlob', rec), transient: busyPhotos.has(id) });
  }
  return { local, blockedClasses };
}

// ---------- Aplicar lo que llega del repo ----------

async function applyOne(api, { k, R }, remoteFiles) {
  const { store, id } = splitKey(k);
  if (R) {
    if (store === 'photoBlob') {
      const blob = await api.get(`/git/blobs/${remoteFiles[R.file]}`);
      await db.put('photoBlobs', { photoId: id, data: fromBase64(blob.content).buffer });
    } else {
      await db.put(store, R.rec);
    }
    return;
  }
  // Se borró en otro dispositivo.
  if (store === 'classes') await db.deleteClass(id);
  else if (store === 'photos') await db.deletePhoto(id);
  else if (store === 'photoBlob') await db.del('photoBlobs', id);
  else if (store === 'segments') { await db.del('segments', id); await db.del('audio', id); }
  else if (store === 'settings') await db.deleteSetting(id);
  else await db.del(store, id);
}

const orderOf = (k) => APPLY_ORDER.indexOf(splitKey(k).store);

// ---------- Una vuelta completa ----------

async function fetchDataFile(api, sha) {
  const blob = await api.get(`/git/blobs/${sha}`);
  const text = dec.decode(fromBase64(blob.content));
  const map = new Map();
  for (const r of parseFile(text)) map.set(r.k, { d: r.d, t: r.t || 0 });
  return map;
}

async function syncOnce(cfg) {
  const api = client(cfg.token, cfg);
  const now = Date.now();
  let state = await db.getSetting('syncState', null);
  if (!state || state.repo !== cfg.full) state = { repo: cfg.full, base: {}, files: {}, head: null, tree: null, branch: null, checkedAt: 0 };

  // 1. El repositorio sigue siendo privado (se revisa cada pocas horas).
  if (!state.branch || now - state.checkedAt > REPO_CHECK_MS) {
    const info = await api.get('');
    if (info.private !== true) throw new SyncError('Tu repositorio de datos ya no es privado. Hazlo privado en GitHub para seguir sincronizando.', 'public');
    state.branch = info.default_branch || 'main';
    state.checkedAt = now;
  }
  const refPath = `/git/ref/heads/${encodeURIComponent(state.branch)}`;

  // 2. Último commit de la rama (un repositorio vacío se inicia con un LEEME).
  let ref = await api.get(refPath, { allow: [404, 409] });
  if (ref.status) {
    await api.put(`/contents/${ROOT}/LEEME.md`, { message: 'Mis Clases: crear la carpeta de datos', content: toBase64(enc.encode(LEEME)) });
    ref = await api.get(refPath);
  }
  const head = ref.object.sha;

  // 3. Qué archivos hay en el repo.
  let remoteFiles = state.files;
  let treeSha = state.tree;
  if (head !== state.head) {
    const commit = await api.get(`/git/commits/${head}`);
    treeSha = commit.tree.sha;
    const tree = await api.get(`/git/trees/${treeSha}?recursive=1`);
    if (tree.truncated) throw new SyncError('El repositorio es demasiado grande para leerlo de una vez.', 'http');
    remoteFiles = {};
    for (const e of tree.tree) if (e.type === 'blob' && (isDataPath(e.path) || isPhotoPath(e.path))) remoteFiles[e.path] = e.sha;
  }

  // 4. Descargar solo los archivos de datos que cambiaron desde la última vez.
  const fetched = new Map();
  const changedPaths = Object.keys(remoteFiles).filter((p) => isDataPath(p) && remoteFiles[p] !== state.files[p]);
  await pool(changedPaths, 4, async (p) => fetched.set(p, await fetchDataFile(api, remoteFiles[p])));

  const remote = new Map();
  for (const [p, recs] of fetched) {
    for (const [k, e] of recs) remote.set(k, { store: splitKey(k).store, rec: e.d, t: e.t, h: hashRecord(e.d), file: p });
  }
  for (const [k, b] of Object.entries(state.base)) {
    const f = b[2];
    if (remote.has(k) || !f || isPhotoPath(f) || fetched.has(f) || !(f in remoteFiles)) continue;
    remote.set(k, { store: splitKey(k).store, rec: undefined, t: 0, h: b[0], file: f }); // sin cambios: no hizo falta bajarlo
  }
  for (const p of Object.keys(remoteFiles)) {
    if (!isPhotoPath(p)) continue;
    const id = photoIdOfPath(p);
    remote.set(`photoBlob:${id}`, { store: 'photoBlob', rec: { photoId: id }, t: 0, h: PHOTO_HASH, file: p });
  }

  // 5. Lo de aquí y el plan.
  const { local, blockedClasses } = await scanLocal();
  const seen = (await db.getSetting('syncSeen', null)) || {};
  for (const [k, L] of local) if (!seen[k] && (!state.base[k] || state.base[k][1] !== L.h)) seen[k] = now;
  for (const k of Object.keys(state.base)) if (!local.has(k) && !seen[k]) seen[k] = now;
  await db.setSetting('syncSeen', seen);
  const blocked = new Set();
  for (const [k, R] of remote) if (R.rec && R.rec.classId && blockedClasses.has(R.rec.classId)) blocked.add(k);
  for (const id of blockedClasses) blocked.add(`classes:${id}`);
  const p = plan({ local, remote, base: state.base, seen, now, blocked });

  // 6. Bajar lo que falte para reescribir archivos.
  for (const f of filesNeeded({ push: p.push, remote, base: state.base })) {
    if (!fetched.has(f) && remoteFiles[f]) fetched.set(f, await fetchDataFile(api, remoteFiles[f]));
  }
  for (const { k, R } of p.apply) {
    if (R && R.rec === undefined && R.store !== 'photoBlob') {
      if (!fetched.has(R.file)) fetched.set(R.file, await fetchDataFile(api, remoteFiles[R.file]));
      const e = fetched.get(R.file).get(k);
      if (e) R.rec = e.d;
    }
  }

  // 7. Guardar aquí lo que llegó (primero lo que otros necesitan; los borrados al revés).
  const skipped = new Set();
  const puts = p.apply.filter((a) => a.R).sort((a, b) => orderOf(a.k) - orderOf(b.k));
  const dels = p.apply.filter((a) => !a.R).sort((a, b) => orderOf(b.k) - orderOf(a.k));
  for (const a of [...puts, ...dels]) {
    try {
      if (a.R && a.R.rec === undefined) { skipped.add(a.k); continue; }
      await applyOne(api, a, remoteFiles);
    } catch (err) {
      if (err instanceof SyncError && err.kind !== 'http') throw err;
      console.warn('No se pudo aplicar', a.k, err);
      skipped.add(a.k);
    }
  }

  // 8. Subir lo de aquí en un solo commit.
  const entries = [];
  const newFiles = { ...remoteFiles };
  let morePhotos = false;
  let photosSent = 0;
  for (const { k, L } of p.push) {
    if (!k.startsWith('photoBlob:')) continue;
    const id = splitKey(k).id;
    const path = fileOf('photoBlob', { photoId: id });
    if (!L) {
      if (remoteFiles[path]) { entries.push({ path, mode: '100644', type: 'blob', sha: null }); delete newFiles[path]; }
      continue;
    }
    if (photosSent >= MAX_PHOTOS_PER_SYNC) { skipped.add(k); morePhotos = true; continue; }
    const buf = await db.getPhotoBlob(id);
    if (!buf) { skipped.add(k); continue; }
    const blob = await api.post('/git/blobs', { content: toBase64(new Uint8Array(buf)), encoding: 'base64' });
    entries.push({ path, mode: '100644', type: 'blob', sha: blob.sha });
    newFiles[path] = blob.sha;
    photosSent++;
  }
  const remoteContents = new Map(fetched);
  const files = buildChangedFiles({ push: p.push, remote, remoteFiles: remoteContents, base: state.base, seen, now });
  const textEntries = [];
  for (const [path, text] of files) {
    if (text === null) {
      if (remoteFiles[path]) { entries.push({ path, mode: '100644', type: 'blob', sha: null }); delete newFiles[path]; }
      continue;
    }
    const bytes = enc.encode(text);
    const sha = await gitBlobSha(bytes);
    if (sha === remoteFiles[path]) continue; // ya estaba igual
    textEntries.push({ path, mode: '100644', type: 'blob', content: text, size: bytes.length });
    newFiles[path] = sha;
  }

  let newHead = head;
  let newTree = treeSha;
  if (entries.length || textEntries.length) {
    const batches = batchBySize(textEntries, (e) => e.size, TREE_BATCH_BYTES);
    if (!batches.length) batches.push([]);
    batches[0] = [...entries, ...batches[0]];
    for (const batch of batches) {
      const tree = await api.post('/git/trees', { base_tree: newTree, tree: batch.map(({ size, ...e }) => e) });
      newTree = tree.sha;
    }
    const n = p.push.length - skipped.size;
    const commit = await api.post('/git/commits', { message: `Mis Clases: sincronizar (${n} ${n === 1 ? 'cambio' : 'cambios'})`, tree: newTree, parents: [head] });
    try {
      await api.patch(`/git/refs/heads/${encodeURIComponent(state.branch)}`, { sha: commit.sha, force: false });
    } catch (err) {
      // Otro dispositivo subió algo justo ahora: se vuelve a empezar con lo nuevo.
      if (err.kind === 'conflict') return { retry: true };
      throw err;
    }
    newHead = commit.sha;
  }

  // 9. Recordar cómo quedó todo.
  state.base = nextBase({ base: state.base, ...p, skipped });
  state.files = newFiles;
  state.head = newHead;
  state.tree = newTree;
  await db.setSetting('syncState', state);
  const done = new Set([...p.apply, ...p.push].map((x) => x.k).filter((k) => !skipped.has(k)));
  for (const x of p.same) done.add(x.k);
  for (const k of p.drop) done.add(k);
  const keepSeen = {};
  for (const [k, t] of Object.entries(seen)) if (!done.has(k) && (local.get(k) || state.base[k])) keepSeen[k] = t;
  await db.setSetting('syncSeen', keepSeen);
  return {
    pulled: p.apply.filter((a) => !skipped.has(a.k)).length,
    pushed: p.push.filter((a) => !skipped.has(a.k)).length,
    conflicts: p.conflicts,
    more: morePhotos,
    skipped: skipped.size,
  };
}

// ---------- Motor: una sola sincronización a la vez ----------

let running = null;
let again = false;
let timer = null;
let failures = 0;
let configured = null;

export const isRunning = () => !!running;

/** Sincroniza ya. Si ya hay una en curso, se encadena otra al terminar. */
export function syncNow({ reason = 'manual' } = {}) {
  if (running) { again = true; return running; }
  clearTimeout(timer);
  timer = null;
  running = (async () => {
    const cfg = await getConfig();
    configured = !!cfg;
    if (!cfg) return null;
    syncEvents.dispatchEvent(new CustomEvent('start', { detail: { reason } }));
    const run = async () => {
      for (let i = 0; i < 4; i++) {
        const r = await syncOnce(cfg);
        if (!r.retry) return r;
      }
      throw new SyncError('Otro dispositivo está subiendo cambios al mismo tiempo. Se reintentará solo.', 'conflict');
    };
    try {
      const r = await (navigator.locks ? navigator.locks.request(LOCK, run) : run());
      failures = 0;
      await setStatus({ ok: true, at: Date.now(), pulled: r.pulled, pushed: r.pushed, conflicts: r.conflicts, more: r.more });
      if (r.pulled) syncEvents.dispatchEvent(new CustomEvent('pulled', { detail: r }));
      if (r.more || r.skipped) schedule(70_000); // quedan fotos por subir (límite de GitHub)
      return r;
    } catch (err) {
      const e = err instanceof SyncError ? err : new SyncError(err && err.message ? err.message : String(err), 'http');
      if (!(err instanceof SyncError)) console.error('Sincronización', err);
      failures++;
      const prev = (await getStatus()) || {};
      await setStatus({ ok: false, at: Date.now(), lastOk: prev.ok ? prev.at : prev.lastOk || null, error: e.message, kind: e.kind });
      // Reintento solo con lo que se arregla esperando (internet, límite, GitHub caído, otro dispositivo).
      if (['network', 'rate', 'server', 'conflict'].includes(e.kind)) {
        schedule(e.retryAfterMs || Math.min(15 * 60_000, 30_000 * 2 ** Math.min(failures - 1, 5)));
      }
      return null;
    }
  })().finally(() => {
    running = null;
    if (again) { again = false; schedule(1500); }
  });
  return running;
}

/** Pide una sincronización dentro de un rato (se juntan varios cambios en un solo commit). */
export function schedule(ms = 20_000) {
  if (configured === false) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { timer = null; syncNow({ reason: 'auto' }); }, ms);
}

/** Arranque automático: al abrir, al volver a la app, con internet de vuelta y cada pocos minutos. */
export function startAutoSync() {
  if (startAutoSync.started) return;
  startAutoSync.started = true;
  getConfig().then((cfg) => {
    configured = !!cfg;
    if (cfg) schedule(1500);
  });
  let lastVisible = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (!configured) return;
    if (document.visibilityState === 'hidden') {
      if (timer) syncNow({ reason: 'oculta' }); // subir lo pendiente antes de que iOS duerma la app
    } else if (Date.now() - lastVisible > 30_000) {
      schedule(800);
    }
    lastVisible = Date.now();
  });
  window.addEventListener('online', () => configured && schedule(1000));
  setInterval(() => {
    if (configured && document.visibilityState === 'visible' && !timer && !running) syncNow({ reason: 'periodica' });
  }, 4 * 60_000);
}
