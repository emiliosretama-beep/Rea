// 0.11.0: fotos del pizarrón pegadas al minuto de la clase, lectura con IA,
// buscador, exportar y respaldo.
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
import { fitSize, parseClock, guessAtMs, photosByParagraph, cleanReading, readingState } from '../app/js/photos.js';
import { searchAll } from '../app/js/search.js';
import { buildDoc, toMarkdown } from '../app/js/exporter.js';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
const TMP = mkdtempSync(join(tmpdir(), 'fase11-'));
let srv, browser, BOARD, TALL;

before(async () => {
  if (SKIP) return;
  // Fotos de prueba: una apaisada grande (se reduce a 1600 px) y una vertical.
  BOARD = join(TMP, 'pizarron.jpg');
  TALL = join(TMP, 'cuaderno.png');
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=2400x1600', '-frames:v', '1', BOARD]);
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0x2c5d8f:s=900x1400', '-frames:v', '1', TALL]);
  srv = await startServer();
  browser = await launch(await makeFakeAudio(8));
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

// ---------- Lógica (Node) ----------

test('fotos: tamaño, minuto escrito y minuto sugerido', () => {
  assert.deepEqual(fitSize(2400, 1600, 1600), { width: 1600, height: 1067 });
  assert.deepEqual(fitSize(900, 1400, 360), { width: 231, height: 360 });
  assert.deepEqual(fitSize(300, 200, 1600), { width: 300, height: 200 }, 'nunca agranda');
  assert.equal(parseClock('12:30'), 750_000);
  assert.equal(parseClock(' 1:02:03 '), 3_723_000);
  assert.equal(parseClock('5:7'), null);
  assert.equal(parseClock('12:61'), null);
  assert.equal(parseClock('hola'), null);
  const cls = { startedAt: 1_000_000, endedAt: 1_000_000 + 3_600_000, durationMs: 3_600_000 };
  assert.equal(guessAtMs(1_000_000 + 600_000, cls), 600_000, 'foto tomada a los 10 min');
  assert.equal(guessAtMs(1_000_000 + 3_900_000, cls), 3_600_000, 'poco después del final: al final');
  assert.equal(guessAtMs(1_000_000 - 5_000, cls), 0, 'antes de la clase: al inicio');
  assert.equal(guessAtMs(9e12, cls), 0, 'de otro día');
});

test('fotos: cada una va al párrafo que estaba sonando', () => {
  const paras = [{ start: 0 }, { start: 60 }, { start: 125 }];
  const m = photosByParagraph(paras, [{ id: 'a', atMs: 30_000 }, { id: 'b', atMs: 59_800 }, { id: 'c', atMs: 200_000 }, { id: 'd', atMs: 0 }]);
  assert.deepEqual([...m.entries()].map(([i, l]) => [i, l.map((x) => x.id)]), [[0, ['a', 'd']], [1, ['b']], [2, ['c']]]);
  assert.equal(photosByParagraph([], [{ id: 'a', atMs: 0 }]).size, 0);
});

test('fotos: limpieza de lo que lee la IA y lecturas colgadas', () => {
  assert.deepEqual(cleanReading('<think>mmm</think>\nPlan de San Luis\n- 1910'), { text: 'Plan de San Luis\n- 1910', illegible: false });
  assert.deepEqual(cleanReading('```\nx^2 + 1\n```'), { text: 'x^2 + 1', illegible: false });
  assert.deepEqual(cleanReading('ILEGIBLE'), { text: '', illegible: true });
  assert.equal(readingState({ reading: { status: 'working', at: 0 } }, 10 * 60_000).status, 'error');
  assert.equal(readingState({ reading: { status: 'working', at: 9 * 60_000 } }, 10 * 60_000).status, 'working');
  assert.equal(readingState({}).status, 'none');
});

test('fotos: el texto leído entra al buscador y a los apuntes exportados', () => {
  const cls = { id: 'c1', subjectId: 's1', title: 'Revolución', startedAt: 1 };
  const photos = [
    { id: 'p1', classId: 'c1', atMs: 95_000, reading: { status: 'done', text: 'Plan de San Luis\n- 20 de noviembre de 1910' } },
    { id: 'p2', classId: 'c1', atMs: 5_000, reading: null },
  ];
  const r = searchAll('san luis', { classes: [cls], subjects: [], paragraphsByClass: new Map(), notes: [], items: [], photos });
  assert.equal(r.total, 1);
  assert.deepEqual({ kind: r.groups[0].hits[0].kind, photoId: r.groups[0].hits[0].photoId, atS: r.groups[0].hits[0].atS }, { kind: 'pizarron', photoId: 'p1', atS: 95 });
  const md = toMarkdown(buildDoc({ cls, subject: null, notes: null, photos }));
  assert.match(md, /## Pizarrón\n\n### Foto del minuto 01:35\n\n- Plan de San Luis\n- 20 de noviembre de 1910/);
});

// ---------- Interfaz (Playwright) ----------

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

/** Respuesta del modelo de visión (texto plano, no JSON). */
const visionReply = (text) => ({ status: 200, body: { choices: [{ message: { role: 'assistant', content: text }, finish_reason: 'stop' }], usage: { total_tokens: 2400 } } });
const isVision = (call) => Array.isArray(call.body.messages[0].content);

const photosOf = (p) => p.evaluate(async () => {
  const db = await import('./js/db.js');
  const list = await db.getAll('photos');
  const blobs = await db.getAll('photoBlobs');
  return list.map((x) => ({ ...x, thumb: x.thumb.slice(0, 22), blob: (blobs.find((b) => b.photoId === x.id) || {}).data?.byteLength || 0 }));
});

async function pickFile(p, click, path) {
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), click()]);
  await fc.setFiles(path);
}

