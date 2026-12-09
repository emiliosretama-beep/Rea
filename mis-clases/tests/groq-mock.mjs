// Groq simulado (Whisper y chat) y clases de ejemplo, para las pruebas de las fases 4 a 8.
import assert from 'node:assert/strict';
import { newContext, ready, idbAll } from './helpers.mjs';

const ACAO = { 'access-control-allow-origin': '*' };

// ---------- Groq simulado ----------

export const seg = (start, end, text) => ({ start, end, text, no_speech_prob: 0.01, avg_logprob: -0.2, compression_ratio: 1.3 });

// Lo que "dice el profe" en la clase importada (Whisper simulado).
export const CLASE = [
  seg(0, 6, ' Hoy vemos la Revolución Mexicana y el final del Porfiriato.'),
  seg(10, 17, ' Esto es muy importante, viene en el examen: el Plan de San Luis.'),
  seg(30, 38, ' Para el viernes entreguen un ensayo de dos páginas sobre Madero.'),
  seg(42, 48, ' El examen parcial es el 15 de diciembre.'),
];

/** Saca las líneas "[mm:ss] texto" del prompt. */
function promptLines(prompt) {
  const body = /<<<\n([\s\S]*?)\n>>>/.exec(prompt);
  return (body ? body[1].split('\n') : []).map((l) => {
    const m = /^\[([\d:]+)\] (⭐ )?(.*)$/.exec(l);
    return m ? { minuto: m[1], star: !!m[2], text: m[3] } : null;
  }).filter(Boolean);
}

/** Respuesta "buena" de la IA: solo usa lo que está en la parte. */
export function answer(call) {
  if (call.kind === 'apuntes_finales') {
    const n = (call.prompt.match(/^Parte \d+$/gm) || []).length;
    return { resumen: `Resumen final que une ${n} partes.`, temas: [{ titulo: 'Tema unido', puntos: ['Punto unido 1', 'Punto unido 2'] }] };
  }
  const lines = promptLines(call.prompt);
  const [i, n] = call.part;
  const out = {
    resumen: `Resumen de la parte ${i} de ${n}.`,
    temas: [{ titulo: `Tema ${i}`, puntos: [lines[0] ? lines[0].text.slice(0, 80) : 'nada'] }],
    recalco: [],
    pendientes: [],
    preguntas: [{ pregunta: `¿Qué se vio en la parte ${i}?`, respuesta: `Lo de la parte ${i}.` }, { pregunta: `¿Otra pregunta de la parte ${i}?`, respuesta: 'Sí.' }],
    quiz: [{ pregunta: `Quiz de la parte ${i}`, opciones: ['Uno', 'Dos', 'Tres', 'Cuatro'], correcta: 1, explicacion: 'Porque es dos.' }],
  };
  for (const l of lines) {
    if (/importante/.test(l.text)) out.recalco.push({ idea: 'El Plan de San Luis viene en el examen', cita: l.text, minuto: l.minuto });
    if (/entreguen/.test(l.text)) out.pendientes.push({ tipo: 'entrega', que: 'Ensayo de dos páginas sobre Madero', cuando: 'el viernes', cita: l.text, minuto: l.minuto });
    if (/examen parcial/.test(l.text)) out.pendientes.push({ tipo: 'examen', que: 'Examen parcial', cuando: 'el 15 de diciembre', cita: l.text, minuto: l.minuto });
  }
  return out;
}

export const completion = (out, { finish = 'stop', tokens } = {}) => ({
  id: 'chatcmpl-prueba', object: 'chat.completion', model: 'openai/gpt-oss-120b',
  choices: [{ index: 0, message: { role: 'assistant', content: typeof out === 'string' ? out : JSON.stringify(out) }, finish_reason: finish }],
  usage: { total_tokens: tokens ?? 1500 },
});

