// 0.10.0: pantalla de Diagnóstico y recordatorio de respaldo.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch } from './helpers.mjs';
import { setupWith, seedClass, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { hasFfmpeg } from './media.mjs';
import { backupReminder, recordBackup, covered, daysAgo, formatReport, scrub, worst, lastBackupAt } from '../app/js/health.js';
import { VERSION } from '../app/js/version.js';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 9, 18);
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

// ---------- Lógica (Node) ----------

test('respaldo: avisa a los 14 días de la clase más vieja sin respaldar', () => {
  const c = (id, daysOld, subjectId = 's1', status = 'done') => ({ id, subjectId, status, startedAt: NOW - daysOld * DAY });
  assert.equal(backupReminder({ classes: [], now: NOW }), null, 'sin clases no hay aviso');
  assert.equal(backupReminder({ classes: [c('a', 13)], now: NOW }), null, '13 días: todavía no');
  assert.deepEqual(backupReminder({ classes: [c('a', 20), c('b', 2)], now: NOW }), { days: 20, pending: 2, lastAt: null });
  assert.equal(backupReminder({ classes: [c('a', 20, 's1', 'recording')], now: NOW }), null, 'la que se está grabando no cuenta');

  // Un respaldo completo hace 1 día cubre todo lo anterior.
  const all = recordBackup({}, null, NOW - DAY);
  assert.equal(backupReminder({ classes: [c('a', 20), c('b', 2)], times: all, now: NOW }), null);
  // Un respaldo de la materia s1 no cubre la materia s2.
  const s1 = recordBackup({}, 's1', NOW - DAY);
  assert.ok(covered(c('a', 20, 's1'), s1));
  assert.ok(!covered(c('x', 20, 's2'), s1));
  assert.deepEqual(backupReminder({ classes: [c('a', 20, 's1'), c('x', 15, 's2')], times: s1, now: NOW }), { days: 15, pending: 1, lastAt: NOW - DAY });
  // "Recordar en 3 días" lo esconde hasta esa fecha.
  assert.equal(backupReminder({ classes: [c('a', 20)], snoozeUntil: NOW + 1, now: NOW }), null);
  assert.ok(backupReminder({ classes: [c('a', 20)], snoozeUntil: NOW - 1, now: NOW }));
  // Lo más reciente de cualquier respaldo.
  assert.equal(lastBackupAt({ all: 5, s1: 9 }), 9);
  assert.equal(lastBackupAt({}), null);
});

test('respaldo: "hoy", "ayer", "hace N días"', () => {
  const noon = new Date(2026, 11, 9, 12).getTime();
  assert.equal(daysAgo(noon - 3_600_000, noon), 'hoy');
  assert.equal(daysAgo(noon - DAY, noon), 'ayer');
  assert.equal(daysAgo(noon - 5 * DAY, noon), 'hace 5 días');
});

test('informe: marcas, resumen y nunca la clave', () => {
  const checks = [
    { label: 'Grabar audio', status: 'ok', detail: 'Sí.' },
    { label: 'Clave de Groq', status: 'fail', detail: 'Groq dijo: clave gsk_abc123XYZ inválida' },
    { label: 'Espacio', status: 'warn', detail: 'Poco.' },
  ];
  const r = formatReport({ version: '9.9.9', dbName: 'x', when: NOW, checks });
  assert.match(r, /^Mis Clases 9\.9\.9/);
  assert.match(r, /✓ Grabar audio: Sí\./);
  assert.match(r, /✗ Clave de Groq/);
  assert.match(r, /! Espacio: Poco\./);
  assert.match(r, /Resumen: 1 con error, 1 con aviso\./);
  assert.doesNotMatch(r, /abc123XYZ/);
  assert.equal(scrub('a gsk_Q-w_e1 b'), 'a gsk_… b');
  assert.equal(worst([{ status: 'ok' }, { status: 'warn' }]), 'warn');
  assert.equal(worst([{ status: 'info' }]), 'ok');
});

// ---------- Interfaz (Playwright) ----------

