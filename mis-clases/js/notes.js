// Apuntes con IA (Groq, GPT-OSS): resumen, temas, lo que el profe recalcó,
// pendientes (entregas, exámenes), preguntas de repaso y quiz.
//
// - El plan gratis de Groq permite 8 000 tokens por minuto: una clase de
//   90 min (~25 000 tokens) se divide en partes de ~9 000 caracteres y se
//   manda a ritmo, sin pasarse. Cada parte terminada se guarda: si cierras
//   la app, sigue donde iba.
// - Lo que no se puede perder (pendientes, lo recalcado) se junta con código,
//   no con la IA. Cada cita se busca en la transcripción: si no aparece, se marca.
// - Las fechas NO las calcula la IA: solo copia lo que dijo el profe y
//   dates.js hace la cuenta desde el día de la clase.

import * as db from './db.js';
import { getKey, groqFetch } from './groq.js';
import { transcriber, getClassTranscripts, groupParagraphs, markedParagraphs, summarize } from './transcriber.js';
import { resolveWhen, normalize } from './dates.js';

export const NOTES_MODELS = {
  'openai/gpt-oss-120b': 'GPT-OSS 120B (mejores apuntes)',
  'openai/gpt-oss-20b': 'GPT-OSS 20B (más rápido)',
};
export const DEFAULT_NOTES_MODEL = 'openai/gpt-oss-120b';
export const CHUNK_CHARS = 9000; // ~2 800 tokens por parte
const MIN_CHUNK_CHARS = 2000;
const REDUCE_CHARS = 9000;
const TPM_BUDGET = 7000; // de los 8 000 por minuto del plan gratis, con margen
const MAX_COMPLETION = 3000;
const MAX_ATTEMPTS = 3;
const LOCK = 'mis-clases-apuntes';

const SCALE = new URLSearchParams(location.search).has('prueba') ? 0.02 : 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const notesQueue = new EventTarget();
notesQueue.state = { running: false, blocked: null, message: '', classId: null, step: null, retryAt: null };
function setState(patch) {
  Object.assign(notesQueue.state, patch);
  notesQueue.dispatchEvent(new CustomEvent('change', { detail: { ...notesQueue.state } }));
}
const emitClass = (classId) => notesQueue.dispatchEvent(new CustomEvent('class', { detail: { classId } }));

// ---------- El texto de la clase ----------

const mmss = (s) => {
  const t = Math.max(0, Math.floor(s));
  const p = (n) => String(n).padStart(2, '0');
  return t >= 3600 ? `${Math.floor(t / 3600)}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}` : `${p(Math.floor(t / 60))}:${p(t % 60)}`;
};

/** Líneas "[mm:ss] texto" de la clase (⭐ en las marcas) y una llave que cambia si cambia el texto. */
export async function buildSource(cls) {
  const rows = await getClassTranscripts(cls.id);
  const paragraphs = groupParagraphs(rows.flatMap((r) => r.segments || []));
  const starred = markedParagraphs(paragraphs, cls.marks);
  const lines = paragraphs.map((p, i) => ({ s: p.start, text: `[${mmss(p.start)}] ${starred.has(i) ? '⭐ ' : ''}${p.text}` }));
  return { lines, key: rows.map((r) => `${r.segmentId}:${r.createdAt}`).join('|') };
}

