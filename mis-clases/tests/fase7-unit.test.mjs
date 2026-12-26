// Fase 7 (Node): buscar, exportar a Markdown y ZIP del respaldo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fold, terms, findAll, snippet, searchAll } from '../app/js/search.js';
import { buildDoc, toMarkdown } from '../app/js/exporter.js';
import { makeZip, readZip, readEntry, crc32 } from '../app/js/zip.js';

test('buscar: sin acentos ni mayúsculas, todas las palabras, resaltado en el texto original', () => {
  const t = 'La REVOLUCIÓN Mexicana empezó en 1910 con el Plan de San Luis.';
  assert.equal(fold(t).length, t.length);
  assert.equal(fold('Ñandú Éxito'), 'nandu exito');
  assert.deepEqual(terms('  revolucion, 1910 a Revolución '), ['revolucion', '1910']);
  assert.ok(findAll(fold(t), terms('revolucion san luis')) >= 0);
  assert.equal(findAll(fold(t), terms('revolucion zapata')), -1, 'todas las palabras deben estar');
  const parts = snippet(t, terms('revolucion plan'));
  assert.deepEqual(parts.filter((p) => p.hit).map((p) => p.text), ['REVOLUCIÓN', 'Plan']);
  assert.equal(parts.map((p) => p.text).join(''), t, 'el trozo corto es el texto completo');
  const long = 'palabra '.repeat(40) + 'Madero ' + 'otra '.repeat(40);
  const sn = snippet(long, ['madero']);
  assert.equal(sn[0].text, '…');
  assert.equal(sn.at(-1).text, '…');
  assert.ok(sn.map((p) => p.text).join('').length < 200);
});

test('buscar en todo: clases, texto con minuto, apuntes y pendientes', () => {
  const data = {
    subjects: [{ id: 's1', name: 'Historia' }],
    classes: [
      { id: 'c1', subjectId: 's1', title: 'Porfiriato', startedAt: 1 },
      { id: 'c2', subjectId: 's1', title: 'Revolución', startedAt: 2 },
    ],
    paragraphsByClass: new Map([['c1', [{ start: 0, text: 'Díaz gobernó.' }, { start: 95, text: 'Luego llegó Madero.' }]]]),
    notes: [{ classId: 'c2', result: { resumen: 'Madero y el Plan de San Luis.', temas: [], recalco: [], preguntas: [] } }],
    items: [
      { id: 'i1', classId: 'c2', title: 'Ensayo sobre Madero', quote: '', status: 'confirmed', kind: 'entrega' },
      { id: 'i2', classId: null, title: 'Comprar libro de Madero', status: 'confirmed', kind: 'tarea' },
      { id: 'i3', classId: 'c2', title: 'Madero descartado', status: 'dismissed', kind: 'tarea' },
    ],
  };
  const r = searchAll('madero', data);
  assert.deepEqual(r.groups.map((g) => g.cls.id), ['c2', 'c1'], 'la clase más nueva primero');
  assert.deepEqual(r.groups[0].hits.map((h) => h.kind), ['pendiente', 'apuntes']);
  assert.deepEqual(r.groups[1].hits.map((h) => [h.kind, h.atS]), [['texto', 95]]);
  assert.equal(r.loose.length, 1);
  assert.equal(r.total, 4, 'lo descartado no aparece');
  assert.equal(searchAll('historia', data).groups.length, 2, 'por nombre de materia');
  assert.equal(searchAll('x', data).total, 0);
});

