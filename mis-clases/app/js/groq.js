// Cliente de la API de Groq (compatible con OpenAI).
// Verificado el 8-dic-2026: api.groq.com responde CORS con
// "access-control-allow-origin: *", así que Safari puede llamarla directo.
// La clave se lee de IndexedDB del dispositivo; nunca está en el código.

import { getSetting } from './db.js';

export const GROQ_BASE = 'https://api.groq.com/openai/v1';

export class GroqError extends Error {
  constructor(message, { status = 0, kind = 'unknown', retryAfterS = null } = {}) {
    super(message);
    this.status = status;
    this.kind = kind; // 'auth' | 'rate' | 'network' | 'too-large' | 'bad-request' | 'server' | 'unknown'
    this.retryAfterS = retryAfterS;
  }
}

/** Convierte una respuesta fallida en un GroqError con mensaje en español. */
export async function toGroqError(res) {
  let detail = '';
  try {
    const body = await res.json();
    detail = (body && body.error && body.error.message) || '';
  } catch { /* cuerpo no JSON */ }
  // retry-after puede no ser legible desde el navegador (CORS); el mensaje
  // de Groq suele decir "Please try again in 7.66s".
  let retryAfterS = Number(res.headers.get('retry-after')) || null;
  // Formatos vistos: "7.66s", "250ms", "7m32.5s", "1h2m3s".
  const m = /try again in ((?:[\d.]+(?:ms|h|m|s))+)/i.exec(detail);
  if (!retryAfterS && m) {
    const UNIT = { ms: 0.001, s: 1, m: 60, h: 3600 };
    retryAfterS = 0;
    for (const [, v, u] of m[1].matchAll(/([\d.]+)(ms|h|m|s)/g)) retryAfterS += Number(v) * UNIT[u];
  }

  if (res.status === 401 || res.status === 403) {
    return new GroqError('La clave de Groq no es válida o fue revocada. Revísala en Ajustes.', { status: res.status, kind: 'auth' });
  }
  if (res.status === 429) {
    return new GroqError('Llegaste al límite gratuito de Groq por ahora. Nada se borró; se puede reintentar más tarde.', { status: 429, kind: 'rate', retryAfterS });
  }
  if (res.status === 413) {
    return new GroqError('El archivo supera el límite de Groq (25 MB en el plan gratis).', { status: 413, kind: 'too-large' });
  }
  if (res.status === 400 || res.status === 415 || res.status === 422) {
    return new GroqError('Groq no aceptó la petición' + (detail ? ': ' + detail : '.'), { status: res.status, kind: 'bad-request' });
  }
  if (res.status >= 500) {
    return new GroqError('Groq tiene un problema temporal (' + res.status + '). Reintenta en un rato.', { status: res.status, kind: 'server' });
  }
  return new GroqError('Groq respondió ' + res.status + (detail ? ': ' + detail : ''), { status: res.status });
}

export async function getKey() {
  return getSetting('groqKey', '');
}

/** fetch con la clave y errores traducidos. */
export async function groqFetch(path, init = {}, key) {
  const apiKey = key ?? (await getKey());
  if (!apiKey) throw new GroqError('Falta tu clave de Groq. Escríbela en Ajustes.', { kind: 'auth' });
  let res;
  try {
    res = await fetch(GROQ_BASE + path, {
      ...init,
      headers: { ...(init.headers || {}), Authorization: 'Bearer ' + apiKey },
    });
  } catch {
    if (init.signal && init.signal.aborted) {
      throw new GroqError('Groq tardó demasiado en responder. Se reintentará.', { kind: 'network' });
    }
    throw new GroqError('Sin conexión con Groq. Revisa tu internet; nada se perdió.', { kind: 'network' });
  }
  if (!res.ok) throw await toGroqError(res);
  return res;
}

/** Prueba una clave pidiendo la lista de modelos. Devuelve los IDs disponibles. */
export async function testKey(key) {
  const res = await groqFetch('/models', {}, key);
  const body = await res.json();
  return (body.data || []).map((m) => m.id).sort();
}

/**
 * Transcribe un archivo con Whisper (POST /audio/transcriptions).
 * Devuelve el JSON "verbose_json": { text, segments: [{ start, end, text, no_speech_prob, ... }] }.
 */
export async function transcribeAudio({ blob, fileName, model, language, prompt, timeoutMs = 180_000 }) {
  const fd = new FormData();
  fd.append('file', blob, fileName);
  fd.append('model', model);
  if (language) fd.append('language', language);
  if (prompt) fd.append('prompt', prompt);
  fd.append('response_format', 'verbose_json');
  fd.append('temperature', '0');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await groqFetch('/audio/transcriptions', { method: 'POST', body: fd, signal: ctrl.signal });
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}
