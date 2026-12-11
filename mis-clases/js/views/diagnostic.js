// Diagnóstico (#/diagnostico): revisa si este dispositivo puede grabar,
// guardar, compartir y transcribir, y arma un informe para copiar.
// Nada se guarda. Solo la prueba con Groq sale del dispositivo, y solo si la tocas.

import * as db from '../db.js';
import { h, icon, fmtBytes, toast, confirmDialog } from '../ui.js';
import { VERSION } from '../version.js';
import { recordingSupported, pickMimeType, extForMime } from '../recorder.js';
import { getKey, testKey, transcribeAudio } from '../groq.js';
import { DEFAULT_WHISPER } from '../transcriber.js';
import { DEFAULT_NOTES_MODEL } from '../notes.js';
import { DEFAULT_VISION } from '../photos.js';
import { isActive } from '../session.js';
import { formatReport, worst, lastBackupAt, backupReminder, daysAgo } from '../health.js';

const SAMPLE_MS = 5000;
const STATUS_ICON = { ok: 'check', warn: 'alert', fail: 'close', info: 'text' };
const STATUS_TEXT = { ok: 'Bien', warn: 'Aviso', fail: 'Error', info: 'Info' };
const MB = 1024 * 1024;

export async function render() {
  const checks = []; // { id, label, status, detail }
  const list = h('ul', { class: 'diag-list', id: 'diag-list' });
  const summary = h('p', { class: 'diag-summary', id: 'diag-summary', role: 'status' }, 'Revisando…');
  const report = h('pre', { class: 'diag-report', id: 'diag-report' });

  function set(id, label, status, detail) {
    const c = { id, label, status, detail };
    const i = checks.findIndex((x) => x.id === id);
    if (i >= 0) checks[i] = c; else checks.push(c);
    const li = h('li', { class: 'diag-item', dataset: { status, id } },
      h('span', { class: 'diag-mark', title: STATUS_TEXT[status] }, icon(STATUS_ICON[status], 18), h('span', { class: 'visually-hidden' }, STATUS_TEXT[status] + ':')),
      h('div', { class: 'diag-body' }, h('p', { class: 'diag-label' }, label), h('p', { class: 'diag-detail' }, detail)));
    const old = list.querySelector(`[data-id="${id}"]`);
    if (old) old.replaceWith(li); else list.append(li);
    paintSummary();
  }

  function paintSummary() {
    const w = worst(checks);
    const nFail = checks.filter((c) => c.status === 'fail').length;
    const nWarn = checks.filter((c) => c.status === 'warn').length;
    summary.dataset.status = w;
    summary.replaceChildren(icon(STATUS_ICON[w], 20),
      w === 'ok' ? 'Todo bien en este dispositivo.'
        : [nFail ? `${nFail} ${nFail === 1 ? 'error' : 'errores'}` : '', nWarn ? `${nWarn} ${nWarn === 1 ? 'aviso' : 'avisos'}` : ''].filter(Boolean).join(' y ') + '. Abajo dice qué hacer.');
    report.textContent = formatReport({ version: VERSION, dbName: db.DB_NAME, userAgent: navigator.userAgent, checks });
  }

  // ---------- Revisiones locales (rápidas, sin internet) ----------
  async function runLocal() {
    const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    set('app', 'App instalada', standalone ? 'ok' : 'warn', standalone
      ? 'Abierta desde el ícono de inicio.'
      : 'Estás en una pestaña de Safari. Instálala (Compartir › Agregar a inicio) y usa ese ícono: tiene su propio espacio y Safari no borra tus datos.');

    set('online', 'Internet', navigator.onLine ? 'ok' : 'warn', navigator.onLine
      ? 'Hay conexión.'
      : 'Sin conexión. Puedes grabar; la transcripción espera a que vuelva internet.');

    const sw = 'serviceWorker' in navigator && navigator.serviceWorker.controller;
    set('offline', 'Funciona sin internet', sw ? 'ok' : 'warn', sw
      ? 'La app está guardada en el dispositivo.'
      : 'Todavía no. Ciérrala y ábrela otra vez con internet.');

    if (recordingSupported()) {
      set('rec', 'Grabar audio', 'ok', `Sí, en formato ${pickMimeType() || 'del sistema'}.`);
    } else {
      set('rec', 'Grabar audio', 'fail', 'Este navegador no puede grabar. Actualiza iOS o abre la app en Safari.');
    }

    let mic = null;
    try { mic = navigator.permissions ? (await navigator.permissions.query({ name: 'microphone' })).state : null; } catch { mic = null; }
    if (mic === 'granted') set('mic', 'Permiso del micrófono', 'ok', 'Concedido.');
    else if (mic === 'denied') set('mic', 'Permiso del micrófono', 'fail', 'Negado. Permítelo en los ajustes de Safari para este sitio y vuelve a abrir la app.');
    else set('mic', 'Permiso del micrófono', 'info', 'Se pide al empezar a grabar. Puedes probarlo abajo.');

    if (!('wakeLock' in navigator)) {
      set('wake', 'Pantalla encendida al grabar', 'warn', 'Este iOS no lo permite. Usa la pantalla negra al grabar o sube el bloqueo automático en Ajustes › Pantalla y brillo.');
    } else {
      try {
        const s = await navigator.wakeLock.request('screen');
        await s.release();
        set('wake', 'Pantalla encendida al grabar', 'ok', 'Funciona.');
      } catch {
        set('wake', 'Pantalla encendida al grabar', 'warn', 'iOS lo negó. Suele pasar con el modo de bajo consumo activado.');
      }
    }

    if (navigator.storage && navigator.storage.estimate) {
      const { usage = 0, quota = 0 } = await navigator.storage.estimate();
      const free = quota - usage;
      const st = free < 100 * MB ? 'fail' : free < 500 * MB ? 'warn' : 'ok';
      set('space', 'Espacio', st, `Usas ${fmtBytes(usage)}; quedan ≈ ${fmtBytes(Math.max(0, free))}.`
        + (st === 'ok' ? '' : ' Respalda con audio y borra clases viejas para liberar espacio.'));
      const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      set('persist', 'Datos protegidos', persisted ? 'ok' : 'warn', persisted
        ? 'El sistema no borrará tus clases para hacer espacio.'
        : 'Aún no. Toca "Proteger mis datos" en Ajustes › Almacenamiento.');
    } else {
      set('space', 'Espacio', 'info', 'Este navegador no informa el espacio.');
    }

    const kinds = [
      ['ics', 'calendario', 'text/calendar'],
      ['md', 'apuntes', 'text/markdown'],
      ['zip', 'respaldo', 'application/zip'],
    ];
    if (!navigator.canShare) {
      set('share', 'Compartir archivos', 'warn', 'No hay menú de compartir: los archivos se descargan a la carpeta Descargas.');
    } else {
      const res = kinds.map(([ext, what, type]) => {
        let ok = false;
        try { ok = navigator.canShare({ files: [new File(['x'], `prueba.${ext}`, { type })] }); } catch { ok = false; }
        return { ext, what, ok };
      });
      const no = res.filter((r) => !r.ok);
      set('share', 'Compartir archivos', no.length ? 'warn' : 'ok', no.length
        ? `${res.map((r) => `.${r.ext} ${r.ok ? 'sí' : 'no'}`).join(', ')}. Los que no, se descargan en lugar de abrir el menú.`
        : 'Calendario (.ics), apuntes (.md) y respaldo (.zip) abren el menú de compartir.');
    }

    const [classes, segs, notes, times] = await Promise.all([
      db.getAll('classes'), db.getAll('segments'), db.getAll('notes'), db.getSetting('backupTimes', {}),
    ]);
    const audioBytes = segs.reduce((n, s) => n + (s.sizeBytes || 0), 0);
    set('data', 'Tus datos', 'info', `${classes.length} ${classes.length === 1 ? 'clase' : 'clases'}, ${segs.length} ${segs.length === 1 ? 'parte' : 'partes'} de audio${audioBytes ? ` (≈ ${fmtBytes(audioBytes)})` : ''}.`);

    const trErr = segs.filter((s) => s.transcriptStatus === 'error').length;
    const trWait = segs.filter((s) => s.transcriptStatus === 'queued' || s.transcriptStatus === 'working').length;
    const nErr = notes.filter((n) => n.status === 'error').length;
    if (trErr || nErr) {
      set('queue', 'Transcripción y apuntes', 'warn', [
        trErr ? `${trErr} ${trErr === 1 ? 'parte' : 'partes'} sin transcribir por error` : '',
        nErr ? `${nErr} ${nErr === 1 ? 'clase' : 'clases'} sin apuntes por error` : '',
      ].filter(Boolean).join(' y ') + '. Abre la clase y toca Reintentar; nada se borró.');
    } else {
      set('queue', 'Transcripción y apuntes', 'ok', trWait ? `Sin errores; ${trWait} en espera.` : 'Sin errores.');
    }

    const last = lastBackupAt(times);
    const due = backupReminder({ classes, times });
    if (!classes.length) set('backup', 'Respaldo', 'info', 'Aún no hay clases que respaldar.');
    else if (due) set('backup', 'Respaldo', 'warn', `${last ? `El último fue ${daysAgo(last)}` : 'Nunca has respaldado'}; ${due.pending} ${due.pending === 1 ? 'clase no está' : 'clases no están'} en ningún respaldo.`);
    else set('backup', 'Respaldo', 'ok', last ? `El último fue ${daysAgo(last)}.` : 'Tus clases son recientes; respáldalas pronto.');

    const key = await getKey();
    set('key', 'Clave de Groq', key ? 'ok' : 'fail', key ? 'Guardada en este dispositivo.' : 'Falta. Escríbela en Ajustes.');
  }

  // ---------- Prueba con Groq (solo si la tocas) ----------
  const groqOut = h('div', { class: 'stack', id: 'diag-groq-out' });

  const keyBtn = h('button', { class: 'btn btn-ghost', id: 'btn-diag-key', onclick: async () => {
    keyBtn.disabled = true;
    groqOut.replaceChildren(h('p', { class: 'muted small', role: 'status' }, 'Preguntando a Groq…'));
    try {
      const ids = await testKey();
      const want = [
        await db.getSetting('whisperModel', DEFAULT_WHISPER),
        await db.getSetting('notesModel', DEFAULT_NOTES_MODEL),
      ];
      const missing = want.filter((m) => !ids.includes(m));
      set('groq', 'Conexión con Groq', missing.length ? 'warn' : 'ok', missing.length
        ? `La clave sirve, pero tu cuenta no tiene: ${missing.join(', ')}. Elige otro modelo en Ajustes.`
        : `La clave sirve y están los modelos que usas (${want.join(', ')}).`);
      const vision = await db.getSetting('visionModel', DEFAULT_VISION);
      set('vision', 'Leer fotos del pizarrón', ids.includes(vision) ? 'ok' : 'warn', ids.includes(vision)
        ? `Disponible (${vision}).`
        : `Tu cuenta no tiene ${vision}. Las fotos se guardan igual, pero no se pueden pasar a texto.`);
      groqOut.replaceChildren();
    } catch (err) {
      set('groq', 'Conexión con Groq', 'fail', err.message);
      groqOut.replaceChildren();
    } finally {
      keyBtn.disabled = false;
    }
  } }, icon('refresh', 20), 'Probar la clave');

  const recBtn = h('button', { class: 'btn btn-primary', id: 'btn-diag-rec', onclick: () => sampleTest() }, icon('mic', 20), 'Grabar 5 s y transcribir');

  async function sampleTest() {
    if (isActive()) { toast('Termina la grabación en curso antes de esta prueba.', { kind: 'warn' }); return; }
    if (!recordingSupported()) { toast('Este navegador no puede grabar.', { kind: 'warn' }); return; }
    const ok = await confirmDialog('Prueba de 5 segundos',
      'Se grabarán 5 segundos con el micrófono y se mandarán a Groq para transcribirlos. No se guarda nada. Di una frase en voz alta.', 'Empezar');
    if (!ok) return;
    recBtn.disabled = true;
    const status = h('p', { class: 'tr-line', role: 'status' }, 'Pidiendo el micrófono…');
    groqOut.replaceChildren(status);
    let blob;
    try {
      blob = await recordSample(SAMPLE_MS, (left) => { status.textContent = `Grabando… ${left} s`; });
      set('mic', 'Permiso del micrófono', 'ok', 'Concedido.');
    } catch (err) {
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      set('mic', 'Permiso del micrófono', 'fail', denied
        ? 'Negado. Permítelo en los ajustes de Safari para este sitio y vuelve a abrir la app.'
        : `No se pudo grabar: ${err.message || err.name}.`);
      groqOut.replaceChildren();
      recBtn.disabled = false;
      return;
    }
    status.textContent = `Grabado (${fmtBytes(blob.size)}). Transcribiendo con Groq…`;
    const t0 = performance.now();
    try {
      const model = await db.getSetting('whisperModel', DEFAULT_WHISPER);
      const out = await transcribeAudio({ blob, fileName: `prueba.${extForMime(blob.type)}`, model, language: 'es', timeoutMs: 60_000 });
      const secs = ((performance.now() - t0) / 1000).toFixed(1);
      const text = String((out && out.text) || '').trim();
      set('sample', 'Grabar y transcribir', text ? 'ok' : 'warn', text
        ? `Funciona: Groq tardó ${secs} s.`
        : `Groq respondió en ${secs} s, pero no oyó nada. ¿Hablaste cerca del micrófono?`);
      groqOut.replaceChildren(text
        ? h('blockquote', { class: 'diag-quote', id: 'diag-heard' }, `«${text}»`)
        : h('p', { class: 'muted small' }, 'Sin texto.'));
    } catch (err) {
      set('sample', 'Grabar y transcribir', 'fail', `La grabación funcionó; Groq no: ${err.message}`);
      groqOut.replaceChildren();
    } finally {
      recBtn.disabled = false;
    }
  }

  // ---------- Informe ----------
  const copyBtn = h('button', { class: 'btn btn-ghost', id: 'btn-diag-copy', onclick: async () => {
    try {
      await navigator.clipboard.writeText(report.textContent);
      toast('Informe copiado.', { kind: 'ok' });
    } catch {
      // Sin permiso de portapapeles: deja el texto seleccionado para copiarlo a mano.
      details.open = true;
      const r = document.createRange();
      r.selectNodeContents(report);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
      toast('Mantén el dedo sobre el texto y elige Copiar.', { kind: 'warn' });
    }
  } }, icon('copy', 20), 'Copiar informe');
  const details = h('details', { class: 'diag-details' }, h('summary', {}, 'Ver el informe'), report);

  const page = h('div', { class: 'page' },
    h('a', { class: 'back', href: '#/ajustes' }, icon('back', 18), 'Ajustes'),
    h('header', { class: 'page-head' }, h('h1', { class: 'page-title' }, 'Diagnóstico')),
    h('p', { class: 'muted' }, 'Revisa si este dispositivo puede grabar, guardar y transcribir. Nada sale de aquí, salvo la prueba con Groq si la tocas.'),
    h('section', { class: 'card stack', id: 'diag-card' }, summary, list),
    h('section', { class: 'card stack', id: 'diag-groq' },
      h('h2', { class: 'card-title' }, 'Prueba con Groq'),
      h('p', { class: 'muted small' }, 'Usa un poco de tu límite gratis. La prueba de 5 s gasta lo mismo que 10 s de clase.'),
      h('div', { class: 'btn-row' }, recBtn, keyBtn),
      groqOut),
    h('section', { class: 'card stack', id: 'diag-report-card' },
      h('h2', { class: 'card-title' }, 'Informe'),
      h('p', { class: 'muted small' }, 'Si algo falla, cópialo y mándalo. No incluye tu clave ni tus clases.'),
      copyBtn,
      details),
  );

  runLocal().catch((err) => { set('local', 'Revisión', 'fail', err.message); });
  return page;
}

/** Graba ms milisegundos y devuelve el Blob. Suelta el micrófono siempre. */
async function recordSample(ms, onTick) {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  try {
    const mime = pickMimeType();
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, audioBitsPerSecond: 48000 } : {});
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    const stopped = new Promise((resolve, reject) => {
      rec.onstop = resolve;
      rec.onerror = (e) => reject(e.error || new Error('Falló la grabación'));
    });
    rec.start(1000);
    for (let left = Math.round(ms / 1000); left > 0; left--) {
      onTick(left);
      await new Promise((r) => setTimeout(r, 1000));
    }
    rec.stop();
    await stopped;
    return new Blob(chunks, { type: rec.mimeType || mime || 'audio/mp4' });
  } finally {
    for (const t of stream.getTracks()) t.stop();
  }
}
