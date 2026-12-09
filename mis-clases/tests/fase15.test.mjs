// Fase 15 (0.15.0): el texto sigue al audio, notas escritas mientras grabas y
// el .ics actualiza el evento en vez de duplicarlo (mismo UID + SEQUENCE).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch } from './helpers.mjs';
import { setupWith, seedSubject, realErrors, noHorizontalScroll, longLines } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { hasFfmpeg } from './media.mjs';
import { paragraphAt, classTime, shouldFollow } from '../app/js/playback.js';
import { cleanJot, sortJots, jotsByParagraph, JOT_MAX } from '../app/js/jots.js';
import { buildICS, icsSequence } from '../app/js/ics.js';
import { buildDoc, toMarkdown } from '../app/js/exporter.js';
import { buildPassages } from '../app/js/askCore.js';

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
const PARAS = [{ start: 0 }, { start: 10 }, { start: 30 }, { start: 42 }];

test('seguir el audio: qué párrafo suena', () => {
  assert.equal(paragraphAt([], 5), -1);
  assert.equal(paragraphAt(PARAS, -1), -1);
  assert.equal(paragraphAt(PARAS, NaN), -1);
  assert.equal(paragraphAt(PARAS, 0), 0);
  assert.equal(paragraphAt(PARAS, 9.7), 0);
  assert.equal(paragraphAt(PARAS, 9.8), 1, 'los tiempos vienen redondeados: 0.25 s de margen');
  assert.equal(paragraphAt(PARAS, 29.99), 2);
  assert.equal(paragraphAt(PARAS, 500), 3);
  assert.equal(paragraphAt([{ start: 3 }], 1), -1, 'antes del primer párrafo no suena ninguno');
  // Segundo de la clase = inicio de la parte + posición en su audio.
  assert.equal(classTime({ startOffsetMs: 600000 }, 12.5), 612.5);
  assert.equal(classTime({}, 3), 3);
});

test('seguir el audio: solo mueve la pantalla si venías leyendo', () => {
  assert.equal(shouldFollow(null, 800), true);
  assert.equal(shouldFollow({ top: 300, bottom: 500 }, 800), true);
  assert.equal(shouldFollow({ top: -100, bottom: 20 }, 800), true, 'todavía se ve un pedazo');
  assert.equal(shouldFollow({ top: -400, bottom: -10 }, 800), false, 'se fue hacia abajo');
  assert.equal(shouldFollow({ top: 900, bottom: 1200 }, 800), false, 'se fue hacia arriba');
});

test('notas: limpieza, orden y párrafo al que pertenecen', () => {
  assert.equal(cleanJot('  Ojo:   esto   va\n\n\n\nen el examen  '), 'Ojo: esto va\n\nen el examen');
  assert.equal(cleanJot('   '), '');
  assert.equal(cleanJot(null), '');
  assert.equal(cleanJot('x'.repeat(900)).length, JOT_MAX);
  const jots = [
    { id: 'c', atMs: 31000, text: 'c', createdAt: 3 },
    { id: 'a', atMs: 2000, text: 'a', createdAt: 1 },
    { id: 'b', atMs: 12000, text: 'b', createdAt: 2 },
    { id: 'b2', atMs: 12000, text: 'b2', createdAt: 1 },
  ];
  assert.deepEqual(sortJots(jots).map((j) => j.id), ['a', 'b2', 'b', 'c']);
  assert.deepEqual(sortJots(undefined), []);
  const map = jotsByParagraph(PARAS, jots);
  assert.deepEqual([...map].map(([i, l]) => [i, l.map((j) => j.id)]), [[0, ['a']], [1, ['b2', 'b']], [2, ['c']]]);
  assert.equal(jotsByParagraph([], jots).size, 0);
});

