// Grabadora de clases.
//
// Estrategia para no perder nada:
// 1. La clase se graba en SEGMENTOS de pocos minutos; cada segmento es un
//    archivo de audio independiente (con su cabecera) que se puede transcribir solo.
// 2. Dentro de cada segmento, MediaRecorder entrega un TROZO cada pocos segundos
//    (timeslice) y cada trozo se escribe al instante en IndexedDB.
// 3. Al cerrar un segmento, los trozos se unen en un archivo (db.finalizeSegment).
//    Si iOS mata la app a mitad, al volver se recuperan los trozos (recoverOpenRecordings).

import * as db from './db.js';
import { WakeLock } from './wakelock.js';

// Orden comprobado con Playwright (Chromium) el 8-dic-2026:
// - "audio/mp4" a secas en Chromium da Opus dentro de MP4 y el primer trozo
//   solo trae la cabecera (el audio llega un trozo tarde). Por eso se pide
//   AAC explícito (lo que usa Safari) y, si no hay, WebM/Opus, que entrega
//   audio real en cada trozo.
const MIME_CANDIDATES = [
  'audio/mp4;codecs=mp4a.40.2', // AAC en MP4 (Safari). Groq acepta m4a/mp4.
  'audio/webm;codecs=opus', // Chrome / Firefox / Safari reciente
  'audio/mp4',
  'audio/webm',
];

export const LOCK_NAME = 'mis-clases-grabando';

export function pickMimeType() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const m of MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(m)) return m;
    } catch { /* algunos navegadores lanzan con tipos raros */ }
  }
  return ''; // el navegador elegirá
}

export function extForMime(mime) {
  if (!mime) return 'audio';
  if (mime.includes('mp4') || mime.includes('aac')) return 'm4a';
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('ogg')) return 'ogg';
  return 'audio';
}

export function recordingSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined');
}

/**
 * Estados: idle → recording ⇄ paused → stopped
 *                        ↘ interrupted (iOS cortó el micrófono, error, etc.)
 * Eventos: 'state', 'tick', 'chunk', 'segment', 'level', 'warning', 'interrupted'
 */
export class ClassRecorder extends EventTarget {
  constructor({ classId, segmentMs = 5 * 60_000, timesliceMs = 3000, startIndex = 0, startElapsedMs = 0 }) {
    super();
    this.classId = classId;
    this.segmentMs = segmentMs;
    this.timesliceMs = timesliceMs;
    this.state = 'idle';
    this.segIndex = startIndex;
    this.baseElapsedMs = startElapsedMs; // de sesiones anteriores (tras una interrupción)
    this.stream = null;
    this.rec = null;
    this.seg = null;
    this.seq = 0;
    this.writeQueue = Promise.resolve();
    this.lastChunkAt = null;
    this.wakeLock = new WakeLock();
    this._activeMs = 0; // tiempo activo de esta sesión (sin pausas)
    this._segActiveMs = 0; // tiempo activo del segmento actual
    this._lastTick = 0;
    this._timer = null;
    this._lockRelease = null;
    this._hiddenAt = null;
    this._onVisibility = this._onVisibility.bind(this);
    this._onPageHide = this._onPageHide.bind(this);
    this.mimeType = pickMimeType();
    this.audioCtx = null;
    this.analyser = null;
  }

  get elapsedMs() {
    return this.baseElapsedMs + this._activeMs;
  }

  _setState(s, detail = {}) {
    this.state = s;
    this.dispatchEvent(new CustomEvent('state', { detail: { state: s, ...detail } }));
  }

