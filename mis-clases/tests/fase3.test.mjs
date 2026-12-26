// Fase 3: transcripción con Whisper (Groq simulado), cola persistente y reintentos.
// Requiere ffmpeg para crear los audios de prueba.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch, newContext, ready, idbAll } from './helpers.mjs';
import { hasFfmpeg, media } from './media.mjs';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
const ACAO = { 'access-control-allow-origin': '*' };
const VOCAB = 'Porfiriato, Madero, Plan de Ayala';
let srv, browser;

before(async () => {
  if (SKIP) return;
  srv = await startServer();
  browser = await launch(await makeFakeAudio(12));
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

// ---------- Groq simulado ----------

/** Lee los campos del formulario multipart que manda la app. */
function parseMultipart(req) {
  const boundary = /boundary=(.+)$/.exec(req.headers()['content-type'])[1];
  const raw = req.postDataBuffer().toString('latin1');
  const out = {};
  for (const part of raw.split('--' + boundary).slice(1, -1)) {
    const sep = part.indexOf('\r\n\r\n');
    const head = part.slice(0, sep);
    const body = part.slice(sep + 4, -2);
    const name = /name="([^"]+)"/.exec(head)[1];
    const file = /filename="([^"]+)"/.exec(head);
    out[name] = file
      ? { filename: file[1], size: Buffer.byteLength(body, 'latin1'), type: (/content-type: (.+)/i.exec(head) || [])[1] }
      : Buffer.from(body, 'latin1').toString('utf8');
  }
  return out;
}

const seg = (start, end, text, extra = {}) => ({ start, end, text, no_speech_prob: 0.01, avg_logprob: -0.2, compression_ratio: 1.3, ...extra });

/** Respuesta verbose_json de una parte: dos párrafos (pausa larga entre 9 s y 20 s). */
function reply(n, extra = []) {
  const segments = [
    seg(0, 4, ` Parte ${n}: primera idea.`),
    seg(5, 9, ` Parte ${n}: segunda idea.`),
    seg(20, 26, ` Parte ${n}: tercera idea tras una pausa.`),
    ...extra,
  ];
  return { task: 'transcribe', language: 'spanish', duration: 600, text: segments.map((s) => s.text).join(''), segments };
}

/**
 * Intercepta Groq. plan(call, calls) decide la respuesta:
 * undefined = normal · 'abort' = se corta la red · 'hang' = nunca responde · { status, body }.
 */
async function mockGroq(ctx, plan = () => undefined) {
  const calls = [];
  await ctx.route('https://api.groq.com/openai/v1/models', (route) => route.fulfill({
    status: 200, contentType: 'application/json', headers: ACAO,
    body: JSON.stringify({ data: [{ id: 'whisper-large-v3' }, { id: 'whisper-large-v3-turbo' }] }),
  }));
  await ctx.route('https://api.groq.com/openai/v1/audio/transcriptions', async (route) => {
    const fields = parseMultipart(route.request());
    const n = Number(/parte-(\d+)/.exec(fields.file.filename)[1]);
    const call = { ...fields, n, auth: route.request().headers().authorization };
    calls.push(call);
    const action = plan(call, calls);
    if (action === 'abort') return route.abort('connectionreset');
    if (action === 'hang') return; // la petición se queda colgada
    const { status = 200, body = reply(n) } = action || {};
    await route.fulfill({ status, contentType: 'application/json', headers: ACAO, body: JSON.stringify(body) }).catch(() => {});
  });
  return calls;
}

// ---------- Utilidades ----------

async function setup({ query = '?prueba', key = 'gsk_prueba', vocab = VOCAB, plan, ctxOpts } = {}) {
  const ctx = await newContext(browser, { timezoneId: 'America/Mexico_City', ...ctxOpts });
  await ctx.grantPermissions(['microphone', 'clipboard-read', 'clipboard-write']);
  const calls = await mockGroq(ctx, plan);
  const p = await ctx.newPage();
  await p.goto(srv.base + query);
  await ready(p);
  // Estas pruebas son de la transcripción: los apuntes (fase 4) se prueban aparte.
  await p.evaluate(async () => (await import('./js/db.js')).setSetting('autoNotes', false));
  const base = p.url().split('#')[0];
  await p.goto(base + '#/materias');
  await p.getByLabel('Nombre de la materia').fill('Historia');
  if (vocab) await p.getByLabel('Palabras difíciles de la materia').fill(vocab);
  await p.getByRole('button', { name: 'Agregar materia' }).click();
  await p.getByText('Español · 0 clases').waitFor();
  if (key) await saveKey(p, base, key);
  return { ctx, p, calls, base };
}

