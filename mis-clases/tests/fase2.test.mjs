// Fase 2: importar audio (Notas de Voz y otros), dividir sin recodificar.
// Requiere ffmpeg/ffprobe para crear y verificar los archivos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { writeFile, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { startServer, makeFakeAudio, launch, newContext, ready, idbAll } from './helpers.mjs';
import { hasFfmpeg, media, ffcheck, MEDIA_DIR } from './media.mjs';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
let srv, browser;
const SHOTS = process.env.SHOTS_DIR;
const OUT = join(MEDIA_DIR, 'salida');

before(async () => {
  if (SKIP) return;
  srv = await startServer();
  browser = await launch(await makeFakeAudio(5));
  await mkdir(OUT, { recursive: true });
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

async function page(opts = {}) {
  const ctx = await newContext(browser, { timezoneId: 'America/Mexico_City', ...opts });
  const p = await ctx.newPage();
  await p.goto(srv.base);
  await ready(p);
  await p.goto(srv.base + '#/materias');
  await p.getByLabel('Nombre de la materia').fill('Historia');
  await p.getByRole('button', { name: 'Agregar materia' }).click();
  await p.getByText('Español · 0 clases').waitFor();
  await p.goto(srv.base + '#/importar');
  await p.getByRole('heading', { name: 'Importar audio' }).waitFor();
  return { ctx, p };
}

async function pick(p, file) {
  await p.locator('#import-file').setInputFiles(file);
}

/** Copia el audio de cada parte desde IndexedDB a disco para revisarlo con ffmpeg. */
async function dumpSegments(p, prefix) {
  const segs = (await idbAll(p, 'segments')).sort((a, b) => a.index - b.index);
  const files = [];
  for (const s of segs) {
    const b64 = await p.evaluate((id) => new Promise((resolve, reject) => {
      const r = indexedDB.open('mis-clases');
      r.onsuccess = () => {
        const q = r.result.transaction('audio').objectStore('audio').get(id);
        q.onsuccess = () => {
          const u8 = new Uint8Array(q.result.data);
          let bin = '';
          for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
          r.result.close();
          resolve(btoa(bin));
        };
        q.onerror = () => reject(q.error);
      };
    }), s.id);
    const f = join(OUT, `${prefix}-parte${s.index + 1}.${s.ext}`);
    await writeFile(f, Buffer.from(b64, 'base64'));
    files.push({ seg: s, file: f });
  }
  return files;
}

test('nota de voz corta: se guarda tal cual, con la fecha de la grabación', { skip: SKIP }, async () => {
  const { ctx, p } = await page();
  const src = media('nota-corta.m4a');
  await pick(p, src);
  await p.getByText('Fecha tomada de la grabación').waitFor();
  // 15:15 UTC = 09:15 en Ciudad de México
  assert.equal(await p.locator('#import-date').inputValue(), '2026-12-04T09:15');
  assert.equal(await p.locator('#date-readable').textContent(), 'Viernes, 4 de diciembre, 9:15 a.m.');
  await p.getByText('Elegir otro archivo').waitFor();
  await p.getByText('03:20').waitFor();
  await p.getByText('1 parte', { exact: true }).waitFor();
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/importar-form-390.png`, fullPage: true });
  await p.getByLabel('Tema').fill('Revolución mexicana');
  await p.getByRole('button', { name: 'Importar clase' }).click();
  await p.waitForURL(/#\/clase\//);
  await p.getByText('Importada de "nota-corta.m4a"').waitFor();

  const [cls] = await idbAll(p, 'classes');
  assert.equal(cls.status, 'done');
  assert.equal(cls.source, 'import');
  assert.equal(cls.title, 'Revolución mexicana');
  assert.equal(new Date(cls.startedAt).toISOString(), '2026-12-04T15:15:00.000Z');
  assert.ok(Math.abs(cls.durationMs - 200000) < 100, String(cls.durationMs));
  const [seg] = await idbAll(p, 'segments');
  assert.equal(seg.sizeBytes, (await stat(src)).size, 'guardado byte por byte');
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('clase de 90 min: 9 partes de ~10 min, válidas para ffmpeg y < 25 MB', { skip: SKIP }, async () => {
  const { ctx, p } = await page();
  const src = media('clase-90min.m4a');
  await pick(p, src);
  await p.getByText('1:30:00').waitFor();
  await p.getByText('9 partes de ~10 min').waitFor();
  // Sin fecha en el archivo: avisa que revise la fecha
  await p.getByText('No venía la fecha en la grabación').waitFor();
  const t0 = Date.now();
  await p.getByRole('button', { name: 'Importar clase' }).click();
  await p.waitForURL(/#\/clase\//, { timeout: 120_000 });
  const ms = Date.now() - t0;

  const [cls] = await idbAll(p, 'classes');
  assert.equal(cls.status, 'done');
  assert.equal(cls.segmentCount, 9);
  const parts = await dumpSegments(p, 'clase90');
  let expectedStart = 0;
  let sum = 0;
  for (const { seg, file } of parts) {
    assert.ok(Math.abs(seg.startOffsetMs - expectedStart) <= 1, `parte ${seg.index + 1} empieza donde terminó la anterior`);
    expectedStart += seg.durationMs;
    const st = await stat(file);
    assert.ok(st.size < 25 * 1024 * 1024, `parte ${seg.index + 1}: ${st.size} bytes`);
    const c = ffcheck(file);
    assert.equal(c.errors, '', `ffmpeg sin errores en parte ${seg.index + 1}`);
    assert.equal(c.codec, 'aac');
    assert.ok(Math.abs(c.duration * 1000 - seg.durationMs) < 60, `duración parte ${seg.index + 1}: ${c.duration}s vs ${seg.durationMs}ms`);
    sum += c.duration;
  }
  assert.ok(Math.abs(sum - 5400) < 0.1, `suma de partes ${sum} s`);
  await p.locator('.meta span', { hasText: '9 partes' }).waitFor();
  console.log(`   importar 90 min tomó ${(ms / 1000).toFixed(1)} s en Chromium`);
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('calidad sin pérdida (ALAC): avisa y divide por tamaño', { skip: SKIP }, async () => {
  const { ctx, p } = await page();
  await pick(p, media('sin-perdida.m4a'));
  await p.getByText('calidad "Sin pérdida" (ALAC)').waitFor();
  await p.getByRole('button', { name: 'Importar clase' }).click();
  await p.waitForURL(/#\/clase\//);
  const parts = await dumpSegments(p, 'alac');
  assert.ok(parts.length >= 2);
  let sum = 0;
  for (const { file } of parts) {
    const c = ffcheck(file);
    assert.equal(c.errors, '');
    assert.equal(c.codec, 'alac');
    assert.ok((await stat(file)).size <= 21 * 1024 * 1024);
    sum += c.duration;
  }
  assert.ok(Math.abs(sum - 200) < 0.1, `suma ${sum}`);
  await ctx.close();
});

test('video .mp4: se guarda solo la pista de audio', { skip: SKIP }, async () => {
  const { ctx, p } = await page();
  const src = media('video.mp4');
  await pick(p, src);
  await p.getByRole('button', { name: 'Importar clase' }).click();
  await p.waitForURL(/#\/clase\//);
  const parts = await dumpSegments(p, 'video');
  assert.equal(parts.length, 1);
  const c = ffcheck(parts[0].file);
  assert.deepEqual(c.streams, ['audio'], 'sin pista de video');
  assert.equal(c.errors, '');
  assert.equal(parts[0].seg.ext, 'm4a');
  assert.ok((await stat(parts[0].file)).size < (await stat(src)).size / 2);
  await ctx.close();
});

test('MP4 fragmentado pequeño (como los del navegador): se acepta tal cual', { skip: SKIP }, async () => {
  const { ctx, p } = await page();
  await pick(p, media('fragmentado.m4a'));
  await p.getByRole('button', { name: 'Importar clase' }).click();
  await p.waitForURL(/#\/clase\//);
  const [seg] = await idbAll(p, 'segments');
  assert.equal(seg.ext, 'm4a');
  assert.ok(seg.sizeBytes > 0);
  await ctx.close();
});

test('formatos no válidos o imposibles de dividir: mensaje claro, nada se guarda', { skip: SKIP }, async () => {
  const { ctx, p } = await page();
  await pick(p, media('audio.aac'));
  await p.getByText('El formato .aac no lo acepta Groq').waitFor();
  await pick(p, media('grande.wav'));
  await p.getByText('su formato no se puede dividir aquí').waitFor();
  assert.equal((await idbAll(p, 'classes')).length, 0);
  assert.deepEqual(ctx.errors, []);
  await ctx.close();
});

test('importación cortada por iOS: al reabrir queda marcada, sin borrar nada', { skip: SKIP }, async () => {
  const { ctx, p } = await page();
  // Simula una clase que quedó "importando" (la app se cerró a mitad).
  await p.evaluate(() => new Promise((resolve) => {
    const r = indexedDB.open('mis-clases');
    r.onsuccess = () => {
      const tx = r.result.transaction('classes', 'readwrite');
      tx.objectStore('classes').put({ id: 'x1', subjectId: 's', title: 'Clase cortada', startedAt: Date.now(), status: 'importing', source: 'import', durationMs: 0 });
      tx.oncomplete = () => { r.result.close(); resolve(); };
    };
  }));
  await p.reload();
  await ready(p);
  await p.getByText('Una importación quedó a medias').waitFor();
  const [cls] = await idbAll(p, 'classes');
  assert.equal(cls.status, 'interrupted');
  assert.equal(cls.importIncomplete, true);
  await ctx.close();
});

test('importar a 360 px: sin scroll horizontal con un nombre de archivo largo', { skip: SKIP }, async () => {
  const { ctx, p } = await page({ viewport: { width: 360, height: 740 } });
  // Se pasa en memoria: Playwright no carga rutas con acentos, pero el nombre sí los lleva.
  const { readFile } = await import('node:fs/promises');
  await pick(p, { name: 'Grabación de la clase de historia del martes por la mañana con el profe.m4a', mimeType: 'audio/mp4', buffer: await readFile(media('nota-corta.m4a')) });
  await p.getByText('Grabación de la clase de historia').waitFor();
  await p.getByRole('button', { name: 'Importar clase' }).waitFor();
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= 360, `ancho ${w}`);
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/importar-360.png`, fullPage: true });
  await ctx.close();
});