/** Parte las líneas en trozos de hasta maxChars sin cortar un párrafo. */
export function splitChunks(lines, maxChars) {
  const chunks = [];
  let cur = [];
  let size = 0;
  for (const l of lines) {
    if (cur.length && size + l.text.length + 1 > maxChars) { chunks.push(cur); cur = []; size = 0; }
    cur.push(l);
    size += l.text.length + 1;
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

// ---------- Esquemas (modo estricto de Groq) ----------
const S = { type: 'string' };
const obj = (properties) => ({ type: 'object', additionalProperties: false, required: Object.keys(properties), properties });
const TEMAS = { type: 'array', items: obj({ titulo: S, puntos: { type: 'array', items: S } }) };
export const MAP_SCHEMA = obj({
  resumen: S,
  temas: TEMAS,
  recalco: { type: 'array', items: obj({ idea: S, cita: S, minuto: S }) },
  pendientes: { type: 'array', items: obj({ tipo: { type: 'string', enum: ['entrega', 'examen', 'tarea', 'aviso'] }, que: S, cuando: S, cita: S, minuto: S }) },
  preguntas: { type: 'array', items: obj({ pregunta: S, respuesta: S }) },
  quiz: { type: 'array', items: obj({ pregunta: S, opciones: { type: 'array', items: S }, correcta: { type: 'integer' }, explicacion: S }) },
});
export const REDUCE_SCHEMA = obj({ resumen: S, temas: TEMAS });

// ---------- Prompts ----------
const LANG_NAME = { es: 'español', fr: 'francés' };
const longDate = (ms) => new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));

function header(ctx) {
  return `Materia: ${ctx.subject ? ctx.subject.name : 'sin materia'}. Clase: "${ctx.cls.title}", del ${longDate(ctx.cls.startedAt)}.\n`
    + `Escribe los apuntes en ${LANG_NAME[ctx.outLang]}.`
    + (ctx.outLang !== ctx.classLang ? ` Las citas y "cuando" van en el idioma original de la clase, sin traducir.` : '');
}

export function mapPrompt(ctx, chunkText, i, n) {
  return `Haz los apuntes de una parte de una clase a partir de su transcripción automática.
${header(ctx)}
Esta es la parte ${i + 1} de ${n}.

Reglas:
1. Usa SOLO lo que dice la transcripción. No agregues datos, nombres, fechas ni tareas que no estén ahí.
2. La transcripción es automática y puede tener errores: corrige palabras obvias; si algo no se entiende, omítelo.
3. Cada línea empieza con [mm:ss], el minuto de la clase. Las líneas con ⭐ son momentos que el alumno marcó como importantes: dales prioridad.
4. "resumen": 2 a 4 frases con lo esencial de esta parte.
5. "temas": los temas vistos, cada uno con 2 a 6 puntos cortos y claros (definiciones, fechas, fórmulas, ejemplos).
6. "recalco": lo que el profe enfatizó ("esto es importante", "esto viene en el examen", lo que repitió). "cita": sus palabras exactas copiadas de la transcripción (máximo 25 palabras). "minuto": el [mm:ss] de esa línea.
7. "pendientes": solo entregas, exámenes, tareas o avisos que el profe pidió o anunció. "que": qué hay que hacer, en pocas palabras. "cuando": copia EXACTAMENTE las palabras que dijo sobre cuándo ("el viernes", "la próxima clase", "el 15 de diciembre"); si no lo dijo, deja "". NUNCA calcules ni inventes una fecha. "cita": la frase exacta del profe (máximo 25 palabras). "minuto": el [mm:ss].
8. "preguntas": 3 a 6 preguntas de repaso con respuesta corta, sobre lo explicado.
9. "quiz": 2 a 4 preguntas de opción múltiple con exactamente 4 opciones; "correcta" es la posición (0 a 3) de la opción correcta; "explicacion": una frase.
10. Si no hay algo, deja la lista vacía.

Transcripción (parte ${i + 1} de ${n}):
<<<
${chunkText}
>>>`;
}

export function reducePrompt(ctx, entries) {
  const body = entries.map((e, i) => `Parte ${i + 1}\nResumen: ${e.resumen}\nTemas:\n${e.temas.map((t) => `- ${t.titulo}: ${t.puntos.join('; ')}`).join('\n')}`).join('\n\n');
  return `Une los apuntes por partes de una clase en unos apuntes finales.
${header(ctx)}

Reglas:
1. Usa SOLO lo que está abajo; no agregues nada.
2. "resumen": 4 a 6 frases sobre toda la clase.
3. "temas": junta los temas repetidos, conserva el orden en que se vieron y deja en cada uno los puntos más importantes (máximo 8).

Apuntes por partes:
<<<
${body}
>>>`;
}