test('exportar: Markdown con todo lo importante, sin formato roto', () => {
  const doc = buildDoc({
    cls: { title: 'La Revolución', startedAt: new Date(2026, 11, 7, 9).getTime() },
    subject: { name: 'Historia' },
    notes: { result: {
      resumen: '# No es un título', temas: [{ titulo: 'Madero', puntos: ['Plan de San Luis', '- guion'] }],
      recalco: [{ idea: 'Viene en el examen', cita: 'esto viene', atS: 70 }], preguntas: [{ pregunta: '¿Quién?', respuesta: 'Madero' }],
    } },
    items: [
      { kind: 'examen', title: 'Parcial', due: '2026-12-15', status: 'confirmed', quote: 'el examen es el 15' },
      { kind: 'tarea', title: 'Leer', due: null, whenText: 'la próxima clase', status: 'suggested' },
      { kind: 'tarea', title: 'Descartada', status: 'dismissed' },
    ],
    paragraphs: [{ start: 0, text: 'Hola' }, { start: 65, text: 'Madero' }],
    includeTranscript: true,
  });
  const md = toMarkdown(doc);
  assert.match(md, /^# La Revolución\n\n\*Historia · lunes, 7 de diciembre de 2026\*/);
  assert.match(md, /## Resumen\n\n\\# No es un título/);
  assert.match(md, /- Examen: Parcial — martes, 15 de diciembre\n {3}El profe dijo: «el examen es el 15»/);
  assert.match(md, /- Tarea: Leer — «la próxima clase» \(sin fecha exacta\) \(por confirmar\)/);
  assert.ok(!md.includes('Descartada'));
  assert.match(md, /- Viene en el examen\n {3}«esto viene» \(01:10\)/);
  assert.match(md, /### Madero\n\n- Plan de San Luis\n- \\- guion/);
  assert.match(md, /1\. ¿Quién\?\n {3}Madero/);
  assert.match(md, /## Transcripción\n\n\[00:00\] Hola\n\n\[01:05\] Madero/);
  assert.ok(md.endsWith('revisa lo importante.*\n'));
  const sin = toMarkdown(buildDoc({ cls: { title: 'X', startedAt: 0 }, notes: null, items: [], paragraphs: [] }));
  assert.match(sin, /todavía no tiene apuntes/);
});

test('zip: lo que armo lo abre unzip (otro programa) y lo leo de vuelta', async () => {
  const audio = new Uint8Array(300_000).map((_, i) => (i * 7) & 255);
  const json = new TextEncoder().encode(JSON.stringify({ hola: 'ñandú 📚' }));
  const blob = makeZip([
    { name: 'data.json', data: json, date: new Date(2026, 11, 8, 10, 30) },
    { name: 'audio/parte-1.m4a', data: audio },
    { name: 'carpeta con acentos/árbol.txt', data: new TextEncoder().encode('sí') },
  ]);
  const dir = mkdtempSync(join(tmpdir(), 'zip-'));
  const path = join(dir, 'r.zip');
  writeFileSync(path, Buffer.from(await blob.arrayBuffer()));
  const test = execFileSync('unzip', ['-t', path]).toString();
  assert.match(test, /No errors detected/);
  execFileSync('unzip', ['-q', path, '-d', join(dir, 'x')]);
  assert.deepEqual(readFileSync(join(dir, 'x', 'audio', 'parte-1.m4a')), Buffer.from(audio));
  assert.equal(readFileSync(join(dir, 'x', 'carpeta con acentos', 'árbol.txt'), 'utf8'), 'sí');

  const entries = await readZip(blob);
  assert.deepEqual(entries.map((e) => e.name), ['data.json', 'audio/parte-1.m4a', 'carpeta con acentos/árbol.txt']);
  assert.deepEqual(await readEntry(blob, entries[1]), audio);
  assert.equal(new TextDecoder().decode(await readEntry(blob, entries[0])), '{"hola":"ñandú 📚"}');
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926, 'CRC-32 estándar');
});

test('zip: lee uno comprimido por otro programa y detecta archivos dañados', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'zip-'));
  writeFileSync(join(dir, 'data.json'), '{"a":"' + 'x'.repeat(5000) + '"}');
  execFileSync('zip', ['-q', '-9', join(dir, 'z.zip'), 'data.json'], { cwd: dir });
  const blob = new Blob([readFileSync(join(dir, 'z.zip'))]);
  const [e] = await readZip(blob);
  assert.equal(e.method, 8, 'comprimido con deflate');
  assert.equal(JSON.parse(new TextDecoder().decode(await readEntry(blob, e))).a.length, 5000);

  const ok = makeZip([{ name: 'a.txt', data: new TextEncoder().encode('hola mundo') }]);
  const bytes = new Uint8Array(await ok.arrayBuffer());
  bytes[30 + 'a.txt'.length + 2] ^= 0xff; // daña un byte del contenido (después de la cabecera local)
  const damaged = new Blob([bytes]);
  await assert.rejects(readEntry(damaged, (await readZip(damaged))[0]), /dañado/);
  await assert.rejects(readZip(new Blob(['no soy un zip'])), /no es un \.zip válido/);
});
