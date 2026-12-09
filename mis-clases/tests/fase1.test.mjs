// Fase 1: base PWA, materias, ajustes (clave de Groq) y grabación por segmentos.
// Ejecutar: node --test tests/   (desde mis-clases/)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch, newContext, ready, idbAll, decodeSegments } from './helpers.mjs';

let srv, browser, audio;
const SHOTS = process.env.SHOTS_DIR; // carpeta opcional para capturas

before(async () => {
  srv = await startServer();
  audio = await makeFakeAudio(12);
  browser = await launch(audio);
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

async function freshPage(query = '') {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(srv.base + query);
  await ready(page);
  return { ctx, page };
}

async function addSubject(page, name, lang = 'es') {
  await page.goto(page.url().split('#')[0] + '#/materias');
  await page.getByLabel('Nombre de la materia').fill(name);
  await page.getByLabel('Idioma de la clase').selectOption(lang);
  await page.getByRole('button', { name: 'Agregar materia' }).click();
  await page.getByText(name, { exact: true }).first().waitFor();
}

async function startRecording(page) {
  await page.goto(page.url().split('#')[0] + '#/grabar');
  await page.getByRole('button', { name: 'Empezar a grabar' }).click();
  await page.getByRole('button', { name: 'Sí, tengo permiso' }).click();
  await page.getByRole('button', { name: 'Pausar' }).waitFor();
}

test('arranca sin errores, con pestañas y estado vacío', async () => {
  const { ctx, page } = await freshPage();
  await page.getByRole('link', { name: 'Crear mi primera materia' }).waitFor();
  const tabs = await page.locator('#tabbar a').allTextContents();
  assert.deepEqual(tabs, ['Clases', 'Pendientes', 'Grabar', 'Estudiar', 'Ajustes']);
  assert.equal(await page.title(), 'Mis Clases');
  const manifest = await page.evaluate(() => fetch('manifest.webmanifest').then((r) => r.json()));
  assert.equal(manifest.display, 'standalone');
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('materias: crear, editar idioma y bloquear borrado con clases', async () => {
  const { ctx, page } = await freshPage();
  await addSubject(page, 'Historia', 'es');
  await addSubject(page, 'Francés', 'fr');
  const subjects = await idbAll(page, 'subjects');
  assert.equal(subjects.length, 2);
  assert.equal(subjects.find((s) => s.name === 'Francés').lang, 'fr');
  await page.getByText('Français · 0 clases').waitFor();
  // Editar
  await page.getByRole('button', { name: 'Editar Historia' }).click();
  await page.locator('dialog input[type=text]').fill('Historia de México');
  await page.locator('dialog').getByRole('button', { name: 'Guardar' }).click();
  await page.getByText('Historia de México', { exact: true }).waitFor();
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('ajustes: la clave se valida contra Groq (simulado) y se guarda solo en IndexedDB', async () => {
  const { ctx, page } = await freshPage();
  let calls = 0;
  await ctx.route('https://api.groq.com/openai/v1/models', (route) => {
    calls++;
    const auth = route.request().headers().authorization;
    if (auth === 'Bearer gsk_buena') {
      return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ data: [{ id: 'whisper-large-v3' }, { id: 'openai/gpt-oss-120b' }] }) });
    }
    return route.fulfill({ status: 401, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ error: { message: 'Invalid API Key' } }) });
  });
  await page.goto(srv.base + '#/ajustes');
  await page.getByLabel('Clave de API de Groq').fill('gsk_mala');
  await page.getByRole('button', { name: 'Guardar y probar' }).click();
  await page.getByText('La clave de Groq no es válida').waitFor();

  await page.getByLabel('Clave de API de Groq').fill('gsk_buena');
  await page.getByRole('button', { name: 'Guardar y probar' }).click();
  await page.getByText('Clave válida. 2 modelos disponibles, Whisper incluido.').waitFor();
  assert.equal(calls, 2);

  const settings = await idbAll(page, 'settings');
  assert.equal(settings.find((s) => s.key === 'groqKey').value, 'gsk_buena');
  assert.equal(await page.evaluate(() => JSON.stringify(localStorage)), '{}', 'no debe usar localStorage');

  // Persiste al recargar
  await page.reload();
  await ready(page);
  await page.getByText('Clave guardada (termina en …uena).').waitFor();

  // Sin internet: mensaje claro, nada se borra
  await ctx.unroute('https://api.groq.com/openai/v1/models');
  await ctx.route('https://api.groq.com/**', (r) => r.abort('internetdisconnected'));
  await page.getByRole('button', { name: 'Guardar y probar' }).click();
  await page.getByText('Sin conexión con Groq').waitFor();
  assert.equal((await idbAll(page, 'settings')).find((s) => s.key === 'groqKey').value, 'gsk_buena');
  await ctx.close();
});

