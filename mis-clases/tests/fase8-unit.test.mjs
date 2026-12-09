// Fase 8 (Node): cajas de Leitner, mazo de tarjetas y quiz.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  hash, cardId, grade, addDays, buildDeck, sessionQueue, deckStats, nextDue, quizPool, prepareQuiz, shuffle, verdict, INTERVAL,
} from '../app/js/study.js';

const T = '2026-12-09';
const C1 = { id: 'c1', subjectId: 's1', title: 'Porfiriato', startedAt: 1 };
const C2 = { id: 'c2', subjectId: 's1', title: 'Revolución', startedAt: 2 };
const C3 = { id: 'c3', subjectId: 's2', title: 'Sin apuntes', startedAt: 3 };
const NOTES = [
  { classId: 'c1', result: { preguntas: [
    { pregunta: '¿Cuántos años gobernó Díaz?', respuesta: 'Unos 30' },
    { pregunta: '¿CUÁNTOS años gobernó Diaz?', respuesta: 'Repetida' },
    { pregunta: '', respuesta: 'sin pregunta' },
  ], quiz: [
    { pregunta: '¿Quién gobernó?', opciones: ['Díaz', 'Madero', 'Juárez', 'Villa'], correcta: 0, explicacion: 'Díaz.' },
    { pregunta: 'Rota', opciones: ['a', 'b'], correcta: 5 },
  ] } },
  { classId: 'c2', result: { preguntas: [{ pregunta: '¿Qué plan publicó Madero?', respuesta: 'El Plan de San Luis' }], quiz: [] } },
];

test('huella: igual sin acentos ni mayúsculas, distinta si cambia el texto', () => {
  assert.equal(hash('¿Qué plan?'), hash('que PLAN'));
  assert.notEqual(hash('plan de San Luis'), hash('plan de Ayala'));
  assert.match(cardId('c1', 'x'), /^card:c1:[0-9a-z]+$/);
});

test('Leitner: sabía → sube de caja y se espacia; no sabía → caja 1, mañana', () => {
  let r = { id: 'x' };
  r = grade(r, true, T);
  assert.deepEqual([r.box, r.due, r.right, r.wrong], [2, '2026-12-11', 1, 0], 'nueva y sabida: en 2 días');
  r = grade(r, true, T);
  assert.deepEqual([r.box, r.due], [3, '2026-12-13']);
  r = grade(grade(grade(r, true, T), true, T), true, T);
  assert.deepEqual([r.box, r.due], [5, addDays(T, 16)], 'la caja 5 es el tope');
  r = grade(r, false, T);
  assert.deepEqual([r.box, r.due, r.right, r.wrong], [1, '2026-12-10', 5, 1]);
  assert.deepEqual(INTERVAL.slice(1), [1, 2, 4, 8, 16]);
  assert.equal(addDays('2026-12-30', 3), '2027-01-02', 'cambio de año');
  const orig = { id: 'y', box: 2 };
  grade(orig, true, T);
  assert.equal(orig.box, 2, 'no cambia el registro que recibe');
});

test('mazo: solo clases con apuntes, sin repetidas, con su avance', () => {
  const id = cardId('c1', '¿Cuántos años gobernó Díaz?');
  const progress = new Map([[id, { id, box: 3, due: '2026-12-08' }]]);
  const deck = buildDeck({ classes: [C2, C3, C1], notes: NOTES, progress });
  assert.deepEqual(deck.map((c) => c.q), ['¿Cuántos años gobernó Díaz?', '¿Qué plan publicó Madero?'], 'por fecha de clase, sin repetir');
  assert.deepEqual([deck[0].box, deck[0].due, deck[0].classTitle], [3, '2026-12-08', 'Porfiriato']);
  assert.deepEqual([deck[1].box, deck[1].due], [0, null]);
});

test('sesión: primero lo atrasado, luego lo nuevo; nada del futuro ni lo quitado', () => {
  const deck = [
    { id: 'nueva', due: null, box: 0 },
    { id: 'futura', due: '2026-12-12', box: 3 },
    { id: 'hoy', due: T, box: 2 },
    { id: 'atrasada', due: '2026-12-01', box: 1 },
    { id: 'quitada', due: '2026-12-01', box: 1, hidden: true },
  ];
  assert.deepEqual(sessionQueue(deck, T).map((c) => c.id), ['atrasada', 'hoy', 'nueva']);
  assert.deepEqual(sessionQueue(deck, T, 2).map((c) => c.id), ['atrasada', 'hoy']);
  assert.equal(nextDue(deck, T), '2026-12-12');
  assert.deepEqual(deckStats(deck, T), { total: 4, due: 3, fresh: 1, learned: 0, hidden: 1, next: '2026-12-12' });
});

test('quiz: descarta preguntas rotas, baraja opciones sin perder la correcta', () => {
  const pool = quizPool({ classes: [C1, C2], notes: NOTES });
  assert.deepEqual(pool.map((q) => q.pregunta), ['¿Quién gobernó?']);
  const hidden = quizPool({ classes: [C1], notes: NOTES, hidden: new Set([pool[0].id]) });
  assert.equal(hidden[0].hidden, true);
  assert.deepEqual(prepareQuiz(hidden), [], 'lo quitado no sale');

  const where = new Set();
  for (let i = 0; i < 200; i++) {
    const [q] = prepareQuiz(pool);
    assert.equal(q.opciones[q.correcta], 'Díaz');
    assert.deepEqual([...q.opciones].sort(), ['Díaz', 'Juárez', 'Madero', 'Villa']);
    where.add(q.correcta);
  }
  assert.equal(where.size, 4, 'la correcta cae en cualquier posición');
  assert.equal(pool[0].correcta, 0, 'no cambia la original');

  const many = Array.from({ length: 15 }, (_, i) => ({ id: `q${i}`, opciones: ['a', 'b'], correcta: 0 }));
  assert.equal(prepareQuiz(many).length, 10);
  assert.equal(prepareQuiz(many, { max: 12 }).length, 12);
  assert.deepEqual(shuffle([1, 2, 3], () => 0.999), [1, 2, 3]);
});

test('mensaje del puntaje', () => {
  assert.equal(verdict(10, 10), '¡Excelente!');
  assert.equal(verdict(3, 4), 'Muy bien.');
  assert.equal(verdict(1, 2), 'Vas bien: repasa las que fallaste.');
  assert.match(verdict(0, 4), /^Toca repasar/);
  assert.match(verdict(0, 0), /^Toca repasar/);
});