  /** Pide el micrófono y arranca. Lanza errores con mensaje en español. */
  async start() {
    if (!recordingSupported()) throw new Error('Este navegador no permite grabar audio. Usa Safari actualizado.');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
      });
    } catch (err) {
      if (err && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
        throw new Error('No hay permiso para usar el micrófono. Ve a Ajustes del iPhone › Apps › Safari › Micrófono y elige "Preguntar" o "Permitir"; luego vuelve a intentar.');
      }
      if (err && err.name === 'NotFoundError') throw new Error('No se encontró ningún micrófono.');
      throw new Error('No se pudo abrir el micrófono: ' + (err && err.message ? err.message : err));
    }

    // Un candado del navegador indica "hay una grabación viva": así la
    // recuperación al abrir la app no toca una grabación en curso.
    if (navigator.locks) {
      navigator.locks.request(LOCK_NAME, () => new Promise((release) => { this._lockRelease = release; }));
    }

    const track = this.stream.getAudioTracks()[0];
    track.addEventListener('ended', () => this.interrupt('El sistema cerró el micrófono.'));
    track.addEventListener('mute', () => {
      if (this.state === 'recording') this.dispatchEvent(new CustomEvent('warning', { detail: { message: 'El sistema silenció el micrófono (¿llamada, Siri u otra app?). Lo que se grabe ahora puede quedar en silencio.' } }));
    });
    track.addEventListener('unmute', () => {
      this.dispatchEvent(new CustomEvent('warning', { detail: { message: null } }));
    });

    this._setupMeter();
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('pagehide', this._onPageHide);

    await this.wakeLock.acquire();
    await this._openSegment();
    this._lastTick = performance.now();
    this._timer = setInterval(() => this._tick(), 250);
    this._setState('recording');
  }

  _setupMeter() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.audioCtx = new Ctx();
      const src = this.audioCtx.createMediaStreamSource(this.stream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 512;
      src.connect(this.analyser);
      // Safari marca el contexto como "interrupted" cuando iOS le quita el audio.
      this.audioCtx.addEventListener('statechange', () => {
        if (this.audioCtx && this.audioCtx.state === 'interrupted' && this.state === 'recording') {
          this.dispatchEvent(new CustomEvent('warning', { detail: { message: 'iOS interrumpió el audio. Si no vuelve en unos segundos, toca "Seguir grabando".' } }));
        }
      });
    } catch {
      this.analyser = null; // el medidor es opcional
    }
  }

  /** Nivel 0..1 del micrófono (para el medidor). */
  level() {
    if (!this.analyser) return 0;
    const buf = new Uint8Array(this.analyser.fftSize);
    this.analyser.getByteTimeDomainData(buf);
    let sum = 0;
    for (let i = 0; i < buf.length; i++) {
      const v = (buf[i] - 128) / 128;
      sum += v * v;
    }
    return Math.min(1, Math.sqrt(sum / buf.length) * 3);
  }

  async _openSegment() {
    const seg = {
      id: db.uid(),
      classId: this.classId,
      index: this.segIndex++,
      startedAt: Date.now(),
      startOffsetMs: this.elapsedMs,
      status: 'open',
      mime: this.mimeType || '',
      ext: extForMime(this.mimeType),
      transcriptStatus: 'none',
    };
    await db.put('segments', seg);
    this.seg = seg;
    this.seq = 0;
    this._segActiveMs = 0;

    // 48 kbps: Whisper reduce todo a 16 kHz mono, así que más calidad no mejora
    // la transcripción y sí pesa más (90 min ≈ 32 MB en vez de 43 MB).
    const opts = { audioBitsPerSecond: 48000 };
    if (this.mimeType) opts.mimeType = this.mimeType;
    const rec = new MediaRecorder(this.stream, opts);
    this.rec = rec;
    rec.addEventListener('dataavailable', (e) => this._onData(seg, e));
    rec.addEventListener('error', (e) => this.interrupt('Error de la grabadora: ' + ((e.error && e.error.message) || 'desconocido')));
    rec.start(this.timesliceMs);
    // El tipo real lo sabemos al arrancar (Safari puede ajustarlo).
    if (rec.mimeType && rec.mimeType !== seg.mime) {
      seg.mime = rec.mimeType;
      seg.ext = extForMime(rec.mimeType);
      await db.put('segments', seg);
    }
  }

  _onData(seg, e) {
    if (!e.data || e.data.size === 0) return;
    const seq = this.seq++;
    const atMs = this._segActiveMs;
    // Cola: los trozos se escriben en orden aunque arrayBuffer() sea asíncrono.
    this.writeQueue = this.writeQueue
      .then(() => e.data.arrayBuffer())
      .then((buf) => db.addChunk(seg.id, seq, atMs, buf))
      .then(() => {
        this.lastChunkAt = Date.now();
        this.dispatchEvent(new CustomEvent('chunk', { detail: { segmentId: seg.id, seq } }));
      })
      .catch((err) => {
        this.dispatchEvent(new CustomEvent('warning', { detail: { message: 'No se pudo guardar un trozo: ' + err.message + '. ¿Queda espacio en el iPhone?' } }));
      });
  }

  /** Detiene el MediaRecorder actual y une sus trozos en un archivo. */
  async _closeSegment() {
    const rec = this.rec;
    const seg = this.seg;
    if (!seg) return null;
    this.rec = null;
    this.seg = null;
    const durationMs = this._segActiveMs;
    if (rec && rec.state !== 'inactive') {
      await new Promise((resolve) => {
        rec.addEventListener('stop', resolve, { once: true });
        try { rec.stop(); } catch { resolve(); }
        // Si el sistema ya mató el codificador, "stop" puede no llegar nunca.
        setTimeout(resolve, 3000);
      });
    }
    await this.writeQueue; // esperar a que el último trozo esté en disco
    const saved = await db.finalizeSegment(seg.id, { status: 'saved', durationMs });
    if (saved) this.dispatchEvent(new CustomEvent('segment', { detail: saved }));
    return saved;
  }

  _tick() {
    const now = performance.now();
    const dt = now - this._lastTick;
    this._lastTick = now;
    if (this.state !== 'recording') return;
    this._activeMs += dt;
    this._segActiveMs += dt;
    this.dispatchEvent(new CustomEvent('tick', { detail: { elapsedMs: this.elapsedMs } }));
    if (this._segActiveMs >= this.segmentMs && !this._rotation) {
      this._rotation = this._rotate().finally(() => { this._rotation = null; });
    }
  }

  async _rotate() {
    try {
      await this._closeSegment();
      if (this.state === 'recording' || this.state === 'paused') { // no si se detuvo mientras tanto
        await this._openSegment();
        if (this.state === 'paused') this.rec.pause();
      }
    } catch (err) {
      this._rotation = null;
      this.interrupt('No se pudo empezar un segmento nuevo: ' + err.message);
    }
  }

  pause() {
    if (this.state !== 'recording') return;
    this._tick();
    if (this.rec && this.rec.state === 'recording') this.rec.pause();
    this._setState('paused');
  }

  resume() {
    if (this.state !== 'paused') return;
    this._lastTick = performance.now();
    if (this.rec && this.rec.state === 'paused') this.rec.resume();
    this._setState('recording');
  }

  /** Termina la clase normalmente. */
  async stop() {
    if (this.state === 'stopped' || this.state === 'interrupted') return;
    this._tick();
    this._setState('stopping');
    if (this._rotation) await this._rotation;
    await this._closeSegment();
    this._teardown();
    this._setState('stopped');
  }

  /** iOS (o un error) cortó la grabación: se guarda todo lo que haya. */
  async interrupt(reason) {
    if (this.state === 'stopped' || this.state === 'interrupted' || this.state === 'stopping' || this.state === 'idle') return;
    this._tick();
    this._setState('stopping');
    try {
      if (this._rotation) await this._rotation;
      await this._closeSegment();
    } catch { /* lo que no se pudo unir se recupera al abrir la app */ }
    this._teardown();
    this.state = 'interrupted';
    // Primero 'interrupted' (la sesión guarda el motivo) y luego 'state' (la pantalla se redibuja).
    this.dispatchEvent(new CustomEvent('interrupted', { detail: { reason, elapsedMs: this.elapsedMs } }));
    this._setState('interrupted', { reason });
  }

  _teardown() {
    clearInterval(this._timer);
    this._timer = null;
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('pagehide', this._onPageHide);
    if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
    if (this.audioCtx) this.audioCtx.close().catch(() => {});
    this.audioCtx = null;
    this.analyser = null;
    this.wakeLock.release();
    if (this._lockRelease) this._lockRelease();
    this._lockRelease = null;
  }

  _onVisibility() {
    if (document.visibilityState === 'hidden') {
      this._hiddenAt = Date.now();
      // Forzar a que el trozo actual se escriba ya.
      try { if (this.rec && this.rec.state === 'recording') this.rec.requestData(); } catch { /* ignorar */ }
      return;
    }
    // Volvimos a la app.
    const away = this._hiddenAt ? Date.now() - this._hiddenAt : 0;
    this._hiddenAt = null;
    const track = this.stream && this.stream.getAudioTracks()[0];
    const dead = !track || track.readyState === 'ended' || (this.rec && this.rec.state === 'inactive');
    if (dead) {
      this.interrupt('Saliste de la app o bloqueaste el teléfono y iOS detuvo el micrófono.');
    } else if (away > 1500 && this.state === 'recording') {
      this.dispatchEvent(new CustomEvent('warning', { detail: { message: `Saliste de la app ${Math.round(away / 1000)} s. Ese rato pudo quedar en silencio.` } }));
    }
    if (this.state === 'recording' || this.state === 'paused') this.wakeLock.acquire();
  }

  _onPageHide() {
    try { if (this.rec && this.rec.state === 'recording') this.rec.requestData(); } catch { /* ignorar */ }
  }
}

