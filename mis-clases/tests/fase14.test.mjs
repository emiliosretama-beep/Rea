// Fase 14 (0.14.0): horario semanal. Grabar elige sola la materia de esa hora y
// sugiere el título; el horario se edita en Ajustes y va en el respaldo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startServer, makeFakeAudio, launch } from './helpers.mjs';
import { setupWith, seedClass, seedSubject, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { hasFfmpeg } from './media.mjs';
import {
  toMin, fmtHM, cleanSlot, sortSlots, overlaps, slotAt, todaySlots, suggestTitle, mergeSchedule, dayName,
} from '../app/js/scheduleCore.js';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
const TMP = mkdtempSync(join(tmpdir(), 'fase14-'));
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

// ── Lógica pura ── (7 dic 2026 es lunes)
const at = (d, h, m) => new Date(2026, 11, d, h, m);
const SLOTS = [
  { id: 'a', subjectId: 'fr', day: 1, start: '08:00', end: '09:00' },
  { id: 'b', subjectId: 'hi', day: 1, start: '09:00', end: '10:30' },
  { id: 'c', subjectId: 'ma', day: 3, start: '07:00', end: '08:00' },
];

test('horario: horas y bloques válidos', () => {
  assert.equal(toMin('8:05'), 485);
  assert.equal(toMin('24:00'), null);
  assert.equal(toMin('ocho'), null);
  assert.equal(fmtHM('08:05'), '8:05');
  assert.deepEqual(cleanSlot({ id: 'x', subjectId: 'hi', day: '2', start: '7:00', end: '7:50' }), { id: 'x', subjectId: 'hi', day: 2, start: '07:00', end: '07:50' });
  assert.throws(() => cleanSlot({ subjectId: 'hi', day: 1, start: '9:00', end: '8:00' }), /fin va después/);
  assert.throws(() => cleanSlot({ subjectId: 'hi', day: 9, start: '9:00', end: '10:00' }), /día/);
  assert.throws(() => cleanSlot({ subjectId: '', day: 1, start: '9:00', end: '10:00' }), /materia/);
  assert.equal(dayName(3), 'Miércoles');
});

test('horario: orden de lunes a domingo y bloques encimados', () => {
  const sun = { id: 'd', subjectId: 'x', day: 0, start: '10:00', end: '11:00' };
  assert.deepEqual(sortSlots([sun, ...SLOTS].reverse()).map((s) => s.id), ['a', 'b', 'c', 'd']);
  assert.deepEqual(overlaps(SLOTS, { id: 'n', day: 1, start: '08:30', end: '09:15' }).map((s) => s.id), ['a', 'b']);
  assert.deepEqual(overlaps(SLOTS, { id: 'n', day: 1, start: '10:30', end: '11:00' }), [], 'pegado no es encimado');
  assert.deepEqual(overlaps(SLOTS, { ...SLOTS[0], end: '08:50' }), [], 'no choca consigo mismo');
});

test('horario: la clase de ahora', () => {
  assert.equal(slotAt(SLOTS, at(7, 7, 50)).id, 'a', '10 min antes ya la propone');
  assert.equal(slotAt(SLOTS, at(7, 7, 40)), null, '20 min antes todavía no');
  assert.equal(slotAt(SLOTS, at(7, 8, 30)).id, 'a');
  assert.equal(slotAt(SLOTS, at(7, 8, 55)).id, 'b', 'la que termina en 5 min cede a la siguiente');
  assert.equal(slotAt(SLOTS, at(7, 10, 29)).id, 'b');
  assert.equal(slotAt(SLOTS, at(7, 10, 30)), null);
  assert.equal(slotAt(SLOTS, at(8, 8, 30)), null, 'el martes no hay');
  assert.deepEqual(todaySlots(SLOTS, at(9, 12, 0)).map((s) => s.id), ['c']);
});

test('horario: título sugerido y unir el horario de un respaldo', () => {
  assert.equal(suggestTitle({ subjectId: 'hi', classes: [{ subjectId: 'hi' }, { subjectId: 'fr' }], now: at(7, 9, 0) }), 'Clase 2 · lun 7 dic');
  const { slots, added } = mergeSchedule(SLOTS, [
    { ...SLOTS[0] }, // ya está (mismo id)
    { id: 'z', subjectId: 'fr', day: 1, start: '08:00', end: '09:00' }, // idéntico con otro id
    { id: 'y', subjectId: 'hi', day: 5, start: '8:00', end: '9:00' }, // nuevo
    { id: 'w', subjectId: 'borrada', day: 4, start: '8:00', end: '9:00' }, // materia que no existe aquí
    { id: 'v', subjectId: 'hi', day: 2, start: '9:00', end: '8:00' }, // inválido
  ], new Map(), new Set(['fr', 'hi', 'ma']));
  assert.equal(added, 1);
  assert.deepEqual(slots.map((s) => s.id), ['a', 'b', 'c', 'y']);
  assert.equal(slots[3].start, '08:00');
  assert.equal(mergeSchedule(SLOTS, undefined).added, 0);
});

// ── Interfaz ──
// Captura lo que se comparte (como en fase11): navigator.share guarda los archivos en window.__shared.
const FAKE_SHARE = `(() => {
  window.__shared = [];
  navigator.canShare = (d) => !!(d && d.files && d.files.length);
  navigator.share = async (d) => {
    for (const f of d.files) {
      const u8 = new Uint8Array(await f.arrayBuffer());
      let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
      window.__shared.push({ name: f.name, size: f.size, b64: btoa(s) });
    }
  };
})()`;
// Lunes 7 de diciembre de 2026 en Ciudad de México (UTC−6, sin horario de verano).
const MONDAY = (hm) => `2026-12-07T${hm}:00-06:00`;

async function addSlot(p, { subject, day, start, end }) {
  await p.click('#btn-add-slot');
  await p.waitForSelector('dialog[open] #slot-subject');
  if (subject) await p.selectOption('#slot-subject', { label: subject });
  if (day != null) await p.selectOption('#slot-day', String(day));
  if (start) await p.fill('#slot-start', start);
  if (end) await p.fill('#slot-end', end);
  await p.click('dialog[open] button:has-text("Guardar")');
}

const scheduleOf = (p) => p.evaluate(async () => (await (await import('./js/db.js')).getSetting('schedule', [])));

test('0.14: armar el horario desde Ajustes', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, { autoNotes: false, viewport: { width: 360, height: 780 } });
  const { ctx, p, base } = env;
  await p.clock.setFixedTime(MONDAY('08:30'));
  await seedSubject(p, 'Historia', '#2c5d8f', 'es');
  await seedSubject(p, 'Francés', '#a04b2e', 'fr');

  await p.goto(base + '#/ajustes');
  await p.waitForSelector('#schedule-card');
  assert.match(await p.locator('#schedule-card').innerText(), /Grabar elegirá sola/);
  await p.click('#btn-schedule');
  await p.waitForURL(/#\/horario$/);
  await p.waitForSelector('#schedule-empty');

  await addSlot(p, { subject: 'Historia', day: 1, start: '08:00', end: '09:00' });
  await p.waitForSelector('#schedule-day-1 .row');
  // El siguiente bloque del mismo día empieza cuando termina el anterior.
  await p.click('#btn-add-slot');
  await p.waitForSelector('dialog[open] #slot-start');
  assert.equal(await p.inputValue('#slot-day'), '1');
  assert.equal(await p.inputValue('#slot-start'), '09:00');
  assert.equal(await p.inputValue('#slot-end'), '10:00');
  await p.selectOption('#slot-subject', { label: 'Francés' });
  await p.fill('#slot-end', '10:30');
  await p.click('dialog[open] button:has-text("Guardar")');
  await p.waitForFunction(() => document.querySelectorAll('#schedule-day-1 .row').length === 2);

  // Uno encimado no se guarda: avisa y deja el formulario abierto.
  await addSlot(p, { subject: 'Historia', day: 1, start: '08:30', end: '09:30' });
  await p.waitForFunction(() => /Se encima con Historia \(lunes 8:00–9:00\)/.test(document.getElementById('toast')?.textContent || ''));
  await p.waitForSelector('dialog[open] #slot-subject');
  await p.click('dialog[open] button:has-text("Cancelar")');
  await addSlot(p, { subject: 'Historia', day: 3, start: '10:00', end: '11:00' });
  await p.waitForSelector('#schedule-day-3 .row');
  assert.equal((await scheduleOf(p)).length, 3);

  // Hoy (lunes 8:30): Historia es "Ahora" y se puede grabar con un toque.
  const today = await p.locator('#schedule-today').innerText();
  assert.match(today, /Hoy, lunes/);
  assert.match(today, /8:00–9:00\s+Historia\s+Ahora/);
  assert.match(await p.locator('#btn-record-now').innerText(), /Grabar Historia/);

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500); // que terminen las transiciones de color
    await noHorizontalScroll(p, `horario ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste horario ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f14-horario-${theme}.png`, fullPage: true });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // Editar y quitar.
  await p.click('#schedule-day-1 button[aria-label="Editar Francés del lunes"]');
  await p.waitForSelector('dialog[open] #slot-end');
  assert.equal(await p.inputValue('#slot-start'), '09:00');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/f14-bloque-light.png` });
  await p.fill('#slot-end', '10:00');
  await p.click('dialog[open] button:has-text("Guardar")');
  await p.waitForFunction(() => /9:00–10:00/.test(document.querySelector('#schedule-day-1')?.textContent || ''));
  await p.click('#schedule-day-3 button[aria-label="Quitar Historia del miércoles"]');
  await p.locator('dialog.sheet[open]').getByRole('button', { name: 'Quitar' }).click();
  await p.waitForSelector('#schedule-day-3', { state: 'detached' });

  await p.goto(base + '#/ajustes');
  await p.waitForSelector('#schedule-card');
  assert.match(await p.locator('#schedule-card').innerText(), /2 clases a la semana, en 1 día/);

  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('0.14: Grabar elige la materia de esa hora y sugiere el título', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, { autoNotes: false, viewport: { width: 360, height: 780 } });
  const { ctx, p, base } = env;
  // Sin horario: invita a armarlo y no cambia la materia (la primera en orden).
  await seedSubject(p, 'Historia', '#2c5d8f', 'es');
  await seedClass(p, { lines: [[0, 5, 'Bonjour.']], lang: 'fr', title: 'Leçon 1' }); // crea "Francés" con 1 clase
  await p.goto(base + '#/grabar');
  await p.waitForSelector('#rec-subject');
  assert.match(await p.locator('#rec-schedule-hint').innerText(), /Agrega tu horario y la materia se elegirá sola/);

  // Con horario: el lunes a las 8:55 termina Francés y empieza Historia → Historia.
  const ids = await p.evaluate(async () => {
    const db = await import('./js/db.js');
    const subs = await db.getAll('subjects');
    const id = (n) => subs.find((s) => s.name === n).id;
    await db.setSetting('schedule', [
      { id: 's1', subjectId: id('Francés'), day: 1, start: '08:00', end: '09:00' },
      { id: 's2', subjectId: id('Historia'), day: 1, start: '09:00', end: '10:30' },
    ]);
    return { fr: id('Francés'), hi: id('Historia') };
  });
  await p.clock.setFixedTime(MONDAY('08:55'));
  await p.goto(base + '#/');
  await p.goto(base + '#/grabar');
  await p.waitForSelector('#rec-schedule-hint');
  assert.equal(await p.inputValue('#rec-subject'), ids.hi, 'Historia aunque Francés va primero en la lista');
  assert.equal(await p.inputValue('#rec-title'), 'Clase 1 · lun 7 dic');
  assert.equal(await p.locator('#rec-schedule-hint').innerText(), 'Según tu horario: Historia, 9:00–10:30.');
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `grabar con horario ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste grabar con horario ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f14-grabar-${theme}.png` });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // Cambiar de materia cambia la sugerencia… mientras no hayas escrito tú.
  await p.selectOption('#rec-subject', ids.fr);
  assert.equal(await p.inputValue('#rec-title'), 'Clase 2 · lun 7 dic');
  await p.fill('#rec-title', 'Le subjonctif');
  await p.selectOption('#rec-subject', ids.hi);
  assert.equal(await p.inputValue('#rec-title'), 'Le subjonctif');

  // Si vienes de una materia (?materia=), manda esa y no hay aviso del horario.
  await p.goto(`${base}#/grabar?materia=${ids.fr}`);
  await p.waitForSelector('#rec-subject');
  assert.equal(await p.inputValue('#rec-subject'), ids.fr);
  assert.equal(await p.locator('#rec-schedule-hint').count(), 0);

  // La clase se crea con la materia y el título sugeridos.
  await p.goto(base + '#/');
  await p.goto(base + '#/grabar');
  await p.waitForSelector('#rec-schedule-hint');
  await p.getByRole('button', { name: 'Empezar a grabar' }).click();
  await p.getByRole('button', { name: 'Sí, tengo permiso' }).click();
  await p.getByRole('button', { name: 'Pausar' }).waitFor();
  const cls = await p.evaluate(async () => (await (await import('./js/db.js')).getAll('classes')).find((c) => c.status === 'recording'));
  assert.equal(cls.subjectId, ids.hi);
  assert.equal(cls.title, 'Clase 1 · lun 7 dic');

  await ctx.close();
});

