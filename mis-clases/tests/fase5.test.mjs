// Fase 5: fechas dichas en clase → propuesta con la frase original → tú confirmas.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch, ready } from './helpers.mjs';
import { setupWith, seedClass, realErrors, itemsOf, waitDone, noHorizontalScroll } from './groq-mock.mjs';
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

// Clase del lunes 7 de diciembre de 2026, 9:00 en Ciudad de México.
const LUNES = Date.UTC(2026, 11, 7, 15, 0);
const LINES = [
  [0, 6, 'Para el próximo viernes lean el capítulo tres.'],
  [20, 26, 'El examen es el viernes 15 de diciembre.'],
  [40, 46, 'Para la próxima clase traigan su mapa conceptual.'],
  [60, 66, 'La entrega del proyecto es el 15 de diciembre.'],
];
const PENDIENTES = [
  { tipo: 'tarea', que: 'Leer el capítulo 3', cuando: 'el próximo viernes', cita: LINES[0][2], minuto: '00:00' },
  { tipo: 'examen', que: 'Examen', cuando: 'el viernes 15 de diciembre', cita: LINES[1][2], minuto: '00:20' },
  { tipo: 'entrega', que: 'Mapa conceptual', cuando: 'la próxima clase', cita: LINES[2][2], minuto: '00:40' },
  { tipo: 'entrega', que: 'Proyecto final', cuando: 'el 15 de diciembre', cita: LINES[3][2], minuto: '01:00' },
];
const chat = () => ({ out: { resumen: 'Clase con fechas.', temas: [], recalco: [], preguntas: [], quiz: [], pendientes: PENDIENTES } });

async function open(opts = {}) {
  const env = await setupWith(browser, srv, { autoNotes: false, chat, ...opts });
  const id = await seedClass(env.p, { lines: LINES, startedAt: LUNES, title: 'Historia: fechas' });
  await env.p.goto(env.base + `#/clase/${id}`);
  await env.p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await waitDone(env.p);
  const card = (t) => env.p.locator('#notes-items .item', { hasText: t });
  return { ...env, id, card };
}

