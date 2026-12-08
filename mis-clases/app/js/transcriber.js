// Cola de transcripción con Whisper (Groq).
//
// - La cola vive en IndexedDB (segment.transcriptStatus): si cierras la app,
//   al volver sigue donde iba. Nada se borra nunca por un error.
// - Un segmento a la vez (el plan gratis permite 20 peticiones/min y
//   7 200 s de audio por hora: de sobra para una clase).
// - Errores: sin internet → espera; 429 → espera lo que pida Groq;
//   clave mala → se detiene y avisa; otros → hasta 3 intentos.

import * as db from './db.js';
import { getKey, transcribeAudio } from './groq.js';

export const WHISPER_MODELS = {
  'whisper-large-v3': 'Large v3 (más preciso)',
  'whisper-large-v3-turbo': 'Large v3 Turbo (más rápido)',
};
export const DEFAULT_WHISPER = 'whisper-large-v3';
export const MAX_ATTEMPTS = 3;
const PROMPT_MAX_CHARS = 600; // Groq limita el prompt a 224 tokens (~600-800 caracteres en español)
const VOCAB_MAX_CHARS = 250;
const LOCK = 'mis-clases-transcribiendo';
// Formatos que Groq acepta por extensión del nombre de archivo.
const GROQ_EXT = ['flac', 'mp3', 'mp4', 'mpeg', 'mpga', 'm4a', 'ogg', 'wav', 'webm'];

// En pruebas automáticas (?prueba) las esperas son 50 veces más cortas.
const SCALE = new URLSearchParams(location.search).has('prueba') ? 0.02 : 1;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms * SCALE));

export const transcriber = new EventTarget();
/** Estado global para la interfaz. blocked: null | 'key' | 'offline' | 'auth' | 'rate' */
transcriber.state = { running: false, blocked: null, message: '', currentSegmentId: null, retryAt: null };

function setState(patch) {
  Object.assign(transcriber.state, patch);
  transcriber.dispatchEvent(new CustomEvent('change', { detail: { ...transcriber.state } }));
}
function emitSegment(seg) {
  transcriber.dispatchEvent(new CustomEvent('segment', { detail: seg }));
}

// ---------- Poner en la cola ----------

/** Encola todas las partes de una clase que no estén transcritas. */
export async function enqueueClass(classId) {
  const segs = await db.getSegmentsOfClass(classId);
  for (const s of segs) {
    if (s.status === 'open' || s.transcriptStatus === 'done') continue;
    await db.update('segments', s.id, (x) => ({ ...x, transcriptStatus: 'queued', transcriptAttempts: 0, transcriptError: null, queuedAt: Date.now() }));
  }
  kick();
}

export async function enqueueSegment(segmentId) {
  await db.update('segments', segmentId, (x) => (x.transcriptStatus === 'done' ? null : { ...x, transcriptStatus: 'queued', transcriptAttempts: 0, transcriptError: null, queuedAt: Date.now() }));
  kick();
}

/** Se llama al abrir la app: la cola sigue donde se quedó. */
export function resumeQueue() {
  return kick();
}

// ---------- Motor ----------
let loop = null;
let again = false;
let retryTimer = null;

/**
 * Arranca la cola si no está corriendo. Seguro de llamar muchas veces.
 * Si Groq pidió esperar (límite), respeta la espera salvo con force.
 */
export function kick({ force = false } = {}) {
  const st = transcriber.state;
  if (!force && st.blocked === 'rate' && st.retryAt && Date.now() < st.retryAt - 50) return Promise.resolve();
  if (loop) { again = true; return loop; }
  clearTimeout(retryTimer);
  // Un solo motor a la vez (otra pestaña, o la página anterior que iOS aún
  // no termina de cerrar): si el candado está ocupado, espera su turno.
  loop = (navigator.locks ? navigator.locks.request(LOCK, runLoop) : runLoop()).catch((err) => console.error('Cola de transcripción', err))
    .finally(() => {
      loop = null;
      // Si algo se encoló mientras terminaba, otra vuelta.
      if (again) { again = false; kick(); }
    });
  return loop;
}

async function nextQueued() {
  const queued = await db.getAll('segments', 'transcriptStatus', 'queued');
  queued.sort((a, b) => (a.queuedAt || 0) - (b.queuedAt || 0) || a.classId.localeCompare(b.classId) || a.index - b.index);
  return queued[0] || null;
}

async function runLoop() {
  setState({ running: true, blocked: null, message: '', retryAt: null });
  try {
    // Con el candado en mano nadie más trabaja: lo que quedó "trabajando"
    // (la app se cerró a media petición) vuelve a la cola.
    for (const s of await db.getAll('segments', 'transcriptStatus', 'working')) {
      await db.update('segments', s.id, (x) => (x.transcriptStatus === 'working' ? { ...x, transcriptStatus: 'queued' } : null));
    }
    for (;;) {
      const seg = await nextQueued();
      if (!seg) break;
      if (!navigator.onLine) {
        setState({ blocked: 'offline', message: 'Sin internet: la transcripción seguirá sola cuando vuelva la conexión.' });
        return;
      }
      if (!(await getKey())) {
        setState({ blocked: 'key', message: 'Falta tu clave de Groq. Escríbela en Ajustes y la transcripción empezará sola.' });
        return;
      }
      const stop = await processSegment(seg);
      if (stop) return;
    }
    setState({ blocked: null, message: '' });
  } finally {
    setState({ running: false, currentSegmentId: null });
  }
}

