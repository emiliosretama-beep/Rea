// Fechas dichas en clase → calendario. Módulo puro: se prueba directo en Node.
// Clase de referencia: lunes 7 de diciembre de 2026, 9:00 (hora local).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveWhen, normalize, toISO, fromISO } from '../app/js/dates.js';

const LUNES = new Date(2026, 11, 7, 9, 0).getTime();
const VIERNES = new Date(2026, 11, 4, 9, 15).getTime();

const casos = [
  // [frase, idioma, fecha esperada (o null), tipo]
  ['el viernes', 'es', '2026-12-11', 'exacta'],
  ['para el viernes', 'es', '2026-12-11', 'exacta'],
  ['este viernes', 'es', '2026-12-11', 'exacta'],
  ['el lunes', 'es', '2026-12-14', 'exacta'], // mismo día que la clase: el siguiente
  ['este lunes', 'es', '2026-12-07', 'exacta'],
  ['el viernes de la próxima semana', 'es', '2026-12-18', 'exacta'],
  ['el miércoles de la semana que viene', 'es', '2026-12-16', 'exacta'],
  ['mañana', 'es', '2026-12-08', 'exacta'],
  ['mañana en la mañana', 'es', '2026-12-08', 'exacta'],
  ['pasado mañana', 'es', '2026-12-09', 'exacta'],
  ['hoy', 'es', '2026-12-07', 'exacta'],
  ['en ocho días', 'es', '2026-12-14', 'exacta'],
  ['en quince días', 'es', '2026-12-21', 'exacta'],
  ['dentro de 3 días', 'es', '2026-12-10', 'exacta'],
  ['en dos semanas', 'es', '2026-12-21', 'exacta'],
  ['el 15 de diciembre', 'es', '2026-12-15', 'exacta'],
  ['el 5 de enero', 'es', '2027-01-05', 'exacta'], // ya pasó en 2026: es del año siguiente
  ['15/12', 'es', '2026-12-15', 'exacta'],
  ['el 3/1/2027', 'es', '2027-01-03', 'exacta'],
  ['para el día 3', 'es', '2027-01-03', 'exacta'], // el 3 ya pasó este mes
  ['el 20', 'es', '2026-12-20', 'exacta'],
  ['vendredi', 'fr', '2026-12-11', 'exacta'],
  ['demain', 'fr', '2026-12-08', 'exacta'],
  ['après-demain', 'fr', '2026-12-09', 'exacta'],
  ['le 15 décembre', 'fr', '2026-12-15', 'exacta'],
  ['dans huit jours', 'fr', '2026-12-14', 'exacta'],
  ['mardi prochain', 'fr', '2026-12-08', 'ambigua'],
  ['el próximo viernes', 'es', '2026-12-11', 'ambigua'],
  ['el viernes que viene', 'es', '2026-12-11', 'ambigua'],
  ['el próximo lunes', 'es', '2026-12-14', 'exacta'], // ya es la otra semana: sin duda
  ['el viernes 15 de diciembre', 'es', '2026-12-15', 'conflicto'],
  ['la próxima clase', 'es', null, 'vaga'],
  ['la semana que viene', 'es', null, 'vaga'],
  ['a fin de mes', 'es', null, 'vaga'],
  ['pronto', 'es', null, 'vaga'],
  ['la prochaine fois', 'fr', null, 'vaga'],
  ['', 'es', null, 'ninguna'],
];

test('frases en español y francés desde una clase del lunes 7 de diciembre', () => {
  const fallos = [];
  for (const [frase, lang, fecha, tipo] of casos) {
    const r = resolveWhen(frase, LUNES, lang);
    if (r.date !== fecha || r.kind !== tipo) fallos.push(`«${frase}» → ${r.date} (${r.kind}); esperaba ${fecha} (${tipo})`);
  }
  assert.deepEqual(fallos, []);
});

test('cada fecha calculada explica de dónde salió, con la frase original', () => {
  for (const [frase, lang, fecha] of casos) {
    if (!frase) continue;
    const r = resolveWhen(frase, LUNES, lang);
    assert.ok(r.rule && r.rule.includes(`«${frase}»`), `«${frase}» sin regla: ${r.rule}`);
    if (fecha) assert.ok(/\d/.test(r.rule), `«${frase}»: la regla no dice el día (${r.rule})`);
  }
});

test('conflicto: el día de la semana no coincide con la fecha', () => {
  const r = resolveWhen('el viernes 15 de diciembre', LUNES, 'es');
  assert.equal(r.kind, 'conflicto');
  assert.match(r.hint, /viernes/);
  assert.match(r.hint, /martes/);
});

test('dudosas: "el próximo viernes" dicho un lunes ofrece las dos fechas', () => {
  const r = resolveWhen('el próximo viernes', LUNES, 'es');
  assert.equal(r.date, '2026-12-11');
  assert.equal(r.alt, '2026-12-18');
  assert.match(r.hint, /otra semana/);
  // dicho un viernes, el próximo viernes ya es de la otra semana: sin duda
  const v = resolveWhen('el próximo viernes', VIERNES, 'es');
  assert.deepEqual([v.date, v.kind, v.alt], ['2026-12-11', 'exacta', null]);
  // conflicto: la otra opción es el viernes más cercano al 15 (el 18)
  assert.equal(resolveWhen('el viernes 15 de diciembre', LUNES, 'es').alt, '2026-12-18');
  assert.equal(resolveWhen('el lunes 15 de diciembre', LUNES, 'es').alt, '2026-12-14');
  assert.equal(resolveWhen('el viernes', LUNES, 'es').alt, null);
});

test('frases vagas: sin fecha, con pista cuando ayuda', () => {
  const r = resolveWhen('la semana que viene', LUNES, 'es');
  assert.equal(r.date, null);
  assert.match(r.hint, /14 de diciembre/);
  assert.equal(resolveWhen('la próxima clase', LUNES, 'es').date, null);
});

test('el viernes dicho un viernes es el de la semana siguiente', () => {
  assert.equal(resolveWhen('el viernes', VIERNES, 'es').date, '2026-12-11');
  assert.equal(resolveWhen('este viernes', VIERNES, 'es').date, '2026-12-04');
  assert.equal(resolveWhen('para el lunes', VIERNES, 'es').date, '2026-12-07');
});

test('fin de año: los meses y días pasan al año siguiente', () => {
  const dic30 = new Date(2026, 11, 30, 10).getTime();
  assert.equal(resolveWhen('mañana', dic30, 'es').date, '2026-12-31');
  assert.equal(resolveWhen('pasado mañana', dic30, 'es').date, '2027-01-01');
  assert.equal(resolveWhen('el lunes', dic30, 'es').date, '2027-01-04');
  assert.equal(resolveWhen('el 2', dic30, 'es').date, '2027-01-02');
  assert.equal(resolveWhen('en ocho días', dic30, 'es').date, '2027-01-06');
});

test('fechas imposibles no se inventan', () => {
  for (const f of ['el 31 de febrero', '45/13', 'el día 32']) {
    const r = resolveWhen(f, LUNES, 'es');
    assert.equal(r.date, null, `«${f}» dio ${r.date}`);
  }
});

test('utilidades: normalize, toISO y fromISO', () => {
  assert.equal(normalize('¡Mañana, Miércoles!'), 'manana miercoles');
  assert.equal(toISO(fromISO('2027-02-28')), '2027-02-28');
  assert.equal(fromISO('2026-12-07').getHours(), 12, 'a mediodía para evitar saltos de horario');
});