test('notas: van en el .md exportado y en lo que lee "Pregúntale"', () => {
  const cls = { id: 'k1', title: 'Clase 3', subjectId: 's1', startedAt: Date.UTC(2026, 11, 7, 15), jots: [
    { id: 'j2', atMs: 95000, text: 'Preguntar por la tarea\nde mapas', createdAt: 2 },
    { id: 'j1', atMs: 4000, text: '# no es título', createdAt: 1 },
  ] };
  const md = toMarkdown(buildDoc({ cls, subject: { name: 'Historia' }, notes: null }));
  assert.match(md, /## Mis notas\n\n- \[00:04\] # no es título\n- \[01:35\] Preguntar por la tarea de mapas\n/);
  assert.doesNotMatch(toMarkdown(buildDoc({ cls: { ...cls, jots: [] }, subject: null, notes: null })), /Mis notas/);
  const ps = buildPassages({ classes: [cls], subjects: [{ id: 's1', name: 'Historia' }] });
  const notas = ps.filter((p) => p.kind === 'nota');
  assert.deepEqual(notas.map((p) => [p.atS, p.text]), [[95, 'Preguntar por la tarea de mapas'], [4, '# no es título']]);
});

test('.ics: mismo UID siempre y SEQUENCE sube solo cuando cambia la fecha ya mandada', () => {
  const base = { id: 'it1', kind: 'examen', title: 'Parcial', status: 'confirmed', due: '2026-12-15', classId: 'c1' };
  assert.equal(icsSequence(base), 0, 'nunca se mandó');
  const sent = { ...base, calDue: '2026-12-15', calSeq: 0 };
  assert.equal(icsSequence(sent), 0, 'se mandó y no cambió');
  const moved = { ...sent, due: '2026-12-17' };
  assert.equal(icsSequence(moved), 1, 'cambió la fecha: versión nueva');
  assert.equal(icsSequence({ ...moved, calDue: '2026-12-17', calSeq: 1 }), 1, 'ya se mandó la nueva');
  assert.equal(icsSequence({ ...moved, calDue: '2026-12-17', calSeq: 1, due: '2026-12-18' }), 2);

  const now = Date.UTC(2026, 11, 7, 18);
  const one = (it) => buildICS([it], { now }).replace(/\r\n /g, '');
  const a = one(base);
  const b = one(moved);
  const uid = (s) => /\r\nUID:(.*)\r\n/.exec(s)[1];
  assert.equal(uid(a), 'it1@mis-clases');
  assert.equal(uid(a), uid(b), 'el mismo pendiente es el mismo evento');
  assert.match(a, /\r\nSEQUENCE:0\r\n/);
  assert.match(b, /\r\nSEQUENCE:1\r\n/);
  assert.match(b, /\r\nLAST-MODIFIED:20261207T180000Z\r\n/);
  assert.match(b, /DTSTART;VALUE=DATE:20261217/);
});

// ── En la app ──

/** WAV de tono (se reproduce en Chromium sin códecs propietarios). */
function wav(seconds, rate = 8000) {
  const n = rate * seconds;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 220 * (i / rate)) * 8000), 44 + i * 2);
  return [...buf];
}

/** Clase con audio que sí suena: partes de `partS` segundos y el texto dado (tiempos de la clase, como los guarda el transcriptor). */
function seedPlayable(p, { lines, parts = 1, partS, jots = [] }) {
  return p.evaluate(async ({ lines, parts, partS, audio, jots }) => {
    const db = await import('./js/db.js');
    const subj = { id: db.uid(), name: 'Historia', lang: 'es', color: '#2c5d8f', vocab: '', createdAt: Date.now() };
    await db.put('subjects', subj);
    const startedAt = Date.UTC(2026, 11, 7, 15);
    const durationMs = parts * partS * 1000;
    const cls = { id: db.uid(), subjectId: subj.id, title: 'Clase que suena', startedAt, endedAt: startedAt + durationMs, durationMs, segmentCount: parts, status: 'done', source: 'recording', marks: [], jots };
    await db.put('classes', cls);
    for (let i = 0; i < parts; i++) {
      const off = i * partS;
      const sg = { id: db.uid(), classId: cls.id, index: i, startedAt: startedAt + off * 1000, startOffsetMs: off * 1000, status: 'saved', mime: 'audio/wav', ext: 'wav', sizeBytes: audio.length, durationMs: partS * 1000, transcriptStatus: 'done', transcribedAt: Date.now() };
      await db.put('segments', sg);
      await db.put('audio', { segmentId: sg.id, data: new Uint8Array(audio).buffer });
      const mine = lines.filter((l) => l[0] >= off && l[0] < off + partS);
      await db.put('transcripts', {
        segmentId: sg.id, classId: cls.id, index: i, text: mine.map((l) => l[2]).join(' '),
        segments: mine.map(([start, end, text]) => ({ start, end, text })), model: 'whisper-large-v3', language: 'es', removed: [], createdAt: Date.now(),
      });
    }
    return cls.id;
  }, { lines, parts, partS, audio: wav(partS), jots });
}

const seek = (p, t) => p.evaluate((t) => {
  const a = [...document.querySelectorAll('audio')].find((x) => !x.paused) || document.querySelector('audio');
  a.currentTime = t;
}, t);
const playingIdx = (p) => p.evaluate(() => [...document.querySelectorAll('.para')].findIndex((x) => x.classList.contains('is-playing')));

