// Fase 17 (0.17.0): sincronizar entre dispositivos con un repositorio privado de GitHub.
// Dos "dispositivos" (contextos del navegador) comparten un GitHub simulado en memoria.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, launch, makeFakeAudio, newContext, ready, idbAll } from './helpers.mjs';
import { seedClass, seedSubject, seedItems, seedNotes, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { createFakeGitHub, TOKEN } from './github-mock.mjs';
import {
  stableStringify, hashRecord, plan, buildChangedFiles, filesNeeded, nextBase, parseRepo, tokenLooksValid,
  parseFile, buildFile, fileOf, isTransient, batchBySize, ROOT,
} from '../app/js/syncCore.js';
import { gitBlobSha, toBase64 } from '../app/js/sync.js';

const SHOTS = process.env.SHOTS_DIR;
let srv, browser;

before(async () => {
  srv = await startServer();
  browser = await launch(await makeFakeAudio(4));
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

// ── Lógica pura ──

test('huella: el orden de las claves no cambia el resultado', () => {
  const a = { id: 'x', b: [1, { z: 1, a: 2 }], c: 'ñ', u: undefined };
  const b = { c: 'ñ', b: [1, { a: 2, z: 1 }], id: 'x' };
  assert.equal(stableStringify(a), stableStringify(b));
  assert.equal(hashRecord(a), hashRecord(b));
  assert.notEqual(hashRecord(a), hashRecord({ ...b, c: 'n' }));
  // Lo que viaja por JSON (y vuelve) da la misma huella.
  assert.equal(hashRecord(JSON.parse(JSON.stringify(a))), hashRecord(a));
});

test('identificador de Git: igual que git hash-object', async () => {
  assert.equal(await gitBlobSha(new TextEncoder().encode('hello\n')), 'ce013625030ba8dba906f756967f9e9ca394464a');
  assert.equal(toBase64(new TextEncoder().encode('Mis Clases ñ')), Buffer.from('Mis Clases ñ').toString('base64'));
});

const E = (store, rec, extra = {}) => ({ store, rec, h: hashRecord(rec), file: fileOf(store, rec), transient: isTransient(store, rec), ...extra });

test('plan: quién cambió decide qué se sube y qué se baja', () => {
  const cls = { id: 'c1', title: 'Álgebra', status: 'done' };
  const cls2 = { ...cls, title: 'Álgebra lineal' };
  const item = { id: 'i1', classId: 'c1', title: 'Tarea', status: 'confirmed' };
  const L = (...xs) => new Map(xs.map((x) => [`${x.store}:${x.rec.id}`, x]));
  const base = { 'classes:c1': [hashRecord(cls), hashRecord(cls), fileOf('classes', cls)] };

  // Nada cambió.
  let p = plan({ local: L(E('classes', cls)), remote: L(E('classes', cls)), base });
  assert.deepEqual([p.apply.length, p.push.length], [0, 0]);
  // Solo aquí: se sube. Solo allá: se baja.
  p = plan({ local: L(E('classes', cls2)), remote: L(E('classes', cls)), base });
  assert.deepEqual([p.apply.length, p.push.length], [0, 1]);
  p = plan({ local: L(E('classes', cls)), remote: L(E('classes', cls2)), base });
  assert.deepEqual([p.apply.length, p.push.length], [1, 0]);
  // Nuevo aquí y nuevo allá (sin base).
  p = plan({ local: L(E('items', item)), remote: new Map(), base: {} });
  assert.equal(p.push[0].k, 'items:i1');
  p = plan({ local: new Map(), remote: L(E('items', item)), base: {} });
  assert.equal(p.apply[0].k, 'items:i1');
  // Borrado aquí sin cambios allá: se borra del repo. Borrado allá: se borra aquí.
  p = plan({ local: new Map(), remote: L(E('classes', cls)), base });
  assert.equal(p.push[0].L, undefined);
  p = plan({ local: L(E('classes', cls)), remote: new Map(), base });
  assert.equal(p.apply[0].R, undefined);
  // Los dos cambiaron: gana el más reciente.
  const seen = { 'classes:c1': 2000 };
  p = plan({ local: L(E('classes', cls2)), remote: L(E('classes', { ...cls, title: 'Otro' }, { t: 3000 })), base, seen });
  assert.equal(p.apply.length, 1, 'el del repo es más nuevo');
  assert.equal(p.conflicts, 1);
  p = plan({ local: L(E('classes', cls2)), remote: L(E('classes', { ...cls, title: 'Otro' }, { t: 1000 })), base, seen });
  assert.equal(p.push.length, 1, 'el de aquí es más nuevo');
  // Uno borró y el otro editó: gana la edición (nunca se pierde lo editado).
  p = plan({ local: new Map(), remote: L(E('classes', cls2, { t: 1 })), base, seen });
  assert.ok(p.apply[0].R, 'se recupera la edición del repo');
  p = plan({ local: L(E('classes', cls2)), remote: new Map(), base, seen });
  assert.ok(p.push[0].L, 'se vuelve a subir la edición de aquí');
  // Iguales en los dos lados: solo se actualiza la base.
  p = plan({ local: L(E('classes', cls2)), remote: L(E('classes', cls2)), base });
  assert.equal(p.same.length, 1);
});

test('plan: lo que está a medias no se sube ni se pisa', () => {
  const rec = { id: 'c9', status: 'recording' };
  const p = plan({ local: new Map([['classes:c9', E('classes', rec)]]), remote: new Map([['classes:c9', E('classes', { id: 'c9', status: 'done' }, { t: 9e12 })]]), base: {} });
  assert.deepEqual([p.apply.length, p.push.length], [0, 0]);
  assert.equal(isTransient('segments', { transcriptStatus: 'working' }), true);
  assert.equal(isTransient('segments', { status: 'saved', transcriptStatus: 'done' }), false);
  assert.equal(isTransient('notes', { status: 'queued' }), true);
  assert.equal(isTransient('photos', { reading: { status: 'working' } }), true);
  assert.equal(isTransient('guides', { overview: { status: 'done' } }), false);
});

test('archivos: una foto que cambia de clase sale de un archivo y entra al otro', () => {
  const ph = { id: 'f1', classId: 'A', atMs: 1 };
  const moved = { ...ph, classId: 'B' };
  const fA = fileOf('photos', ph);
  const fB = fileOf('photos', moved);
  assert.equal(fA, `${ROOT}/clases/A.json`);
  const remote = new Map([['photos:f1', { ...E('photos', ph), t: 1 }]]);
  const remoteFiles = new Map([[fA, new Map([['photos:f1', { d: ph, t: 1 }], ['classes:A', { d: { id: 'A' }, t: 1 }]])]]);
  const push = [{ k: 'photos:f1', L: E('photos', moved) }];
  assert.deepEqual([...filesNeeded({ push, remote, base: {} })].sort(), [fA, fB].sort());
  const out = buildChangedFiles({ push, remote, remoteFiles, base: {}, now: 5 });
  assert.deepEqual(parseFile(out.get(fA)).map((r) => r.k), ['classes:A']);
  assert.deepEqual(parseFile(out.get(fB)).map((r) => r.k), ['photos:f1']);
  // Borrar lo último de un archivo lo quita del repo.
  const gone = buildChangedFiles({ push: [{ k: 'classes:A' }, { k: 'photos:f1' }], remote: new Map([['classes:A', { file: fA }], ['photos:f1', { file: fA }]]), remoteFiles, base: {} });
  assert.equal(gone.get(fA), null);
  // La base nueva recuerda las huellas.
  const nb = nextBase({ base: {}, apply: [], push, same: [], drop: [] });
  assert.deepEqual(nb['photos:f1'], [hashRecord(moved), hashRecord(moved), fB]);
});

test('archivos: formato, versiones y lotes', () => {
  const text = buildFile([{ k: 'b', t: 2, d: { id: 'b' } }, { k: 'a', t: 1, d: { id: 'a' } }]);
  assert.deepEqual(parseFile(text).map((r) => r.k), ['a', 'b'], 'ordenado: mismo contenido, mismo archivo');
  assert.throws(() => parseFile('{"app":"mis-clases","formato":99,"registros":[]}'), /más nueva/);
  assert.throws(() => parseFile('no es json'), /dañado/);
  assert.throws(() => parseFile('{"app":"otra"}'), /no son de Mis Clases/);
  assert.deepEqual(batchBySize([5, 5, 5, 20, 1], (x) => x, 10), [[5, 5], [5], [20], [1]]);
});

test('repositorio y llave: lo que escribe el usuario', () => {
  assert.equal(parseRepo('emilio/mis-clases-datos').full, 'emilio/mis-clases-datos');
  assert.equal(parseRepo(' https://github.com/emilio/datos.git/ ').full, 'emilio/datos');
  assert.equal(parseRepo('github.com/emilio/datos').repo, 'datos');
  assert.equal(parseRepo('solo-un-nombre'), null);
  assert.equal(parseRepo('a/b/c'), null);
  assert.equal(tokenLooksValid(TOKEN), true);
  assert.equal(tokenLooksValid('ghp_' + 'a'.repeat(36)), true);
  assert.equal(tokenLooksValid('gsk_' + 'a'.repeat(40)), false, 'la clave de Groq no es una llave de GitHub');
  assert.equal(tokenLooksValid('github_pat_corta'), false);
});

// ── En el navegador: dos dispositivos ──

async function device(gh, opts = {}) {
  const ctx = await newContext(browser, { timezoneId: 'America/Mexico_City', ...opts });
  await gh.attach(ctx);
  const p = await ctx.newPage();
  await p.goto(srv.base + '?prueba');
  await ready(p);
  return { ctx, p };
}

async function connectUI(p, repo = 'emilio/mis-clases-datos', token = TOKEN) {
  await p.evaluate(() => { location.hash = '#/ajustes'; });
  await p.locator('#sync-repo').fill(repo);
  await p.locator('#sync-token').fill(token);
  await p.locator('#btn-sync-connect').click();
}

const syncNow = (p) => p.evaluate(async () => (await import('./js/sync.js')).syncNow({ reason: 'prueba' }));
const status = (p) => p.evaluate(async () => (await import('./js/sync.js')).getStatus());

async function seedDeviceA(p) {
  const subjectId = await seedSubject(p, 'Historia');
  const classId = await seedClass(p, { title: 'Revolución Mexicana', lines: [[0, 10, 'La Revolución empezó en 1910.'], [12, 20, 'Madero llamó a levantarse.']] });
  await seedNotes(p, classId, { resumen: 'Inicio de la Revolución.', temas: [], recalco: [], preguntas: [{ q: '¿Cuándo empezó?', a: 'En 1910' }], quiz: [] });
  const [itemId] = await seedItems(p, [{ classId, title: 'Ensayo de Madero', in: 3 }]);
  const photoId = await p.evaluate(async (classId) => {
    const db = await import('./js/db.js');
    const id = db.uid();
    const bytes = new Uint8Array(3000).map((_, i) => (i * 7) % 256);
    await db.addPhoto({ id, classId, atMs: 5000, createdAt: Date.now(), thumb: 'data:image/jpeg;base64,AAAA', width: 10, height: 10, bytes: 3000, reading: null }, bytes.buffer);
    return id;
  }, classId);
  await p.evaluate(async (subjectId) => {
    const db = await import('./js/db.js');
    await db.setSetting('schedule', [{ id: 's1', subjectId, day: 1, start: '08:00', end: '09:30' }]);
    await db.setSetting('groqKey', 'gsk_secreto_de_prueba_1234');
  }, subjectId);
  return { subjectId, classId, itemId, photoId };
}

test('sincronización: un dispositivo sube, el otro recibe todo menos el audio', async () => {
  const gh = createFakeGitHub();
  const A = await device(gh);
  const ids = await seedDeviceA(A.p);
  // Una clase que se está grabando no viaja.
  const recId = await A.p.evaluate(async () => {
    const db = await import('./js/db.js');
    const id = db.uid();
    await db.put('classes', { id, subjectId: null, title: 'Grabando', startedAt: Date.now(), status: 'recording' });
    return id;
  });

  await connectUI(A.p);
  await A.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });
  assert.match(await A.p.locator('#sync-state').innerText(), /Al día/);

  const files = gh.files();
  const paths = [...files.keys()].sort();
  assert.ok(paths.includes(`${ROOT}/LEEME.md`), 'el repositorio vacío se inicia con un LEEME');
  assert.ok(paths.includes(`${ROOT}/general.json`));
  assert.ok(paths.includes(`${ROOT}/clases/${ids.classId}.json`));
  assert.ok(paths.includes(`${ROOT}/fotos/${ids.photoId}.jpg`));
  assert.ok(!paths.some((x) => x.includes(recId)), 'la clase que se graba no se sube');
  assert.equal(files.get(`${ROOT}/fotos/${ids.photoId}.jpg`).length, 3000);
  const everything = [...files.values()].map((b) => b.toString('latin1')).join('\n');
  assert.ok(!everything.includes('gsk_secreto'), 'la clave de Groq nunca sale del dispositivo');
  assert.ok(!everything.includes(TOKEN.slice(12)), 'la llave de GitHub nunca va en el repositorio');
  const keys = gh.json(`${ROOT}/clases/${ids.classId}.json`).registros.map((r) => r.k.split(':')[0]);
  for (const s of ['classes', 'segments', 'transcripts', 'notes', 'items', 'photos']) assert.ok(keys.includes(s), `falta ${s}`);
  assert.ok(!keys.includes('audio'), 'el audio no viaja');
  assert.ok(gh.json(`${ROOT}/general.json`).registros.some((r) => r.k === 'settings:schedule'), 'el horario sí viaja');
  assert.ok(gh.log.every((e) => !('x-github-api-version' in e.headers)), 'solo cabeceras que GitHub permite por CORS');
  const commitsA = gh.commits.size;
  assert.equal(commitsA, 2, 'LEEME + un solo commit con todo');

  // Segundo dispositivo.
  const B = await device(gh);
  await connectUI(B.p);
  await B.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });
  assert.match(await B.p.locator('#sync-state').innerText(), /llegaron/);
  const [classes, transcripts, notes, items, photos, blobs, audio] = await Promise.all(
    ['classes', 'transcripts', 'notes', 'items', 'photos', 'photoBlobs', 'audio'].map((s) => idbAll(B.p, s)));
  assert.deepEqual(classes.map((c) => c.title), ['Revolución Mexicana']);
  assert.equal(transcripts.length, 1);
  assert.equal(notes[0].result.resumen, 'Inicio de la Revolución.');
  assert.equal(items[0].title, 'Ensayo de Madero');
  assert.equal(photos[0].id, ids.photoId);
  assert.equal(blobs[0].data.byteLength, 3000);
  assert.equal(audio.length, 0, 'el audio se queda en el dispositivo donde se grabó');
  const sched = await B.p.evaluate(async () => (await import('./js/db.js')).getSetting('schedule'));
  assert.equal(sched[0].start, '08:00');
  assert.equal(await B.p.evaluate(async () => (await import('./js/db.js')).getSetting('groqKey', null)), null);
  assert.equal(gh.commits.size, commitsA, 'recibir no crea commits');

  // La clase se abre en B: texto sí, audio no.
  await B.p.evaluate((id) => { location.hash = `#/clase/${id}`; }, ids.classId);
  await B.p.getByText('Madero llamó a levantarse.').waitFor();
  assert.equal(await B.p.locator('audio').count(), 0);

  // Sin cambios: una vuelta solo lee (no crea commits).
  const before = gh.writes();
  await syncNow(A.p);
  await syncNow(B.p);
  assert.equal(gh.writes(), before, 'sin cambios no se escribe nada');

  // Editar en B y ver el cambio en A.
  await B.p.evaluate(async (id) => {
    const db = await import('./js/db.js');
    await db.update('items', id, (x) => ({ ...x, title: 'Ensayo de Madero (5 cuartillas)' }));
    await db.update('classes', (await db.getAll('classes'))[0].id, (c) => ({ ...c, jots: [{ id: 'j1', atMs: 3000, text: 'Ojo: entra en el examen', createdAt: Date.now() }] }));
  }, ids.itemId);
  await syncNow(B.p);
  await syncNow(A.p);
  const itemsA = await idbAll(A.p, 'items');
  assert.equal(itemsA[0].title, 'Ensayo de Madero (5 cuartillas)');
  const clsA = (await idbAll(A.p, 'classes')).find((c) => c.id === ids.classId);
  assert.equal(clsA.jots[0].text, 'Ojo: entra en el examen');
  assert.ok((await idbAll(A.p, 'audio')).length >= 1, 'A conserva su audio');

  // Borrar en A: desaparece en B (y del repo), sin tocar la otra clase de A que se graba.
  await A.p.evaluate(async (id) => (await import('./js/db.js')).deleteClass(id), ids.classId);
  await syncNow(A.p);
  assert.ok(![...gh.files().keys()].some((x) => x.includes(ids.classId)), 'el archivo de la clase se borra del repo');
  assert.ok(![...gh.files().keys()].some((x) => x.includes(ids.photoId)), 'y su foto también');
  await syncNow(B.p);
  assert.equal((await idbAll(B.p, 'classes')).length, 0);
  assert.equal((await idbAll(B.p, 'photoBlobs')).length, 0);
  assert.equal((await idbAll(B.p, 'items')).length, 0);
  assert.equal((await idbAll(A.p, 'classes')).filter((c) => c.id === recId).length, 1);

  assert.deepEqual(realErrors(A.ctx), []);
  assert.deepEqual(realErrors(B.ctx), []);
  await A.ctx.close();
  await B.ctx.close();
});