// ---------- Llamada a Groq, a ritmo ----------
const used = []; // { at, tokens } del último minuto
export const estimateTokens = (chars) => Math.ceil(chars / 3.2);
let strictBroken = false; // si Groq rechaza el modo estricto, se usa json_object

async function waitForBudget(tokens) {
  const win = 60_000 * SCALE;
  for (;;) {
    const now = Date.now();
    while (used.length && now - used[0].at > win) used.shift();
    const sum = used.reduce((n, u) => n + u.tokens, 0);
    if (!used.length || sum + tokens <= TPM_BUDGET) { setState({ message: '' }); return; }
    const waitMs = used[0].at + win - now + 20;
    setState({ message: `Esperando el límite por minuto de Groq (${Math.ceil(waitMs / 1000 / SCALE)} s)…` });
    await sleep(waitMs);
  }
}

/** Pide JSON al modelo de apuntes, respetando el límite por minuto (lo comparten apuntes y preguntas). */
export async function chatJSON({ prompt, schema, name, maxCompletion = MAX_COMPLETION, temperature = 0.5 }) {
  const model = await db.getSetting('notesModel', DEFAULT_NOTES_MODEL);
  const est = estimateTokens(prompt.length) + maxCompletion;
  await waitForBudget(est);
  const body = {
    model,
    messages: [{ role: 'user', content: strictBroken ? `${prompt}\n\nResponde SOLO con un objeto JSON con esta forma (JSON Schema): ${JSON.stringify(schema)}` : prompt }],
    temperature,
    max_completion_tokens: maxCompletion,
    reasoning_effort: 'low',
    include_reasoning: false,
    response_format: strictBroken ? { type: 'json_object' } : { type: 'json_schema', json_schema: { name, strict: true, schema } },
  };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 120_000);
  let data;
  try {
    const res = await groqFetch('/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal,
    });
    data = await res.json();
  } catch (err) {
    used.push({ at: Date.now(), tokens: err.kind === 'rate' ? TPM_BUDGET : est });
    if (err.kind === 'bad-request' && !strictBroken && /schema|response_format|json/i.test(err.message)) {
      strictBroken = true;
      return chatJSON({ prompt, schema, name, maxCompletion, temperature });
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
  used.push({ at: Date.now(), tokens: (data && data.usage && data.usage.total_tokens) || est });
  const choice = (data && data.choices && data.choices[0]) || {};
  if (choice.finish_reason === 'length') {
    throw Object.assign(new Error('La respuesta de Groq se cortó por larga.'), { kind: 'too-large' });
  }
  let out = null;
  try { out = JSON.parse(choice.message && choice.message.content); } catch { /* abajo */ }
  if (!out || typeof out !== 'object' || Array.isArray(out)) {
    throw Object.assign(new Error('Groq devolvió los apuntes en un formato inválido.'), { kind: 'server' });
  }
  return out;
}

// ---------- Limpieza y verificación ----------
const str = (v, max = 400) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, max) : '');
const arr = (v) => (Array.isArray(v) ? v : []);
const objs = (v) => arr(v).filter((x) => x && typeof x === 'object');
const words = (t) => normalize(t).split(' ').filter((w) => w.length > 2);

/** ¿Está la cita en la transcripción? Devuelve el segundo de la línea donde empieza, o null. */
export function locateQuote(quote, lines) {
  const q = words(quote);
  if (q.length < 2) return null;
  const joined = normalize(quote);
  const norm = lines.map((l) => normalize(l.text));
  // 1) tal cual en una línea; 2) partida entre dos párrafos seguidos
  for (let i = 0; i < norm.length; i++) if (norm[i].includes(joined)) return lines[i].s;
  for (let i = 0; i + 1 < norm.length; i++) if ((norm[i] + ' ' + norm[i + 1]).includes(joined)) return lines[i].s;
  // 3) casi igual (la IA corrigió alguna palabra): la línea que más palabras comparte
  const score = (text) => { const set = new Set(text.split(' ')); return q.filter((w) => set.has(w)).length / q.length; };
  let best = { score: 0, s: null };
  for (let i = 0; i < norm.length; i++) {
    const sc = score(norm[i]);
    if (sc > best.score) best = { score: sc, s: lines[i].s };
  }
  if (best.score < 0.75) {
    for (let i = 0; i + 1 < norm.length; i++) {
      const sc = score(norm[i] + ' ' + norm[i + 1]);
      if (sc > best.score) best = { score: sc, s: lines[i].s };
    }
  }
  return best.score >= 0.75 ? best.s : null;
}

