// Calendario .ics (RFC 5545). Módulo puro: se prueba directo en Node.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildICS, fold, escapeText, exportable } from '../app/js/ics.js';

const base = { classId: 'c1', subjectId: 's1', kind: 'entrega', quote: '', whenText: '', createdAt: 1 };
const ITEMS = [
  { ...base, id: 'a', title: 'Ensayo; sobre Madero, «el Apóstol» 📚 — dos páginas con márgenes de 2,5 cm y letra Arial 12', due: '2026-12-11', status: 'confirmed',
    quote: 'Para el viernes entreguen\nun ensayo, por favor', whenText: 'el viernes' },
  { ...base, id: 'b', kind: 'examen', title: 'Examen final', due: '2026-12-31', status: 'confirmed' },
  { ...base, id: 'c', title: 'Sin confirmar', due: '2026-12-12', status: 'suggested' },
  { ...base, id: 'd', title: 'Ya hecho', due: '2026-12-12', status: 'done' },
  { ...base, id: 'e', title: 'Sin fecha', due: null, status: 'confirmed' },
];
const subjects = new Map([['s1', { id: 's1', name: 'Historia' }]]);
const classes = new Map([['c1', { id: 'c1', title: 'La Revolución', startedAt: new Date(2026, 11, 7, 9).getTime() }]]);
const ics = buildICS(ITEMS, { subjects, classes, now: Date.UTC(2026, 11, 8, 18, 30, 5) });
const unfold = (s) => s.replace(/\r\n /g, '');
const unescape = (s) => s.replace(/\\n/g, '\n').replace(/\\([\\;,])/g, '$1');

test('formato: CRLF, líneas de máximo 75 bytes y bloques cerrados', () => {
  assert.ok(ics.endsWith('\r\n'));
  assert.ok(!/[^\r]\n/.test(ics), 'todas las líneas terminan en CRLF');
  for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75, `línea de ${Buffer.byteLength(line)} bytes: ${line}`);
  const lines = unfold(ics).split('\r\n').filter(Boolean);
  assert.equal(lines[0], 'BEGIN:VCALENDAR');
  assert.equal(lines.at(-1), 'END:VCALENDAR');
  assert.ok(lines.includes('VERSION:2.0'));
  assert.ok(lines.some((l) => l.startsWith('PRODID:')));
  for (const b of ['VEVENT', 'VALARM']) {
    assert.equal(lines.filter((l) => l === `BEGIN:${b}`).length, lines.filter((l) => l === `END:${b}`).length);
  }
});

test('solo van los confirmados con fecha, como eventos de día completo con aviso', () => {
  const lines = unfold(ics).split('\r\n');
  assert.deepEqual(lines.filter((l) => l.startsWith('UID:')), ['UID:a@mis-clases', 'UID:b@mis-clases']);
  assert.ok(lines.includes('DTSTART;VALUE=DATE:20261211'));
  assert.ok(lines.includes('DTEND;VALUE=DATE:20261212'));
  assert.ok(lines.includes('DTEND;VALUE=DATE:20270101'), 'el 31 de diciembre termina el 1 de enero');
  assert.equal(lines.filter((l) => l === 'DTSTAMP:20261208T183005Z').length, 2);
  assert.equal(lines.filter((l) => l === 'TRIGGER:-PT15H').length, 2);
  assert.deepEqual(ITEMS.filter(exportable).map((i) => i.id), ['a', 'b']);
});

test('texto: acentos, emoji, comas, punto y coma y saltos de línea sobreviven', () => {
  const lines = unfold(ics).split('\r\n');
  const summary = unescape(lines.find((l) => l.startsWith('SUMMARY:')).slice(8));
  assert.equal(summary, `Entrega: ${ITEMS[0].title} · Historia`);
  const desc = unescape(lines.find((l) => l.startsWith('DESCRIPTION:El profe')).slice(12));
  assert.match(desc, /^El profe dijo: «Para el viernes entreguen\nun ensayo, por favor»\nCuándo: «el viernes»\nClase: La Revolución \(7 de diciembre\)/);
  assert.equal(escapeText('a;b,c\\d\ne'), 'a\\;b\\,c\\\\d\\ne');
});

test('fold no parte letras con acento ni emoji', () => {
  const long = 'SUMMARY:' + 'ñé📚'.repeat(30);
  const folded = fold(long);
  assert.equal(folded.replace(/\r\n /g, ''), long);
  for (const l of folded.split('\r\n')) {
    assert.ok(Buffer.byteLength(l) <= 75);
    assert.ok(!l.includes('�'));
  }
  assert.equal(fold('corta'), 'corta');
});