test('sincronización: los dos editan lo mismo sin internet, gana el cambio más reciente', async () => {
  const gh = createFakeGitHub();
  const A = await device(gh);
  const subjectId = await seedSubject(A.p, 'Física');
  const [itemId] = await seedItems(A.p, [{ title: 'Problemas 1 a 10', subjectId, in: 2 }]);
  await connectUI(A.p);
  await A.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });
  const B = await device(gh);
  await connectUI(B.p);
  await B.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });

  gh.offline = true;
  const edit = (p, title) => p.evaluate(async ([id, title]) => (await import('./js/db.js')).update('items', id, (x) => ({ ...x, title })), [itemId, title]);
  await edit(A.p, 'Problemas 1 a 12');
  await syncNow(A.p); // sin internet: anota cuándo vio el cambio
  const st = await status(A.p);
  assert.equal(st.ok, false);
  assert.equal(st.kind, 'network');
  assert.equal((await idbAll(A.p, 'items'))[0].title, 'Problemas 1 a 12', 'sin internet no se pierde nada');
  await new Promise((r) => setTimeout(r, 30));
  await edit(B.p, 'Problemas 1 a 15');
  await syncNow(B.p);
  gh.offline = false;

  await syncNow(A.p); // A sube primero su cambio (más viejo)
  await syncNow(B.p); // B tiene el más reciente: gana
  await syncNow(A.p);
  assert.equal((await idbAll(A.p, 'items'))[0].title, 'Problemas 1 a 15');
  assert.equal((await idbAll(B.p, 'items'))[0].title, 'Problemas 1 a 15');
  const finalStatus = await status(B.p);
  assert.equal(finalStatus.ok, true);
  assert.equal(finalStatus.conflicts, 1);
  await A.ctx.close();
  await B.ctx.close();
});

