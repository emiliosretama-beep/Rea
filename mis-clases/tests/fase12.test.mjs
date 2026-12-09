// Fase 12 (0.12.0): "Pregúntale a tu clase". Respuestas que salen solo de tus
// transcripciones, apuntes y fotos del pizarrón, con citas que llevan al minuto.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch } from './helpers.mjs';
import { setupWith, seedClass, seedSubject, seedNotes, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { hasFfmpeg } from './media.mjs';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
let srv, browser;

before(async () => {
  if (SKIP) return;
  srv = await startServer();
  browser = await launch(await makeFakeAudio(8));
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

// ── Lógica pura de "Pregúntale a tu clase" ──
const core = await import('../app/js/askCore.js');

const CLS = [
  { id: 'c1', title: 'Revolución Mexicana', subjectId: 's1', startedAt: 1000 },
  { id: 'c2', title: 'Independencia', subjectId: 's1', startedAt: 500 },
];
const SUBJ = [{ id: 's1', name: 'Historia' }];
const PARAS = new Map([
  ['c1', [{ start: 0, text: 'Hoy vemos la Revolución Mexicana.' }, { start: 75, text: 'Madero publicó el Plan de San Luis en 1910.' }, { start: 140, text: 'El examen es el viernes.' }]],
  ['c2', [{ start: 30, text: 'Hidalgo dio el grito de Dolores en 1810.' }]],
]);
const NOTES = [{ classId: 'c1', result: { resumen: 'Causas y primeros años de la revolución.', temas: [{ titulo: 'Maderismo', puntos: ['Plan de San Luis', 'No reelección'] }], recalco: [{ idea: 'Fecha clave 1910', cita: 'apréndanse 1910', atS: 80 }] } }];
const PHOTOS = [{ id: 'p1', classId: 'c1', atMs: 90_000, reading: { status: 'done', text: 'Plan de San Luis — 1910' } }, { id: 'p2', classId: 'c1', atMs: 1000, reading: null }];

test('askCore: términos de la pregunta sin acentos ni palabras vacías', () => {
  assert.deepEqual(core.queryTerms('¿Qué publicó Madero en 1910 y cuándo?'), ['publico', 'madero', '1910']);
  assert.deepEqual(core.queryTerms('  '), []);
});

test('askCore: raíces sin falsos parecidos', () => {
  assert.equal(core.matches('revolucionario', 'revolucion'), true);
  assert.equal(core.matches('clases', 'clase'), true);
  assert.equal(core.matches('claro', 'clase'), false);
  assert.equal(core.matches('tarde', 'tarea'), false);
  assert.equal(core.matches('19100', '1910'), false);
});

test('askCore: pasajes de texto, apuntes y pizarrón con su minuto', () => {
  const ps = core.buildPassages({ classes: CLS, subjects: SUBJ, paragraphsByClass: PARAS, notes: NOTES, photos: PHOTOS });
  const kinds = ps.reduce((m, p) => ((m[p.kind] = (m[p.kind] || 0) + 1), m), {});
  assert.deepEqual(kinds, { texto: 4, resumen: 1, apuntes: 2, pizarron: 1 });
  const board = ps.find((p) => p.kind === 'pizarron');
  assert.equal(board.atS, 90);
  assert.equal(board.photoId, 'p1');
  assert.equal(board.subject, 'Historia');
  assert.ok(ps.find((p) => p.text.includes('«apréndanse 1910»')).atS === 80);
});

test('askCore: fuentes ordenadas por clase y minuto, numeradas, con tope de caracteres', () => {
  const ps = core.buildPassages({ classes: CLS, subjects: SUBJ, paragraphsByClass: PARAS, notes: NOTES, photos: PHOTOS });
  const src = core.pickSources(ps, '¿Qué pasó en 1910?');
  assert.ok(src.length >= 2);
  assert.deepEqual(src.map((s) => s.n), src.map((_, i) => i + 1));
  for (let i = 1; i < src.length; i++) assert.ok(src[i - 1].startedAt <= src[i].startedAt);
  assert.ok(src.every((s) => !s.text.includes('Hidalgo')), 'no mete la clase que no habla de 1910');
  const tiny = core.pickSources(ps, '¿Qué pasó en 1910?', { maxChars: 50 });
  assert.ok(tiny.reduce((n, s) => n + s.text.length, 0) <= 50);
  assert.equal(core.pickSources(ps, 'zzzz fotosíntesis').length, 0);
});

test('askCore: en una sola clase, sin coincidencias, usa resumen y apuntes', () => {
  const ps = core.buildPassages({ classes: [CLS[0]], subjects: SUBJ, paragraphsByClass: PARAS, notes: NOTES, photos: PHOTOS });
  const src = core.pickSources(ps, '¿De qué trató?', { singleClass: true });
  assert.ok(src.length > 0);
  assert.ok(src.every((s) => s.kind === 'resumen' || s.kind === 'apuntes'));
});

test('askCore: la respuesta solo conserva citas que existen', () => {
  const sources = [{ n: 1 }, { n: 2 }];
  const ok = core.checkAnswer({ respuesta: 'Madero publicó el plan [1] en 1910 [7] [2] [1].', encontrado: true }, sources);
  assert.equal(ok.text, 'Madero publicó el plan [1] en 1910 [2] [1].');
  assert.deepEqual(ok.cited, [1, 2]);
  assert.equal(ok.found, true);
  assert.equal(ok.uncited, false);
  const none = core.checkAnswer({ respuesta: '', encontrado: true }, sources);
  assert.equal(none.text, core.NOT_FOUND);
  assert.equal(none.found, false);
  const loose = core.checkAnswer({ respuesta: 'Fue en 1910.', encontrado: true }, sources);
  assert.equal(loose.uncited, true);
  assert.equal(core.checkAnswer(null, sources).found, false);
});

test('askCore: partes de la respuesta para pintar citas', () => {
  assert.deepEqual(core.answerParts('A [1] y B [2].'), [{ text: 'A ' }, { n: 1 }, { text: ' y B ' }, { n: 2 }, { text: '.' }]);
  assert.deepEqual(core.answerParts('Sin citas'), [{ text: 'Sin citas' }]);
  assert.equal(core.mmss(75), '01:15');
  assert.equal(core.mmss(3725), '1:02:05');
});

test('askCore: el prompt pide responder solo con las fuentes y citar', () => {
  const p = core.askPrompt('¿Cuándo?', [{ n: 1, kind: 'texto', classTitle: 'X', subject: 'H', startedAt: 0, atS: 75, text: 'En 1910.' }]);
  const txt = typeof p === 'string' ? p : JSON.stringify(p);
  assert.match(txt, /\[1\]/);
  assert.match(txt, /En 1910\./);
  assert.match(txt, new RegExp(core.NOT_FOUND.replace(/\./g, '\\.')));
});

// ── Interfaz ──
const isAsk = (call) => /^Eres el asistente de estudio/.test(call.prompt);
const LINES = [
  [0, 3, 'Hoy vemos la Revolución Mexicana.'],
  [6, 9, 'Madero publicó el Plan de San Luis en 1910.'],
  [12, 15, 'El examen es el viernes.'],
];

/** Cambia el audio sembrado (bytes vacíos) por un WAV real para poder oírlo. */
function withWav(p, classId, seconds = 20) {
  return p.evaluate(async ([classId, seconds]) => {
    const db = await import('./js/db.js');
    const rate = 8000;
    const n = rate * seconds;
    const buf = new ArrayBuffer(44 + n * 2);
    const v = new DataView(buf);
    const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
    w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
    w(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.round(Math.sin(i / 8) * 3000), true);
    for (const sg of (await db.getAll('segments')).filter((s) => s.classId === classId)) {
      await db.put('segments', { ...sg, mime: 'audio/wav', ext: 'wav', sizeBytes: buf.byteLength });
      await db.put('audio', { segmentId: sg.id, data: buf });
    }
  }, [classId, seconds]);
}

test('0.12: pregúntale a una clase; la cita reproduce el minuto exacto', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, {
    autoNotes: false,
    viewport: { width: 360, height: 780 },
    chat: (call) => (isAsk(call) ? { out: { respuesta: 'Madero publicó el Plan de San Luis en 1910 [1] [9].', encontrado: true } } : undefined),
  });
  const { ctx, p, base, calls } = env;
  const classId = await seedClass(p, { lines: LINES, title: 'Revolución' });
  await withWav(p, classId);
  await p.goto(`${base}#/clase/${classId}`);
  await p.waitForSelector('#ask-form');
  await p.fill('#ask-input', '¿Qué publicó Madero en 1910?');
  await p.click('#btn-ask');
  await p.waitForSelector('#ask-list article.answer[data-status="done"]');

  const asks = calls.filter(isAsk);
  assert.equal(asks.length, 1);
  assert.equal(asks[0].auth, 'Bearer gsk_prueba');
  assert.match(asks[0].prompt, /Madero publicó el Plan de San Luis en 1910\./);
  assert.doesNotMatch(asks[0].prompt, /El examen es el viernes/, 'solo manda los párrafos que sirven');
  assert.equal(asks[0].body.temperature, 0.2);

  const answer = p.locator('#ask-list article.answer').first();
  assert.match(await answer.locator('.answer-q').innerText(), /Madero/);
  assert.equal(await answer.locator('button.cite').count(), 1, 'la cita [9] no existe y se quita');
  assert.doesNotMatch(await answer.locator('.answer-text').innerText(), /\[9\]|9\b/);

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500); // que terminen las transiciones de color
    await answer.scrollIntoViewIfNeeded();
    await noHorizontalScroll(p, `pregunta en clase ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste pregunta en clase ${theme}`);
    if (SHOTS) await answer.screenshot({ path: `${SHOTS}/f12-clase-${theme}.png` });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // Fuentes desplegables con su minuto.
  await answer.locator('details.answer-sources summary').click();
  const src = answer.locator('details.answer-sources button.source');
  assert.equal(await src.count(), 1);
  assert.match(await src.first().innerText(), /00:06/);

  // La cita lleva al audio 2 s antes del párrafo.
  await answer.locator('button.cite').first().click();
  await p.waitForFunction(() => [...document.querySelectorAll('audio')].some((a) => !a.paused));
  const t = await p.evaluate(() => [...document.querySelectorAll('audio')].find((a) => !a.paused).currentTime);
  assert.ok(t >= 3.9 && t < 6, `suena desde ${t} s (≈ 4 s)`);

  // Al volver a la clase, la respuesta sigue ahí (se guarda en el dispositivo).
  await p.reload();
  await p.waitForSelector('#ask-list article.answer[data-status="done"]');
  assert.equal(await p.locator('#ask-list article.answer').count(), 1);

  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('0.12: preguntar a todas las clases, sin gastar Groq si no hay nada, reintento y borrar', { skip: SKIP }, async () => {
  let mode = 'rate';
  const env = await setupWith(browser, srv, {
    autoNotes: false,
    viewport: { width: 360, height: 780 },
    chat: (call) => {
      if (!isAsk(call)) return undefined;
      if (mode === 'rate') return { status: 429, body: { error: { message: 'Rate limit reached. Please try again in 12s.' } } };
      return { out: { respuesta: 'El examen es el viernes [1].', encontrado: true } };
    },
  });
  const { ctx, p, base, calls } = env;
  const classId = await seedClass(p, { lines: LINES, title: 'Revolución' });
  await seedNotes(p, classId, { resumen: 'Inicio de la Revolución Mexicana.', temas: [], recalco: [], pendientes: [], preguntas: [] });
  const bio = await seedSubject(p, 'Biología', '#3a7d44');

  await p.goto(base + '#/buscar');
  await p.click('#btn-ask-all');
  await p.waitForURL(/#\/preguntar$/);
  await p.waitForSelector('#ask-form');
  assert.equal(await p.locator('#ask-scope option').count(), 3, 'todas + 2 materias');

  // Nada se parece: responde al instante sin llamar a Groq.
  await p.fill('#ask-input', 'fotosíntesis y cloroplastos');
  await p.press('#ask-input', 'Enter');
  await p.waitForSelector('#ask-list article.answer[data-status="done"] .answer-none');
  assert.equal(calls.filter(isAsk).length, 0);

  // Límite de Groq: se guarda la pregunta y se puede reintentar.
  await p.fill('#ask-input', '¿Cuándo es el examen?');
  await p.click('#btn-ask');
  await p.waitForSelector('#ask-list article.answer[data-status="error"] [data-retry]');
  assert.match(await p.locator('[data-retry]').innerText(), /Reintentar/);
  assert.equal(await p.locator('#ask-list article.answer').count(), 2);
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `preguntar error ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste preguntar error ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f12-preguntar-error-${theme}.png`, fullPage: true });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  mode = 'ok';
  await p.click('[data-retry]');
  await p.waitForSelector('#ask-list article.answer[data-status="done"] button.cite');
  assert.equal(await p.locator('#ask-list article.answer').count(), 2, 'el reintento no duplica la pregunta');
  const first = p.locator('#ask-list article.answer').first();
  assert.match(await first.locator('.answer-text').innerText(), /viernes/);
  if (SHOTS) {
    for (const theme of ['light', 'dark']) {
      await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      await p.waitForTimeout(500);
      assert.deepEqual(await contrastIssues(p), [], `contraste preguntar ${theme}`);
      await p.screenshot({ path: `${SHOTS}/f12-preguntar-${theme}.png`, fullPage: true });
    }
    await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  }

  // En todas las clases, la cita lleva a la clase en ese minuto.
  await first.locator('button.cite').first().click();
  await p.waitForURL(new RegExp(`#/clase/${classId}\\?t=12$`));
  await p.goBack();
  await p.waitForSelector('#ask-list article.answer');

  // Borrar pide confirmación.
  await p.locator('#ask-list article.answer').first().locator('.answer-del').click();
  await p.locator('dialog.sheet[open]').getByRole('button', { name: 'Borrar' }).click();
  await p.waitForFunction(() => document.querySelectorAll('#ask-list article.answer').length === 1);

  // Otra materia tiene su propia lista.
  await p.selectOption('#ask-scope', bio);
  await p.waitForURL(new RegExp(`materia=${bio}$`));
  await p.waitForSelector('#ask-form');
  assert.equal(await p.locator('#ask-list article.answer').count(), 0);

  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
