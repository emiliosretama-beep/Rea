// Fase 6: pestaña Pendientes (por fecha), agregar a mano y mandar al calendario (.ics).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { startServer, makeFakeAudio, launch, ready, idbAll } from './helpers.mjs';
import { setupWith, seedClass, seedItems, seedSubject, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { hasFfmpeg } from './media.mjs';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
let srv, browser;

before(async () => {
  if (SKIP) return;
  srv = await startServer();
  browser = await launch(await makeFakeAudio(6));
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

/** Simula el menú de compartir de iOS: guarda lo que se compartió. mode: 'ok' | 'cancel' | 'none'. */
const fakeShare = (mode) => `(() => {
  window.__shared = [];
  if ('${mode}' === 'none') { Object.defineProperty(navigator, 'canShare', { value: undefined }); Object.defineProperty(navigator, 'share', { value: undefined }); return; }
  navigator.canShare = (d) => !!(d && d.files && d.files.length);
  navigator.share = async (d) => {
    if ('${mode}' === 'cancel') throw new DOMException('cancelado', 'AbortError');
    for (const f of d.files) window.__shared.push({ name: f.name, type: f.type, text: await f.text() });
  };
})()`;

async function open({ share = 'ok', viewport } = {}) {
  const env = await setupWith(browser, srv, { autoNotes: false, viewport });
  await env.ctx.addInitScript(fakeShare(share));
  const { p } = env;
  await p.reload();
  await ready(p);
  const hist = await seedSubject(p, 'Historia', '#b5562f');
  const fr = await seedSubject(p, 'Francés', '#2c5d8f', 'fr');
  const classId = await seedClass(p, { lines: [[0, 5, 'Hola.']], title: 'La Revolución' });
  const ids = await seedItems(p, [
    { title: 'Propuesta de la IA', status: 'suggested', in: 4, subjectId: hist, classId, kind: 'entrega', quote: 'Para el viernes entreguen el ensayo.', whenText: 'el viernes' },
    { title: 'Atrasado', in: -2, subjectId: hist, kind: 'tarea' },
    { title: 'Examen pronto', in: 1, subjectId: fr, kind: 'examen' },
    { title: 'Más adelante', in: 20, subjectId: hist },
    { title: 'Hoy mismo', in: 0, subjectId: fr },
    { title: 'Algún día', subjectId: hist },
    { title: 'Ya lo hice', in: 3, status: 'done', subjectId: fr },
    { title: 'No era tarea', in: 3, status: 'dismissed', subjectId: hist },
  ]);
  await p.goto(env.base + '#/pendientes');
  await p.getByRole('heading', { name: 'Pendientes', level: 1 }).waitFor();
  return { ...env, ids, hist, fr, classId };
}

const titles = (p, sel) => p.locator(`${sel} .item-title`).allTextContents();

test('agrupados y ordenados por fecha, con el numerito en la pestaña', { skip: SKIP }, async () => {
  const { ctx, p, classId } = await open();
  assert.deepEqual(await titles(p, '#g-suggested'), ['Propuesta de la IA']);
  assert.deepEqual(await titles(p, '#g-late'), ['Atrasado']);
  assert.deepEqual(await titles(p, '#g-next'), ['Hoy mismo', 'Examen pronto', 'Más adelante']);
  assert.deepEqual(await titles(p, '#g-nodate'), ['Algún día']);
  await p.locator('#g-done summary', { hasText: '1 hecho' }).waitFor();
  await p.locator('#g-dismissed summary', { hasText: '1 descartado' }).waitFor();
  await p.locator('#g-late').getByText('Venció hace 2 días').waitFor();
  await p.locator('#g-next').getByText('Hoy', { exact: true }).waitFor();
  await p.locator('#g-next').getByText('Mañana', { exact: true }).waitFor();
  // La propuesta trae lo que dijo el profe y el enlace a su clase
  const prop = p.locator('#g-suggested .item');
  await prop.getByText('«Para el viernes entreguen el ensayo.»').waitFor();
  assert.equal(await prop.getByRole('link', { name: /De la clase: La Revolución/ }).getAttribute('href'), `#/clase/${classId}`);
  // 1 por confirmar + 1 atrasado
  assert.equal(await p.locator('.tabbar a[data-tab="pendientes"] .tab-badge').textContent(), '2');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('confirmar, hacer y filtrar por materia mueve cada pendiente a su grupo', { skip: SKIP }, async () => {
  const { ctx, p, ids } = await open();
  await p.locator('#g-suggested .item').getByRole('button', { name: 'Confirmar' }).click();
  await p.locator('#g-suggested').waitFor({ state: 'detached' });
  assert.ok((await titles(p, '#g-next')).includes('Propuesta de la IA'));
  await p.locator('.tabbar .tab-badge', { hasText: '1' }).waitFor();

  await p.locator('#g-late .item').getByRole('checkbox', { name: 'Hecho' }).click();
  await p.locator('#g-late').waitFor({ state: 'detached' });
  await p.locator('.tabbar .tab-badge').waitFor({ state: 'detached' });
  await p.locator('#g-done summary', { hasText: '2 hechos' }).waitFor();
  assert.equal((await idbAll(p, 'items')).find((i) => i.id === ids[1]).status, 'done');

  // Filtro por materia
  await p.getByRole('button', { name: 'Francés' }).click();
  await p.locator('.chip-filter[aria-pressed="true"]', { hasText: 'Francés' }).waitFor();
  assert.deepEqual(await titles(p, '#g-next'), ['Hoy mismo', 'Examen pronto']);
  assert.equal(await p.locator('#g-nodate').count(), 0);
  await p.getByRole('button', { name: 'Todas' }).click();
  await p.locator('.chip-filter[aria-pressed="true"]', { hasText: 'Todas' }).waitFor();
  assert.equal((await titles(p, '#g-next')).length, 4);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('agregar a mano (el nombre es obligatorio; cancelar no guarda)', { skip: SKIP }, async () => {
  const { ctx, p, fr } = await open();
  const before = (await idbAll(p, 'items')).length;
  await p.getByRole('button', { name: 'Agregar', exact: true }).click();
  const dlg = p.locator('dialog[open]');
  await dlg.getByRole('button', { name: 'Agregar', exact: true }).click(); // sin nombre: no se cierra
  await p.waitForTimeout(200);
  assert.equal(await dlg.count(), 1, 'sigue abierto');
  await dlg.getByRole('button', { name: 'Cancelar' }).click();
  await dlg.waitFor({ state: 'detached' });
  assert.equal((await idbAll(p, 'items')).length, before);

  await p.getByRole('button', { name: 'Agregar', exact: true }).click();
  await dlg.getByLabel('¿Qué hay que hacer?').fill('Exposición oral');
  await dlg.getByLabel('Tipo').selectOption('examen');
  await dlg.getByLabel('Materia').selectOption(fr);
  await dlg.getByLabel('Fecha (opcional)').fill('2027-01-15');
  await dlg.getByRole('button', { name: 'Agregar', exact: true }).click();
  const card = p.locator('#g-next .item', { hasText: 'Exposición oral' });
  await card.getByText('Viernes, 15 de enero', { exact: true }).waitFor();
  await card.getByText('Examen', { exact: true }).waitFor();
  await card.getByText('Francés').waitFor();
  const it = (await idbAll(p, 'items')).find((i) => i.title === 'Exposición oral');
  assert.deepEqual([it.status, it.kind, it.subjectId, it.due, it.manual], ['confirmed', 'examen', fr, '2027-01-15', true]);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('calendario: manda solo lo nuevo o cambiado; cancelar no marca nada', { skip: SKIP }, async () => {
  const { ctx, p, ids } = await open();
  // 4 confirmados con fecha: atrasado, hoy, mañana, en 20 días
  await p.getByRole('button', { name: 'Agregar 4 al calendario' }).click();
  await p.locator('#cal-card').getByText('Todo lo confirmado ya se mandó al calendario.').waitFor();
  let shared = await p.evaluate(() => window.__shared);
  assert.equal(shared.length, 1);
  assert.equal(shared[0].name, 'pendientes-mis-clases.ics');
  assert.equal(shared[0].type, 'text/calendar');
  assert.equal((shared[0].text.match(/BEGIN:VEVENT/g) || []).length, 4);
  assert.match(shared[0].text, /SUMMARY:Examen: Examen pronto · Francés/);
  assert.ok(!shared[0].text.includes('Propuesta de la IA'), 'las propuestas sin confirmar no van');

  // Cambio la fecha de uno → solo ese vuelve a salir
  await p.locator('#g-next .item', { hasText: 'Más adelante' }).getByRole('button', { name: 'Cambiar fecha' }).click();
  await p.locator('dialog[open]').getByLabel('Fecha').fill('2027-02-01');
  await p.locator('dialog[open]').getByRole('button', { name: 'Guardar' }).click();
  await p.getByRole('button', { name: 'Agregar 1 al calendario' }).click();
  await p.locator('#cal-card').getByText('Todo lo confirmado ya se mandó al calendario.').waitFor();
  shared = await p.evaluate(() => window.__shared);
  assert.equal((shared[1].text.match(/BEGIN:VEVENT/g) || []).length, 1);
  assert.match(shared[1].text, /DTSTART;VALUE=DATE:20270201/);

  // "Exportar todos" manda los 4 otra vez
  await p.getByRole('button', { name: 'Exportar todos (4)' }).click();
  await p.waitForFunction(() => window.__shared.length === 3);
  const items = await idbAll(p, 'items');
  assert.ok(items.filter((i) => i.status === 'confirmed' && i.due).every((i) => i.calDue === i.due));
  assert.equal(items.find((i) => i.id === ids[0]).calDue, undefined);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();

  // Si cierras el menú sin elegir, no se marca nada
  const c2 = await open({ share: 'cancel' });
  await c2.p.getByRole('button', { name: 'Agregar 4 al calendario' }).click();
  await c2.p.waitForTimeout(300);
  await c2.p.getByRole('button', { name: 'Agregar 4 al calendario' }).waitFor();
  assert.ok((await idbAll(c2.p, 'items')).every((i) => i.calDue === undefined));
  await c2.ctx.close();
});

test('sin menú de compartir: descarga el .ics', { skip: SKIP }, async () => {
  const { ctx, p } = await open({ share: 'none' });
  const [dl] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Agregar 4 al calendario' }).click()]);
  assert.equal(dl.suggestedFilename(), 'pendientes-mis-clases.ics');
  const text = await readFile(await dl.path(), 'utf8');
  assert.ok(text.startsWith('BEGIN:VCALENDAR\r\n'));
  await p.locator('#cal-card').getByText('Todo lo confirmado ya se mandó al calendario.').waitFor();
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('360 px: cabe todo, incluida la barra de 5 pestañas (capturas)', { skip: SKIP }, async () => {
  const { ctx, p, base } = await open({ viewport: { width: 360, height: 780 } });
  await noHorizontalScroll(p, 'Pendientes');
  const tabs = await p.locator('#tabbar a').evaluateAll((els) => els.map((a) => ({ w: a.getBoundingClientRect().width, over: a.scrollWidth > a.clientWidth + 1 })));
  assert.equal(tabs.length, 5);
  assert.ok(tabs.every((t) => t.w >= 64 && !t.over), 'cada pestaña de al menos 64 px y sin texto cortado');
  if (SHOTS) {
    await p.screenshot({ path: `${SHOTS}/fase6-pendientes-360.png`, fullPage: true });
    await p.getByRole('button', { name: 'Agregar', exact: true }).click();
    await p.screenshot({ path: `${SHOTS}/fase6-agregar-360.png` });
    await p.locator('dialog[open]').getByRole('button', { name: 'Cancelar' }).click();
  }
  // Estado vacío
  await p.evaluate(async () => {
    const db = await import('./js/db.js');
    for (const i of await db.getAll('items')) await db.del('items', i.id);
  });
  await p.goto(base + '#/');
  await p.goto(base + '#/pendientes');
  await p.getByText('No hay pendientes.').waitFor();
  assert.equal(await p.locator('#cal-card').count(), 0);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