/**
 * Intercepta Groq. chat(call, calls) decide la respuesta de /chat/completions:
 * undefined = buena · 'abort' · 'hang' · { status, body, headers } · { out, finish, tokens }.
 */
export async function mockGroq(ctx, chat = () => undefined) {
  const calls = [];
  await ctx.route('https://api.groq.com/openai/v1/models', (route) => route.fulfill({
    status: 200, contentType: 'application/json', headers: ACAO, body: JSON.stringify({ data: [{ id: 'whisper-large-v3' }] }),
  }));
  await ctx.route('https://api.groq.com/openai/v1/audio/transcriptions', (route) => route.fulfill({
    status: 200, contentType: 'application/json', headers: ACAO,
    body: JSON.stringify({ task: 'transcribe', language: 'spanish', duration: 60, text: CLASE.map((s) => s.text).join(''), segments: CLASE }),
  }));
  await ctx.route('https://api.groq.com/openai/v1/chat/completions', async (route) => {
    const req = route.request();
    const body = JSON.parse(req.postData());
    const prompt = body.messages[0].content;
    const call = {
      body, prompt, at: Date.now(), auth: req.headers().authorization,
      kind: /^Une los apuntes/.test(prompt) ? 'apuntes_finales' : 'apuntes_parte',
      part: (/Esta es la parte (\d+) de (\d+)/.exec(prompt) || [0, 0, 0]).slice(1).map(Number),
    };
    calls.push(call);
    const action = chat(call, calls);
    if (action === 'abort') return route.abort('connectionreset');
    if (action === 'hang') return;
    let status = 200;
    let payload;
    let headers = {};
    if (action && action.status) ({ status, body: payload, headers = {} } = action);
    else payload = completion(action && action.out ? action.out : answer(call), action || {});
    await route.fulfill({ status, contentType: 'application/json', headers: { ...ACAO, ...headers }, body: JSON.stringify(payload) }).catch(() => {});
  });
  return calls;
}

// ---------- Utilidades ----------


export async function setupWith(browser, srv, { chat, key = 'gsk_prueba', autoNotes = true, viewport } = {}) {
  const ctx = await newContext(browser, { timezoneId: 'America/Mexico_City', ...(viewport ? { viewport } : {}) });
  const calls = await mockGroq(ctx, chat);
  const p = await ctx.newPage();
  await p.goto(srv.base + '?prueba');
  await ready(p);
  const base = p.url().split('#')[0];
  await p.evaluate(async ([key, autoNotes]) => {
    const db = await import('./js/db.js');
    if (key) await db.setSetting('groqKey', key);
    await db.setSetting('autoNotes', autoNotes);
  }, [key, autoNotes]);
  return { ctx, p, calls, base };
}

/**
 * Crea una clase ya transcrita (sin pasar por Whisper).
 * lines: [[inicio s, fin s, texto], ...]
 */
export function seedClass(p, { lines, title = 'Clase sembrada', startedAt = Date.UTC(2026, 11, 7, 15, 0), lang = 'es', marks = [], status = 'done' }) {
  return p.evaluate(async ({ lines, title, startedAt, lang, marks, status }) => {
    const db = await import('./js/db.js');
    const subjects = await db.getAll('subjects');
    let subj = subjects.find((s) => s.lang === lang);
    if (!subj) {
      subj = { id: db.uid(), name: lang === 'fr' ? 'Francés' : 'Historia', lang, color: '#2c5d8f', vocab: '', createdAt: Date.now() };
      await db.put('subjects', subj);
    }
    const durationMs = Math.ceil(lines[lines.length - 1][1]) * 1000;
    const cls = { id: db.uid(), subjectId: subj.id, title, startedAt, endedAt: startedAt + durationMs, durationMs, segmentCount: 1, status, source: 'recording', marks };
    const sg = { id: db.uid(), classId: cls.id, index: 0, startedAt, startOffsetMs: 0, status: 'saved', mime: 'audio/mp4', ext: 'm4a', sizeBytes: 4000, durationMs, transcriptStatus: 'done', transcribedAt: Date.now() };
    await db.put('classes', cls);
    await db.put('segments', sg);
    await db.put('audio', { segmentId: sg.id, data: new Uint8Array(4000).buffer });
    await db.put('transcripts', {
      segmentId: sg.id, classId: cls.id, index: 0, text: lines.map((l) => l[2]).join(' '),
      segments: lines.map(([start, end, text]) => ({ start, end, text })), model: 'whisper-large-v3', language: lang, removed: [], createdAt: Date.now(),
    });
    return cls.id;
  }, { lines, title, startedAt, lang, marks, status });
}