test('cada propuesta muestra la frase del profe, la fecha calculada y por qué', { skip: SKIP }, async () => {
  const { ctx, p, id, card } = await open();
  const items = await itemsOf(p, id);
  const by = (t) => items.find((i) => i.title === t);
  assert.deepEqual([by('Leer el capítulo 3').due, by('Leer el capítulo 3').dueKind, by('Leer el capítulo 3').dueAlt], ['2026-12-11', 'ambigua', '2026-12-18']);
  assert.deepEqual([by('Examen').due, by('Examen').dueKind, by('Examen').dueAlt], ['2026-12-15', 'conflicto', '2026-12-18']);
  assert.deepEqual([by('Mapa conceptual').due, by('Mapa conceptual').dueKind], [null, 'vaga']);
  assert.deepEqual([by('Proyecto final').due, by('Proyecto final').dueKind], ['2026-12-15', 'exacta']);
  assert.ok(items.every((i) => i.status === 'suggested'), 'nada se confirma solo');

  // Dudosa: las dos opciones, con el mismo peso
  await card('Leer el capítulo 3').getByText('¿Viernes 11 o viernes 18? «el próximo viernes» puede ser este o el de la otra semana.', { exact: true }).waitFor();
  await card('Leer el capítulo 3').getByRole('button', { name: 'Es el viernes 11' }).waitFor();
  await card('Leer el capítulo 3').getByRole('button', { name: 'Es el viernes 18' }).waitFor();
  // Conflicto: dijo viernes, pero el 15 es martes
  await card('Examen').getByText('Dijo viernes, pero el 15 de diciembre es martes. Revisa cuál es.').waitFor();
  await card('Examen').getByRole('button', { name: 'Es el martes 15' }).waitFor();
  await card('Examen').getByRole('button', { name: 'Es el viernes 18' }).waitFor();
  // Vaga: sin fecha, con pista
  await card('Mapa conceptual').getByText('Sin fecha exacta («la próxima clase»)').waitFor();
  await card('Mapa conceptual').getByText('Pista: Tu próxima clase de esta materia').waitFor();
  await card('Mapa conceptual').getByRole('button', { name: 'Poner fecha' }).waitFor();
  // Exacta: fecha y de dónde salió
  await card('Proyecto final').getByText('Martes, 15 de diciembre', { exact: true }).waitFor();
  await card('Proyecto final').getByText('Calculada: «el 15 de diciembre» es una fecha', { exact: true }).waitFor();
  await card('Proyecto final').getByRole('button', { name: 'Confirmar' }).waitFor();
  // Orden: por confirmar, con fecha primero (la más cercana arriba), luego sin fecha
  assert.deepEqual(await p.locator('#notes-items .item-title').allTextContents(), ['Leer el capítulo 3', 'Examen', 'Proyecto final', 'Mapa conceptual']);
  if (SHOTS) await card('Leer el capítulo 3').screenshot({ path: `${SHOTS}/fase5-dudosa.png` });
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('elegir, poner, cambiar y quitar fechas; todo queda guardado', { skip: SKIP }, async () => {
  const { ctx, p, id, card } = await open();
  const get = async (t) => (await itemsOf(p, id)).find((i) => i.title === t);

  // Dudosa → elijo la otra semana
  await card('Leer el capítulo 3').getByRole('button', { name: 'Es el viernes 18' }).click();
  await card('Leer el capítulo 3').getByText('Viernes, 18 de diciembre', { exact: true }).waitFor();
  await card('Leer el capítulo 3').getByRole('checkbox', { name: 'Hecho' }).waitFor();
  assert.equal(await card('Leer el capítulo 3').getByText('Por confirmar').count(), 0);
  assert.equal(await card('Leer el capítulo 3').getByText(/otra semana/).count(), 0, 'la duda ya se resolvió');
  let it = await get('Leer el capítulo 3');
  assert.deepEqual([it.status, it.due, it.dueSource], ['confirmed', '2026-12-18', 'manual']);

  // Conflicto → me quedo con la fecha que dijo (martes 15)
  await card('Examen').getByRole('button', { name: 'Es el martes 15' }).click();
  await card('Examen').getByRole('checkbox', { name: 'Hecho' }).waitFor();
  it = await get('Examen');
  assert.deepEqual([it.status, it.due, it.dueSource], ['confirmed', '2026-12-15', 'auto']);

  // Vaga → le pongo fecha a mano
  await card('Mapa conceptual').getByRole('button', { name: 'Poner fecha' }).click();
  const dlg = p.locator('dialog[open]');
  await dlg.getByText('El profe dijo: «la próxima clase»').waitFor();
  await dlg.getByText('Tu próxima clase de esta materia').waitFor();
  await dlg.getByLabel('Fecha').fill('2026-12-10');
  await dlg.getByRole('button', { name: 'Guardar' }).click();
  await card('Mapa conceptual').getByText('Jueves, 10 de diciembre', { exact: true }).waitFor();
  it = await get('Mapa conceptual');
  assert.deepEqual([it.status, it.due, it.dueSource], ['confirmed', '2026-12-10', 'manual']);

  // Cancelar no cambia nada
  await card('Proyecto final').getByRole('button', { name: 'Cambiar fecha' }).click();
  await dlg.getByLabel('Fecha').fill('2027-01-20');
  await dlg.getByRole('button', { name: 'Cancelar' }).click();
  it = await get('Proyecto final');
  assert.deepEqual([it.status, it.due], ['suggested', '2026-12-15']);

  // Confirmar y luego dejarla sin fecha
  await card('Proyecto final').getByRole('button', { name: 'Confirmar' }).click();
  await card('Proyecto final').getByRole('button', { name: 'Cambiar fecha' }).click();
  await dlg.getByRole('button', { name: 'Sin fecha' }).click();
  await card('Proyecto final').getByText('Sin fecha exacta («el 15 de diciembre»)').waitFor();
  it = await get('Proyecto final');
  assert.deepEqual([it.status, it.due], ['confirmed', null]);

  // Hecho y deshacer
  await card('Examen').getByRole('checkbox', { name: 'Hecho' }).click();
  await p.locator('#notes-items .item[data-status="done"]', { hasText: 'Examen' }).waitFor();
  assert.equal((await get('Examen')).status, 'done');
  await card('Examen').getByRole('checkbox', { name: 'Hecho' }).click();
  await p.locator('#notes-items .item[data-status="confirmed"]', { hasText: 'Examen' }).waitFor();
  assert.equal((await get('Examen')).status, 'confirmed');

  // Al recargar todo sigue igual
  await p.reload();
  await ready(p);
  await waitDone(p);
  await card('Leer el capítulo 3').getByText('Viernes, 18 de diciembre', { exact: true }).waitFor();
  await card('Mapa conceptual').getByText('Jueves, 10 de diciembre', { exact: true }).waitFor();
  assert.equal(await p.locator('#notes-items .item[data-status="suggested"]').count(), 0);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('descartar y recuperar una propuesta', { skip: SKIP }, async () => {
  const { ctx, p, id, card } = await open();
  await card('Mapa conceptual').getByRole('button', { name: 'Descartar' }).click();
  await card('Mapa conceptual').getByRole('button', { name: 'Recuperar' }).click();
  await card('Mapa conceptual').getByText('Por confirmar').waitFor();
  const it = (await itemsOf(p, id)).find((i) => i.title === 'Mapa conceptual');
  assert.equal(it.status, 'suggested');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('360 px: las tarjetas con dos opciones caben', { skip: SKIP }, async () => {
  const { ctx, p } = await open({ viewport: { width: 360, height: 780 } });
  await noHorizontalScroll(p, 'Pendientes con dudas');
  const hs = await p.locator('#notes-items .item .btn').evaluateAll((els) => els.map((e) => e.getBoundingClientRect()));
  assert.ok(hs.every((r) => r.height >= 40 && r.right <= 360), 'botones de al menos 40 px y dentro de la pantalla');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