/** Parte de las palabras de a que también están en b (0 a 1). */
function overlap(a, b) {
  const A = words(a);
  const B = new Set(words(b));
  if (!A.length || !B.size) return 0;
  return A.filter((w) => B.has(w)).length / Math.max(A.length, B.size);
}

/**
 * ¿Son el mismo pendiente? Mismo tipo y casi el mismo "qué" (o la misma cita y un
 * "qué" parecido). Ante la duda NO se juntan: un repetido se descarta con un
 * toque; un pendiente perdido no lo ves nunca.
 */
export function samePendiente(a, b) {
  if (a.tipo !== b.tipo) return false;
  const q = overlap(a.que, b.que);
  return q >= 0.8 || (q >= 0.5 && overlap(a.cita, b.cita) >= 0.8);
}

const parseMinute = (m) => {
  const x = /^(?:(\d+):)?(\d{1,3}):(\d{2})$/.exec(str(m));
  return x ? Number(x[1] || 0) * 3600 + Number(x[2]) * 60 + Number(x[3]) : null;
};

/** Limpia la respuesta de una parte: tipos, largos, citas comprobadas. */
export function cleanPart(raw, lines) {
  const chunkNorm = normalize(lines.map((l) => l.text).join(' '));
  const first = lines.length ? lines[0].s : 0;
  const last = lines.length ? lines[lines.length - 1].s + 120 : 0;
  const when = (cita, minuto) => {
    const found = locateQuote(cita, lines);
    if (found != null) return { atS: found, verified: true };
    const m = parseMinute(minuto);
    return { atS: m != null && m >= first - 5 && m <= last ? m : null, verified: false };
  };
  return {
    resumen: str(raw.resumen, 1200),
    temas: objs(raw.temas).map((t) => ({ titulo: str(t.titulo, 160), puntos: arr(t.puntos).map((p) => str(p, 400)).filter(Boolean).slice(0, 10) }))
      .filter((t) => t.titulo || t.puntos.length),
    recalco: objs(raw.recalco).map((r) => ({ idea: str(r.idea), cita: str(r.cita, 300), ...when(r.cita, r.minuto) })).filter((r) => r.idea || r.cita),
    pendientes: objs(raw.pendientes).map((p) => {
      const cuando = str(p.cuando, 120);
      return {
        tipo: ['entrega', 'examen', 'tarea', 'aviso'].includes(p.tipo) ? p.tipo : 'aviso',
        que: str(p.que, 200),
        cuando,
        // "cuando" debe estar en lo que dijo el profe; si no, la IA lo inventó
        cuandoVerificado: !cuando || chunkNorm.includes(normalize(cuando)),
        cita: str(p.cita, 300),
        ...when(p.cita, p.minuto),
      };
    }).filter((p) => p.que),
    preguntas: objs(raw.preguntas).map((q) => ({ pregunta: str(q.pregunta, 300), respuesta: str(q.respuesta, 600) })).filter((q) => q.pregunta && q.respuesta),
    quiz: objs(raw.quiz).map((q) => ({
      pregunta: str(q.pregunta, 300), opciones: arr(q.opciones).map((o) => str(o, 200)), correcta: q.correcta, explicacion: str(q.explicacion, 400),
    })).filter((q) => q.pregunta && q.opciones.length === 4 && q.opciones.every(Boolean)
      && new Set(q.opciones.map(normalize)).size === 4 && Number.isInteger(q.correcta) && q.correcta >= 0 && q.correcta <= 3),
  };
}

/** Quita repetidos conservando el primero. */
function dedupe(list, same) {
  const out = [];
  for (const x of list) if (!out.some((y) => same(x, y))) out.push(x);
  return out;
}
const sameRecalco = (a, b) => overlap(a.idea, b.idea) >= 0.8 || (overlap(a.idea, b.idea) >= 0.5 && overlap(a.cita, b.cita) >= 0.8);