test('sincronización: errores de GitHub sin perder nada', async () => {
  // Repositorio público: no se conecta.
  const pub = createFakeGitHub({ isPrivate: false });
  const P = await device(pub);
  await connectUI(P.p);
  await P.p.locator('#sync-status[data-kind="error"]').waitFor();
  assert.match(await P.p.locator('#sync-status').innerText(), /público/);
  assert.equal(await P.p.evaluate(async () => (await import('./js/db.js')).getSetting('syncToken', null)), null, 'no guarda la llave');
  // Llave que no parece de GitHub.
  await P.p.locator('#sync-token').fill('gsk_' + 'x'.repeat(40));
  await P.p.locator('#btn-sync-connect').click();
  assert.match(await P.p.locator('#sync-status').innerText(), /no parece de GitHub/);
  // Llave rechazada (401).
  await P.p.locator('#sync-token').fill('github_pat_' + 'Z'.repeat(60));
  await P.p.locator('#btn-sync-connect').click();
  await P.p.locator('#sync-status', { hasText: 'no aceptó la llave' }).waitFor();
  await P.ctx.close();

  // Otro dispositivo sube justo antes que este: se reintenta y queda encima.
  const gh = createFakeGitHub();
  const A = await device(gh);
  await seedSubject(A.p, 'Química');
  await connectUI(A.p);
  await A.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });
  await seedSubject(A.p, 'Biología');
  gh.beforePatch = () => gh.commitFiles({ 'otra-cosa.txt': 'hola' });
  await syncNow(A.p);
  assert.equal((await status(A.p)).ok, true);
  assert.ok(gh.files().has('otra-cosa.txt'), 'se conserva lo del otro dispositivo');
  const subjects = gh.json(`${ROOT}/general.json`).registros.filter((r) => r.k.startsWith('subjects:')).map((r) => r.d.name).sort();
  assert.deepEqual(subjects, ['Biología', 'Química']);
  assert.ok(gh.log.some((e) => e.method === 'PATCH' && e.status === 422), 'hubo un choque y se resolvió');

  // Límite de GitHub (403 con retry-after): avisa y no borra nada.
  await seedSubject(A.p, 'Geografía');
  gh.failNext = { status: 403, times: 1, headers: { 'retry-after': '120', 'x-ratelimit-remaining': '0' }, match: (e) => e.method === 'GET' };
  await syncNow(A.p);
  let st = await status(A.p);
  assert.equal(st.kind, 'rate');
  assert.ok(st.lastOk, 'recuerda cuándo estuvo al día');
  await A.p.evaluate(() => { location.hash = '#/'; });
  await A.p.evaluate(() => { location.hash = '#/ajustes'; });
  await A.p.locator('#sync-state[data-kind="warn"]').waitFor();
  assert.match(await A.p.locator('#sync-state').innerText(), /esperar/);
  // GitHub caído al crear el commit: nada a medias.
  gh.failNext = { status: 502, times: 1, match: (e) => e.path.endsWith('/git/commits') && e.method === 'POST' };
  await syncNow(A.p);
  st = await status(A.p);
  assert.equal(st.kind, 'server');
  assert.equal((await idbAll(A.p, 'subjects')).length, 3);
  await syncNow(A.p);
  assert.equal((await status(A.p)).ok, true);
  assert.equal(gh.json(`${ROOT}/general.json`).registros.filter((r) => r.k.startsWith('subjects:')).length, 3);

  // Desconectar: se borra la llave de aquí, los datos se quedan.
  await A.p.locator('#btn-sync-disconnect').click();
  await A.p.locator('dialog[open] button', { hasText: 'Desconectar' }).click();
  await A.p.locator('#btn-sync-connect').waitFor();
  assert.equal(await A.p.evaluate(async () => (await import('./js/db.js')).getSetting('syncToken', null)), null);
  assert.equal((await idbAll(A.p, 'subjects')).length, 3);
  assert.deepEqual(realErrors(A.ctx).filter((e) => !/fallo simulado|502|403/.test(e)), []);
  await A.ctx.close();
});