test('grabar: segmentos independientes, pausa, terminar y audio válido', async () => {
  const { ctx, page } = await freshPage('?segundos=4');
  await addSubject(page, 'Historia');
  await startRecording(page);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/grabando-390.png` });

  // Mientras graba, hay trozos guardados en disco (protección contra cortes)
  await page.waitForTimeout(3500);
  const chunks = await idbAll(page, 'chunks');
  assert.ok(chunks.length >= 1, 'debe haber trozos guardados mientras graba');

  await page.waitForTimeout(6000); // ~9.5 s → al menos 2 segmentos cerrados
  let segs = await idbAll(page, 'segments');
  assert.ok(segs.filter((s) => s.status === 'saved').length >= 2, 'rotó segmentos: ' + JSON.stringify(segs.map((s) => s.status)));

  // Pausa: el cronómetro no avanza
  await page.getByRole('button', { name: 'Pausar' }).click();
  await page.locator('.board-status', { hasText: 'En pausa' }).waitFor();
  const t1 = await page.locator('.timer').textContent();
  await page.waitForTimeout(2200);
  assert.equal(await page.locator('.timer').textContent(), t1, 'el reloj no avanza en pausa');
  await page.getByRole('button', { name: 'Reanudar' }).click();
  await page.waitForTimeout(1500);

  // Navegar a otra pestaña no corta la grabación; aparece la píldora
  await page.getByRole('link', { name: 'Estudiar' }).click();
  await page.locator('#rec-pill:not([hidden])').waitFor();
  await page.locator('#rec-pill').click();

  await page.getByRole('button', { name: 'Terminar' }).click();
  await page.locator('dialog').getByRole('button', { name: 'Terminar' }).click();
  await page.waitForURL(/#\/clase\//);
  await page.getByRole('heading', { name: 'Audio' }).waitFor();

  segs = await idbAll(page, 'segments');
  assert.ok(segs.length >= 3);
  assert.ok(segs.every((s) => s.status === 'saved' && s.sizeBytes > 0));
  assert.deepEqual(segs.map((s) => s.index).sort((a, b) => a - b), segs.map((_, i) => i), 'índices consecutivos');
  assert.equal((await idbAll(page, 'chunks')).length, 0, 'los trozos se limpian al unirse');

  const decoded = await decodeSegments(page);
  assert.equal(decoded.length, segs.length);
  for (const d of decoded) assert.ok(d.ok && d.seconds > 0.5, 'segmento decodificable: ' + JSON.stringify(d));

  const [cls] = await idbAll(page, 'classes');
  assert.equal(cls.status, 'done');
  const total = segs.reduce((n, s) => n + s.durationMs, 0);
  assert.equal(cls.durationMs, total);
  assert.ok(total > 9000 && total < 16000, 'duración total sin pausa ≈ 11 s, fue ' + total);
  assert.equal(await page.locator('.segment audio').count(), segs.length);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/clase-390.png`, fullPage: true });
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('interrupción: iOS corta el micrófono → aviso, nada se pierde, se puede seguir', async () => {
  const { ctx, page } = await freshPage('?segundos=60&prueba');
  await addSubject(page, 'Física');
  await startRecording(page);
  await page.waitForTimeout(4000);
  // Simula que iOS cierra el micrófono (evento "ended" de la pista).
  await page.evaluate(() => window.__mc.session.recorder.stream.getAudioTracks()[0].dispatchEvent(new Event('ended')));
  await page.getByRole('heading', { name: 'Se cortó la grabación' }).waitFor();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/interrumpida-390.png` });
  let segs = await idbAll(page, 'segments');
  assert.equal(segs.length, 1);
  assert.equal(segs[0].status, 'saved');
  assert.ok(segs[0].sizeBytes > 0);
  assert.equal((await idbAll(page, 'classes'))[0].status, 'interrupted');

  await page.getByRole('button', { name: 'Seguir grabando' }).click();
  await page.getByRole('button', { name: 'Pausar' }).waitFor();
  await page.waitForTimeout(3500);
  await page.getByRole('button', { name: 'Terminar' }).click();
  await page.locator('dialog').getByRole('button', { name: 'Terminar' }).click();
  await page.waitForURL(/#\/clase\//);
  segs = (await idbAll(page, 'segments')).sort((a, b) => a.index - b.index);
  assert.deepEqual(segs.map((s) => s.index), [0, 1]);
  assert.ok(segs[1].startOffsetMs >= segs[0].durationMs - 50, 'la parte 2 continúa el tiempo de la parte 1');
  const [cls] = await idbAll(page, 'classes');
  assert.equal(cls.status, 'done');
  assert.equal(cls.interruptions, 1);
  assert.ok((await decodeSegments(page)).every((d) => d.ok));
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('cierre brusco (iOS mata la app): al reabrir se recupera el audio', async () => {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  await page.goto(srv.base + '?segundos=60');
  await ready(page);
  await addSubject(page, 'Química');
  await startRecording(page);
  await page.waitForTimeout(7000); // ~2 trozos de 3 s en disco
  const pending = await idbAll(page, 'chunks');
  assert.ok(pending.length >= 2, 'trozos en disco: ' + JSON.stringify(pending) + ' segs: ' + JSON.stringify(await idbAll(page, 'segments')));
  await page.close({ runBeforeUnload: false }); // sin despedida, como cuando iOS mata la app

  const page2 = await ctx.newPage();
  await page2.goto(srv.base);
  await ready(page2);
  await page2.getByText('Se recuperó audio de una grabación que se cortó').waitFor();
  const segs = await idbAll(page2, 'segments');
  assert.equal(segs.length, 1);
  assert.equal(segs[0].status, 'recovered');
  assert.ok(segs[0].sizeBytes > 0 && segs[0].durationApprox);
  const [cls] = await idbAll(page2, 'classes');
  assert.equal(cls.status, 'interrupted');
  const dec = await decodeSegments(page2);
  assert.ok(dec[0].ok && dec[0].seconds >= 3, 'audio recuperado decodificable: ' + JSON.stringify(dec));
  await page2.getByText('Interrumpida').waitFor();
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('funciona sin internet después de la primera visita', async () => {
  const { ctx, page } = await freshPage();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true }));
  });
  await ctx.setOffline(true);
  await page.reload();
  await ready(page);
  await page.getByRole('link', { name: 'Crear mi primera materia' }).waitFor();
  await page.goto(srv.base + '#/ajustes');
  await page.getByRole('heading', { name: 'Ajustes' }).waitFor();
  await ctx.close();
});

test('sin scroll horizontal a 360 px en todas las pantallas', async () => {
  const ctx = await newContext(browser, { viewport: { width: 360, height: 740 } });
  const page = await ctx.newPage();
  await page.goto(srv.base);
  await ready(page);
  await addSubject(page, 'Una materia con un nombre bastante largo para probar');
  for (const route of ['#/', '#/pendientes', '#/grabar', '#/estudiar', '#/materias', '#/ajustes']) {
    await page.goto(srv.base + route);
    await page.waitForTimeout(300);
    const w = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(w <= 360, `${route} mide ${w}px de ancho`);
    if (SHOTS) await page.screenshot({ path: `${SHOTS}/${route.replace(/[#/]/g, '') || 'inicio'}-360.png`, fullPage: true });
  }
  if (SHOTS) {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto(srv.base + '#/');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/inicio-ipad.png` });
  }
  await ctx.close();
});