/** Clase larga: n párrafos de ~420 caracteres separados por pausas (cada uno es una línea). */
export function longLines(n, extra = {}) {
  const lines = [];
  for (let i = 0; i < n; i++) {
    const t = i * 40;
    const text = extra[i] || `Párrafo ${i + 1}: ${'el profe explica con calma un detalle más del tema de hoy, '.repeat(7)}fin.`;
    lines.push([t, t + 30, text]);
  }
  return lines;
}

export const realErrors = (ctx) => ctx.errors.filter((e) => !/Failed to load resource/.test(e));
export const notesRec = async (p, classId) => (await idbAll(p, 'notes')).find((n) => n.classId === classId);
export const itemsOf = async (p, classId) => (await idbAll(p, 'items')).filter((i) => i.classId === classId);
export const waitDone = (p, timeout = 30_000) => p.locator('#notes-content h3', { hasText: 'Resumen' }).waitFor({ timeout });

export async function noHorizontalScroll(p, label) {
  const w = await p.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= 360, `${label} mide ${w}px de ancho`);
}


/**
 * Guarda pendientes directo en la base. `in` = días desde hoy (en la zona del navegador).
 * Devuelve los ids en el mismo orden.
 */
export function seedItems(p, list) {
  return p.evaluate(async (list) => {
    const db = await import('./js/db.js');
    const { todayISO } = await import('./js/items.js');
    const { fromISO, toISO } = await import('./js/dates.js');
    const plus = (n) => { const d = fromISO(todayISO()); d.setDate(d.getDate() + n); return toISO(d); };
    const ids = [];
    let k = 0;
    for (const x of list) {
      const id = db.uid();
      ids.push(id);
      const due = x.in == null ? null : plus(x.in);
      await db.put('items', {
        id, classId: x.classId || null, subjectId: x.subjectId || null, kind: x.kind || 'tarea', title: x.title,
        quote: x.quote || '', quoteVerified: true, atS: x.atS ?? null, whenText: x.whenText || '',
        due, dueKind: due ? 'exacta' : 'ninguna', dueRule: x.dueRule || '', dueHint: null, dueAlt: null, dueSource: due ? 'auto' : null,
        status: x.status || 'confirmed', createdAt: Date.now() + k++, ...(x.status === 'done' ? { doneAt: Date.now() + k } : {}),
      });
    }
    return ids;
  }, list);
}

/** Crea una materia y devuelve su id. */
export function seedSubject(p, name, color = '#2c5d8f', lang = 'es') {
  return p.evaluate(async ([name, color, lang]) => {
    const db = await import('./js/db.js');
    const s = { id: db.uid(), name, lang, color, vocab: '', createdAt: Date.now() };
    await db.put('subjects', s);
    return s.id;
  }, [name, color, lang]);
}

/** Guarda apuntes terminados para una clase (result: resumen, temas, recalco, preguntas, quiz…). */
export function seedNotes(p, classId, result) {
  return p.evaluate(async ([classId, result]) => {
    const db = await import('./js/db.js');
    await db.put('notes', { classId, status: 'done', result, model: 'openai/gpt-oss-120b', lang: 'es', chunks: 1, createdAt: Date.now() });
  }, [classId, result]);
}
