// Fase 8: modo estudio — tarjetas con repaso espaciado (Leitner) y quiz.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch, ready, idbAll } from './helpers.mjs';
import { setupWith, seedClass, seedSubject, seedNotes, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { hasFfmpeg } from './media.mjs';
import { fmtDay, fromISO, toISO } from '../app/js/dates.js';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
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

const QUIZ_A = [
  { pregunta: '¿En qué año empezó la Revolución?', opciones: ['1910', '1810', '1920', '1900'], correcta: 0, explicacion: 'Empezó el 20 de noviembre de 1910.' },
  { pregunta: '¿Quién publicó el Plan de San Luis?', opciones: ['Zapata', 'Madero', 'Villa', 'Carranza'], correcta: 1, explicacion: 'Lo publicó Francisco I. Madero.' },
  { pregunta: '¿Contra quién fue la Revolución?', opciones: ['Juárez', 'Huerta', 'Porfirio Díaz', 'Obregón'], correcta: 2, explicacion: 'Díaz llevaba más de 30 años en el poder.' },
  { pregunta: '¿Qué pedía el Plan de Ayala?', opciones: ['Petróleo', 'Elecciones', 'Educación', 'Tierras'], correcta: 3, explicacion: 'Tierra para los campesinos.' },
];
const QUIZ_B = [
  { pregunta: '¿Cuántos años duró el Porfiriato?', opciones: ['Unos 30', 'Unos 5', 'Unos 60', 'Unos 100'], correcta: 0, explicacion: 'De 1876 a 1911.' },
  { pregunta: '¿Qué se construyó mucho en el Porfiriato?', opciones: ['Aeropuertos', 'Ferrocarriles', 'Presas', 'Metro'], correcta: 1, explicacion: 'La red de trenes creció mucho.' },
];
const CORRECT = new Map([...QUIZ_A, ...QUIZ_B].map((q) => [q.pregunta, q.opciones[q.correcta]]));
const PREG_A = [
  { pregunta: '¿Qué plan publicó Madero?', respuesta: 'El Plan de San Luis, en 1910.' },
  { pregunta: '¿Quién gobernaba antes de la Revolución?', respuesta: 'Porfirio Díaz.' },
  { pregunta: '¿Qué pedía Zapata?', respuesta: 'Tierra y libertad: tierras para los campesinos.' },
];
const PREG_B = [
  { pregunta: '¿Cuándo empezó el Porfiriato?', respuesta: 'En 1876.' },
  { pregunta: '¿Qué creció en el Porfiriato?', respuesta: 'Los ferrocarriles y la inversión extranjera.' },
];
const notes = (preguntas, quiz) => ({ resumen: 'Resumen.', temas: [], recalco: [], pendientes: [], preguntas, quiz });

async function open({ viewport } = {}) {
  const env = await setupWith(browser, srv, { autoNotes: false, viewport });
  const { p } = env;
  const hist = await seedSubject(p, 'Historia', '#b5562f');
  const fr = await seedSubject(p, 'Francés', '#2c5d8f', 'fr');
  const A = await seedClass(p, { lines: [[0, 4, 'La Revolución.']], title: 'La Revolución', startedAt: Date.UTC(2026, 11, 7, 15) });
  const B = await seedClass(p, { lines: [[0, 4, 'El Porfiriato.']], title: 'El Porfiriato', startedAt: Date.UTC(2026, 11, 3, 15) });
  const C = await seedClass(p, { lines: [[0, 4, 'Bonjour.']], title: 'Le passé composé', lang: 'fr', startedAt: Date.UTC(2026, 11, 4, 15) });
  await seedNotes(p, A, notes(PREG_A, QUIZ_A));
  await seedNotes(p, B, notes(PREG_B, QUIZ_B));
  await seedNotes(p, C, notes([{ pregunta: '¿Qué auxiliar usa «aller»?', respuesta: 'Être: je suis allé.' }], []));
  const today = await p.evaluate(async () => (await import('./js/items.js')).todayISO());
  return { ...env, hist, fr, A, B, C, today };
}
const go = async (env, hash) => {
  await env.p.goto(env.base + hash);
  await ready(env.p);
};
const plus = (iso, n) => { const d = fromISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const cards = async (p) => (await idbAll(p, 'study')).filter((r) => r.type === 'card');
const qText = (p) => p.locator('#flash-q').innerText();

async function reveal(p, { tap = false } = {}) {
  if (tap) await p.locator('.flashcard').click();
  else await p.locator('#btn-reveal').click();
  await p.locator('#flash-a').waitFor();
}
/** Califica la tarjeta y espera a la siguiente (la app guarda primero y luego cambia de tarjeta). */
async function grade(p, knew) {
  const card = await p.locator('.flashcard').elementHandle();
  await p.locator(knew ? '#btn-right' : '#btn-wrong').click();
  await p.waitForFunction((el) => !el.isConnected, card);
}
async function answerCard(p, knew) {
  await reveal(p);
  await grade(p, knew);
}
/** Contesta una pregunta del quiz: bien o mal. Devuelve [pregunta, posición de la correcta]. */
async function answerQuiz(p, right) {
  const q = await p.locator('#quiz-q').innerText();
  const good = CORRECT.get(q);
  const texts = await p.locator('.quiz-opt .quiz-text').allTextContents();
  const pos = texts.indexOf(good);
  assert.ok(pos >= 0, `la correcta de «${q}» está entre las opciones`);
  await p.locator('.quiz-opt').nth(right ? pos : (pos + 1) % texts.length).click();
  await p.locator('#btn-next').waitFor();
  return [q, pos];
}

test('Estudiar está en la barra; Materias se abre desde Ajustes; sin apuntes, se explica', { skip: SKIP }, async () => {
  const env = await setupWith(browser, srv, { autoNotes: false });
  const { p } = env;
  await go(env, '#/estudiar');
  await p.getByRole('heading', { name: 'Estudiar', level: 1 }).waitFor();
  await p.getByText('Aquí vas a repasar con tarjetas y con quiz.').waitFor();
  assert.equal(await p.locator('.tabbar a[data-tab="estudiar"]').getAttribute('aria-current'), 'page');

  await go(env, '#/ajustes');
  await p.locator('#subjects-card').getByText('Todavía no tienes materias.').waitFor();
  await p.locator('#btn-subjects').click();
  await p.getByRole('heading', { name: 'Materias', level: 1 }).waitFor();
  assert.equal(await p.locator('.tabbar a[data-tab="ajustes"]').getAttribute('aria-current'), 'page');
  await p.getByRole('link', { name: 'Ajustes' }).first().click();
  await p.getByRole('heading', { name: 'Ajustes', level: 1 }).waitFor();
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('tarjetas: la que no sabes vuelve al final; el avance se guarda y se espacia por días', { skip: SKIP }, async () => {
  const env = await open();
  const { p, A, today } = env;
  await go(env, `#/clase/${A}`);
  await p.locator('#btn-study').click();
  await p.getByRole('heading', { name: 'La Revolución', level: 1 }).waitFor();
  assert.match(p.url(), new RegExp(`#/estudiar\\?clase=${A}$`));
  const cc = p.locator('#cards-card');
  assert.match(await cc.innerText(), /3\s+tarjetas para hoy/);
  assert.match(await cc.innerText(), /3 nuevas · Aprendidas: 0 de 3/);

  await p.locator('#btn-cards').click();
  await p.locator('#flash-q').waitFor();
  assert.equal(await p.locator('#flash-a').isVisible(), false, 'la respuesta empieza tapada');
  assert.equal(await p.locator('#cards-left').innerText(), 'Quedan 3');
  const q1 = await qText(p);
  await reveal(p, { tap: true }); // tocar la tarjeta también la voltea
  await grade(p, true);
  const q2 = await qText(p);
  assert.notEqual(q2, q1);
  await answerCard(p, false);
  assert.equal(await p.locator('#cards-left').innerText(), 'Quedan 2', 'la que fallé sigue en la sesión');
  const q3 = await qText(p);
  await answerCard(p, true);
  assert.equal(await qText(p), q2, 'vuelve al final');
  await answerCard(p, true);
  const end = p.locator('#cards-end');
  await end.waitFor();
  assert.match(await end.innerText(), /Te sabías 2 de 3 a la primera\./);
  assert.match(await end.innerText(), /La que no te sabías vuelve mañana\./);
  assert.match(await end.innerText(), new RegExp(`Próximo repaso: ${fmtDay(plus(today, 1))}\\.`));

  // Lo guardado: solo cuenta el primer intento
  const recs = new Map((await cards(p)).map((r) => [r.id, r]));
  const byQ = async (q) => {
    const id = await p.evaluate(async ([classId, q]) => (await import('./js/study.js')).cardId(classId, q), [A, q]);
    return recs.get(id);
  };
  for (const q of [q1, q3]) assert.deepEqual(((r) => [r.box, r.due, r.right, r.wrong])(await byQ(q)), [2, plus(today, 2), 1, 0]);
  assert.deepEqual(((r) => [r.box, r.due, r.right, r.wrong])(await byQ(q2)), [1, plus(today, 1), 0, 1]);

  // Al día: repasar todas igual no cambia el avance
  await p.locator('#btn-done').click();
  await cc.getByText('Todo al día').waitFor();
  assert.match(await cc.innerText(), new RegExp(`Próximo repaso: ${fmtDay(plus(today, 1))}`));
  const snapshot = JSON.stringify(await cards(p));
  await p.locator('#btn-cards-all').click();
  await p.getByText('Repaso libre: no cambia cuándo te toca cada tarjeta.').waitFor();
  for (let i = 0; i < 3; i++) await answerCard(p, false);
  for (let i = 0; i < 3; i++) await answerCard(p, true);
  await p.locator('#cards-end').waitFor();
  assert.equal(JSON.stringify(await cards(p)), snapshot);

  // "Al día siguiente": la que fallé ya toca
  await p.evaluate(async ([id, due]) => {
    const db = await import('./js/db.js');
    await db.update('study', id, (x) => ({ ...x, due }));
  }, [(await byQ(q2)).id, today]);
  await go(env, `#/estudiar?clase=${A}`);
  assert.match(await cc.innerText(), /1\s+tarjeta para hoy/);
  assert.match(await cc.innerText(), /1 de repaso/);
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('tarjetas: si cierras la app a media sesión, lo contestado ya quedó guardado', { skip: SKIP }, async () => {
  const env = await open();
  const { p, B } = env;
  await go(env, `#/estudiar?clase=${B}&modo=tarjetas`);
  await answerCard(p, true);
  await p.reload();
  await ready(p);
  await p.locator('#flash-q').waitFor();
  assert.equal(await p.locator('#cards-left').innerText(), 'Quedan 1');
  assert.equal((await cards(p)).length, 1);

  // Quitar una tarjeta que está mal: no vuelve a salir y se puede recuperar
  const q = await qText(p);
  await p.locator('#btn-hide-card').click();
  await p.getByRole('button', { name: 'Quitar', exact: true }).click();
  await p.locator('#cards-end').waitFor();
  assert.match(await p.locator('#cards-end').innerText(), /Te sabías 0 de 0|No contestaste ninguna tarjeta\./);
  await go(env, `#/estudiar?clase=${B}`);
  assert.match(await p.locator('#hidden-note').innerText(), /Quitaste 1 pregunta\./);
  assert.match(await p.locator('#cards-card').innerText(), /Aprendidas: 0 de 1/);
  await p.locator('#btn-unhide').click();
  await p.locator('#hidden-note').waitFor({ state: 'detached' });
  assert.match(await p.locator('#cards-card').innerText(), /1\s+tarjeta para hoy/);
  await p.locator('#btn-cards').click();
  assert.equal(await qText(p), q, 'recuperada');
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('quiz: opciones barajadas, corrige al momento, puntaje y mejor marca', { skip: SKIP }, async () => {
  const env = await open();
  const { p, A } = env;
  await go(env, `#/estudiar?clase=${A}`);
  assert.match(await p.locator('#quiz-card').innerText(), /4 preguntas de opción múltiple\./);
  await p.locator('#btn-quiz').click();
  await p.locator('#quiz-q').waitFor();
  assert.equal(await p.locator('#quiz-count').innerText(), 'Pregunta 1 de 4 · 0 aciertos');
  const positions = [];

  // 1.ª: bien; un segundo toque no cambia nada
  let [q, pos] = await answerQuiz(p, true);
  positions.push(pos);
  assert.match(await p.locator('#quiz-feedback').innerText(), /¡Correcto!/);
  assert.ok((await p.locator('#quiz-feedback').innerText()).includes(QUIZ_A.find((x) => x.pregunta === q).explicacion));
  await p.locator('.quiz-opt').nth((pos + 2) % 4).click();
  assert.equal(await p.locator('.quiz-opt.is-wrong').count(), 0, 'ya contestada: no se puede cambiar');
  assert.equal(await p.locator('.quiz-opt.is-right').count(), 1);
  await p.locator('#btn-next').click();
  assert.equal(await p.locator('#quiz-count').innerText(), 'Pregunta 2 de 4 · 1 acierto');

  [, pos] = await answerQuiz(p, true);
  positions.push(pos);
  await p.locator('#btn-next').click();
  [, pos] = await answerQuiz(p, true);
  positions.push(pos);
  await p.locator('#btn-next').click();
  // 4.ª: mal → muestra la correcta
  let missed;
  [missed, pos] = await answerQuiz(p, false);
  positions.push(pos);
  assert.match(await p.locator('#quiz-feedback').innerText(), new RegExp(`No\\. Era: ${CORRECT.get(missed)}`));
  assert.equal(await p.locator('.quiz-opt.is-wrong').count(), 1);
  assert.equal(await p.locator('#btn-next').innerText(), 'Ver resultado');
  await p.locator('#btn-next').click();

  await p.locator('#quiz-score').waitFor();
  assert.equal(await p.locator('#quiz-score').innerText(), '3 de 4');
  await p.getByText('Muy bien.').waitFor();
  assert.ok((await p.locator('#quiz-misses').innerText()).includes(missed));
  assert.ok((await p.locator('#quiz-misses').innerText()).includes(CORRECT.get(missed)));
  const runRec = async () => (await idbAll(p, 'study')).find((r) => r.id === `quiz:clase:${A}`);
  let run = await runRec();
  assert.deepEqual([run.best.score, run.best.total, run.runs], [3, 4, 1]);

  // Otra vez, todo mal: el último cambia, la mejor marca no
  await p.locator('#btn-again').click();
  for (let i = 0; i < 4; i++) {
    [, pos] = await answerQuiz(p, false);
    positions.push(pos);
    await p.locator('#btn-next').click();
  }
  assert.equal(await p.locator('#quiz-score').innerText(), '0 de 4');
  run = await runRec();
  assert.deepEqual([run.best.score, run.last.score, run.runs], [3, 0, 2]);
  assert.ok(new Set(positions).size > 1, `la correcta no siempre está en el mismo lugar: ${positions}`);

  // Quitar una pregunta mala: no cuenta y se puede recuperar
  await p.locator('#btn-again').click();
  await answerQuiz(p, false);
  await p.locator('#btn-hide-q').click();
  await p.getByRole('button', { name: 'Quitar', exact: true }).click();
  await p.getByText('Pregunta quitada: no cuenta en el puntaje.').waitFor();
  await p.locator('#btn-next').click();
  for (let i = 0; i < 3; i++) {
    await answerQuiz(p, true);
    await p.locator('#btn-next').click();
  }
  assert.equal(await p.locator('#quiz-score').innerText(), '3 de 3');
  await p.getByText('¡Excelente!').waitFor();
  await go(env, `#/estudiar?clase=${A}`);
  assert.match(await p.locator('#quiz-best').innerText(), /Mejor: 3 de 3 · Último: 3 de 3/);
  assert.match(await p.locator('#quiz-card').innerText(), /3 preguntas de opción múltiple\./);
  await p.locator('#btn-unhide').click();
  await p.locator('#quiz-card').getByText('4 preguntas de opción múltiple.').waitFor();
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('por materia y todo junto: resumen de hoy, por clase, quiz mezclado', { skip: SKIP }, async () => {
  const env = await open();
  const { p, hist } = env;
  await go(env, '#/estudiar');
  await p.locator('#cards-card').waitFor();
  assert.match(await p.locator('#cards-card').innerText(), /6\s+tarjetas para hoy/);
  const rows = await p.locator('.list .row').allInnerTexts();
  assert.deepEqual(rows.map((r) => r.split('\n')[0]), ['Francés', 'Historia']);
  assert.match(rows[1], /5 tarjetas · 6 de quiz/);
  assert.match(rows[1], /5 para hoy/);

  await p.locator('.list .row', { hasText: 'Historia' }).click();
  await p.getByRole('heading', { name: 'Historia', level: 1 }).waitFor();
  assert.match(p.url(), new RegExp(`materia=${hist}$`));
  assert.deepEqual((await p.locator('.list .row-title').allTextContents()), ['La Revolución', 'El Porfiriato']);
  await p.locator('#btn-quiz').click();
  assert.equal(await p.locator('#quiz-count').innerText(), 'Pregunta 1 de 6 · 0 aciertos');
  assert.ok(['La Revolución', 'El Porfiriato'].includes(await p.locator('.flash-meta').innerText()), 'dice de qué clase es');

  await go(env, '#/estudiar?todo=1&modo=tarjetas');
  assert.equal(await p.locator('#cards-left').innerText(), 'Quedan 6');
  assert.ok(await p.locator('.flash-meta').isVisible());
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});

test('estudiar se lee bien en claro y en oscuro, a 360 px, con botones de dedo', { skip: SKIP }, async () => {
  const env = await open({ viewport: { width: 360, height: 780 } });
  const { p, A, hist } = env;
  const states = [
    ['resumen', '#/estudiar', null],
    ['materia', `#/estudiar?materia=${hist}`, null],
    ['clase', `#/estudiar?clase=${A}`, null],
    ['tarjeta', `#/estudiar?clase=${A}&modo=tarjetas`, async () => reveal(p)],
    ['quiz-mal', `#/estudiar?clase=${A}&modo=quiz`, async () => answerQuiz(p, false)],
    ['quiz-fin', `#/estudiar?clase=${A}&modo=quiz`, async () => {
      for (let i = 0; i < 4; i++) { await answerQuiz(p, i % 2 === 0); await p.locator('#btn-next').click(); }
      await p.locator('#quiz-score').waitFor();
    }],
  ];
  const problems = [];
  for (const theme of ['light', 'dark']) {
    await p.evaluate((t) => { localStorage.setItem('mis-clases:theme', t); document.documentElement.dataset.theme = t; }, theme);
    for (const [name, hash, act] of states) {
      await go(env, hash);
      await p.locator('main h1, main h2, main .flashcard').first().waitFor();
      if (act) await act();
      await p.waitForTimeout(120);
      assert.doesNotMatch(await p.evaluate(() => document.body.innerText), /\bnull\b|\bundefined\b|NaN/, `${theme} ${name}`);
      await noHorizontalScroll(p, `${theme} ${name}`);
      for (const x of await contrastIssues(p)) problems.push(`${theme} ${name}: ${x}`);
      const small = await p.evaluate(() => [...document.querySelectorAll('main .btn, main .quiz-opt, main .link-btn')]
        .filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.textContent.trim()));
      assert.deepEqual(small, [], `${theme} ${name}: botones de menos de 44 px`);
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/f8-${theme === 'dark' ? 'oscuro' : 'claro'}-${name}.png`, fullPage: true });
    }
  }
  assert.deepEqual(problems, []);
  assert.deepEqual(realErrors(env.ctx), []);
  await env.ctx.close();
});