test('0.14: el horario va en el respaldo y se une sin borrar nada', { skip: SKIP }, async () => {
  const a = await setupWith(browser, srv, { autoNotes: false });
  await a.ctx.addInitScript(FAKE_SHARE);
  await a.p.reload();
  await a.p.waitForSelector('html[data-ready="1"]');
  await seedClass(a.p, { lines: [[0, 5, 'Hola.']], title: 'Con horario' });
  await a.p.evaluate(async () => {
    const db = await import('./js/db.js');
    const [s] = await db.getAll('subjects');
    await db.setSetting('schedule', [{ id: 'h1', subjectId: s.id, day: 2, start: '07:00', end: '08:00' }]);
  });
  await a.p.goto(a.base + '#/ajustes');
  await a.p.uncheck('#backup-audio');
  await a.p.click('#btn-backup');
  await a.p.click('#btn-backup-save');
  await a.p.waitForFunction(() => window.__shared.length === 1);
  const f = await a.p.evaluate(() => window.__shared[0]);
  const zip = join(TMP, 'horario.zip');
  writeFileSync(zip, Buffer.from(f.b64, 'base64'));
  const data = JSON.parse(execFileSync('unzip', ['-p', zip, 'data.json']).toString());
  assert.equal(data.schedule.length, 1);
  assert.equal(data.schedule[0].start, '07:00');
  await a.ctx.close();

  // Otro dispositivo que ya tiene su propio horario (de otra materia).
  const b = await setupWith(browser, srv, { autoNotes: false });
  await b.p.evaluate(async () => {
    const db = await import('./js/db.js');
    await db.put('subjects', { id: 'propia', name: 'Química', lang: 'es', color: '#555', vocab: '', createdAt: Date.now() });
    await db.setSetting('schedule', [{ id: 'q1', subjectId: 'propia', day: 4, start: '12:00', end: '13:00' }]);
  });
  await b.p.goto(b.base + '#/ajustes');
  await b.p.locator('#restore-file').setInputFiles(zip);
  await b.p.waitForSelector('dialog[open]');
  assert.match(await b.p.textContent('dialog[open]'), /1 clase del horario/);
  await b.p.click('dialog[open] button:has-text("Agregar")');
  await b.p.waitForSelector('#restore-out .tr-ok');
  assert.match(await b.p.textContent('#restore-out'), /1 clase del horario/);
  const merged = await scheduleOf(b.p);
  assert.deepEqual(merged.map((s) => s.id).sort(), ['h1', 'q1']);

  // Restaurar otra vez no repite nada.
  await b.p.locator('#restore-file').setInputFiles(zip);
  await b.p.waitForSelector('#restore-out .tr-ok');
  assert.match(await b.p.textContent('#restore-out'), /ya está en este dispositivo/);
  assert.deepEqual(realErrors(b.ctx), []);
  await b.ctx.close();
});