test('grabando: "Foto" guarda la foto en el minuto del toque, reducida, y aparece en la clase', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, { viewport: { width: 360, height: 780 } });
  const { ctx, p, base } = env;
  await seedSubject(p, 'Historia', '#2c5d8f', 'es');
  await p.goto(base + '#/grabar');
  await p.getByRole('button', { name: 'Empezar a grabar' }).click();
  await p.getByRole('button', { name: 'Sí, tengo permiso' }).click();
  await p.getByRole('button', { name: 'Pausar' }).waitFor();
  await p.waitForTimeout(2200);

  // Pide la cámara (capture) y guarda en el minuto del toque.
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#btn-photo')]);
  assert.equal(await p.getAttribute('#photo-picker', 'capture'), 'environment');
  await fc.setFiles(BOARD);
  await p.waitForFunction(() => /Foto en 00:0[2-4]/.test(document.getElementById('toast')?.textContent || ''));
  await p.waitForFunction(() => document.querySelector('#btn-photo .mark-count')?.textContent === '1');
  let [ph] = await photosOf(p);
  assert.ok(ph.atMs >= 2000 && ph.atMs < 4500, `minuto ${ph.atMs}`);
  assert.deepEqual([ph.width, ph.height, ph.source], [1600, 1067, 'camara']);
  assert.equal(ph.thumb, 'data:image/jpeg;base64');
  assert.ok(ph.blob > 1000 && ph.blob === ph.bytes, 'imagen grande guardada aparte');

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `grabando ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste grabando ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f11-grabando-${theme}.png` });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // Terminar: la clase muestra la foto en "Pizarrón" y en su párrafo.
  await p.getByRole('button', { name: 'Terminar', exact: true }).click();
  await p.locator('dialog').getByRole('button', { name: 'Terminar' }).click();
  await p.waitForURL(/#\/clase\//);
  await p.waitForSelector('#photo-grid .photo-thumb');
  assert.match(await p.textContent('#photo-grid .photo-thumb'), /00:0[2-4]/);
  await p.waitForSelector('.para .para-photos .para-photo', { timeout: 20_000 });
  assert.equal(await p.locator('.para-photo').count(), 1);

  // Visor: foto grande y "escuchar ese momento".
  await p.click('#photo-grid .photo-thumb');
  await p.waitForSelector('#photo-viewer[open] img.photo-full');
  assert.match(await p.getAttribute('#photo-viewer img.photo-full', 'src'), /^blob:/);
  await p.click('#btn-photo-play');
  await p.waitForFunction(() => [...document.querySelectorAll('audio')].some((a) => !a.paused));
  await p.waitForSelector('#photo-viewer', { state: 'detached' });
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('leer con IA: modelo de visión, sin "pensar", error 429 sin perder la foto, reintento y buscador', { skip: SKIP }, async () => {
  let mode = 'rate';
  const env = await setupWith(browser, srv, {
    viewport: { width: 360, height: 780 },
    chat: (call) => {
      if (!isVision(call)) return undefined;
      if (mode === 'rate') return { status: 429, body: { error: { message: 'Rate limit reached. Please try again in 12s.' } } };
      if (mode === 'no-reasoning' && call.body.reasoning_effort) return { status: 400, body: { error: { message: '`reasoning_effort` is not supported with this model' } } };
      return visionReply('<think>ok</think>Plan de San Luis\n- 20 de noviembre de 1910');
    },
  });
  const { ctx, p, base, calls } = env;
  const classId = await seedClass(p, { lines: [[0, 60, 'Hoy vemos el Plan de San Luis.'], [65, 200, 'Madero lo publicó en 1910.']], title: 'Revolución' });
  await p.goto(`${base}#/clase/${classId}`);
  await pickFile(p, () => p.click('#btn-add-photo'), BOARD);
  await p.fill('#photo-minute', '01:10');
  await p.click('dialog[open] button:has-text("Guardar")');
  await p.waitForSelector('#photo-grid .photo-thumb');
  assert.match(await p.textContent('#photo-grid .photo-thumb'), /01:10/);
  await p.waitForSelector('.para:nth-child(2) .para-photo');

  await p.click('#photo-grid .photo-thumb');
  await p.click('#btn-read-photo');
  await p.waitForSelector('#photo-reading .card-alert');
  assert.match(await p.textContent('#photo-reading'), /Llegaste al límite gratuito.*Reintentar \(espera 12 s\)/s);
  assert.equal((await photosOf(p)).length, 1, 'la foto sigue ahí');

  // El primer reintento: Groq no acepta reasoning_effort → se manda sin él.
  mode = 'no-reasoning';
  await p.click('#btn-read-photo');
  await p.waitForSelector('#photo-text');
  assert.equal(await p.textContent('#photo-text'), 'Plan de San Luis\n- 20 de noviembre de 1910');
  const vis = calls.filter(isVision);
  assert.equal(vis.length, 3);
  assert.equal(vis[0].body.model, 'qwen/qwen3.8-27b');
  assert.equal(vis[0].body.reasoning_effort, 'none');
  assert.equal(vis[2].body.reasoning_effort, undefined);
  const parts = vis[0].body.messages[0].content;
  assert.equal(parts[0].type, 'text');
  assert.match(parts[1].image_url.url, /^data:image\/jpeg;base64,\/9j\//);
  assert.equal(vis[0].auth, 'Bearer gsk_prueba');

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    assert.deepEqual(await contrastIssues(p), [], `contraste visor ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f11-visor-${theme}.png` });
  }
  await p.click('#btn-photo-close');
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `clase con fotos ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste clase ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f11-clase-${theme}.png`, fullPage: true });
  }

  // Buscador: lo leído del pizarrón se encuentra y abre la foto.
  await p.goto(base + '#/buscar');
  await p.fill('input[type="search"]', 'noviembre');
  await p.waitForSelector('.hit[href*="foto="]');
  assert.match(await p.textContent('.hit[href*="foto="]'), /Pizarrón · 01:10/);
  await p.click('.hit[href*="foto="]');
  await p.waitForSelector('#photo-viewer[open] #photo-text');
  assert.deepEqual(realErrors(ctx).filter((e) => !/\b(429|400)\b/.test(e)), []);
  await ctx.close();
});