async function saveKey(p, base, key) {
  await p.goto(base + '#/ajustes');
  await p.locator('#groq-key').fill(key);
  await p.getByRole('button', { name: 'Guardar y probar' }).click();
  await p.getByText(/Clave válida/).waitFor();
}

async function importAudio(p, base, name) {
  await p.goto(base + '#/importar');
  await p.locator('#import-file').setInputFiles(media(name));
  await p.getByRole('button', { name: 'Importar clase' }).click();
  await p.waitForURL(/#\/clase\//, { timeout: 120_000 });
  await p.getByRole('heading', { name: 'Transcripción' }).waitFor();
}

/** Errores de consola, sin los avisos de red que Chromium imprime solo (401, 500, red cortada). */
const realErrors = (ctx) => ctx.errors.filter((e) => !/Failed to load resource/.test(e));

const fmt = (s) => {
  const t = Math.floor(s);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(t / 60))}:${p(t % 60)}`;
};

async function noHorizontalScroll(p, label) {
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= 360, `${label} mide ${w}px de ancho`);
}

// ---------- Pruebas ----------

test('funciones: filtro de ruido, párrafos, marcas y contexto para Whisper', { skip: SKIP }, async () => {
  const { ctx, p } = await setup({ key: '' });
  const r = await p.evaluate(async () => {
    const t = await import('./js/transcriber.js');
    const db = await import('./js/db.js');
    const s = (start, end, text, x = {}) => ({ start, end, text, no_speech_prob: 0.02, avg_logprob: -0.3, compression_ratio: 1.4, ...x });
    const clean = t.cleanSegments([
      s(0, 3, ' Hoy vemos la Revolución.'),
      s(3, 6, ' ', {}),
      s(6, 9, ' Gracias por ver.', { no_speech_prob: 0.5 }),
      s(9, 12, ' Subtítulos realizados por la comunidad de Amara.org'),
      s(12, 15, ' algo inaudible', { no_speech_prob: 0.92, avg_logprob: -1.1 }),
      s(15, 18, ' sí sí sí sí sí sí sí sí sí sí sí sí', { compression_ratio: 3.6 }),
      s(18, 30, ' Mi primo me dijo suscríbete al canal de historia, y ahí aprendí sobre el Plan de Ayala y Zapata.'),
    ]);
    const paras = t.groupParagraphs([
      s(0, 4, 'a'), s(5, 9, 'b'), // juntos
      s(20, 26, 'c'.repeat(300)), // pausa de 11 s → nuevo párrafo
      s(26.5, 40, 'x'.repeat(310)), // pasaría de 600 caracteres → nuevo
      s(40.5, 100, 'd'), // se une (73.5 s)
      s(100.5, 130, 'e'), // pasaría de 90 s → nuevo
    ]);
    const marked = [...t.markedParagraphs([{ start: 0, end: 9 }, { start: 20, end: 26 }], [{ atMs: 2000 }, { atMs: 24000 }])];
    const lost = [...t.markedParagraphs([{ start: 0, end: 9 }], [{ atMs: 80000 }])];

    // Contexto: vocabulario (máx. 250) + final de la parte anterior, sin cortar palabras.
    const prevText = Array.from({ length: 300 }, (_, i) => `palabra${i}`).join(' ');
    await db.put('segments', { id: 'p0', classId: 'cx', index: 0, status: 'saved' });
    await db.put('segments', { id: 'p1', classId: 'cx', index: 1, status: 'saved' });
    await db.put('transcripts', { segmentId: 'p0', classId: 'cx', index: 0, text: prevText, segments: [] });
    const longVocab = 'v'.repeat(300);
    const prompt = await t.buildPrompt({ id: 'p1', classId: 'cx', index: 1 }, { vocab: longVocab });
    const first = await t.buildPrompt({ id: 'p0', classId: 'cx', index: 0 }, { vocab: '' });
    const groq = await import('./js/groq.js');
    const wait = async (msg) => (await groq.toGroqError(new Response(JSON.stringify({ error: { message: msg } }), { status: 429 }))).retryAfterS;
    const waits = [await wait('Please try again in 7.66s.'), await wait('Please try again in 250ms.'), await wait('Please try again in 7m32.5s. Need more tokens?'), await wait('try again in 1h2m3s'), await wait('Rate limit reached')];
    return { waits, kept: clean.kept.map((x) => x.text), removed: clean.removed.map((x) => x.reason), paras: paras.map((x) => [x.start, x.end, x.text.length]), marked, lost, prompt, first };
  });
  assert.deepEqual(r.waits.map((x) => (x == null ? x : Math.round(x * 1000) / 1000)), [7.66, 0.25, 452.5, 3723, null]);
  assert.deepEqual(r.kept, ['Hoy vemos la Revolución.', 'Mi primo me dijo suscríbete al canal de historia, y ahí aprendí sobre el Plan de Ayala y Zapata.']);
  assert.deepEqual(r.removed, ['frase inventada', 'frase inventada', 'silencio', 'repetición']);
  assert.deepEqual(r.paras.map((x) => [x[0], x[1]]), [[0, 9], [20, 26], [26.5, 100], [100.5, 130]]);
  assert.deepEqual(r.marked, [0, 1]);
  assert.deepEqual(r.lost, [], 'una marca lejos de todo texto no marca nada');
  assert.ok(r.prompt.length <= 600, `prompt de ${r.prompt.length} caracteres`);
  assert.ok(r.prompt.startsWith('v'.repeat(250) + '. palabra'), 'vocabulario recortado a 250 y luego palabras completas');
  assert.ok(r.prompt.endsWith('palabra299'), 'termina con lo último que se dijo');
  assert.equal(r.first, undefined, 'la primera parte sin vocabulario no manda prompt');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('importar 25 min: transcribe las 3 partes en orden, con idioma, vocabulario y contexto', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({
    plan: (c) => (c.n === 3
      ? { body: reply(3, [seg(290, 295, ' Subtítulos realizados por la comunidad de Amara.org', { no_speech_prob: 0.6, avg_logprob: -0.4 })]) }
      : undefined),
  });
  await importAudio(p, base, 'clase-25min.m4a');
  await p.getByText('Texto completo · 3 partes').waitFor({ timeout: 60_000 });

  // Lo que recibió Groq
  const segs = (await idbAll(p, 'segments')).sort((a, b) => a.index - b.index);
  assert.equal(segs.length, 3);
  assert.deepEqual(calls.map((c) => c.n), [1, 2, 3], 'una petición por parte, en orden');
  for (const [i, c] of calls.entries()) {
    assert.equal(c.model, 'whisper-large-v3');
    assert.equal(c.language, 'es');
    assert.equal(c.response_format, 'verbose_json');
    assert.equal(c.temperature, '0');
    assert.equal(c.auth, 'Bearer gsk_prueba');
    assert.equal(c.file.filename, `parte-${i + 1}.m4a`);
    assert.equal(c.file.type, 'audio/mp4');
    assert.equal(c.file.size, segs[i].sizeBytes, 'se manda el audio completo de la parte');
  }
  assert.equal(calls[0].prompt, VOCAB);
  assert.equal(calls[1].prompt, `${VOCAB}. Parte 1: primera idea. Parte 1: segunda idea. Parte 1: tercera idea tras una pausa.`);

  // Lo que se guardó: tiempos absolutos de la clase y la frase inventada aparte
  const trs = (await idbAll(p, 'transcripts')).sort((a, b) => a.index - b.index);
  assert.equal(trs.length, 3);
  assert.ok(segs.every((s) => s.transcriptStatus === 'done'));
  const off = segs.map((s) => s.startOffsetMs / 1000);
  assert.ok(Math.abs(off[1] - 600) < 1, `la parte 2 empieza en ${off[1]} s`);
  assert.equal(trs[1].segments[0].start, Math.round(off[1] * 100) / 100);
  assert.equal(trs[2].removed.length, 1);
  assert.match(trs[2].removed[0].text, /Amara/);
  assert.equal(trs[2].removed[0].reason, 'frase inventada');

  // Lo que se ve
  const times = await p.locator('.para-time').allTextContents();
  assert.deepEqual(times, off.flatMap((o) => [fmt(o), fmt(o + 20)]));
  assert.ok(!(await p.locator('#tr-text .paras').textContent()).includes('Amara'));
  await p.getByText('1 frase descartada como ruido').waitFor();
  assert.equal(await p.locator('#audio-box').evaluate((d) => d.open), false, 'con texto, el audio se pliega');

  // Tocar un minuto abre el audio y reproduce esa parte
  await p.locator('.para-time').nth(2).click();
  await p.locator('#audio-box[open]').waitFor();
  // (Chromium de pruebas no reproduce AAC; la reproducción real se prueba en fase 1.1 con webm.)
  await p.locator('.segment.is-target[data-index="1"]').waitFor();

  // Copiar texto
  await p.getByRole('button', { name: 'Copiar texto' }).click();
  await p.getByText('Texto copiado.').waitFor();
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(clip, /^Historia — /);
  assert.ok(clip.includes('[00:00] Parte 1: primera idea. Parte 1: segunda idea.'), clip.slice(0, 200));

  // Una marca "Importante" en 10:23 resalta el párrafo de ese momento
  const [cls] = await idbAll(p, 'classes');
  await p.evaluate(async ([id, atMs]) => {
    const db = await import('./js/db.js');
    await db.update('classes', id, (c) => ({ ...c, marks: [{ id: 'm1', atMs, createdAt: Date.now() }] }));
  }, [cls.id, Math.round((off[1] + 23) * 1000)]);
  await p.reload();
  await ready(p);
  await p.locator('.para[data-starred="1"]').waitFor();
  assert.equal(await p.locator('.para[data-starred="1"]').count(), 1);
  assert.match(await p.locator('.para[data-starred="1"]').textContent(), /Parte 2: tercera idea/);

  // Pantallas a 360 px (iPhone pequeño) y la lista con el estado
  await p.setViewportSize({ width: 360, height: 780 });
  await noHorizontalScroll(p, 'detalle con transcripción');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/transcripcion-360.png`, fullPage: true });
  await p.goto(base + '#/');
  await p.locator('.tr-mini', { hasText: 'Texto listo' }).waitFor();
  await noHorizontalScroll(p, 'inicio');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/inicio-texto-360.png`, fullPage: true });
  await p.goto(base + '#/ajustes');
  await p.locator('#auto-transcribe').waitFor();
  await noHorizontalScroll(p, 'ajustes');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/ajustes-360.png`, fullPage: true });
  await p.goto(base + '#/materias');
  await p.getByLabel('Palabras difíciles de la materia').waitFor();
  await noHorizontalScroll(p, 'materias');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/materias-360.png`, fullPage: true });
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('sin clave: la clase espera sin perder nada y empieza sola al guardar la clave', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({ key: '' });
  await importAudio(p, base, 'nota-corta.m4a');
  await p.getByText('Esperando tu clave de Groq').waitFor();
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/sin-clave-390.png`, fullPage: true });
  assert.equal(calls.length, 0);
  assert.equal((await idbAll(p, 'segments'))[0].transcriptStatus, 'queued');
  const classUrl = p.url();
  await p.goto(base + '#/');
  await p.locator('.tr-mini', { hasText: 'Falta la clave de Groq · 0/1' }).waitFor();
  await p.goto(classUrl);

  await p.getByRole('link', { name: 'Ir a Ajustes' }).click();
  await p.locator('#groq-key').fill('gsk_prueba');
  await p.getByRole('button', { name: 'Guardar y probar' }).click();
  await p.getByText(/Clave válida/).waitFor();
  await p.goto(classUrl);
  await p.getByText('Texto completo · 1 parte').waitFor({ timeout: 20_000 });
  assert.equal(calls.length, 1);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('errores: red cortada, límite 429 y error 500 se reintentan; al final se puede reintentar sin perder nada', { skip: SKIP }, async () => {
  const script = ['abort', { status: 429, body: { error: { message: 'Rate limit reached for model whisper-large-v3. Please try again in 1.5s.' } } },
    { status: 500, body: { error: { message: 'internal' } } }, { status: 500, body: { error: { message: 'internal' } } }];
  const { ctx, p, calls, base } = await setup({ plan: (c, all) => script[all.length - 1] });
  await p.evaluate(() => {
    window.__blocked = [];
    window.__mc.transcriber.addEventListener('change', (e) => window.__blocked.push(e.detail.blocked));
  });
  const size = (await import('node:fs')).statSync(media('nota-corta.m4a')).size;
  await importAudio(p, base, 'nota-corta.m4a');
  await p.getByText('1 parte sin transcribir por un error').waitFor({ timeout: 20_000 });
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/error-390.png`, fullPage: true });
  assert.equal(calls.length, 4, 'red cortada + 429 + 500 + 500');
  assert.ok((await p.evaluate(() => window.__blocked)).includes('rate'), 'esperó por el límite');
  const [s] = await idbAll(p, 'segments');
  assert.equal(s.transcriptStatus, 'error');
  assert.equal(s.transcriptAttempts, 3, 'el 429 no cuenta como intento fallido');
  assert.match(s.transcriptError.message, /problema temporal \(500\)/);
  const audio = await idbAll(p, 'audio');
  assert.equal(audio.length, 1);
  assert.equal(audio[0].data.byteLength, size, 'el audio sigue intacto');
  await p.getByText('El audio sigue guardado').waitFor();

  await p.getByRole('button', { name: 'Reintentar' }).click();
  await p.getByText('Texto completo · 1 parte').waitFor({ timeout: 20_000 });
  assert.equal(calls.length, 5);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('clave revocada (401): se detiene sin marcar error ni repetir; al corregirla sigue', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({
    key: 'gsk_mala',
    plan: (c) => (c.auth === 'Bearer gsk_mala' ? { status: 401, body: { error: { message: 'Invalid API Key' } } } : undefined),
  });
  await importAudio(p, base, 'nota-corta.m4a');
  await p.getByText('La clave de Groq no funciona').waitFor({ timeout: 20_000 });
  await p.getByRole('link', { name: 'Ir a Ajustes' }).waitFor();
  await p.waitForTimeout(500);
  assert.equal(calls.length, 1, 'no insiste con una clave mala');
  assert.equal((await idbAll(p, 'segments'))[0].transcriptStatus, 'queued', 'sigue en la cola, no en error');

  const classUrl = p.url();
  await saveKey(p, base, 'gsk_buena');
  await p.goto(classUrl);
  await p.getByText('Texto completo · 1 parte').waitFor({ timeout: 20_000 });
  assert.equal(calls.at(-1).auth, 'Bearer gsk_buena');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('sin internet: espera y sigue sola al volver la conexión', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup();
  await ctx.setOffline(true);
  await importAudio(p, base, 'nota-corta.m4a');
  await p.getByText('Esperando internet').waitFor({ timeout: 20_000 });
  assert.equal(calls.length, 0);
  await ctx.setOffline(false);
  await p.getByText('Texto completo · 1 parte').waitFor({ timeout: 20_000 });
  assert.equal(calls.length, 1);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('se cierra la app a media cola: al volver sigue sola, sin repetir lo ya hecho', { skip: SKIP }, async () => {
  let hung = false;
  const { ctx, p, calls, base } = await setup({
    plan: (c) => { if (c.n === 2 && !hung) { hung = true; return 'hang'; } return undefined; },
  });
  await importAudio(p, base, 'clase-25min.m4a');
  await p.waitForFunction(() => document.querySelector('#tr-status')?.textContent.includes('1 de 3'), null, { timeout: 30_000 });
  // Groq ya recibió la parte 2 y está "pensando" cuando se cierra la app.
  for (let i = 0; i < 100 && calls.length < 2; i++) await p.waitForTimeout(100);
  assert.equal(calls.length, 2);
  const working = (await idbAll(p, 'segments')).find((s) => s.index === 1);
  assert.equal(working.transcriptStatus, 'working');

  await p.reload(); // como si iOS cerrara la app
  await ready(p);
  await p.getByText('Texto completo · 3 partes').waitFor({ timeout: 30_000 });
  assert.deepEqual(calls.map((c) => c.n), [1, 2, 2, 3], 'la parte 1 no se repite');
  assert.equal((await idbAll(p, 'transcripts')).length, 3);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('si Groq responde sin "segments", el texto igual se muestra', { skip: SKIP }, async () => {
  const { ctx, p, base } = await setup({ plan: () => ({ body: { text: ' Hoy vimos el Porfiriato completo.', duration: 200 } }) });
  await importAudio(p, base, 'nota-corta.m4a');
  await p.getByText('Texto completo · 1 parte').waitFor({ timeout: 20_000 });
  await p.locator('.para', { hasText: 'Hoy vimos el Porfiriato completo.' }).waitFor();
  assert.deepEqual(await p.locator('.para-time').allTextContents(), ['00:00']);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('borrar una clase mientras se transcribe no deja restos', { skip: SKIP }, async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const { ctx, p, base } = await setup();
  // Groq "piensa" hasta que la clase ya se borró
  const calls = [];
  await ctx.unroute('https://api.groq.com/openai/v1/audio/transcriptions');
  await ctx.route('https://api.groq.com/openai/v1/audio/transcriptions', async (route) => {
    calls.push(parseMultipart(route.request()));
    await gate;
    await route.fulfill({ status: 200, contentType: 'application/json', headers: ACAO, body: JSON.stringify(reply(1)) }).catch(() => {});
  });
  await importAudio(p, base, 'nota-corta.m4a');
  for (let i = 0; i < 100 && calls.length < 1; i++) await p.waitForTimeout(100);
  assert.equal(calls.length, 1);
  await p.getByRole('button', { name: 'Borrar clase' }).click();
  await p.locator('dialog').getByRole('button', { name: 'Borrar' }).click();
  await p.waitForURL(/#\/$/);
  release();
  await p.waitForFunction(() => !window.__mc.transcriber.state.running, null, { timeout: 10_000 });
  assert.deepEqual(await idbAll(p, 'segments'), []);
  assert.deepEqual(await idbAll(p, 'transcripts'), []);
  assert.deepEqual(await idbAll(p, 'classes'), []);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('"mientras grabo": cada parte se transcribe durante la clase', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({ query: '?segundos=4&prueba' });
  await p.goto(base + '#/ajustes');
  await p.locator('#auto-transcribe').selectOption('live');
  await p.goto(base + '#/grabar');
  await p.getByRole('button', { name: 'Empezar a grabar' }).click();
  await p.getByRole('button', { name: 'Sí, tengo permiso' }).click();
  await p.getByRole('button', { name: 'Pausar' }).waitFor();

  await p.waitForFunction(() => window.__mc.session.recorder?.state === 'recording');
  await p.waitForTimeout(9500);
  const during = await idbAll(p, 'transcripts');
  assert.ok(during.length >= 1, 'ya hay texto mientras sigue grabando');
  assert.equal(await p.evaluate(() => window.__mc.session.recorder.state), 'recording');

  await p.getByRole('button', { name: 'Terminar', exact: true }).click();
  await p.locator('dialog').getByRole('button', { name: 'Terminar' }).click();
  await p.waitForURL(/#\/clase\//);
  const segs = await idbAll(p, 'segments');
  await p.getByText(`Texto completo · ${segs.length} partes`).waitFor({ timeout: 20_000 });
  assert.equal(calls.length, segs.length, 'cada parte una sola vez');
  for (const c of calls) {
    const s = segs.find((x) => x.index === c.n - 1);
    assert.equal(c.file.filename, `parte-${c.n}.${s.ext}`);
    assert.equal(c.file.size, s.sizeBytes);
  }
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('actualización: una base de la versión 0.2 se migra sin perder nada', { skip: SKIP }, async () => {
  const ctx = await newContext(browser);
  const calls = await mockGroq(ctx);
  const p = await ctx.newPage();
  await p.goto(srv.base + 'no-existe.html'); // mismo origen, sin cargar la app
  await p.evaluate(() => new Promise((resolve, reject) => {
    const r = indexedDB.open('mis-clases', 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      db.createObjectStore('subjects', { keyPath: 'id' }).createIndex('createdAt', 'createdAt');
      const classes = db.createObjectStore('classes', { keyPath: 'id' });
      classes.createIndex('subjectId', 'subjectId'); classes.createIndex('startedAt', 'startedAt'); classes.createIndex('status', 'status');
      const segments = db.createObjectStore('segments', { keyPath: 'id' });
      segments.createIndex('classId', 'classId'); segments.createIndex('status', 'status');
      db.createObjectStore('audio', { keyPath: 'segmentId' });
      db.createObjectStore('chunks', { keyPath: 'id', autoIncrement: true }).createIndex('segmentId', 'segmentId');
      db.createObjectStore('settings', { keyPath: 'key' });
    };
    r.onsuccess = () => {
      const db = r.result;
      const tx = db.transaction(['subjects', 'classes', 'segments', 'audio', 'settings'], 'readwrite');
      const t = Date.UTC(2026, 11, 7, 15, 0);
      tx.objectStore('subjects').put({ id: 's1', name: 'Francés', lang: 'fr', color: '#2c5d8f', createdAt: t });
      tx.objectStore('classes').put({ id: 'c1', subjectId: 's1', title: 'Le passé composé', startedAt: t, endedAt: t + 300000, durationMs: 300000, segmentCount: 1, status: 'done', source: 'recording' });
      tx.objectStore('segments').put({ id: 'g1', classId: 'c1', index: 0, startedAt: t, startOffsetMs: 0, status: 'saved', mime: 'audio/mp4', ext: 'm4a', sizeBytes: 4000, durationMs: 300000 });
      tx.objectStore('audio').put({ segmentId: 'g1', data: new Uint8Array(4000).fill(7).buffer });
      tx.objectStore('settings').put({ key: 'groqKey', value: 'gsk_vieja' });
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => reject(tx.error);
    };
    r.onerror = () => reject(r.error);
  }));

  await p.goto(srv.base);
  await ready(p);
  await p.getByText('Le passé composé').waitFor();
  const info = await p.evaluate(() => new Promise((resolve) => {
    const r = indexedDB.open('mis-clases');
    r.onsuccess = () => {
      const db = r.result;
      const out = { version: db.version, stores: [...db.objectStoreNames], segIdx: [...db.transaction('segments').objectStore('segments').indexNames] };
      db.close();
      resolve(out);
    };
  }));
  assert.ok(info.version >= 2, `versión ${info.version}`);
  for (const st of ['transcripts', 'notes', 'items', 'study']) assert.ok(info.stores.includes(st), `falta la store ${st}`);
  assert.ok(info.stores.includes('transcripts'));
  assert.ok(info.segIdx.includes('transcriptStatus'));
  const audio = await idbAll(p, 'audio');
  assert.equal(audio[0].data.byteLength, 4000, 'el audio de antes sigue');
  assert.equal((await idbAll(p, 'settings')).find((s) => s.key === 'groqKey').value, 'gsk_vieja', 'la clave sigue');

  // Las clases viejas no se mandan solas: se transcriben al pedirlo, en su idioma.
  await p.getByText('Le passé composé').click();
  await p.getByText('Esta clase todavía no se ha transcrito.').waitFor();
  assert.equal(calls.length, 0);
  await p.getByRole('button', { name: 'Transcribir' }).click();
  await p.getByText('Texto completo · 1 parte').waitFor({ timeout: 20_000 });
  assert.equal(calls[0].language, 'fr');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
