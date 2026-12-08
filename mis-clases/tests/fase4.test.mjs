// Fase 4: apuntes con IA (Groq simulado): pedido, partes a ritmo, reanudar,
// errores, "nunca inventar" y pendientes propuestos.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, makeFakeAudio, launch, ready, idbAll } from './helpers.mjs';
import {
  CLASE, answer, setupWith, seedClass, longLines, realErrors, notesRec, itemsOf, waitDone, noHorizontalScroll,
} from './groq-mock.mjs';
import { hasFfmpeg, media } from './media.mjs';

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

const setup = (opts) => setupWith(browser, srv, opts);

// ---------- Pruebas ----------

test('funciones: partes sin cortar párrafos, citas comprobadas y nada inventado', { skip: SKIP }, async () => {
  const { ctx, p } = await setup({ key: '' });
  const r = await p.evaluate(async () => {
    const n = await import('./js/notes.js');
    const lines = [
      { s: 0, text: '[00:00] Hoy vemos la Revolución Mexicana.' },
      { s: 30, text: '[00:30] Para el viernes entreguen un ensayo sobre Madero.' },
      { s: 65, text: '[01:05] El examen es el 15 de diciembre, no se les olvide.' },
    ];
    const chunks = n.splitChunks(lines.concat(lines, lines), 120).map((c) => c.length);
    const clean = n.cleanPart({
      resumen: '  Un   resumen. ',
      temas: [{ titulo: 'Revolución', puntos: ['Madero', '', 7] }, null],
      recalco: [{ idea: 'Ensayo', cita: 'entreguen un ensayo sobre Madero', minuto: '00:30' }, { idea: 'Inventado', cita: 'esto nunca lo dijo el profe en clase', minuto: '09:99' }],
      pendientes: [
        { tipo: 'entrega', que: 'Ensayo sobre Madero', cuando: 'el viernes', cita: 'Para el viernes entreguen un ensayo sobre Madero.', minuto: '00:30' },
        { tipo: 'examen', que: 'Examen', cuando: 'el 20 de diciembre', cita: 'El examen es el 15 de diciembre', minuto: '01:05' },
        { tipo: 'rara', que: 'Algo', cuando: '', cita: '', minuto: '' },
        { tipo: 'tarea', que: '', cuando: '', cita: '', minuto: '' },
      ],
      preguntas: [{ pregunta: '¿Quién?', respuesta: 'Madero' }, { pregunta: 'Sin respuesta', respuesta: '' }],
      quiz: [
        { pregunta: 'Bien', opciones: ['a', 'b', 'c', 'd'], correcta: 2, explicacion: 'x' },
        { pregunta: 'Tres opciones', opciones: ['a', 'b', 'c'], correcta: 0, explicacion: 'x' },
        { pregunta: 'Repetidas', opciones: ['a', 'a', 'c', 'd'], correcta: 0, explicacion: 'x' },
        { pregunta: 'Fuera de rango', opciones: ['a', 'b', 'c', 'd'], correcta: 4, explicacion: 'x' },
      ],
    }, lines);
    return {
      chunks,
      tokens: n.estimateTokens(9000),
      clean,
      locate: [
        n.locateQuote('entreguen un ensayo sobre Madero', lines),
        n.locateQuote('El examen es el 15 de diciembre', lines),
        n.locateQuote('el profe nunca dijo esta frase', lines),
        n.locateQuote('ok', lines),
      ],
      schemaOk: JSON.stringify(n.MAP_SCHEMA).includes('"additionalProperties":false'),
      same: [
        // el mismo, dicho dos veces con otras palabras
        n.samePendiente({ tipo: 'entrega', que: 'Ensayo sobre Madero', cita: 'para el viernes el ensayo' }, { tipo: 'entrega', que: 'Ensayo sobre Madero', cita: 'les recuerdo el ensayo de Madero' }),
        // dos tareas distintas con la misma cita larga: NO se juntan
        n.samePendiente({ tipo: 'tarea', que: 'Leer el capítulo 4', cita: 'lean el capítulo 4 y hagan el resumen del 5' }, { tipo: 'tarea', que: 'Resumen del capítulo 5', cita: 'lean el capítulo 4 y hagan el resumen del 5' }),
        // distinto tipo
        n.samePendiente({ tipo: 'examen', que: 'Examen de Madero', cita: 'x' }, { tipo: 'entrega', que: 'Examen de Madero', cita: 'x' }),
        // misma cita y "qué" parecido
        n.samePendiente({ tipo: 'entrega', que: 'Entregar ensayo de Madero', cita: 'para el viernes entreguen un ensayo sobre Madero' }, { tipo: 'entrega', que: 'Ensayo de Madero', cita: 'para el viernes entreguen un ensayo sobre Madero' }),
      ],
      required: n.MAP_SCHEMA.required,
    };
  });
  assert.ok(r.chunks.every((c) => c >= 1) && r.chunks.reduce((a, b) => a + b, 0) === 9, 'ningún párrafo se pierde ni se parte');
  assert.ok(r.chunks.length > 1);
  assert.ok(r.tokens > 2500 && r.tokens < 3200);
  assert.deepEqual(r.locate, [30, 65, null, null]);
  assert.equal(r.clean.resumen, 'Un resumen.');
  assert.deepEqual(r.clean.temas, [{ titulo: 'Revolución', puntos: ['Madero'] }]);
  assert.equal(r.clean.recalco[0].verified, true);
  assert.equal(r.clean.recalco[0].atS, 30);
  assert.equal(r.clean.recalco[1].verified, false, 'cita inventada: marcada');
  assert.equal(r.clean.recalco[1].atS, null, 'minuto imposible: descartado');
  const [ensayo, examen, rara] = r.clean.pendientes;
  assert.equal(r.clean.pendientes.length, 3, 'sin "que" no hay pendiente');
  assert.equal(ensayo.cuandoVerificado, true);
  assert.equal(examen.cuandoVerificado, false, '"el 20 de diciembre" no lo dijo el profe');
  assert.equal(rara.tipo, 'aviso');
  assert.equal(r.clean.preguntas.length, 1);
  assert.deepEqual(r.clean.quiz.map((q) => q.pregunta), ['Bien']);
  assert.ok(r.schemaOk);
  assert.deepEqual(r.same, [true, false, false, true], 'repetidos: solo se juntan si son el mismo pendiente');
  assert.deepEqual(r.required, ['resumen', 'temas', 'recalco', 'pendientes', 'preguntas', 'quiz']);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('al terminar de transcribirse, los apuntes se hacen solos con un pedido correcto', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup();
  await p.goto(base + '#/materias');
  await p.getByLabel('Nombre de la materia').fill('Historia');
  await p.getByRole('button', { name: 'Agregar materia' }).click();
  await p.getByText('Español · 0 clases').waitFor();
  await p.goto(base + '#/importar');
  await p.locator('#import-file').setInputFiles(media('nota-corta.m4a'));
  await p.getByRole('button', { name: 'Importar clase' }).click();
  await p.waitForURL(/#\/clase\//, { timeout: 120_000 });
  await waitDone(p);

  assert.equal(calls.length, 1, 'una clase corta: una sola llamada');
  const { body, auth, prompt } = calls[0];
  assert.equal(auth, 'Bearer gsk_prueba');
  assert.equal(body.model, 'openai/gpt-oss-120b');
  assert.equal(body.messages.length, 1);
  assert.equal(body.messages[0].role, 'user');
  assert.equal(body.response_format.type, 'json_schema');
  assert.equal(body.response_format.json_schema.strict, true);
  assert.equal(body.response_format.json_schema.name, 'apuntes_parte');
  assert.equal(body.include_reasoning, false);
  assert.equal(body.reasoning_effort, 'low');
  assert.equal(body.max_completion_tokens, 3000);
  assert.ok(!('reasoning_format' in body), 'GPT-OSS no acepta reasoning_format');
  assert.match(prompt, /Materia: Historia/);
  assert.match(prompt, /NUNCA calcules ni inventes una fecha/);
  assert.match(prompt, /\[00:30\] Para el viernes entreguen/);

  // Lo que se ve
  await p.getByText('Resumen de la parte 1 de 1.').waitFor();
  await p.getByRole('heading', { name: 'Lo que el profe recalcó' }).waitFor();
  await p.getByText('«Esto es muy importante, viene en el examen: el Plan de San Luis.»').waitFor();
  await p.getByRole('heading', { name: 'Entregas y exámenes' }).waitFor();
  const cards = p.locator('#notes-items .item');
  assert.equal(await cards.count(), 2);
  assert.deepEqual(await cards.locator('.item-title').allTextContents(), ['Ensayo de dos páginas sobre Madero', 'Examen parcial'], 'ordenados por fecha');
  // La clase es del viernes 4 de diciembre: "el viernes" es el 11; el examen, el 15.
  const ensayo = cards.filter({ hasText: 'Ensayo de dos páginas' });
  await ensayo.getByText('Por confirmar').waitFor();
  await ensayo.getByText('Viernes, 11 de diciembre', { exact: true }).waitFor();
  await ensayo.getByText('Calculada: «el viernes» es el siguiente después de la clase', { exact: true }).waitFor();
  await cards.filter({ hasText: 'Examen parcial' }).getByText('Martes, 15 de diciembre', { exact: true }).waitFor();
  await p.getByText('Preguntas de repaso').waitFor();
  await p.getByRole('link', { name: 'Estudiar esta clase' }).waitFor();
  await p.getByText(/Hechos con GPT-OSS 120B/).waitFor();

  const items = (await idbAll(p, 'items')).sort((a, b) => a.due.localeCompare(b.due));
  assert.deepEqual(items.map((i) => [i.kind, i.due, i.status, i.dueSource, i.quoteVerified, i.atS]), [
    ['entrega', '2026-12-11', 'suggested', 'auto', true, 30],
    ['examen', '2026-12-15', 'suggested', 'auto', true, 42],
  ]);
  const rec = (await idbAll(p, 'notes'))[0];
  assert.equal(rec.status, 'done');
  assert.deepEqual(rec.parts, [], 'las partes temporales se limpian al terminar');

  // En la lista de clases
  await p.goto(base + '#/');
  await p.locator('.tr-mini', { hasText: 'Apuntes listos' }).waitFor();
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('clase larga: varias partes a ritmo del límite por minuto, y luego se unen', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({
    autoNotes: false,
    // cada respuesta "gasta" 5 000 tokens: no caben dos en el mismo minuto (escala de prueba: 1,2 s)
    chat: (call) => ({ out: answer(call), tokens: 5000 }),
  });
  const id = await seedClass(p, {
    title: 'Clase de 90 minutos',
    lines: longLines(80, {
      5: 'Para el viernes entreguen un ensayo de dos páginas sobre Madero.',
      70: 'Les repito: para el viernes entreguen un ensayo de dos páginas sobre Madero.',
    }),
  });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await p.getByText(/Haciendo apuntes… parte \d+ de \d+/).waitFor();
  await waitDone(p, 60_000);

  const parts = calls.filter((c) => c.kind === 'apuntes_parte');
  const joins = calls.filter((c) => c.kind === 'apuntes_finales');
  assert.ok(parts.length >= 3, `${parts.length} partes`);
  assert.deepEqual(parts.map((c) => c.part[0]), parts.map((_, i) => i + 1), 'en orden y sin repetir');
  assert.ok(parts.every((c) => c.prompt.length < 12_000), 'cada parte cabe en el límite');
  assert.ok(joins.length >= 1);
  assert.equal(joins[0].body.response_format.json_schema.name, 'apuntes_finales');
  for (let i = 1; i < calls.length; i++) {
    const gap = calls[i].at - calls[i - 1].at;
    assert.ok(gap >= 1000, `la llamada ${i + 1} esperó solo ${gap} ms (debe respetar el minuto)`);
  }
  // Todo el texto llegó a alguna parte
  const allPrompts = parts.map((c) => c.prompt).join('\n');
  for (const n of [1, 40, 80]) assert.ok(allPrompts.includes(`Párrafo ${n}:`), `falta el párrafo ${n}`);

  await p.getByText(`Resumen final que une ${parts.length} partes.`).waitFor().catch(async () => {
    await p.getByText(/Resumen final que une/).waitFor();
  });
  const items = await itemsOf(p, id);
  assert.equal(items.length, 1, 'la misma entrega dicha dos veces es un solo pendiente');
  const rec = await notesRec(p, id);
  assert.ok(rec.result.preguntas.some((q) => q.pregunta.includes('parte 1?')), 'preguntas de la primera parte');
  assert.ok(rec.result.preguntas.some((q) => q.pregunta.includes(`parte ${parts.length}?`)), 'y de la última');
  assert.ok(rec.result.preguntas.length <= 15 && rec.result.quiz.length <= 12);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('si cierras la app a la mitad, sigue donde iba sin repetir partes', { skip: SKIP }, async () => {
  let hang = true;
  const { ctx, p, calls, base } = await setup({
    autoNotes: false,
    chat: (call) => (hang && call.part[0] === 3 ? 'hang' : undefined),
  });
  const id = await seedClass(p, { lines: longLines(60) });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await p.waitForFunction(() => true);
  // Esperar a que Groq reciba la parte 3 (que se queda colgada)
  for (let i = 0; i < 200 && !calls.some((c) => c.part[0] === 3); i++) await p.waitForTimeout(50);
  assert.ok(calls.some((c) => c.part[0] === 3));
  const saved = await notesRec(p, id);
  assert.equal(saved.parts.filter(Boolean).length, 2, 'las partes 1 y 2 ya están guardadas');

  hang = false;
  const before = calls.length;
  await p.reload();
  await ready(p);
  await waitDone(p, 60_000);
  const after = calls.slice(before).filter((c) => c.kind === 'apuntes_parte').map((c) => c.part[0]);
  assert.equal(after[0], 3, `siguió en la parte 3 (pidió ${after.join(', ')})`);
  assert.ok(!after.includes(1) && !after.includes(2), 'no repitió las partes hechas');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('límite de Groq (429): pausa, avisa la hora y sigue solo', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({
    autoNotes: false,
    chat: (call, all) => (all.length === 1
      ? { status: 429, body: { error: { message: 'Rate limit reached for model openai/gpt-oss-120b on tokens per minute (TPM): Limit 8000, Used 7900, Requested 3000. Please try again in 1m30s.' } } }
      : undefined),
  });
  const id = await seedClass(p, { lines: CLASE.map((s) => [s.start, s.end, s.text.trim()]) });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await p.getByText('En pausa por el límite de Groq').waitFor();
  await p.getByText(/Los apuntes siguen solos a las/).waitFor();
  assert.equal((await notesRec(p, id)).status, 'queued', 'nada se perdió: sigue en la cola');
  // 90 s × 0,02 = 1,8 s en modo prueba
  await waitDone(p, 20_000);
  assert.equal(calls.length, 2);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('clave mala (401): se detiene, manda a Ajustes y sigue al arreglarla', { skip: SKIP }, async () => {
  let bad = true;
  const { ctx, p, calls, base } = await setup({
    key: 'gsk_mala',
    autoNotes: false,
    chat: () => (bad ? { status: 401, body: { error: { message: 'Invalid API Key' } } } : undefined),
  });
  const id = await seedClass(p, { lines: CLASE.map((s) => [s.start, s.end, s.text.trim()]) });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await p.getByText('La clave de Groq no funciona').waitFor();
  await p.locator('#notes-status').getByRole('link', { name: 'Ir a Ajustes' }).waitFor();
  await p.waitForTimeout(500);
  assert.equal(calls.length, 1, 'no insiste con una clave mala');
  assert.equal((await notesRec(p, id)).status, 'queued');

  bad = false;
  await p.goto(base + '#/ajustes');
  await p.locator('#groq-key').fill('gsk_buena');
  await p.getByRole('button', { name: 'Guardar y probar' }).click();
  await p.getByText(/Clave válida/).waitFor();
  await p.goto(base + `#/clase/${id}`);
  await waitDone(p);
  assert.equal(calls.at(-1).auth, 'Bearer gsk_buena');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('sin internet: espera y sigue sola cuando vuelve la conexión', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({ autoNotes: false });
  const id = await seedClass(p, { lines: CLASE.map((s) => [s.start, s.end, s.text.trim()]) });
  await p.goto(base + `#/clase/${id}`);
  await ctx.setOffline(true);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await p.getByText('Esperando internet').waitFor();
  assert.equal(calls.length, 0);
  await ctx.setOffline(false);
  await waitDone(p);
  assert.equal(calls.length, 1);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('errores del servidor: 3 intentos, luego "Reintentar" sin perder nada', { skip: SKIP }, async () => {
  let fail = true;
  const { ctx, p, calls, base } = await setup({
    autoNotes: false,
    chat: () => (fail ? { status: 503, body: { error: { message: 'Service Unavailable' } } } : undefined),
  });
  const id = await seedClass(p, { lines: CLASE.map((s) => [s.start, s.end, s.text.trim()]) });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await p.getByText('No se pudieron hacer los apuntes').waitFor({ timeout: 20_000 });
  assert.equal(calls.length, 3);
  await p.getByText(/Groq tiene un problema temporal \(503\)/).waitFor();
  const [tr] = await idbAll(p, 'transcripts');
  assert.ok(tr.text.includes('Madero'), 'la transcripción sigue intacta');

  fail = false;
  await p.getByRole('button', { name: 'Reintentar' }).click();
  await waitDone(p);
  assert.equal(calls.length, 4);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('respuestas raras: JSON roto, respuesta cortada y modo estricto rechazado', { skip: SKIP }, async () => {
  // 1) JSON inválido una vez → reintenta
  // 2) finish_reason "length" → parte más chica
  // 3) 400 por el esquema → usa json_object
  const { ctx, p, calls, base } = await setup({
    autoNotes: false,
    chat: (call, all) => {
      if (all.length === 1) return { out: '{"resumen": "a medias', tokens: 100 };
      if (all.length === 2) return { out: '{"resumen": "x"', finish: 'length', tokens: 3000 };
      if (call.body.response_format.type === 'json_schema' && all.length === 3) {
        return { status: 400, body: { error: { message: 'response_format json_schema is not supported for this model' } } };
      }
      return undefined;
    },
  });
  const id = await seedClass(p, { lines: longLines(15) });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await waitDone(p, 60_000);
  assert.equal(calls[3].body.response_format.type, 'json_object', 'cambió a json_object');
  assert.match(calls[3].prompt, /Responde SOLO con un objeto JSON/);
  assert.ok(calls[3].prompt.length < calls[0].prompt.length, 'tras cortarse, usa partes más chicas');
  const rec = await notesRec(p, id);
  assert.ok(rec.chunks >= 2);
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('nunca inventar: fechas y citas que no dijo el profe quedan marcadas', { skip: SKIP }, async () => {
  const { ctx, p, base } = await setup({
    autoNotes: false,
    chat: () => ({
      out: {
        resumen: 'Clase de prueba.', temas: [], recalco: [], preguntas: [], quiz: [],
        pendientes: [
          // la IA "calculó" una fecha que el profe no dijo
          { tipo: 'examen', que: 'Examen parcial', cuando: 'el 20 de diciembre', cita: 'El examen parcial es el 15 de diciembre.', minuto: '00:40' },
          // cita que no está en la transcripción
          { tipo: 'tarea', que: 'Leer el capítulo 4', cuando: '', cita: 'lean el capítulo cuatro para mañana', minuto: '00:20' },
          // frase vaga (sí la dijo)
          { tipo: 'entrega', que: 'Mapa conceptual', cuando: 'la próxima clase', cita: 'Para la próxima clase traigan un mapa conceptual.', minuto: '01:00' },
        ],
      },
    }),
  });
  const id = await seedClass(p, { lines: [...CLASE.map((s) => [s.start, s.end, s.text.trim()]), [60, 66, 'Para la próxima clase traigan un mapa conceptual.']] });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await waitDone(p);

  const items = await itemsOf(p, id);
  const examen = items.find((i) => i.kind === 'examen');
  assert.equal(examen.due, null, 'no se usa la fecha inventada');
  assert.match(examen.dueRule, /no están en lo que dijo el profe/);
  const tarea = items.find((i) => i.kind === 'tarea');
  assert.equal(tarea.quoteVerified, false);
  const mapa = items.find((i) => i.kind === 'entrega');
  assert.equal(mapa.due, null);
  assert.equal(mapa.dueKind, 'vaga');

  const card = (t) => p.locator('#notes-items .item', { hasText: t });
  await card('Examen parcial').getByText('Sin fecha exacta («el 20 de diciembre»)').waitFor();
  await card('Leer el capítulo 4').getByText(/No encontré esta frase exacta/).waitFor();
  await card('Mapa conceptual').getByText('Pista: Tu próxima clase de esta materia').waitFor();
  await card('Mapa conceptual').getByRole('button', { name: 'Guardar sin fecha' }).waitFor();
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('rehacer apuntes respeta lo que ya confirmaste, hiciste o descartaste', { skip: SKIP }, async () => {
  let round = 1;
  const { ctx, p, base } = await setup({
    autoNotes: false,
    chat: (call) => {
      const out = answer(call);
      if (round === 2) {
        out.resumen = 'Resumen de la segunda vuelta.';
        out.pendientes.push({ tipo: 'aviso', que: 'Traer el libro', cuando: '', cita: 'Hoy vemos la Revolución Mexicana y el final del Porfiriato.', minuto: '00:00' });
      }
      return { out };
    },
  });
  const id = await seedClass(p, { lines: CLASE.map((s) => [s.start, s.end, s.text.trim()]) });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await waitDone(p);

  const card = (t) => p.locator('#notes-items .item', { hasText: t });
  await card('Ensayo de dos páginas').getByRole('button', { name: 'Confirmar' }).click();
  await card('Ensayo de dos páginas').getByRole('checkbox', { name: 'Hecho' }).waitFor();
  await card('Examen parcial').getByRole('button', { name: 'Descartar' }).click();
  await card('Examen parcial').getByRole('button', { name: 'Recuperar' }).waitFor();
  const before = await itemsOf(p, id);

  round = 2;
  await p.getByRole('button', { name: 'Rehacer apuntes' }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'Rehacer' }).click();
  await p.getByText('Resumen de la segunda vuelta.').waitFor({ timeout: 20_000 });

  const after = await itemsOf(p, id);
  const ensayo = after.filter((i) => i.title.startsWith('Ensayo'));
  assert.equal(ensayo.length, 1, 'el ensayo confirmado no se duplica');
  assert.equal(ensayo[0].id, before.find((i) => i.title.startsWith('Ensayo')).id);
  assert.equal(ensayo[0].status, 'confirmed');
  const examen = after.filter((i) => i.title === 'Examen parcial');
  assert.equal(examen.length, 1);
  assert.equal(examen[0].status, 'dismissed', 'lo descartado sigue descartado');
  assert.ok(after.some((i) => i.title === 'Traer el libro' && i.status === 'suggested'), 'lo nuevo llega como propuesta');
  await p.locator('#notes-items details summary', { hasText: '1 descartado' }).waitFor();
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('borrar la clase mientras se hacen los apuntes no deja restos', { skip: SKIP }, async () => {
  const { ctx, p, calls, base } = await setup({ autoNotes: false, chat: () => 'hang' });
  const id = await seedClass(p, { lines: CLASE.map((s) => [s.start, s.end, s.text.trim()]) });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  for (let i = 0; i < 100 && !calls.length; i++) await p.waitForTimeout(50);
  await p.getByRole('button', { name: 'Borrar clase' }).click();
  await p.getByRole('dialog').getByRole('button', { name: 'Borrar' }).click();
  await p.waitForURL((u) => !u.hash.includes('/clase/'));
  for (const st of ['notes', 'items', 'transcripts', 'segments', 'classes']) {
    assert.deepEqual((await idbAll(p, st)).filter((r) => r.classId === id || r.id === id), [], `quedó algo en ${st}`);
  }
  await ctx.close();
});

test('360 px: los apuntes caben y se ven bien (capturas)', { skip: SKIP }, async () => {
  const { ctx, p, base } = await setup({ autoNotes: false, viewport: { width: 360, height: 780 } });
  const id = await seedClass(p, {
    title: 'La Revolución Mexicana: causas, Plan de San Luis y Madero',
    lines: CLASE.map((s) => [s.start, s.end, s.text.trim()]),
    startedAt: Date.UTC(2026, 11, 4, 15, 15),
  });
  await p.goto(base + `#/clase/${id}`);
  await p.getByRole('button', { name: 'Hacer apuntes' }).click();
  await waitDone(p);
  await noHorizontalScroll(p, 'La clase con apuntes');
  for (const sel of ['#notes-items .item .btn', '.para-time']) {
    const boxes = await p.locator(sel).evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    assert.ok(boxes.every((hgt) => hgt >= 40), `${sel}: botones de ${Math.min(...boxes)} px (mínimo 40 para el dedo)`);
  }
  if (SHOTS) {
    await p.locator('#apuntes').screenshot({ path: `${SHOTS}/fase4-apuntes-360.png` });
    await p.locator('#notes-items').screenshot({ path: `${SHOTS}/fase4-pendientes-360.png` });
  }
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});