/** Procesa un segmento con reintentos. Devuelve true si hay que detener la cola. */
async function processSegment(seg) {
  setState({ currentSegmentId: seg.id, message: '' });
  let attempts = seg.transcriptAttempts || 0;
  for (;;) {
    const current = await db.update('segments', seg.id, (x) => ({ ...x, transcriptStatus: 'working' }));
    if (!current) return false; // la clase se borró mientras tanto
    emitSegment(current);
    try {
      const { result, model } = await transcribeOne(current);
      const done = await saveTranscript(current, result, model);
      if (done) emitSegment(done);
      return false;
    } catch (err) {
      const kind = err.kind || 'unknown';
      if (kind === 'auth') {
        await backToQueue(seg.id);
        setState({ blocked: 'auth', message: err.message });
        return true;
      }
      if (kind === 'rate') {
        const waitS = Math.max(2, Math.min(err.retryAfterS || 30, 3600));
        await backToQueue(seg.id);
        const retryAt = Date.now() + waitS * 1000 * SCALE;
        setState({ blocked: 'rate', message: `Límite de Groq alcanzado. Se reanuda sola a las ${new Date(retryAt).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit' })}.`, retryAt });
        retryTimer = setTimeout(kick, waitS * 1000 * SCALE);
        return true;
      }
      if (kind === 'network' && !navigator.onLine) {
        await backToQueue(seg.id);
        setState({ blocked: 'offline', message: 'Sin internet: la transcripción seguirá sola cuando vuelva la conexión.' });
        return true;
      }
      attempts++;
      const permanent = kind === 'too-large' || kind === 'bad-request';
      if (permanent || attempts >= MAX_ATTEMPTS) {
        const failed = await db.update('segments', seg.id, (x) => ({
          ...x, transcriptStatus: 'error', transcriptAttempts: attempts,
          transcriptError: { message: err.message || String(err), kind, at: Date.now() },
        }));
        if (failed) emitSegment(failed);
        return false; // sigue con la siguiente parte
      }
      await db.update('segments', seg.id, (x) => ({ ...x, transcriptAttempts: attempts }));
      const waitMs = [0, 5000, 20000][attempts] || 20000;
      setState({ message: `Falló un intento (${err.message}). Reintentando en ${Math.round(waitMs / 1000)} s…` });
      await sleep(waitMs);
    }
  }
}

async function backToQueue(id) {
  const s = await db.update('segments', id, (x) => ({ ...x, transcriptStatus: 'queued' }));
  if (s) emitSegment(s);
}

async function transcribeOne(seg) {
  const [data, cls] = await Promise.all([db.getSegmentAudio(seg.id), db.get('classes', seg.classId)]);
  if (!data) throw Object.assign(new Error('No se encontró el audio de esta parte.'), { kind: 'bad-request' });
  const subject = cls && (await db.get('subjects', cls.subjectId));
  const prompt = await buildPrompt(seg, subject);
  const model = await db.getSetting('whisperModel', DEFAULT_WHISPER);
  const mime = (seg.mime || 'audio/mp4').split(';')[0];
  const ext = GROQ_EXT.includes(seg.ext) ? seg.ext : mime.includes('webm') ? 'webm' : 'm4a';
  const result = await transcribeAudio({
    blob: new Blob([data], { type: mime }),
    fileName: `parte-${seg.index + 1}.${ext}`,
    model,
    language: subject ? subject.lang : undefined,
    prompt,
  });
  return { result, model };
}

/** Vocabulario de la materia + final de la parte anterior (contexto para Whisper). */
export async function buildPrompt(seg, subject) {
  const vocab = ((subject && subject.vocab) || '').trim().slice(0, VOCAB_MAX_CHARS);
  let tail = '';
  if (seg.index > 0) {
    const prevSegs = (await db.getSegmentsOfClass(seg.classId)).filter((s) => s.index < seg.index);
    const prev = prevSegs[prevSegs.length - 1];
    const t = prev && (await db.get('transcripts', prev.id));
    if (t && t.text) tail = lastWords(t.text, PROMPT_MAX_CHARS - vocab.length - 2);
  }
  return [vocab, tail].filter(Boolean).join('. ').trim() || undefined;
}

function lastWords(text, max) {
  if (max <= 0) return '';
  const t = text.trim();
  if (t.length <= max) return t;
  const cut = t.slice(-max);
  const sp = cut.indexOf(' ');
  return sp >= 0 ? cut.slice(sp + 1) : cut;
}