/** Toma hasta `max` elementos repartidos entre las partes (no solo de la primera). */
function spread(lists, max) {
  const out = [];
  for (let i = 0; out.length < max && lists.some((l) => l.length > i); i++) {
    for (const l of lists) if (l[i] && out.length < max) out.push(l[i]);
  }
  return out;
}

// ---------- Cola ----------

/** Pide apuntes para una clase. force: rehacerlos aunque ya existan. */
export async function enqueueNotes(classId, { force = false } = {}) {
  const base = { classId, status: 'queued', queuedAt: Date.now(), attempts: 0, error: null };
  await db.withTx('notes', 'readwrite', (tx) => {
    const os = tx.objectStore('notes');
    const r = os.get(classId);
    r.onsuccess = () => {
      const cur = r.result;
      if (cur && cur.status === 'done' && !force) return;
      os.put(cur ? { ...cur, ...base, ...(force ? { parts: [], sourceKey: null, chunkChars: null } : {}) } : base);
    };
  });
  emitClass(classId);
  kick();
}

/** Si la clase terminó y todo su texto está listo, pide los apuntes (si está activado). */
export async function maybeAutoNotes(classId) {
  if (!(await db.getSetting('autoNotes', true))) return false;
  const [cls, segs, rec] = await Promise.all([db.get('classes', classId), db.getSegmentsOfClass(classId), db.get('notes', classId)]);
  if (!cls || cls.status !== 'done' || rec) return false;
  const sum = summarize(segs.filter((s) => s.status !== 'open'));
  if (!sum.total || sum.done !== sum.total) return false;
  await enqueueNotes(classId);
  return true;
}

let loop = null;
let again = false;
let retryTimer = null;

export function kick({ force = false } = {}) {
  const st = notesQueue.state;
  if (!force && st.blocked === 'rate' && st.retryAt && Date.now() < st.retryAt - 50) return Promise.resolve();
  if (loop) { again = true; return loop; }
  clearTimeout(retryTimer);
  loop = (navigator.locks ? navigator.locks.request(LOCK, runLoop) : runLoop())
    .catch((err) => console.error('Cola de apuntes', err))
    .finally(() => {
      loop = null;
      if (again) { again = false; kick(); }
    });
  return loop;
}

async function runLoop() {
  setState({ running: true, blocked: null, message: '', retryAt: null });
  try {
    for (const r of await db.getAll('notes', 'status', 'working')) {
      await db.update('notes', r.classId, (x) => (x.status === 'working' ? { ...x, status: 'queued' } : null));
    }
    for (;;) {
      const queued = (await db.getAll('notes', 'status', 'queued')).sort((a, b) => (a.queuedAt || 0) - (b.queuedAt || 0));
      const rec = queued[0];
      if (!rec) break;
      if (!navigator.onLine) return setState({ blocked: 'offline', message: 'Sin internet: los apuntes se harán solos cuando vuelva la conexión.' });
      if (!(await getKey())) return setState({ blocked: 'key', message: 'Falta tu clave de Groq. Escríbela en Ajustes y los apuntes se harán solos.' });
      if (await processWithRetries(rec)) return;
    }
    setState({ blocked: null, message: '' });
  } finally {
    setState({ running: false, classId: null, step: null });
  }
}

async function backToQueue(classId) {
  await db.update('notes', classId, (x) => ({ ...x, status: 'queued' }));
  emitClass(classId);
}