test('fotos: cambiar minuto, borrar, y se borran con la clase', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv);
  const { ctx, p, base } = env;
  const classId = await seedClass(p, { lines: [[0, 300, 'Clase de cinco minutos.']], title: 'Corta' });
  await p.goto(`${base}#/clase/${classId}`);
  for (const f of [BOARD, TALL]) {
    await pickFile(p, () => p.click('#btn-add-photo'), f);
    await p.fill('#photo-minute', f === BOARD ? '04:00' : '99:00'); // 99:00 se ajusta al final
    await p.click('dialog[open] button:has-text("Guardar")');
    await p.waitForFunction((n) => document.querySelectorAll('#photo-grid .photo-thumb').length === n, f === BOARD ? 1 : 2);
  }
  const times = await p.locator('#photo-grid .photo-time').allTextContents();
  assert.deepEqual(times, ['04:00', '05:00']);
  const tall = (await photosOf(p)).find((x) => x.height > x.width);
  assert.deepEqual([tall.width, tall.height], [900, 1400], 'no se agranda');

  // Cambiar minuto: se reordena.
  await p.click('#photo-grid li:last-child .photo-thumb');
  await p.click('#btn-photo-move');
  await p.fill('#photo-minute', '00:30');
  await p.click('dialog[open] button:has-text("Guardar")');
  await p.waitForFunction(() => document.querySelector('#photo-viewer .photo-viewer-title')?.textContent.includes('00:30'));
  await p.click('#btn-photo-close');
  assert.deepEqual(await p.locator('#photo-grid .photo-time').allTextContents(), ['00:30', '04:00']);

  // Borrar una.
  await p.click('#photo-grid li:first-child .photo-thumb');
  await p.click('#btn-photo-delete');
  await p.click('dialog.sheet[open] button:has-text("Borrar")');
  await p.waitForFunction(() => document.querySelectorAll('#photo-grid .photo-thumb').length === 1);
  assert.equal((await photosOf(p)).length, 1);

  // Borrar la clase se lleva las fotos y sus imágenes.
  await p.click('#btn-delete-class');
  await p.click('dialog[open] button:has-text("Borrar")');
  await p.waitForURL(/#\/$/);
  const left = await p.evaluate(async () => { const db = await import('./js/db.js'); return [(await db.getAll('photos')).length, (await db.getAll('photoBlobs')).length]; });
  assert.deepEqual(left, [0, 0]);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('respaldo: las fotos (con su texto) viajan en el .zip, también sin audio', { skip: SKIP }, async () => {
  const a = await setupWith(browser, srv);
  await a.ctx.addInitScript(FAKE_SHARE);
  await a.p.reload();
  await a.p.waitForSelector('html[data-ready="1"]');
  const classId = await seedClass(a.p, { lines: [[0, 120, 'Hola.']], title: 'Con foto' });
  await a.p.goto(`${a.base}#/clase/${classId}`);
  await pickFile(a.p, () => a.p.click('#btn-add-photo'), BOARD);
  await a.p.fill('#photo-minute', '01:00');
  await a.p.click('dialog[open] button:has-text("Guardar")');
  await a.p.waitForSelector('#photo-grid .photo-thumb');
  await a.p.evaluate(async () => {
    const db = await import('./js/db.js');
    const [ph] = await db.getAll('photos');
    await db.put('photos', { ...ph, reading: { status: 'done', text: 'Texto del pizarrón', at: Date.now() } });
  });
  const [orig] = await photosOf(a.p);
  await a.p.goto(a.base + '#/ajustes');
  await a.p.uncheck('#backup-audio');
  await a.p.click('#btn-backup');
  await a.p.click('#btn-backup-save');
  await a.p.waitForFunction(() => window.__shared.length === 1);
  const f = await a.p.evaluate(() => window.__shared[0]);
  const zip = join(TMP, 'fotos.zip');
  writeFileSync(zip, Buffer.from(f.b64, 'base64'));
  const listing = execFileSync('unzip', ['-l', zip]).toString();
  assert.match(listing, new RegExp(`photos/${orig.id}\\.jpg`));
  assert.doesNotMatch(listing, /audio\//);
  await a.ctx.close();

  // Otro dispositivo.
  const b = await setupWith(browser, srv);
  await b.p.goto(b.base + '#/ajustes');
  await b.p.locator('#restore-file').setInputFiles(zip);
  await b.p.waitForSelector('dialog[open]');
  assert.match(await b.p.textContent('dialog[open]'), /1 foto del pizarrón/);
  await b.p.click('dialog[open] button:has-text("Agregar")');
  await b.p.waitForSelector('#restore-out .tr-ok');
  assert.match(await b.p.textContent('#restore-out'), /1 foto/);
  const [copy] = await photosOf(b.p);
  assert.deepEqual({ id: copy.id, atMs: copy.atMs, blob: copy.blob, text: copy.reading.text, thumb: copy.thumb },
    { id: orig.id, atMs: orig.atMs, blob: orig.blob, text: 'Texto del pizarrón', thumb: 'data:image/jpeg;base64' });
  assert.deepEqual(realErrors(b.ctx), []);
  await b.ctx.close();
});