// Frases que Whisper "inventa" en silencios (vienen de subtítulos de internet).
const HALLUCINATIONS = [
  /amara\.org/i, /subt[ií]tulos (realizados|hechos|por)/i, /gracias por ver/i, /suscr[ií]bete/i,
  /sous-titr/i, /merci d'avoir regard/i, /abonnez-vous/i,
];

/**
 * Separa los segmentos de Whisper en { kept, removed }. Los descartados se
 * guardan aparte (con el motivo), no se pierden. Exportada para pruebas.
 */
export function cleanSegments(segments) {
  const kept = [];
  const removed = [];
  for (const s of segments || []) {
    const t = (s.text || '').trim();
    let reason = null;
    if (!t) reason = 'vacío';
    else if (s.no_speech_prob > 0.85 && s.avg_logprob < -0.7) reason = 'silencio';
    else if (HALLUCINATIONS.some((r) => r.test(t)) && (s.no_speech_prob > 0.2 || t.length < 80)) reason = 'frase inventada';
    else if (s.compression_ratio > 3) reason = 'repetición';
    if (reason) { if (t) removed.push({ ...s, text: t, reason }); } else kept.push({ ...s, text: t });
  }
  return { kept, removed };
}

const round2 = (n) => Math.round(n * 100) / 100;

async function saveTranscript(seg, result, model) {
  const offsetS = (seg.startOffsetMs || 0) / 1000;
  const raw = result.segments || [];
  const { kept, removed } = cleanSegments(raw);
  const abs = (s) => ({ start: round2(offsetS + s.start), end: round2(offsetS + s.end), text: s.text });
  let segments = kept.map(abs);
  let text = segments.map((s) => s.text).join(' ');
  if (!raw.length && (result.text || '').trim()) {
    // Respuesta sin "segments": un solo bloque con el texto, al inicio de la parte.
    text = result.text.trim();
    segments = [{ start: round2(offsetS), end: round2(offsetS + (result.duration || (seg.durationMs || 0) / 1000)), text }];
  }
  let updated = null;
  await db.withTx(['segments', 'transcripts'], 'readwrite', (tx) => {
    const segStore = tx.objectStore('segments');
    const req = segStore.get(seg.id);
    req.onsuccess = () => {
      const cur = req.result;
      if (!cur) return; // la clase se borró mientras Groq trabajaba: no revivirla
      updated = { ...cur, transcriptStatus: 'done', transcriptError: null, transcriptAttempts: 0, transcribedAt: Date.now() };
      segStore.put(updated);
      tx.objectStore('transcripts').put({
        segmentId: seg.id, classId: seg.classId, index: seg.index,
        text, segments, model, language: result.language || null,
        removed: removed.map((s) => ({ ...abs(s), reason: s.reason })),
        createdAt: Date.now(),
      });
    };
  });
  return updated;
}

// ---------- Lectura para la interfaz ----------

/** Resumen de una clase: { total, done, error, queued, working }. */
export function summarize(segs) {
  const out = { total: segs.length, done: 0, error: 0, queued: 0, working: 0, none: 0 };
  for (const s of segs) out[s.transcriptStatus || 'none'] = (out[s.transcriptStatus || 'none'] || 0) + 1;
  return out;
}

/**
 * Junta los segmentos de Whisper (con tiempos absolutos) en párrafos:
 * corta en pausas largas, o al pasar de ~600 caracteres o 90 s.
 */
export function groupParagraphs(segments, { gapS = 2.5, maxChars = 600, maxS = 90 } = {}) {
  const out = [];
  let cur = null;
  for (const s of segments) {
    const startNew = !cur
      || s.start - cur.end > gapS
      || cur.text.length + s.text.length > maxChars
      || s.end - cur.start > maxS;
    if (startNew) {
      cur = { start: s.start, end: s.end, text: s.text };
      out.push(cur);
    } else {
      cur.end = s.end;
      cur.text += ' ' + s.text;
    }
  }
  return out;
}

/**
 * ¿Qué párrafo corresponde a cada marca "Importante"? Se toca la marca unos
 * segundos después de oír lo importante: se busca 3 s antes del toque.
 * Devuelve un Set con los índices de párrafo marcados.
 */
export function markedParagraphs(paragraphs, marks) {
  const hit = new Set();
  for (const m of marks || []) {
    const t = (m.atMs - 3000) / 1000;
    let idx = -1;
    for (let i = 0; i < paragraphs.length; i++) if (paragraphs[i].start <= t) idx = i;
    if (idx < 0 && paragraphs.length && t < paragraphs[0].start) idx = 0;
    if (idx >= 0 && t <= paragraphs[idx].end + 10) hit.add(idx);
  }
  return hit;
}

export async function getClassTranscripts(classId) {
  const rows = await db.getAll('transcripts', 'classId', classId);
  return rows.sort((a, b) => a.index - b.index);
}

// Reanudar al volver la conexión o al regresar a la app.
window.addEventListener('online', () => kick());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(); });