/** Devuelve true si hay que detener la cola. */
async function processWithRetries(rec) {
  const { classId } = rec;
  let attempts = rec.attempts || 0;
  for (;;) {
    const cur = await db.update('notes', classId, (x) => ({ ...x, status: 'working' }));
    if (!cur) return false;
    setState({ classId, message: '' });
    emitClass(classId);
    try {
      await processClass(classId);
      return false;
    } catch (err) {
      const kind = err.kind || 'unknown';
      if (kind === 'auth') { await backToQueue(classId); setState({ blocked: 'auth', message: err.message }); return true; }
      if (kind === 'rate') {
        const waitS = Math.max(2, Math.min(err.retryAfterS || 30, 3600));
        await backToQueue(classId);
        const retryAt = Date.now() + waitS * 1000 * SCALE;
        setState({ blocked: 'rate', retryAt, message: `Límite de Groq alcanzado. Los apuntes siguen solos a las ${new Date(retryAt).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}.` });
        retryTimer = setTimeout(kick, waitS * 1000 * SCALE);
        return true;
      }
      if (kind === 'network' && !navigator.onLine) {
        await backToQueue(classId);
        setState({ blocked: 'offline', message: 'Sin internet: los apuntes se harán solos cuando vuelva la conexión.' });
        return true;
      }
      if (kind === 'too-large') {
        // Pedazos más chicos y se vuelve a intentar (sin contar como fallo)
        const size = (cur.chunkChars || CHUNK_CHARS);
        if (size > MIN_CHUNK_CHARS) {
          await db.update('notes', classId, (x) => ({ ...x, chunkChars: Math.floor(size / 2), parts: [] }));
          continue;
        }
      }
      attempts++;
      const permanent = kind === 'empty' || kind === 'too-large';
      if (permanent || attempts >= MAX_ATTEMPTS) {
        await db.update('notes', classId, (x) => ({ ...x, status: 'error', attempts, error: { message: err.message || String(err), kind, at: Date.now() } }));
        emitClass(classId);
        return false;
      }
      await db.update('notes', classId, (x) => ({ ...x, attempts }));
      const waitMs = [0, 5000, 20000][attempts] || 20000;
      setState({ message: `Falló un intento (${err.message}). Reintentando en ${Math.round(waitMs / 1000)} s…` });
      await sleep(waitMs * SCALE);
    }
  }
}

async function processClass(classId) {
  const cls = await db.get('classes', classId);
  if (!cls) return;
  const subject = await db.get('subjects', cls.subjectId);
  const src = await buildSource(cls);
  if (!src.lines.length) throw Object.assign(new Error('Esta clase todavía no tiene texto: transcríbela primero.'), { kind: 'empty' });

  let rec = await db.get('notes', classId);
  if (!rec) return;
  if (rec.sourceKey !== src.key) rec = await db.update('notes', classId, (x) => ({ ...x, sourceKey: src.key, parts: [] }));
  const classLang = subject && subject.lang === 'fr' ? 'fr' : 'es';
  const ctx = { cls, subject, classLang, outLang: (await db.getSetting('notesLang', 'clase')) === 'es' ? 'es' : classLang };
  const chunks = splitChunks(src.lines, rec.chunkChars || CHUNK_CHARS);
  const parts = [...(rec.parts || [])];
  const total = chunks.length + (chunks.length > 1 ? 1 : 0);

  for (let i = 0; i < chunks.length; i++) {
    setState({ classId, step: { done: i, total, phase: 'parts' } });
    if (parts[i]) continue;
    const raw = await chatJSON({ prompt: mapPrompt(ctx, chunks[i].map((l) => l.text).join('\n'), i, chunks.length), schema: MAP_SCHEMA, name: 'apuntes_parte' });
    parts[i] = cleanPart(raw, chunks[i]);
    if (!(await db.update('notes', classId, (x) => ({ ...x, parts: [...parts] })))) return; // la clase se borró
    emitClass(classId);
  }

  setState({ step: { done: chunks.length, total, phase: 'join' } });
  const final = chunks.length === 1 ? parts[0] : await reduceAll(ctx, parts);
  const lists = (k) => parts.map((p) => p[k]);
  const result = {
    resumen: final.resumen || parts.map((p) => p.resumen).join(' '),
    temas: final.temas && final.temas.length ? final.temas : parts.flatMap((p) => p.temas),
    recalco: dedupe(parts.flatMap((p) => p.recalco), sameRecalco),
    pendientes: dedupe(parts.flatMap((p) => p.pendientes), samePendiente),
    preguntas: spread(lists('preguntas'), 15),
    quiz: spread(lists('quiz'), 12),
  };
  await saveResult(cls, subject, ctx, src.key, result, chunks.length);
}