test('sincronización: llegan cambios y la pantalla de inicio se actualiza sola', async () => {
  const gh = createFakeGitHub();
  const A = await device(gh);
  await seedSubject(A.p, 'Historia');
  await connectUI(A.p);
  await A.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });
  const B = await device(gh);
  await connectUI(B.p);
  await B.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });
  await B.p.evaluate(() => { location.hash = '#/'; });
  await B.p.locator('#main').waitFor();
  await seedClass(A.p, { title: 'Clase nueva desde el iPhone', lines: [[0, 5, 'Hola.']] });
  await syncNow(A.p);
  await syncNow(B.p);
  await B.p.getByText('Clase nueva desde el iPhone').first().waitFor({ timeout: 5000 });
  await A.ctx.close();
  await B.ctx.close();
});

test('tarjeta de sincronizar: 360 px, claro y oscuro, contraste AA', async () => {
  const gh = createFakeGitHub();
  for (const scheme of ['light', 'dark']) {
    const D = await device(gh, { viewport: { width: 360, height: 780 }, colorScheme: scheme });
    await D.p.evaluate(() => { location.hash = '#/ajustes'; });
    const card = D.p.locator('#sync-card');
    await card.waitFor();
    await card.locator('summary').click();
    await noHorizontalScroll(D.p, `Ajustes (sincronizar, ${scheme})`);
    assert.deepEqual(await contrastIssues(D.p), [], `contraste sin conectar (${scheme})`);
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/sync-setup-${scheme}.png` });
    await D.p.locator('#sync-repo').fill('emilio/mis-clases-datos');
    await D.p.locator('#sync-token').fill(TOKEN);
    await D.p.locator('#btn-sync-connect').click();
    await D.p.locator('#sync-state[data-kind="ok"]').waitFor({ timeout: 15000 });
    await noHorizontalScroll(D.p, `Ajustes (sincronizado, ${scheme})`);
    assert.deepEqual(await contrastIssues(D.p), [], `contraste conectado (${scheme})`);
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/sync-ok-${scheme}.png` });
    assert.deepEqual(realErrors(D.ctx), []);
    await D.ctx.close();
  }
});