test('clase: el párrafo que suena se marca, la pantalla lo sigue y la barra controla el audio', { skip: SKIP }, async () => {
  const { ctx, p, base } = await setupWith(browser, srv, { viewport: { width: 360, height: 780 } });
  await p.emulateMedia({ reducedMotion: 'reduce' }); // sin animación: el scroll es inmediato
  // Párrafos largos cada 6 s (cada línea es un párrafo: hay pausa entre ellas).
  const lines = longLines(5).map((l, i) => [i * 6, i * 6 + 4, l[2]]);
  const id = await seedPlayable(p, { lines, partS: 60 });
  await p.goto(`${base}#/clase/${id}`);
  await p.waitForSelector('.para');
  assert.equal(await p.locator('#now-playing').isHidden(), true, 'sin audio sonando no hay barra');

  // Tocar el minuto del 2.º párrafo: suena desde ahí y la pantalla queda en ese párrafo, no en el audio.
  await p.locator('.para-time').nth(1).click();
  await p.waitForFunction(() => [...document.querySelectorAll('audio')].some((a) => !a.paused));
  await p.waitForFunction(() => document.querySelector('.para.is-playing'));
  assert.equal(await playingIdx(p), 1);
  assert.equal(await p.getAttribute('.para.is-playing', 'aria-current'), 'true');
  const inView = (i) => p.evaluate((i) => {
    const r = document.querySelectorAll('.para')[i].getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  }, i);
  assert.equal(await inView(1), true, 'la pantalla fue al párrafo');
  await p.locator('#now-playing').waitFor();
  assert.match(await p.textContent('#np-time'), /^00:0[6-7] \/ 01:00$/);
  assert.equal(await p.getAttribute('#np-toggle', 'aria-label'), 'Pausar el audio');

  // Avanza el audio: se marca el siguiente y la pantalla lo sigue (venías leyendo).
  await seek(p, 18.3);
  await p.waitForFunction(() => document.querySelectorAll('.para')[3].classList.contains('is-playing'));
  assert.equal(await p.locator('.para.is-playing').count(), 1, 'solo uno a la vez');
  assert.equal(await inView(3), true, 'la pantalla siguió al párrafo');

  // Si te vas a otra parte de la página, no te jala de regreso.
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(200);
  await seek(p, 24.2);
  await p.waitForFunction(() => document.querySelectorAll('.para')[4].classList.contains('is-playing'));
  await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => scrollY), 0, 'no movió la pantalla');

  // "Ver dónde va" sí te lleva.
  await p.click('#np-locate');
  assert.equal(await inView(4), true);

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `siguiendo ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste siguiendo ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f15-sigue-${theme}.png` });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // Pausar y reanudar desde la barra.
  await p.click('#np-toggle');
  await p.waitForFunction(() => [...document.querySelectorAll('audio')].every((a) => a.paused));
  await p.waitForFunction(() => document.getElementById('np-toggle').getAttribute('aria-label') === 'Reanudar el audio');
  await p.click('#np-toggle');
  await p.waitForFunction(() => [...document.querySelectorAll('audio')].some((a) => !a.paused));

  // Cerrar: se detiene, se quita la marca y se va la barra.
  await p.click('#np-close');
  await p.waitForFunction(() => [...document.querySelectorAll('audio')].every((a) => a.paused));
  assert.equal(await p.locator('.para.is-playing').count(), 0);
  assert.equal(await p.locator('#now-playing').isHidden(), true);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('clase con varias partes: al terminar una sigue la siguiente y el texto la sigue', { skip: SKIP }, async () => {
  const { ctx, p, base } = await setupWith(browser, srv, { viewport: { width: 390, height: 844 } });
  const lines = [[0, 2, 'Uno de la primera parte.'], [6, 8, 'Dos de la primera parte.'], [12, 14, 'Tres, ya en la segunda parte.'], [17, 19, 'Cuatro de la segunda parte.']];
  const id = await seedPlayable(p, { lines, parts: 2, partS: 10 });
  await p.goto(`${base}#/clase/${id}`);
  await p.waitForSelector('.para');
  assert.equal(await p.locator('.para').count(), 4);
  await p.locator('.para-time').nth(1).click();
  await p.waitForFunction(() => document.querySelectorAll('audio')[0] && !document.querySelectorAll('audio')[0].paused);
  await p.evaluate(() => { document.querySelectorAll('audio')[0].currentTime = 9.6; });
  await p.waitForFunction(() => !document.querySelectorAll('audio')[1].paused, null, { timeout: 8000 });
  await p.waitForFunction(() => document.querySelectorAll('.para')[2].classList.contains('is-playing'));
  assert.match(await p.textContent('#np-time'), /^00:1\d \/ 00:20$/);
  assert.equal(await p.evaluate(() => document.querySelectorAll('audio')[0].paused), true, 'una sola parte suena');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('grabando: "Nota" guarda lo que escribes en el minuto del toque; luego se edita, se busca y se quita', { skip: SKIP }, async () => {
  const { ctx, p, base } = await setupWith(browser, srv, { viewport: { width: 360, height: 780 } });
  await seedSubject(p, 'Historia', '#2c5d8f', 'es');
  await p.goto(base + '#/grabar');
  await p.getByRole('button', { name: 'Empezar a grabar' }).click();
  await p.getByRole('button', { name: 'Sí, tengo permiso' }).click();
  await p.getByRole('button', { name: 'Pausar' }).waitFor();
  await p.waitForTimeout(2200);

  await p.click('#btn-jot');
  const dlg = p.locator('dialog[open]');
  await dlg.waitFor();
  assert.match(await dlg.locator('h2').textContent(), /^Nota en 00:0[2-4]$/);
  assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), 'jot-text', 'el cursor ya está en la nota');
  if (SHOTS) {
    await p.fill('#jot-text', 'Preguntar si el ensayo puede ser a mano');
    await p.screenshot({ path: `${SHOTS}/f15-nota-dialogo.png` });
  }
  // Mientras escribes, la clase sigue: la nota se queda en el minuto del toque.
  await p.waitForTimeout(1500);
  await p.fill('#jot-text', '  Preguntar si el   ensayo puede ser a mano  ');
  await dlg.getByRole('button', { name: 'Guardar nota' }).click();
  await p.waitForFunction(() => /Nota guardada en 00:0[2-4]/.test(document.getElementById('toast')?.textContent || ''));
  await p.waitForFunction(() => document.querySelector('#btn-jot .mark-count')?.textContent === '1');

  // Cancelar o dejarla vacía no guarda nada.
  await p.click('#btn-jot');
  await dlg.getByRole('button', { name: 'Cancelar' }).click();
  await p.click('#btn-jot');
  await p.fill('#jot-text', '   ');
  await dlg.getByRole('button', { name: 'Guardar nota' }).click();
  await p.waitForFunction(() => /vacía/.test(document.getElementById('toast')?.textContent || ''));
  assert.equal(await p.textContent('#btn-jot .mark-count'), '1');

  const jots = await p.evaluate(async () => {
    const db = await import('./js/db.js');
    return (await db.getAll('classes'))[0].jots;
  });
  assert.equal(jots.length, 1);
  assert.equal(jots[0].text, 'Preguntar si el ensayo puede ser a mano');
  assert.ok(jots[0].atMs >= 2000 && jots[0].atMs < 3500, `minuto del toque, no del guardado: ${jots[0].atMs}`);

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `grabando con nota ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste grabando ${theme}`);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f15-grabando-${theme}.png` });
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // En la clase: "Mis notas" y la nota bajo su párrafo.
  await p.getByRole('button', { name: 'Terminar', exact: true }).click();
  await p.locator('dialog').getByRole('button', { name: 'Terminar' }).click();
  await p.waitForURL(/#\/clase\//);
  await p.waitForSelector('#jots .jot');
  assert.match(await p.textContent('#jots .jot-time'), /00:0[2-4]/);
  await p.waitForSelector('.para .para-jots .para-jot', { timeout: 20_000 });
  assert.match(await p.textContent('.para-jot'), /ensayo puede ser a mano/);

  // Editar.
  await p.getByRole('button', { name: /Editar la nota del minuto/ }).click();
  await p.fill('dialog[open] textarea', 'Preguntar si el ensayo puede ir a mano o en computadora');
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/f15-editar.png` });
  await p.locator('dialog[open]').getByRole('button', { name: 'Guardar' }).click();
  await p.waitForFunction(() => /computadora/.test(document.querySelector('#jots .jot-text')?.textContent || ''));
  await p.waitForFunction(() => /computadora/.test(document.querySelector('.para-jot')?.textContent || ''));

  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { document.documentElement.dataset.theme = t; }, theme);
    await p.waitForTimeout(500);
    await noHorizontalScroll(p, `clase con notas ${theme}`);
    assert.deepEqual(await contrastIssues(p), [], `contraste clase con notas ${theme}`);
    if (SHOTS) {
      await p.locator('#jots').scrollIntoViewIfNeeded();
      await p.screenshot({ path: `${SHOTS}/f15-mis-notas-${theme}.png` });
    }
  }
  await p.evaluate(() => { document.documentElement.dataset.theme = 'light'; });

  // El buscador la encuentra y lleva a su minuto.
  const classUrl = p.url();
  await p.goto(base + '#/buscar');
  await p.fill('#search-input', 'computadora');
  const hit = p.locator('a.hit', { hasText: 'computadora' });
  await hit.waitFor();
  assert.match(await hit.locator('.hit-kind').textContent(), /^Tu nota · 00:0[2-4]$/);
  assert.match(await hit.getAttribute('href'), /^#\/clase\/[^?]+\?t=[2-4]$/);

  // Quitar (con confirmación).
  await p.goto(classUrl);
  await p.getByRole('button', { name: /Quitar la nota del minuto/ }).click();
  await p.locator('dialog[open]').getByRole('button', { name: 'Quitar' }).click();
  await p.waitForSelector('#jots', { state: 'hidden' });
  await p.waitForSelector('.para-jot', { state: 'detached' });
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
