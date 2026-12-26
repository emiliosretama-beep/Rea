// Fase 1.1: marcas "Importante", pantalla negra, guardar en Archivos y 48 kbps.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch, newContext, ready, idbAll } from './helpers.mjs';

let srv, browser;
const SHOTS = process.env.SHOTS_DIR;

before(async () => {
  srv = await startServer();
  browser = await launch(await makeFakeAudio(12));
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

async function setup(query, ctxOpts) {
  const ctx = await newContext(browser, ctxOpts);
  const page = await ctx.newPage();
  await page.goto(srv.base + query);
  await ready(page);
  const base = page.url().split('#')[0];
  await page.goto(base + '#/materias');
  await page.getByLabel('Nombre de la materia').fill('Historia');
  await page.getByRole('button', { name: 'Agregar materia' }).click();
  await page.getByText('Español · 0 clases').waitFor();
  await page.goto(base + '#/grabar');
  await page.getByRole('button', { name: 'Empezar a grabar' }).click();
  await page.getByRole('button', { name: 'Sí, tengo permiso' }).click();
  await page.getByRole('button', { name: 'Pausar' }).waitFor();
  return { ctx, page };
}

async function finish(page) {
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await page.locator('dialog').getByRole('button', { name: 'Terminar' }).click();
  await page.waitForURL(/#\/clase\//);
  await page.getByRole('heading', { name: 'Audio' }).waitFor();
}

test('marcas Importante + pantalla negra (sobrevive a un aviso, sale con una interrupción)', async () => {
  const { ctx, page } = await setup('?segundos=4&prueba');
  // 0.16: hay dos <meta theme-color> (claro y oscuro); se leen todas.
  const theme = () => page.locator('meta[name="theme-color"]').evaluateAll((ms) => ms.map((m) => m.getAttribute('content')));
  const themeInicial = await theme();
  assert.equal(themeInicial.length, 2, 'un theme-color para claro y otro para oscuro');

  await page.waitForTimeout(1500);
  await page.locator('#btn-mark').click();
  await page.getByText(/⭐ Marcado en 00:0[1-2]/).waitFor();
  await page.locator('#btn-mark .mark-count', { hasText: '1' }).waitFor();

  // Pantalla negra
  await page.getByRole('button', { name: 'Pantalla negra' }).click();
  const overlay = page.locator('#blackout');
  await overlay.waitFor();
  assert.equal(await overlay.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgb(0, 0, 0)');
  const box = await overlay.boundingBox();
  assert.ok(box.width >= 390 && box.height >= 844, 'cubre toda la pantalla');
  assert.deepEqual(await theme(), ['#000000', '#000000']);
  // El reloj sigue avanzando dentro de la pantalla negra
  const t0 = await page.locator('.blackout-timer').textContent();
  await page.waitForTimeout(2200);
  assert.notEqual(await page.locator('.blackout-timer').textContent(), t0);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/pantalla-negra-390.png` });

  // Marcar desde la pantalla negra NO la cierra
  await page.waitForTimeout(3000); // ya en la parte 2 (segmentos de 4 s)
  await page.locator('#btn-mark-black').click();
  await page.locator('#btn-mark-black .mark-count', { hasText: '2' }).waitFor();
  assert.ok(await overlay.isVisible());

  // Un aviso redibuja la pantalla, pero sigues en negro y ves el aviso
  await page.evaluate(() => window.__mc.session.recorder.stream.getAudioTracks()[0].dispatchEvent(new Event('mute')));
  await page.locator('#blackout .blackout-warn').waitFor();
  assert.equal(await page.locator('#blackout').count(), 1, 'una sola capa negra');
  assert.deepEqual(await theme(), ['#000000', '#000000']);
  await page.evaluate(() => window.__mc.session.recorder.stream.getAudioTracks()[0].dispatchEvent(new Event('unmute')));
  await page.locator('#blackout .blackout-warn').waitFor({ state: 'detached' });

  // Tocar la pantalla te devuelve
  await page.locator('.blackout-hint').click();
  await overlay.waitFor({ state: 'detached' });
  assert.deepEqual(await theme(), themeInicial);

  // Volver a negro y que una interrupción te saque
  await page.getByRole('button', { name: 'Pantalla negra' }).click();
  await overlay.waitFor();
  await page.evaluate(() => window.__mc.session.recorder.stream.getAudioTracks()[0].dispatchEvent(new Event('ended')));
  await page.getByRole('heading', { name: 'Se cortó la grabación' }).waitFor();
  assert.equal(await page.locator('#blackout').count(), 0);
  assert.deepEqual(await theme(), themeInicial);

  await page.getByRole('button', { name: 'Terminar clase' }).click();
  await page.waitForURL(/#\/clase\//);

  const [cls] = await idbAll(page, 'classes');
  assert.equal(cls.marks.length, 2);
  assert.ok(cls.marks[0].atMs < cls.marks[1].atMs);
  assert.ok(cls.marks[1].atMs <= cls.durationMs);
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('detalle: tocar una marca reproduce la parte correcta 5 s antes; se puede quitar', async () => {
  const { ctx, page } = await setup('?segundos=10');
  await page.waitForTimeout(7500); // marca a ~7.5 s → debe saltar a ~2.5 s de la parte 1
  await page.locator('#btn-mark').click();
  await page.locator('#btn-mark .mark-count', { hasText: '1' }).waitFor();
  await page.waitForTimeout(4500); // segunda marca ya en la parte 2
  await page.locator('#btn-mark').click();
  await page.locator('#btn-mark .mark-count', { hasText: '2' }).waitFor();
  await page.waitForTimeout(1500);
  await finish(page);

  const [cls] = await idbAll(page, 'classes');
  const segs = (await idbAll(page, 'segments')).sort((a, b) => a.index - b.index);
  const m = cls.marks[0];
  const target = segs.find((s) => m.atMs >= s.startOffsetMs && m.atMs < s.startOffsetMs + s.durationMs);
  assert.ok(target, 'la marca cae dentro de una parte');

  await page.getByRole('heading', { name: 'Momentos importantes' }).waitFor();
  await page.getByRole('button', { name: /^Escuchar desde/ }).first().click();
  const li = page.locator(`.segment[data-index="${target.index}"]`);
  await page.waitForFunction((i) => document.querySelector(`.segment[data-index="${i}"]`)?.classList.contains('is-target'), target.index);
  const state = await li.locator('audio').evaluate((a) => ({ t: a.currentTime, paused: a.paused }));
  const expected = Math.max(0, (m.atMs - target.startOffsetMs) / 1000 - 5);
  assert.ok(expected > 1.5, 'la prueba debe ejercitar el salto de 5 s (esperado ' + expected + ')');
  assert.ok(Math.abs(state.t - expected) < 0.6, `currentTime ${state.t} ≈ ${expected}`);
  assert.equal(state.paused, false, 'se está reproduciendo');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/marcas-390.png`, fullPage: true });

  await page.getByRole('button', { name: /^Quitar marca/ }).first().click();
  await page.getByRole('button', { name: /^Escuchar desde/ }).nth(1).waitFor({ state: 'detached' });
  assert.equal((await idbAll(page, 'classes'))[0].marks.length, 1);

  // 48 kbps: menos de ~7 KB por segundo (64 kbps serían 8 KB/s)
  const bytes = segs.reduce((n, s) => n + s.sizeBytes, 0);
  const secs = segs.reduce((n, s) => n + s.durationMs, 0) / 1000;
  assert.ok(bytes / secs < 7000, `bitrate ${(bytes * 8 / secs / 1000).toFixed(1)} kbps`);
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('guardar en Archivos: comparte todas las partes con nombre claro', async () => {
  const { ctx, page } = await setup('?segundos=4');
  // Simula el menú de compartir de iOS
  await page.evaluate(() => {
    window.__shared = null;
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = async (d) => {
      window.__shared = d.files.map((f) => ({ name: f.name, type: f.type, size: f.size }));
    };
  });
  await page.waitForTimeout(9000);
  await finish(page);
  await page.evaluate(() => {
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = async (d) => { window.__shared = d.files.map((f) => ({ name: f.name, type: f.type, size: f.size })); };
  });
  await page.getByRole('button', { name: 'Guardar audio en Archivos' }).click();
  await page.waitForFunction(() => window.__shared);
  const shared = await page.evaluate(() => window.__shared);
  const segs = (await idbAll(page, 'segments')).sort((a, b) => a.index - b.index);
  assert.equal(shared.length, segs.length);
  shared.forEach((f, i) => {
    assert.match(f.name, new RegExp(`^Historia \\d{4}-\\d{2}-\\d{2} \\d{4} parte ${i + 1}\\.(m4a|webm)$`));
    assert.equal(f.size, segs[i].sizeBytes);
    assert.match(f.type, /^audio\/(mp4|webm)$/);
  });
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('guardar en Archivos sin menú de compartir: descarga cada parte', async () => {
  const { ctx, page } = await setup('?segundos=4', { acceptDownloads: true });
  await page.waitForTimeout(5000);
  await finish(page);
  await page.evaluate(() => { navigator.canShare = undefined; navigator.share = undefined; });
  const segs = await idbAll(page, 'segments');
  const downloads = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await page.getByRole('button', { name: 'Guardar audio en Archivos' }).click();
  await page.waitForFunction((n) => document.querySelectorAll('a[download]').length === 0 && n > 0, segs.length);
  await page.waitForTimeout(1000);
  assert.equal(downloads.length, segs.length, JSON.stringify(downloads));
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});
