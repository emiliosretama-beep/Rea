// Fotos del pizarrón: se guardan pegadas al minuto de la clase en que se
// tomaron. Antes de guardarlas se reducen a JPEG (la grande a 1600 px, la
// miniatura a 360 px) para no llenar el iPhone.
// Leerlas con IA es opcional y solo cuando lo pides (modelo de visión de Groq).

import * as db from './db.js';
import { groqFetch, GroqError } from './groq.js';

export const FULL_MAX = 1600;
export const THUMB_MAX = 360;
// Verificado el 9-dic-2026 en console.groq.com/docs/vision: Qwen 3.8 27B lee
// imágenes, está en "vista previa" (Groq puede retirarlo con poco aviso),
// máximo 3 imágenes por petición y cada imagen cuenta como 2048 tokens.
export const VISION_MODELS = { 'qwen/qwen3.8-27b': 'Qwen 3.8 27B (vista previa)' };
export const DEFAULT_VISION = 'qwen/qwen3.8-27b';
const READ_TIMEOUT_MS = 90_000;
const STUCK_MS = 3 * 60_000; // "leyendo" de hace más de 3 min = se cortó (app cerrada)

export const photosEvents = new EventTarget();
const changed = (classId, photoId) => photosEvents.dispatchEvent(new CustomEvent('change', { detail: { classId, photoId } }));

/** Tamaño que cabe en max×max sin deformar (nunca agranda). */
export function fitSize(width, height, max) {
  const k = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * k)), height: Math.max(1, Math.round(height * k)) };
}

// ---------- Elegir o tomar la foto ----------

let picker = null;
let pending = null;

/**
 * Abre la cámara (capture) o la fototeca. Llamar directo en el toque: Safari
 * solo abre el selector con un gesto del usuario. El <input> vive fuera de las
 * pantallas, así que un redibujo mientras la cámara está abierta no lo pierde.
 * Resuelve con el archivo, o null si cancelas (en Safari 16.4+).
 */
export function pickPhoto({ camera = false } = {}) {
  if (!picker) {
    picker = document.createElement('input');
    picker.type = 'file';
    picker.accept = 'image/*';
    picker.className = 'visually-hidden';
    picker.id = 'photo-picker';
    picker.tabIndex = -1;
    picker.setAttribute('aria-hidden', 'true');
    picker.addEventListener('change', () => {
      const f = picker.files && picker.files[0];
      picker.value = '';
      if (pending) { pending(f || null); pending = null; }
    });
    picker.addEventListener('cancel', () => { if (pending) { pending(null); pending = null; } });
    document.body.append(picker);
  }
  if (camera) picker.setAttribute('capture', 'environment');
  else picker.removeAttribute('capture');
  if (pending) pending(null);
  const p = new Promise((resolve) => { pending = resolve; });
  picker.click();
  return p;
}

// ---------- Guardar ----------

async function decode(file) {
  // <img> entiende HEIC en Safari y respeta la orientación de la cámara.
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new Error('No se pudo abrir esa imagen. Prueba con otra foto.');
  }
  return { img, done: () => URL.revokeObjectURL(url) };
}

function toJpeg(img, max, quality) {
  const { width, height } = fitSize(img.naturalWidth, img.naturalHeight, max);
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  c.getContext('2d').drawImage(img, 0, 0, width, height);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve({ blob: b, width, height }) : reject(new Error('No se pudo procesar la foto.'))), 'image/jpeg', quality));
}