async function reduceAll(ctx, parts) {
  let level = parts.map((p) => ({ resumen: p.resumen, temas: p.temas }));
  const size = (e) => e.resumen.length + e.temas.reduce((n, t) => n + t.titulo.length + t.puntos.join(' ').length + 8, 0);
  do {
    let groups = [];
    let cur = [];
    let n = 0;
    for (const e of level) {
      if (cur.length && n + size(e) > REDUCE_CHARS) { groups.push(cur); cur = []; n = 0; }
      cur.push(e);
      n += size(e);
    }
    if (cur.length) groups.push(cur);
    if (groups.length === level.length && level.length > 1) { // cada parte es grande: de dos en dos
      groups = [];
      for (let i = 0; i < level.length; i += 2) groups.push(level.slice(i, i + 2));
    }
    const next = [];
    for (const g of groups) {
      if (g.length === 1) { next.push(g[0]); continue; }
      const raw = await chatJSON({ prompt: reducePrompt(ctx, g), schema: REDUCE_SCHEMA, name: 'apuntes_finales' });
      const clean = cleanPart({ ...raw, recalco: [], pendientes: [], preguntas: [], quiz: [] }, []);
      next.push({ resumen: clean.resumen, temas: clean.temas });
    }
    level = next;
  } while (level.length > 1);
  return level[0];
}

/** Guarda los apuntes y propone los pendientes, en una sola transacción. */
async function saveResult(cls, subject, ctx, sourceKey, result, chunkCount) {
  const model = await db.getSetting('notesModel', DEFAULT_NOTES_MODEL);
  const now = Date.now();
  await db.withTx(['notes', 'items'], 'readwrite', (tx) => {
    const notesOs = tx.objectStore('notes');
    const itemsOs = tx.objectStore('items');
    const r = notesOs.get(cls.id);
    r.onsuccess = () => {
      if (!r.result) return; // la clase se borró mientras tanto
      notesOs.put({
        ...r.result, status: 'done', result, model, lang: ctx.outLang, sourceKey, chunks: chunkCount,
        parts: [], attempts: 0, error: null, createdAt: now,
      });
      const q = itemsOs.index('classId').getAll(cls.id);
      q.onsuccess = () => {
        const existing = q.result;
        // Las propuestas sin revisar se reemplazan; lo que ya confirmaste, descartaste o hiciste se respeta.
        for (const it of existing) if (it.status === 'suggested') itemsOs.delete(it.id);
        const kept = existing.filter((it) => it.status !== 'suggested');
        for (const p of result.pendientes) {
          if (kept.some((it) => samePendiente(p, { tipo: it.kind, que: it.title, cita: it.quote }))) continue;
          const due = p.cuando && !p.cuandoVerificado
            ? { date: null, kind: 'vaga', rule: `La IA propuso «${p.cuando}», pero esas palabras no están en lo que dijo el profe`, hint: null, alt: null }
            : resolveWhen(p.cuando, cls.startedAt, ctx.classLang);
          itemsOs.put({
            id: db.uid(), classId: cls.id, subjectId: cls.subjectId, kind: p.tipo, title: p.que,
            quote: p.cita, quoteVerified: p.verified, atS: p.atS, whenText: p.cuando,
            due: due.date, dueKind: due.kind, dueRule: due.rule, dueHint: due.hint, dueAlt: due.alt || null, dueSource: due.date ? 'auto' : null,
            status: 'suggested', createdAt: now,
          });
        }
      };
    };
  });
  emitClass(cls.id);
}

// ---------- Para la interfaz ----------
export const getNotes = (classId) => db.get('notes', classId);

// Cuando termina de transcribirse una clase, sus apuntes empiezan solos.
transcriber.addEventListener('segment', (e) => {
  if (e.detail && e.detail.transcriptStatus === 'done') maybeAutoNotes(e.detail.classId).catch((err) => console.error(err));
});
window.addEventListener('online', () => kick());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(); });
