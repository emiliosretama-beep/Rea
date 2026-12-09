// Fase 13 (0.13.0): guía para el examen. Junta los apuntes de un rango de clases,
// con tarjetas y quiz solo de esas clases y un panorama opcional con IA.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer, makeFakeAudio, launch } from './helpers.mjs';
import { setupWith, seedClass, seedNotes, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { hasFfmpeg } from './media.mjs';
import {
  previousExam, examRange, guideRange, guideClasses, buildGuide, guideSource, cleanOverview, rangeText, guideDoc, classDay,
} from '../app/js/guideCore.js';
import { quizRunId } from '../app/js/study.js';
import { toMarkdown } from '../app/js/exporter.js';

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

// ── Lógica pura ──
const at = (y, m, d, hh = 9) => new Date(y, m - 1, d, hh).getTime();
const ITEMS = [
  { id: 'e0', kind: 'examen', subjectId: 's1', status: 'dismissed', due: '2026-11-28' },
  { id: 'e1', kind: 'examen', subjectId: 's1', status: 'done', due: '2026-11-20' },
  { id: 'e2', kind: 'examen', subjectId: 's1', status: 'confirmed', due: '2026-12-12' },
  { id: 'e3', kind: 'examen', subjectId: 's2', status: 'confirmed', due: '2026-12-01' },
  { id: 't1', kind: 'tarea', subjectId: 's1', status: 'confirmed', due: '2026-12-05', classId: 'c2', title: 'Ensayo' },
  { id: 't2', kind: 'tarea', subjectId: 's1', status: 'suggested', due: '2026-12-06', classId: 'c2', title: 'Sin confirmar' },
];
const CLASSES = [
  { id: 'c1', subjectId: 's1', startedAt: at(2026, 11, 20), title: 'El día del examen anterior' },
  { id: 'c2', subjectId: 's1', startedAt: at(2026, 11, 25), title: 'Maderismo' },
  { id: 'c3', subjectId: 's1', startedAt: at(2026, 12, 12, 23), title: 'Repaso el día del examen' },
  { id: 'c4', subjectId: 's2', startedAt: at(2026, 11, 26), title: 'Otra materia' },
  { id: 'c5', subjectId: 's1', startedAt: at(2026, 12, 13), title: 'Después del examen' },
  { id: 'c6', subjectId: 's1', startedAt: at(2026, 12, 1), title: 'Grabando', status: 'recording' },
];

test('guía: el rango va del día después del examen anterior al día del examen', () => {
  assert.equal(previousExam(ITEMS[2], ITEMS).id, 'e1', 'ignora descartados y otras materias');
  assert.equal(previousExam(ITEMS[1], ITEMS), null);
  assert.deepEqual(examRange(ITEMS[2], ITEMS, '2026-12-09').from, '2026-11-21');
  const r = guideRange({ examId: 'e2', from: 'x', to: 'y' }, ITEMS, '2026-12-09');
  assert.equal(r.from, '2026-11-21');
  assert.equal(r.to, '2026-12-12');
  // Si cambian la fecha del examen, la guía se ajusta sola.
  const moved = ITEMS.map((i) => (i.id === 'e2' ? { ...i, due: '2026-12-15' } : i));
  assert.equal(guideRange({ examId: 'e2' }, moved, '2026-12-09').to, '2026-12-15');
  // Una guía propia usa sus fechas; sin "hasta", hasta hoy.
  assert.deepEqual(guideRange({ from: '2026-12-01', to: null }, ITEMS, '2026-12-09'), { from: '2026-12-01', to: '2026-12-09', exam: null, prev: null });
});

test('guía: clases del rango por día local, de la misma materia y sin las que se graban', () => {
  const ids = guideClasses(CLASSES, { subjectId: 's1', from: '2026-11-21', to: '2026-12-12' }).map((c) => c.id);
  assert.deepEqual(ids, ['c2', 'c3']);
  assert.equal(classDay(CLASSES[2]), '2026-12-12', 'a las 23 h sigue siendo ese día');
  assert.deepEqual(guideClasses(CLASSES, { subjectId: 's1', from: null, to: null }).map((c) => c.id), ['c1', 'c2', 'c3', 'c5']);
});

test('guía: secciones, lo que falta y la llave que dice si el panorama quedó viejo', () => {
  const cls = guideClasses(CLASSES, { subjectId: 's1', from: '2026-11-21', to: '2026-12-12' });
  const notes = [{ classId: 'c2', createdAt: 1, result: { resumen: 'R', temas: [], recalco: [{ idea: 'Ojo' }] } }];
  const g = buildGuide({ classes: cls, notes, items: ITEMS });
  assert.deepEqual(g.missing.map((c) => c.id), ['c3']);
  assert.deepEqual(g.pending.map((i) => i.id), ['t1'], 'solo pendientes confirmados de esas clases');
  assert.equal(g.recalco, 1);
  const again = buildGuide({ classes: cls, notes: [{ ...notes[0], createdAt: 2 }], items: ITEMS });
  assert.notEqual(g.sourceKey, again.sourceKey, 'apuntes rehechos → panorama viejo');
});

test('guía: los apuntes para la IA se recortan por niveles hasta caber', () => {
  const big = (n) => Array.from({ length: n }, (_, i) => `punto largo número ${i} `.repeat(6));
  const sections = Array.from({ length: 12 }, (_, i) => ({
    cls: { id: `x${i}`, title: `Clase ${i}`, startedAt: at(2026, 11, 1 + i) },
    result: { resumen: 'Resumen muy largo. '.repeat(60), temas: [{ titulo: 'Tema', puntos: big(8) }, { titulo: 'Otro', puntos: big(8) }], recalco: [{ idea: 'Esto entra' }] },
  }));
  const src = guideSource(sections, 9000);
  assert.ok(src.text.length <= 9000, `${src.text.length} caracteres`);
  assert.ok(src.level >= 1);
  const small = guideSource(sections.slice(0, 1), 9000);
  assert.equal(small.level, 0);
  assert.match(small.text, /### Clase 1: Clase 0/);
  assert.match(small.text, /Lo que recalcó el profe:\n- Esto entra/);
});

test('guía: limpia el panorama y lo exporta a .md', () => {
  assert.throws(() => cleanOverview({ panorama: ' ', claves: [], preguntas: [] }), /vacía/);
  const ov = cleanOverview({ panorama: 'Todo junto.', claves: [{ tema: 'Madero', puntos: ['Plan', ''] }, { tema: '', puntos: ['x'] }], preguntas: ['¿Qué?', ''], repasar: null });
  assert.deepEqual(ov, { panorama: 'Todo junto.', claves: [{ tema: 'Madero', puntos: ['Plan'] }], preguntas: ['¿Qué?'], repasar: [] });
  assert.match(rangeText({ from: '2026-11-21', to: '2026-12-12' }), /^del 21 nov\.? al 12 dic\.?$/);
  assert.equal(rangeText({ from: null, to: null }), 'todas las clases');
  const cls = guideClasses(CLASSES, { subjectId: 's1', from: '2026-11-21', to: '2026-12-12' });
  const guide = buildGuide({ classes: cls, notes: [{ classId: 'c2', createdAt: 1, result: { resumen: 'R', temas: [{ titulo: 'T', puntos: ['p'] }], recalco: [] } }], items: ITEMS });
  const md = toMarkdown(guideDoc({ title: 'Examen parcial', subject: 'Historia', range: { from: '2026-11-21', to: '2026-12-12' }, guide, overview: ov }));
  assert.match(md, /^# Examen parcial/m);
  assert.match(md, /^## Panorama/m);
  assert.match(md, /^## Maderismo/m);
  assert.match(md, /todavía no tiene apuntes/);
  assert.match(md, /Ensayo/);
  assert.equal(quizRunId({ guideId: 'g1', subjectId: 's1' }), 'quiz:guia:g1');
  assert.equal(quizRunId({ subjectId: 's1' }), 'quiz:materia:s1');
});

// ── Interfaz ──
const isGuide = (call) => /Prepara un panorama/.test(call.prompt);
const OVERVIEW = {
  panorama: 'Del Plan de San Luis a la caída de Díaz.',
  claves: [{ tema: 'Maderismo', puntos: ['Plan de San Luis', 'No reelección'] }],
  preguntas: ['¿Qué proponía el Plan de San Luis?'],
  repasar: ['La fecha del 20 de noviembre'],
};
const notesFor = (tag) => ({
  resumen: `Resumen de ${tag}.`,
  temas: [{ titulo: `Tema ${tag}`, puntos: ['Punto uno', 'Punto dos'] }],
  recalco: [{ idea: `Esto de ${tag} entra`, cita: 'entra al examen', minuto: '00:06', atS: 6 }],
  pendientes: [],
  preguntas: [{ pregunta: `¿Pregunta de ${tag}?`, respuesta: 'Sí.' }, { pregunta: `¿Otra de ${tag}?`, respuesta: 'No.' }],
  quiz: [{ pregunta: `¿Quiz de ${tag}?`, opciones: ['A', 'B', 'C'], correcta: 0, explicacion: 'Porque sí.' }],
});
const LINES = [[0, 3, 'Hoy vemos el Plan de San Luis.'], [6, 9, 'Esto entra al examen.']];

/** Pendiente tipo examen (fecha en días desde hoy). */
function seedExam(p, { id, title, days, status = 'confirmed' }) {
  return p.evaluate(async ({ id, title, days, status }) => {
    const db = await import('./js/db.js');
    const { toISO } = await import('./js/dates.js');
    const subj = (await db.getAll('subjects'))[0];
    const due = toISO(new Date(Date.now() + days * 86_400_000));
    await db.put('items', { id, classId: null, subjectId: subj.id, kind: 'examen', title, quote: '', quoteVerified: false, atS: null, whenText: '', due, dueKind: 'exacta', dueSource: 'manual', dueRule: '', dueHint: null, status, createdAt: Date.now(), confirmedAt: Date.now(), manual: true });
    return due;
  }, { id, title, days, status });
}
const daysAgo = (n) => Date.now() - n * 86_400_000;
const countGuides = (p) => p.evaluate(async () => (await (await import('./js/db.js')).getAll('guides')).length);

test('0.13: guía de un examen desde Pendientes, con panorama, tarjetas y quiz de esas clases', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, {
    autoNotes: false,
    viewport: { width: 360, height: 780 },
    chat: (call) => (isGuide(call) ? { out: OVERVIEW } : undefined),
  });
  const { ctx, p, base, calls } = env;
  const old = await seedClass(p, { lines: LINES, title: 'Antes del primer examen', startedAt: daysAgo(30) });
  const c2 = await seedClass(p, { lines: LINES, title: 'Plan de San Luis', startedAt: daysAgo(10) });
  const c3 = await seedClass(p, { lines: LINES, title: 'Caída de Díaz', startedAt: daysAgo(3) });
  await seedNotes(p, old, notesFor('antes'));
  await seedNotes(p, c2, notesFor('San Luis'));
  await seedNotes(p, c3, notesFor('Díaz'));
  await seedExam(p, { id: 'ex-prev', title: 'Primer parcial', days: -20, status: 'done' });
  await seedExam(p, { id: 'ex-next', title: 'Segundo parcial', days: 3 });

  await p.goto(base + '#/pendientes');
  await p.locator('article.item[data-id="ex-next"] .btn-guide').click();
  await p.waitForURL(/#\/guia\/[^?]+$/);
  await p.waitForSelector('#guide-study');
  assert.equal(await p.locator('h1.page-title').innerText(), 'Segundo parcial');
  assert.match(await p.locator('#guide-sub').innerText(), /Historia · .* · 2 clases · En 3 días/);
  assert.equal(await p.locator('article.guide-class').count(), 2, 'no entra la clase de antes del primer parcial');
  assert.equal(await p.locator('#guide-missing').count(), 0);
  assert.match(await p.locator('#guide-study .guide-stats').innerText(), /2 de 2 con apuntes.*4 tarjetas.*2 de quiz/s);
  // El minuto de lo que recalcó lleva a la clase.
  assert.equal(await p.locator(`article.guide-class[data-id="${c2}"] a.guide-min`).getAttribute('href'), `#/clase/${c2}?t=6`);

  // Panorama: una sola llamada, solo con los apuntes de esas clases.
  await p.click('#btn-overview');
  await p.waitForSelector('#guide-overview[data-state="done"] .guide-panorama');
  const g = calls.filter(isGuide);
  assert.equal(g.length, 1);
  assert.match(g[0].prompt, /Resumen de San Luis\./);
  assert.match(g[0].prompt, /Resumen de Díaz\./);
  assert.doesNotMatch(g[0].prompt, /Resumen de antes\./);
  assert.match(g[0].prompt, /«Segundo parcial»/);
  assert.match(await p.locator('#guide-overview').innerText(), /Del Plan de San Luis a la caída de Díaz\.[\s\S]*La fecha del 20 de noviembre[\s\S]*¿Qué proponía el Plan de San Luis\?/);

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500); // que terminen las transiciones de color
    await noHorizontalScroll(p, `guía ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste guía ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f13-guia-${theme}.png`, fullPage: true });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // Tarjetas solo de esas clases, con regreso a la guía.
  const guideUrl = p.url();
  const guideId = guideUrl.split('#/guia/')[1];
  await p.click('#btn-guide-cards');
  await p.waitForURL(new RegExp(`#/estudiar\\?guia=${guideId}&modo=tarjetas&todas=1$`));
  await p.waitForSelector(`a[href="#/guia/${guideId}"]`);
  assert.doesNotMatch(await p.locator('#main').innerText(), /Pregunta de antes|Otra de antes/);

  // Quiz de la guía: su propio registro de intentos.
  await p.goto(`${base}#/estudiar?guia=${guideId}&modo=quiz`);
  await p.waitForSelector(`a[href="#/guia/${guideId}"]`);
  assert.doesNotMatch(await p.locator('#main').innerText(), /Quiz de antes/);

  // Estudiar muestra el examen y no se duplica la guía al volver a abrirla.
  await p.goto(base + '#/estudiar');
  await p.waitForSelector('#study-guides');
  const row = p.locator('#guides-list a.row[data-id="ex-next"]');
  assert.match(await row.innerText(), /Segundo parcial[\s\S]*Ver guía/);
  if (SHOTS) {
    for (const theme of ['light', 'dark']) {
      await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
      await p.waitForTimeout(500);
      assert.deepEqual(await contrastIssues(p), [], `contraste estudiar ${theme}`);
      await p.screenshot({ path: `${SHOTS}/f13-estudiar-${theme}.png`, fullPage: true });
    }
    await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  }
  await row.click();
  await p.waitForURL(new RegExp(`#/guia/${guideId}$`));
  assert.equal(await countGuides(p), 1);

  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('0.13: guía propia por fechas; error con reintento, panorama viejo, .md y borrar', { skip: SKIP }, async () => {
  let mode = 'rate';
  const env = await setupWith(browser, srv, {
    autoNotes: false,
    viewport: { width: 360, height: 780 },
    chat: (call) => {
      if (!isGuide(call)) return undefined;
      if (mode === 'rate') return { status: 429, body: { error: { message: 'Rate limit reached. Please try again in 20s.' } } };
      return { out: OVERVIEW };
    },
  });
  const { ctx, p, base, calls } = env;
  const a = await seedClass(p, { lines: LINES, title: 'Con apuntes', startedAt: daysAgo(4) });
  const b = await seedClass(p, { lines: LINES, title: 'Sin apuntes', startedAt: daysAgo(2) });
  await seedNotes(p, a, notesFor('A'));
  const from = await p.evaluate(async () => (await import('./js/dates.js')).toISO(new Date(Date.now() - 6 * 86_400_000)));

  await p.goto(base + '#/estudiar');
  await p.click('#btn-new-guide');
  await p.waitForURL(/#\/guia$/);
  await p.fill('#guide-from', from);
  await p.dispatchEvent('#guide-from', 'change');
  assert.equal(await p.locator('#guide-count').innerText(), '2 clases, 1 con apuntes.');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/f13-nueva-light.png`, fullPage: true });
  await p.click('#btn-guide-create');
  await p.waitForURL(/#\/guia\/[^?]+$/);
  await p.waitForSelector('#guide-missing');
  assert.equal(await p.locator('h1.page-title').innerText(), 'Repaso de Historia');
  assert.equal(await p.locator('#guide-missing a').getAttribute('href'), `#/clase/${b}?ver=apuntes`);

  // Límite de Groq: no se pierde nada y se puede reintentar.
  await p.click('#btn-overview');
  await p.waitForSelector('#guide-overview[data-state="error"]');
  assert.match(await p.locator('#btn-overview').innerText(), /Reintentar \(espera 20 s\)/);
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `guía error ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste guía error ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f13-guia-error-${theme}.png`, fullPage: true });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  mode = 'ok';
  await p.click('#btn-overview');
  await p.waitForSelector('#guide-overview[data-state="done"] .guide-panorama');
  assert.equal(calls.filter(isGuide).length, 2);
  assert.equal(await p.locator('#guide-stale').count(), 0);

  // Llegan apuntes de la otra clase: el panorama queda marcado como viejo.
  await seedNotes(p, b, notesFor('B'));
  await p.reload();
  await p.waitForSelector('#guide-stale');
  assert.equal(await p.locator('#guide-missing').count(), 0);
  assert.match(await p.locator('#btn-overview').innerText(), /Rehacer panorama/);

  // Compartir: en Chromium de prueba no hay menú de compartir, así que se descarga.
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#btn-guide-share')]);
  assert.match(dl.suggestedFilename(), /\.md$/);
  const md = readFileSync(await dl.path(), 'utf8');
  assert.match(md, /^# Repaso de Historia/m);
  assert.match(md, /^## Panorama/m);
  assert.match(md, /Resumen de A\./);
  assert.match(md, /Resumen de B\./);

  // Borrar pide confirmación y vuelve a Estudiar.
  await p.click('#btn-guide-delete');
  await p.locator('dialog.sheet[open]').getByRole('button', { name: 'Borrar' }).click();
  await p.waitForURL(/#\/estudiar$/);
  assert.equal(await countGuides(p), 0);

  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