function dataURL(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

/** Reduce y guarda la foto. atMs: minuto de la clase (ms desde el inicio). */
export async function savePhoto(file, { classId, atMs = 0, source = 'camara' }) {
  if (!file) return null;
  const { img, done } = await decode(file);
  let full;
  let thumb;
  try {
    full = await toJpeg(img, FULL_MAX, 0.82);
    thumb = await toJpeg(img, THUMB_MAX, 0.7);
  } finally {
    done();
  }
  const rec = {
    id: db.uid(), classId, atMs: Math.max(0, Math.round(atMs)), createdAt: Date.now(), source,
    width: full.width, height: full.height, bytes: full.blob.size,
    thumb: await dataURL(thumb.blob), // texto: viaja tal cual en el respaldo (data.json)
    reading: null,
  };
  await db.addPhoto(rec, await full.blob.arrayBuffer());
  changed(classId, rec.id);
  return rec;
}

export async function removePhoto(photo) {
  await db.deletePhoto(photo.id);
  changed(photo.classId, photo.id);
}

export async function movePhoto(photo, atMs) {
  const next = await db.update('photos', photo.id, (p) => ({ ...p, atMs: Math.max(0, Math.round(atMs)) }));
  changed(photo.classId, photo.id);
  return next;
}

/**
 * Minuto sugerido para una foto de la fototeca: la hora del archivo respecto
 * al inicio de la clase, si cae dentro de ella (con 10 min de margen). Si no, 0.
 */
export function guessAtMs(fileTime, cls) {
  if (!fileTime || !cls) return 0;
  const end = (cls.endedAt || cls.startedAt + (cls.durationMs || 0)) + 10 * 60_000;
  if (fileTime < cls.startedAt || fileTime > end) return 0;
  return Math.min(fileTime - cls.startedAt, cls.durationMs || fileTime - cls.startedAt);
}

/** "mm:ss" o "h:mm:ss" → ms. null si no se entiende. */
export function parseClock(text) {
  const m = /^\s*(?:(\d+):)?(\d{1,3}):(\d{2})\s*$/.exec(String(text || ''));
  if (!m) return null;
  const [h, mm, ss] = [Number(m[1] || 0), Number(m[2]), Number(m[3])];
  if (ss > 59 || (m[1] && mm > 59)) return null;
  return ((h * 60 + mm) * 60 + ss) * 1000;
}

/** Párrafo al que pertenece cada foto: el último que empieza antes (o el primero). */
export function photosByParagraph(paragraphs, photos) {
  const out = new Map();
  if (!paragraphs.length) return out;
  for (const ph of photos) {
    let i = 0;
    for (let k = 0; k < paragraphs.length; k++) if (paragraphs[k].start * 1000 <= ph.atMs + 500) i = k;
    if (!out.has(i)) out.set(i, []);
    out.get(i).push(ph);
  }
  return out;
}

// ---------- Leer con IA ----------

export function visionPrompt() {
  return [
    'Esta es una foto del pizarrón (o de una diapositiva o un cuaderno) tomada en una clase.',
    'Copia el texto que se ve, tal cual y en su idioma original, de arriba abajo y de izquierda a derecha.',
    'Una línea por renglón; usa "- " para las listas. Escribe las fórmulas en texto plano (por ejemplo x^2 + 3x = 0).',
    'Si hay un dibujo o diagrama, descríbelo en una sola línea entre corchetes.',
    'No expliques, no resumas y no agregues nada que no esté escrito.',
    'Si no se alcanza a leer nada, responde exactamente: ILEGIBLE',
  ].join('\n');
}

/** Limpia la respuesta del modelo: sin razonamiento, sin cercos de código. */
export function cleanReading(raw) {
  let t = String(raw || '').replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  t = t.replace(/^```[a-z]*\n([\s\S]*?)\n```$/i, '$1').trim();
  if (/^ILEGIBLE\.?$/i.test(t)) return { text: '', illegible: true };
  return { text: t.slice(0, 6000), illegible: !t };
}

/** Estado de lectura que se muestra (una lectura colgada cuenta como error). */
export function readingState(photo, now = Date.now()) {
  const r = photo && photo.reading;
  if (!r) return { status: 'none' };
  if (r.status === 'working' && now - (r.at || 0) > STUCK_MS) {
    return { status: 'error', message: 'La lectura se cortó (¿se cerró la app?). Nada se borró.', kind: 'network' };
  }
  return r;
}

function toBase64(buf) {
  const u8 = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
}

let noReasoningParam = false; // si Groq rechaza reasoning_effort, se manda sin él

async function setReading(photoId, reading) {
  const next = await db.update('photos', photoId, (p) => ({ ...p, reading }));
  if (next) changed(next.classId, photoId);
  return next;
}

/** Lee el texto de la foto con el modelo de visión. Si falla, la foto queda igual y se puede reintentar. */
export async function readPhoto(photoId) {
  const photo = await db.get('photos', photoId);
  if (!photo) return null;
  const buf = await db.getPhotoBlob(photoId);
  if (!buf) throw new GroqError('Esta foto no tiene la imagen grande (¿vino de un respaldo incompleto?).', { kind: 'bad-request' });
  const model = await db.getSetting('visionModel', DEFAULT_VISION);
  await setReading(photoId, { status: 'working', at: Date.now(), model });
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), READ_TIMEOUT_MS);
  const send = async () => {
    const body = {
      model,
      messages: [{ role: 'user', content: [
        { type: 'text', text: visionPrompt() },
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${toBase64(buf)}` } },
      ] }],
      temperature: 0.2,
      max_completion_tokens: 1024,
      // Modo sin "pensar": más rápido y gasta menos del límite por minuto.
      ...(noReasoningParam ? {} : { reasoning_effort: 'none' }),
    };
    const res = await groqFetch('/chat/completions', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctrl.signal,
    });
    return res.json();
  };
  try {
    let data;
    try {
      data = await send();
    } catch (err) {
      if (err.kind === 'bad-request' && !noReasoningParam && /reasoning/i.test(err.message)) {
        noReasoningParam = true;
        data = await send();
      } else {
        throw err;
      }
    }
    const choice = (data && data.choices && data.choices[0]) || {};
    const { text, illegible } = cleanReading(choice.message && choice.message.content);
    return await setReading(photoId, { status: 'done', text, illegible, model, at: Date.now() });
  } catch (err) {
    await setReading(photoId, { status: 'error', message: err.message, kind: err.kind || 'unknown', retryAfterS: err.retryAfterS || null, model, at: Date.now() });
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