test('diagnóstico: revisa el dispositivo, prueba Groq y copia un informe sin la clave', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, { viewport: { width: 360, height: 780 } });
  const { ctx, p, base } = env;
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(base).origin });
  await p.goto(base + '#/ajustes');
  await p.click('#btn-diagnostic');
  await p.waitForSelector('#diag-list [data-id="key"]');
  const status = (id) => p.getAttribute(`#diag-list [data-id="${id}"]`, 'data-status');
  assert.equal(await status('rec'), 'ok');
  assert.equal(await status('key'), 'ok');
  assert.equal(await p.textContent('h1'), 'Diagnóstico');

  // Probar la clave: el simulador solo tiene Whisper, así que avisa que falta el modelo de apuntes.
  await p.click('#btn-diag-key');
  await p.waitForSelector('#diag-list [data-id="groq"]');
  assert.equal(await status('groq'), 'warn');
  assert.match(await p.textContent('#diag-list [data-id="groq"]'), /openai\/gpt-oss-120b/);

  // Grabar 5 s y transcribir (micrófono falso + Groq simulado), con aviso antes.
  await p.click('#btn-diag-rec');
  await p.click('dialog[open] button:has-text("Empezar")');
  await p.waitForSelector('#diag-heard', { timeout: 15_000 });
  assert.ok((await p.textContent('#diag-heard')).length > 5);
  assert.equal(await status('sample'), 'ok');
  assert.equal(await status('mic'), 'ok');

  // Informe copiado: versión sí, clave no.
  await p.click('#btn-diag-copy');
  await p.waitForSelector('#toast.show');
  const copied = await p.evaluate(() => navigator.clipboard.readText());
  assert.match(copied, new RegExp(`Mis Clases ${VERSION.replace(/\./g, '\\.')}`));
  assert.match(copied, /Grabar y transcribir/);
  assert.doesNotMatch(copied, /gsk_prueba/);

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500); // que terminen las transiciones de color
    await noHorizontalScroll(p, `diagnóstico ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f10-diagnostico-${theme}.png`, fullPage: true });
  }
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('diagnóstico: Groq caído no rompe nada y lo dice', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv);
  const { ctx, p, base } = env;
  await ctx.route('https://api.groq.com/openai/v1/audio/transcriptions', (route) => route.fulfill({
    status: 429, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify({ error: { message: 'Rate limit reached. Please try again in 7.5s.' } }),
  }));
  await p.goto(base + '#/diagnostico');
  await p.click('#btn-diag-rec');
  await p.click('dialog[open] button:has-text("Empezar")');
  await p.waitForSelector('#diag-list [data-id="sample"][data-status="fail"]', { timeout: 15_000 });
  assert.match(await p.textContent('#diag-list [data-id="sample"]'), /La grabación funcionó; Groq no: Llegaste al límite/);
  assert.equal(await p.isEnabled('#btn-diag-rec'), true, 'se puede reintentar');
  assert.deepEqual(realErrors(ctx).filter((e) => !/429/.test(e)), []);
  await ctx.close();
});

test('recordatorio de respaldo: aparece, se pospone, lleva al respaldo y se quita al guardar', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, { viewport: { width: 360, height: 780 } });
  const { ctx, p, base } = env;
  await ctx.addInitScript(() => {
    window.__shareMode = 'cancel';
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = async () => {
      if (window.__shareMode === 'cancel') throw new DOMException('cerrado', 'AbortError');
    };
  });
  await p.reload();
  await p.waitForSelector('html[data-ready="1"]');
  await seedClass(p, { lines: [[0, 5, 'Clase vieja.']], title: 'Clase vieja', startedAt: Date.now() - 20 * DAY });
  await seedClass(p, { lines: [[0, 5, 'Clase nueva.']], title: 'Clase nueva', startedAt: Date.now() - DAY });
  await p.goto(base + '#/');
  await p.reload();
  await p.waitForSelector('#backup-nudge');
  assert.match(await p.textContent('#backup-nudge'), /2 clases solo están en este dispositivo\. Aún no has guardado ningún respaldo/);
  await noHorizontalScroll(p, 'aviso de respaldo');
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500); // que terminen las transiciones de color
    assert.deepEqual(await contrastIssues(p), [], `contraste del aviso ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f10-aviso-respaldo-${theme}.png` });
  }

  // Posponer: se va y no vuelve al recargar.
  await p.click('#btn-nudge-later');
  await p.waitForFunction(async () => { const db = await import('./js/db.js'); return (await db.getSetting('backupSnoozeUntil', 0)) > Date.now(); });
  assert.equal(await p.locator('#backup-nudge').count(), 0);
  await p.reload();
  await p.waitForSelector('.list');
  assert.equal(await p.locator('#backup-nudge').count(), 0, 'pospuesto: no vuelve');
  await p.evaluate(async () => { const db = await import('./js/db.js'); await db.deleteSetting('backupSnoozeUntil'); });
  await p.reload();

  // "Respaldar ahora" lleva a la tarjeta de respaldo, a la vista.
  await p.click('#btn-nudge-backup');
  await p.waitForFunction(() => document.activeElement && document.activeElement.id === 'btn-backup');
  const inView = await p.evaluate(() => { const r = document.getElementById('backup-card').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight; });
  assert.ok(inView, 'la tarjeta de respaldo queda a la vista');
  assert.match(await p.textContent('#backup-last'), /Todavía no has guardado/);

  // Cerrar el menú de compartir no cuenta como respaldo.
  await p.click('#btn-backup');
  await p.click('#btn-backup-save');
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(async () => { const db = await import('./js/db.js'); return db.getSetting('backupTimes', null); }), null);

  // Guardarlo sí cuenta: el aviso se quita.
  await p.evaluate(() => { window.__shareMode = 'ok'; });
  await p.click('#btn-backup-save');
  await p.waitForFunction(() => /hoy/.test(document.getElementById('backup-last').textContent));
  const times = await p.evaluate(async () => { const db = await import('./js/db.js'); return db.getSetting('backupTimes', null); });
  assert.ok(times && times.all > Date.now() - 60_000);
  await p.goto(base + '#/');
  await p.waitForSelector('.list');
  assert.equal(await p.locator('#backup-nudge').count(), 0, 'ya respaldado: sin aviso');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