/**
 * Al abrir la app: si quedaron segmentos "abiertos" (iOS mató la app mientras
 * grababa), une sus trozos y marca la clase como interrumpida.
 * Devuelve cuántos segmentos se recuperaron.
 */
export async function recoverOpenRecordings() {
  const run = async () => {
    const open = await db.getAll('segments', 'status', 'open');
    let recovered = 0;
    const touchedClasses = new Set();
    for (const seg of open) {
      const saved = await db.finalizeSegment(seg.id, { status: 'recovered' });
      if (saved) recovered++;
      touchedClasses.add(seg.classId);
    }
    for (const classId of touchedClasses) {
      const cls = await db.get('classes', classId);
      if (!cls) continue;
      const segs = await db.getSegmentsOfClass(classId);
      cls.durationMs = segs.reduce((n, s) => n + (s.durationMs || 0), 0);
      if (cls.status === 'recording') cls.status = 'interrupted';
      cls.endedAt = cls.endedAt || Date.now();
      await db.put('classes', cls);
    }
    // Clases marcadas "recording" sin segmentos abiertos (cierre a mitad de stop).
    for (const cls of await db.getAll('classes', 'status', 'recording')) {
      if (touchedClasses.has(cls.id)) continue;
      const segs = await db.getSegmentsOfClass(cls.id);
      cls.durationMs = segs.reduce((n, s) => n + (s.durationMs || 0), 0);
      cls.status = 'interrupted';
      cls.endedAt = cls.endedAt || Date.now();
      await db.put('classes', cls);
    }
    return recovered;
  };
  if (navigator.locks) {
    // Si otra pestaña está grabando, no tocamos nada.
    return navigator.locks.request(LOCK_NAME, { ifAvailable: true }, (lock) => (lock ? run() : 0));
  }
  return run();
}
