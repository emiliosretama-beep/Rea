// Fase 7: buscar, modo oscuro, exportar apuntes y respaldo completo (.zip).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { startServer, makeFakeAudio, launch, ready, idbAll } from './helpers.mjs';
import { setupWith, seedClass, seedItems, seedSubject, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { hasFfmpeg } from './media.mjs';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
const TMP = mkdtempSync(join(tmpdir(), 'fase7-'));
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

/** Menú de compartir falso: guarda los archivos (en base64, para poder revisar un .zip). */
const FAKE_SHARE = `(() => {
  window.__shared = [];
  navigator.canShare = (d) => !!(d && d.files && d.files.length);
  navigator.share = async (d) => {
    for (const f of d.files) {
      const u8 = new Uint8Array(await f.arrayBuffer());
      let s = '';
      for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
      window.__shared.push({ name: f.name, type: f.type, size: f.size, b64: btoa(s) });
    }
  };
  window.__printed = 0;
  window.print = () => { window.__printed++; };
})()`;

const LINES = [
  [0, 6, 'La Revolución Mexicana empezó en 1910.'],
  [10, 17, 'Porfirio Díaz llevaba treinta años en el poder.'],
  [70, 78, 'Francisco Madero publicó el Plan de San Luis.'],
  [82, 88, 'Para el viernes entreguen un ensayo sobre Madero.'],
];

const NOTES = {
  resumen: 'Madero llamó a levantarse contra Díaz con el Plan de San Luis.',
  temas: [{ titulo: 'Causas', puntos: ['Treinta años de Porfiriato', 'Elecciones sin libertad'] }],
  recalco: [{ idea: 'Las fechas del Plan de San Luis vienen en el examen', cita: 'esto viene en el examen', atS: 70 }],
  preguntas: [{ pregunta: '¿Qué plan publicó Madero?', respuesta: 'El Plan de San Luis' }],
  pendientes: [],
};

function seedNotes(p, classId, result = NOTES) {
  return p.evaluate(async ([classId, result]) => {
    const db = await import('./js/db.js');
    await db.put('notes', { classId, status: 'done', result, model: 'openai/gpt-oss-120b', lang: 'es', chunks: 1, createdAt: Date.now() });
  }, [classId, result]);
}

/** Una materia, una clase con texto + apuntes + pendientes, y un pendiente suelto. */
async function seedAll(p) {
  const hist = await seedSubject(p, 'Historia', '#b5562f');
  const classId = await seedClass(p, { lines: LINES, title: 'La Revolución' });
  await seedNotes(p, classId);
  const ids = await seedItems(p, [
    { title: 'Ensayo sobre Madero', in: 4, classId, subjectId: hist, kind: 'entrega', quote: 'Para el viernes entreguen un ensayo sobre Madero.', whenText: 'el viernes', atS: 82 },
    { title: 'Leer capítulo 3', in: 2, classId, subjectId: hist, status: 'suggested', whenText: 'el miércoles' },
    { title: 'Comprar el libro', subjectId: hist },
  ]);
  return { hist, classId, ids };
}

async function open({ viewport, key, share = true } = {}) {
  const env = await setupWith(browser, srv, { autoNotes: false, viewport, key });
  if (share) {
    await env.ctx.addInitScript(FAKE_SHARE);
    await env.p.reload();
    await ready(env.p);
  }
  return env;
}

const go = async (env, hash) => {
  await env.p.goto(env.base + hash);
  await ready(env.p);
};
const shared = (p) => p.evaluate(() => window.__shared);
const bodyText = (p) => p.evaluate(() => document.body.innerText);

/**
 * Contraste WCAG AA de todo el texto visible: 4.5 normal, 3 grande.
 * Compone los fondos semitransparentes; salta lo que tiene imagen o degradado de fondo.
 */
function contrastIssues(p) {
  return p.evaluate(() => {
    const parse = (c) => {
      const m = c && c.match(/rgba?\(([^)]+)\)/);
      if (!m) return null;
      const [r, g, b, a = 1] = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
      return { r, g, b, a };
    };
    const over = (t, u) => ({ r: t.r * t.a + u.r * (1 - t.a), g: t.g * t.a + u.g * (1 - t.a), b: t.b * t.a + u.b * (1 - t.a), a: 1 });
    const background = (el) => {
      const layers = [];
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage !== 'none') return null;
        const c = parse(cs.backgroundColor);
        if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; }
      }
      let base = { r: 255, g: 255, b: 255, a: 1 };
      for (let i = layers.length - 1; i >= 0; i--) base = over(layers[i], base);
      return base;
    };
    const lum = ({ r, g, b }) => {
      const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (x, y) => { const [a, b] = [lum(x), lum(y)].sort((m, n) => n - m); return (a + 0.05) / (b + 0.05); };
    const out = [];
    const seen = new Set();
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      const el = node.parentElement;
      if (!node.textContent.trim() || !el || seen.has(el)) continue;
      seen.add(el);
      const box = el.getBoundingClientRect();
      if (box.width <= 1 || box.height <= 1) continue; // oculto o solo para lectores de pantalla
      if (el.closest('dialog:not([open]), [hidden], :disabled, [aria-disabled="true"], details:not([open]) > :not(summary)')) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden') continue;
      let op = 1;
      for (let e = el; e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
      if (op < 1) continue; // atenuado a propósito
      const bg = background(el);
      const fg = parse(cs.color);
      if (!bg || !fg) continue;
      const r = ratio(fg.a < 1 ? over(fg, bg) : fg, bg);
      const size = parseFloat(cs.fontSize);
      const large = size >= 24 || (size >= 18.66 && Number(cs.fontWeight) >= 700);
      if (r < (large ? 3 : 4.5)) out.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} «${node.textContent.trim().slice(0, 28)}» ${r.toFixed(2)}`);
    }
    return out;
  });
}

test('buscar: sin acentos, en texto, apuntes y pendientes; salta al minuto exacto', { skip: SKIP }, async () => {
  const env = await open();
  const { p } = env;
  const { classId } = await seedAll(p);
  await go(env, '#/');
  await p.locator('#btn-search').click();
  await p.getByRole('heading', { name: 'Buscar', level: 1 }).waitFor();
  assert.match(p.url(), /#\/buscar$/);
  await p.waitForFunction(() => document.activeElement && document.activeElement.id === 'search-input', null, { timeout: 2000 }); // listo para escribir

  await p.locator('#search-input').fill('madero');
  await p.locator('#search-results .hit').first().waitFor();
  const kinds = await p.locator('#search-results .hit-kind').allTextContents();
  assert.ok(kinds.some((k) => k.startsWith('Entrega')), `pendiente: ${kinds}`);
  assert.ok(kinds.includes('Apuntes'), `apuntes: ${kinds}`);
  assert.ok(kinds.some((k) => k.startsWith('Dicho en clase')), `texto: ${kinds}`);
  assert.match(await p.locator('#search-results').innerText(), /resultados/);
  assert.ok((await p.locator('#search-results mark').allTextContents()).every((m) => m.toLowerCase() === 'madero'));
  assert.match(p.url(), /#\/buscar\?q=madero$/, 'la búsqueda queda en la dirección');

  // Sin acentos ni mayúsculas
  await p.locator('#search-input').fill('REVOLUCION');
  await p.locator('#search-results mark', { hasText: 'Revolución' }).first().waitFor();

  // Del resultado del texto, al párrafo exacto
  await p.locator('#search-input').fill('plan de san luis');
  const textHit = p.locator('#search-results a.hit', { hasText: 'Dicho en clase' }).filter({ hasText: 'San Luis' }).first();
  await textHit.waitFor();
  assert.match(await textHit.getAttribute('href'), new RegExp(`#/clase/${classId}\\?t=70$`));
  await textHit.click();
  const para = p.locator('.para.is-hit');
  await para.waitFor();
  assert.match(await para.innerText(), /Plan de San Luis/);
  assert.equal(await para.getAttribute('data-start'), '70');
  assert.ok(await para.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }), 'el párrafo se ve en pantalla');

  // Volver deja la misma búsqueda
  await p.goBack();
  await p.locator('#search-results a.hit').first().waitFor();
  assert.equal(await p.locator('#search-input').inputValue(), 'plan de san luis');

  await p.locator('#search-input').fill('zapata');
  await p.getByText('No encontré «zapata».').waitFor();
  await p.locator('#search-input').fill('z');
  await p.getByText('Escribe al menos 2 letras.').waitFor();
  assert.doesNotMatch(await bodyText(p), /\bnull\b|\bundefined\b/);
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('modo oscuro: se elige en Ajustes, se recuerda y "Automático" sigue al iPhone', { skip: SKIP }, async () => {
  const env = await open({ share: false });
  const { p } = env;
  const bg = () => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await p.emulateMedia({ colorScheme: 'light' });
  await go(env, '#/ajustes');
  const light = await bg();

  await p.locator('label.seg', { hasText: 'Oscuro' }).click();
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark');
  const dark = await bg();
  assert.notEqual(dark, light);
  assert.equal(await p.evaluate(() => localStorage.getItem('mis-clases:theme')), 'dark');

  await p.reload();
  await ready(p);
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), 'dark', 'se recuerda al volver a abrir');
  assert.equal(await bg(), dark);
  assert.ok(await p.locator('input[name="theme"][value="dark"]').isChecked());

  await p.locator('label.seg', { hasText: 'Automático' }).click();
  assert.equal(await p.evaluate(() => document.documentElement.dataset.theme), undefined);
  assert.equal(await bg(), light, 'automático con el iPhone en claro');
  await p.emulateMedia({ colorScheme: 'dark' });
  assert.equal(await bg(), dark, 'automático con el iPhone en oscuro');

  await p.locator('label.seg', { hasText: 'Claro' }).click();
  assert.equal(await bg(), light, '"Claro" gana aunque el iPhone esté en oscuro');
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('todas las pantallas se leen bien en claro y en oscuro (contraste AA, sin "null")', { skip: SKIP }, async () => {
  const env = await open({ viewport: { width: 360, height: 780 } });
  const { p } = env;
  const { classId } = await seedAll(p);
  const routes = ['#/', '#/grabar', '#/importar', '#/pendientes', '#/buscar?q=madero', '#/materias', '#/ajustes',
    `#/clase/${classId}`, `#/exportar?clase=${classId}`];
  const problems = [];
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { localStorage.setItem('mis-clases:theme', t); document.documentElement.dataset.theme = t; }, theme);
    for (const r of routes) {
      await go(env, r);
      await p.waitForTimeout(150);
      const text = await bodyText(p);
      assert.doesNotMatch(text, /\bnull\b|\bundefined\b|NaN/, `${theme} ${r}`);
      await noHorizontalScroll(p, `${theme} ${r}`);
      for (const x of await contrastIssues(p)) problems.push(`${theme} ${r}: ${x}`);
      if (SHOTS && theme === 'dark') await p.screenshot({ path: `${SHOTS}/f7-oscuro-${r.replace(classId, 'ID').replace(/[^a-z]+/gi, '-').replace(/-+$/, '')}.png`, fullPage: true });
    }
  }
  assert.deepEqual(problems, []);
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('exportar apuntes: compartir .md, copiar, con o sin transcripción, imprimir', { skip: SKIP }, async () => {
  const env = await open();
  const { p, ctx } = env;
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { classId } = await seedAll(p);
  await go(env, `#/clase/${classId}`);
  await p.locator('#btn-export').click();
  await p.getByRole('heading', { name: 'Exportar apuntes' }).waitFor();

  const preview = p.locator('#export-doc');
  assert.equal(await preview.locator('h1').innerText(), 'La Revolución');
  const pv = await preview.innerText();
  for (const s of ['Resumen', 'Entregas y exámenes', 'Ensayo sobre Madero', '(por confirmar)', 'Lo que el profe recalcó', 'Temas', 'Preguntas de repaso']) {
    assert.ok(pv.includes(s), `la vista previa trae «${s}»`);
  }
  assert.ok(!pv.includes('Transcripción'), 'sin transcripción por defecto');
  assert.ok(!pv.includes('Comprar el libro'), 'el pendiente suelto no es de esta clase');

  await p.locator('#btn-share-md').click();
  await p.waitForFunction(() => window.__shared.length === 1);
  let [f] = await shared(p);
  assert.equal(f.name, 'Historia - La Revolución.md');
  assert.equal(f.type, 'text/plain');
  let md = Buffer.from(f.b64, 'base64').toString('utf8');
  assert.match(md, /^# La Revolución\n/);
  assert.match(md, /## Entregas y exámenes\n\n- Tarea: Leer capítulo 3 — .+ \(por confirmar\)\n- Entrega: Ensayo sobre Madero — /, 'por fecha');
  assert.ok(!md.includes('## Transcripción'));

  await p.locator('#export-transcript').check();
  await preview.getByText('Transcripción', { exact: true }).waitFor();
  assert.ok((await preview.innerText()).includes('[01:10] Francisco Madero publicó el Plan de San Luis.'));
  await p.locator('#btn-share-md').click();
  await p.waitForFunction(() => window.__shared.length === 2);
  f = (await shared(p))[1];
  md = Buffer.from(f.b64, 'base64').toString('utf8');
  assert.match(md, /## Transcripción\n\n\[00:00\] La Revolución Mexicana empezó en 1910\./);

  await p.locator('#btn-copy-md').click();
  await p.getByText('Apuntes copiados.').waitFor();
  assert.equal(await p.evaluate(() => navigator.clipboard.readText()), md);

  await p.locator('#btn-print').click();
  assert.equal(await p.evaluate(() => window.__printed), 1);
  // En papel: sin barra de pestañas ni botones, y en claro aunque la app esté en oscuro
  await p.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  await p.emulateMedia({ media: 'print' });
  assert.equal(await p.locator('.tabbar').isVisible(), false);
  assert.equal(await p.locator('.export-controls').isVisible(), false);
  assert.ok(await preview.isVisible());
  assert.equal(await preview.evaluate((el) => getComputedStyle(el).color), 'rgb(0, 0, 0)');
  assert.deepEqual(await contrastIssues(p), [], 'contraste en papel');
  await p.emulateMedia({ media: 'screen' });

  // Clase sin apuntes y clase que ya no existe
  const bare = await seedClass(p, { lines: [[0, 4, 'Hola.']], title: 'Sin apuntes' });
  await go(env, `#/exportar?clase=${bare}`);
  await preview.getByText(/todavía no tiene apuntes/).waitFor();
  await go(env, '#/exportar?clase=nada');
  await p.getByText('Esta clase ya no existe.').waitFor();
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

/** Guarda el .zip compartido en disco para revisarlo con unzip. */
async function savedZip(p, index, file) {
  const f = (await shared(p))[index];
  const buf = Buffer.from(f.b64, 'base64');
  const path = join(TMP, file);
  writeFileSync(path, buf);
  return { f, buf, path };
}

async function restore(p, path) {
  await p.locator('#restore-file').setInputFiles(path);
}

test('respaldo: crea un .zip válido sin la clave y lo restaura en otro dispositivo sin pisar nada', { skip: SKIP }, async () => {
  // --- Dispositivo A ---
  const a = await open();
  const { classId, ids } = await seedAll(a.p);
  const audio = await a.p.evaluate(async (classId) => {
    const db = await import('./js/db.js');
    const [seg] = await db.getAll('segments', 'classId', classId);
    const bytes = Uint8Array.from({ length: 5000 }, (_, i) => (i * 31) & 255);
    await db.put('audio', { segmentId: seg.id, data: bytes.buffer });
    return { segId: seg.id, bytes: Array.from(bytes.slice(0, 64)) };
  }, classId);
  await seedClass(a.p, { lines: [[0, 3, 'Se está grabando.']], title: 'Grabando ahora', status: 'recording' });
  await go(a, '#/ajustes');
  await a.p.locator('#backup-size').getByText(/^1 clase · ≈/).waitFor();
  await a.p.locator('#btn-backup').click();
  await a.p.locator('#btn-backup-save').click();
  await a.p.waitForFunction(() => window.__shared.length === 1);
  const { f, buf, path } = await savedZip(a.p, 0, 'con-audio.zip');
  assert.match(f.name, /^Mis Clases respaldo \d{4}-\d\d-\d\d\.zip$/);
  assert.equal(f.type, 'application/zip');
  assert.match(execFileSync('unzip', ['-t', path]).toString(), /No errors detected/, 'otro programa lo abre');
  const list = execFileSync('unzip', ['-Z1', path]).toString().trim().split('\n');
  assert.deepEqual(list, ['data.json', `audio/${audio.segId}.m4a`]);
  assert.ok(!buf.includes('gsk_'), 'la clave de Groq no va en el respaldo');
  const data = JSON.parse(execFileSync('unzip', ['-p', path, 'data.json']).toString());
  assert.equal(data.app, 'mis-clases');
  assert.deepEqual(Object.keys(data.stores).sort(), ['classes', 'items', 'notes', 'segments', 'study', 'subjects', 'transcripts']);
  assert.deepEqual(data.stores.classes.map((c) => c.title), ['La Revolución'], 'sin la clase que se está grabando');
  assert.equal(data.stores.items.length, 3);
  assert.deepEqual([...execFileSync('unzip', ['-p', path, `audio/${audio.segId}.m4a`]).subarray(0, 64)], audio.bytes);

  // Sin audio: solo data.json
  await a.p.locator('#backup-audio').uncheck();
  await a.p.locator('#btn-backup').click();
  await a.p.locator('#btn-backup-save').click();
  await a.p.waitForFunction(() => window.__shared.length === 2);
  const noAudio = await savedZip(a.p, 1, 'sin-audio.zip');
  assert.match(noAudio.f.name, / \(sin audio\)\.zip$/);
  assert.deepEqual(execFileSync('unzip', ['-Z1', noAudio.path]).toString().trim().split('\n'), ['data.json']);
  assert.deepEqual(realErrors(a.ctx), []);
  await a.ctx.close();

  // --- Dispositivo B: primero el respaldo sin audio, luego el completo ---
  const b = await open({ key: 'gsk_otra' });
  const { p } = b;
  await go(b, '#/ajustes');
  await restore(p, noAudio.path);
  await p.getByRole('dialog').getByText(/1 clase \(1 nueva\), 3 pendientes nuevos\./).waitFor();
  await p.getByRole('button', { name: 'Agregar', exact: true }).click();
  await p.locator('#restore-out').getByText('Listo: 1 clase, 1 materia, 3 pendientes y 0 partes de audio.').waitFor();
  let segs = await idbAll(p, 'segments');
  assert.equal(segs[0].transcriptStatus, 'done', 'ya estaba transcrita: no necesita el audio');
  assert.equal((await idbAll(p, 'audio')).length, 0);

  // El completo agrega SOLO el audio que falta
  await restore(p, path);
  await p.getByRole('dialog').getByText(/1 clase \(ninguna nueva\), 1 parte de audio que no tienes\./).waitFor();
  await p.getByRole('button', { name: 'Agregar', exact: true }).click();
  await p.locator('#restore-out').getByText('Listo: 0 clases, 0 materias, 0 pendientes y 1 parte de audio.').waitFor();
  const got = await p.evaluate(async () => {
    const db = await import('./js/db.js');
    const [x] = await db.getAll('audio');
    return { segmentId: x.segmentId, size: x.data.byteLength, head: Array.from(new Uint8Array(x.data).slice(0, 64)) };
  });
  assert.equal(got.segmentId, audio.segId);
  assert.equal(got.size, 5000);
  assert.deepEqual(got.head, audio.bytes, 'el audio llega idéntico');

  // Nada se pisa: cambio un pendiente, borro otro y restauro otra vez
  await p.evaluate(async ([keep, gone]) => {
    const db = await import('./js/db.js');
    await db.update('items', keep, (x) => ({ ...x, title: 'Cambiado aquí', status: 'done', doneAt: Date.now() }));
    await db.del('items', gone);
  }, [ids[0], ids[2]]);
  await restore(p, path);
  await p.getByRole('dialog').getByText(/1 pendiente nuevo\./).waitFor();
  await p.getByRole('button', { name: 'Agregar', exact: true }).click();
  await p.locator('#restore-out').getByText('Listo: 0 clases, 0 materias, 1 pendiente y 0 partes de audio.').waitFor();
  const items = await idbAll(p, 'items');
  assert.equal(items.length, 3);
  const kept = items.find((i) => i.id === ids[0]);
  assert.equal(kept.title, 'Cambiado aquí', 'lo que cambiaste se queda como lo dejaste');
  assert.equal(kept.status, 'done');

  await restore(p, path);
  await p.locator('#restore-out').getByText(/^Todo lo del respaldo del .+ ya está en este dispositivo\.$/).waitFor();
  assert.equal(await p.evaluate(async () => (await import('./js/db.js')).getSetting('groqKey')), 'gsk_otra', 'la clave de este dispositivo no cambia');

  // La clase restaurada se ve completa
  await go(b, `#/clase/${classId}`);
  await p.getByText('Francisco Madero publicó el Plan de San Luis.').waitFor();
  await p.locator('#notes-content h3', { hasText: 'Resumen' }).waitFor();

  // Archivos que no son respaldos
  await go(b, '#/ajustes');
  await p.locator('#restore-file').setInputFiles({ name: 'foto.zip', mimeType: 'application/zip', buffer: Buffer.from('no soy un zip') });
  await p.locator('#restore-out').getByText(/no es un \.zip válido/).waitFor();
  const other = join(TMP, 'otro.zip');
  execFileSync('zip', ['-q', other, 'package.json'], { cwd: process.cwd() });
  await restore(p, other);
  await p.locator('#restore-out').getByText('Este .zip no es un respaldo de Mis Clases (no tiene data.json).').waitFor();
  segs = await idbAll(p, 'segments');
  assert.equal(segs.length, 1, 'un archivo malo no cambia nada');
  assert.deepEqual(realErrors(b.ctx), []);
  await b.ctx.close();
});

test('respaldo sin audio de una clase sin transcribir: la parte queda marcada y se arregla con el audio', { skip: SKIP }, async () => {
  const a = await open();
  const classId = await seedClass(a.p, { lines: [[0, 3, 'x']], title: 'Sin transcribir' });
  const segId = await a.p.evaluate(async (classId) => {
    const db = await import('./js/db.js');
    const [seg] = await db.getAll('segments', 'classId', classId);
    await db.put('segments', { ...seg, transcriptStatus: 'none' });
    await db.del('transcripts', seg.id);
    return seg.id;
  }, classId);
  await go(a, '#/ajustes');
  await a.p.locator('#backup-audio').uncheck();
  await a.p.locator('#btn-backup').click();
  await a.p.locator('#btn-backup-save').click();
  await a.p.waitForFunction(() => window.__shared.length === 1);
  const sin = await savedZip(a.p, 0, 'b-sin.zip');
  await a.p.locator('#backup-audio').check();
  await a.p.locator('#btn-backup').click();
  await a.p.locator('#btn-backup-save').click();
  await a.p.waitForFunction(() => window.__shared.length === 2);
  const con = await savedZip(a.p, 1, 'b-con.zip');
  await a.ctx.close();

  const b = await open();
  const { p } = b;
  await go(b, '#/ajustes');
  await restore(p, sin.path);
  await p.getByRole('button', { name: 'Agregar', exact: true }).click();
  await p.locator('#restore-out').getByText(/^Listo: 1 clase/).waitFor();
  let [seg] = await idbAll(p, 'segments');
  assert.equal(seg.transcriptStatus, 'error');
  await go(b, `#/clase/${classId}`);
  await p.getByText('El respaldo no traía el audio de esta parte.').waitFor();

  await go(b, '#/ajustes');
  await restore(p, con.path);
  await p.getByRole('button', { name: 'Agregar', exact: true }).click();
  await p.locator('#restore-out').getByText(/1 parte de audio\.$/).waitFor();
  [seg] = await idbAll(p, 'segments');
  assert.equal(seg.id, segId);
  assert.equal(seg.transcriptStatus, 'none', 'con el audio ya se puede transcribir');
  assert.equal(seg.transcriptError, null);
  assert.deepEqual(realErrors(b.ctx), []);
  await b.ctx.close();
});

test('360 px: buscar, exportar y ajustes sin desbordes (claro)', { skip: SKIP }, async () => {
  const env = await open({ viewport: { width: 360, height: 780 } });
  const { p } = env;
  const { classId } = await seedAll(p);
  for (const r of ['#/buscar?q=madero', `#/exportar?clase=${classId}`, '#/ajustes']) {
    await go(env, r);
    await p.waitForTimeout(150);
    await noHorizontalScroll(p, r);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/f7-claro-${r.replace(classId, 'ID').replace(/[^a-z]+/gi, '-').replace(/-+$/, '')}.png`, fullPage: true });
  }
  // Botones de al menos 44 px de alto (dedo)
  await go(env, `#/exportar?clase=${classId}`);
  for (const id of ['#btn-share-md', '#btn-copy-md', '#btn-print']) {
    const box = await p.locator(id).boundingBox();
    assert.ok(box.height >= 44, `${id} mide ${box.height}px`);
  }
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});
