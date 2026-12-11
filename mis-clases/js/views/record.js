import * as db from '../db.js';
import { h, icon, fmtDuration, toast, dialog, confirmDialog } from '../ui.js';
import { session, startClass, continueClass, finishClass, isActive, addMark, addJot } from '../session.js';
import { cleanJot, JOT_MAX } from '../jots.js';
import { recordingSupported } from '../recorder.js';
import { getSchedule } from '../schedule.js';
import { slotAt, slotRange, suggestTitle } from '../scheduleCore.js';
import { pickPhoto, savePhoto, photosEvents } from '../photos.js';

// Color original de cada <meta theme-color>, anotado la primera vez (un redibujo puede ocurrir con la pantalla negra puesta).
const themeBase = new WeakMap();

export async function render(params) {
  const root = h('div', { class: 'page page-record' });
  let paintToken = 0;
  let stopView = null;
  let blackMode = false; // sobrevive a los redibujos (p. ej. un aviso)

  // Cada redibujo cancela el anterior (medidor, reloj y oyentes) para no dejar nada corriendo.
  const paint = async () => {
    const token = ++paintToken;
    const view = isActive() ? await activeView() : { el: await setupView(params), stop() {} };
    if (token !== paintToken) { view.stop(); return; }
    if (stopView) stopView();
    stopView = view.stop;
    root.replaceChildren(view.el);
    if (view.mounted) view.mounted();
  };

  // ---------- Antes de grabar ----------
  async function setupView({ materia } = {}) {
    const subjects = (await db.getAll('subjects')).sort((a, b) => a.name.localeCompare(b.name, 'es'));
    if (!recordingSupported()) {
      return h('div', { class: 'card card-alert' }, h('h1', {}, 'Este navegador no puede grabar'), h('p', {}, 'Abre Mis Clases en Safari actualizado (iOS 14.5 o más nuevo).'));
    }
    if (!subjects.length) {
      return h('div', { class: 'empty' },
        h('h1', { class: 'page-title' }, 'Grabar clase'),
        h('p', {}, 'Para grabar, primero crea una materia. Así cada clase queda en su lugar y sabremos si es en español o en francés.'),
        h('a', { class: 'btn btn-primary btn-lg', href: '#/materias' }, icon('plus'), 'Crear materia'));
    }
    // Horario: si no vienes de una materia, se elige la de esta hora y se sugiere el título.
    const [slots, classes] = await Promise.all([getSchedule(), db.getAll('classes')]);
    const now = new Date();
    const slot = slotAt(slots, now);
    const pick = materia || (slot && slot.subjectId) || null;
    const select = h('select', { id: 'rec-subject', required: true },
      subjects.map((s) => h('option', { value: s.id, selected: s.id === pick }, s.name)));
    let touched = false;
    const title = h('input', { id: 'rec-title', type: 'text', placeholder: 'Opcional: tema de hoy', autocomplete: 'off', maxLength: 120,
      oninput: () => { touched = true; }, onfocus: (e) => { if (!touched) e.target.select(); } });
    const suggest = () => { if (!touched) title.value = suggestTitle({ subjectId: select.value, classes, now }); };
    select.addEventListener('change', suggest);
    suggest();
    const slotSubject = slot ? subjects.find((s) => s.id === slot.subjectId) : null;
    const hint = slot && !materia && slotSubject
      ? h('p', { class: 'muted small rec-hint', id: 'rec-schedule-hint' }, icon('calendar', 16), `Según tu horario: ${slotSubject.name}, ${slotRange(slot)}.`)
      : !slots.length
        ? h('p', { class: 'muted small rec-hint', id: 'rec-schedule-hint' }, h('a', { href: '#/horario' }, 'Agrega tu horario'), ' y la materia se elegirá sola.')
        : null;
    const startBtn = h('button', { class: 'btn btn-rec btn-glass glass btn-lg', type: 'submit' }, h('span', { class: 'rec-dot', 'aria-hidden': 'true' }), 'Empezar a grabar');

    const form = h('form', { class: 'stack', onsubmit: async (e) => {
      e.preventDefault();
      const ok = await askConsent();
      if (!ok) return;
      startBtn.disabled = true;
      startBtn.lastChild.textContent = 'Abriendo micrófono…';
      try {
        await startClass({ subjectId: select.value, title: title.value.trim() });
        const wl = session.recorder.wakeLock.status;
        if (wl !== 'on') toast('No se pudo mantener la pantalla encendida. Pon Bloqueo automático en "Nunca" mientras grabas.', { kind: 'warn', ms: 7000 });
      } catch (err) {
        startBtn.disabled = false;
        startBtn.lastChild.textContent = 'Empezar a grabar';
        dialog({ title: 'No se pudo empezar', body: err.message, buttons: [{ label: 'Entendido', value: true, kind: 'primary' }] });
      }
    } },
    h('label', { class: 'field' }, h('span', {}, 'Materia'), select),
    hint,
    h('label', { class: 'field' }, h('span', {}, 'Tema'), title),
    startBtn,
    );

    return h('div', { class: 'stack' },
      h('h1', { class: 'page-title' }, 'Grabar clase'),
      form,
      h('a', { class: 'btn btn-ghost', id: 'link-import', href: `#/importar${materia ? `?materia=${encodeURIComponent(materia)}` : ''}` }, icon('plus', 18), 'Importar audio de Notas de Voz'),
      h('aside', { class: 'card card-note' },
        h('h2', {}, icon('alert', 18), 'Mientras grabas'),
        h('ul', {},
          h('li', {}, 'Deja Mis Clases abierta. Si bloqueas el iPhone o cambias de app, iOS apaga el micrófono.'),
          h('li', {}, 'Si pasa, lo grabado hasta ese momento ya está guardado: cada 3 segundos se escribe en tu dispositivo.'),
          h('li', {}, 'La pantalla se mantiene encendida sola; si no se puede, verás un aviso.'),
          h('li', {}, '¿Clase de más de una hora o muy importante? Lo más seguro es grabarla con Notas de Voz, que sigue grabando con el teléfono bloqueado, e importarla aquí.')),
      ),
    );
  }

  async function askConsent() {
    if (!(await db.getSetting('askPermission', true))) return true;
    return dialog({
      title: 'Antes de grabar',
      body: [
        '¿Tu profe sabe que vas a grabar la clase? Grabar sin permiso puede ir contra las reglas de tu escuela.',
        'Después, Safari te pedirá acceso al micrófono: elige "Permitir".',
      ],
      buttons: [
        { label: 'Cancelar', value: false, kind: 'ghost' },
        { label: 'Sí, tengo permiso', value: true, kind: 'primary' },
      ],
    });
  }

  // ---------- Grabando / en pausa / interrumpida ----------
  async function activeView() {
    const rec = session.recorder;
    const cls = await db.get('classes', session.classId);
    const subject = cls && (await db.get('subjects', cls.subjectId));
    const interrupted = !!session.interruption;
    const paused = rec.state === 'paused';

    const timer = h('div', { class: 'timer mono', role: 'timer', 'aria-live': 'off' }, fmtDuration(interrupted ? session.interruption.elapsedMs : rec.elapsedMs));
    const meter = h('div', { class: 'meter', 'aria-hidden': 'true' }, Array.from({ length: 28 }, () => h('i')));
    const segInfo = h('p', { class: 'board-hint', id: 'seg-info' });
    const savedInfo = h('p', { class: 'saved-info', id: 'saved-info' });

    const viewListeners = []; // se quitan al desmontar ESTA vista
    const updateInfo = async () => {
      const segs = await db.getSegmentsOfClass(session.classId);
      const done = segs.filter((s) => s.status !== 'open').length;
      segInfo.textContent = interrupted
        ? `${done} ${done === 1 ? 'segmento guardado' : 'segmentos guardados'}`
        : `Segmento ${segs.length} · ${done} ${done === 1 ? 'guardado' : 'guardados'}`;
    };
    updateInfo();

    const statusLine = h('p', { class: 'board-status' },
      interrupted ? 'Grabación interrumpida' : paused ? 'En pausa' : rec.state === 'stopping' ? 'Guardando…' : h('span', {}, h('span', { class: 'rec-dot live', 'aria-hidden': 'true' }), 'Grabando'));

    let controls;
    if (interrupted) {
      controls = h('div', { class: 'board-actions' },
        h('button', { class: 'btn btn-chalk btn-lg', id: 'btn-continue', onclick: async (e) => {
          const btn = e.currentTarget; // después de un await ya es null
          btn.disabled = true;
          try { await continueClass(); } catch (err) {
            btn.disabled = false;
            dialog({ title: 'No se pudo seguir', body: err.message });
          }
        } }, icon('mic'), 'Seguir grabando'),
        h('button', { class: 'btn btn-ghost-light', id: 'btn-finish', onclick: finish }, 'Terminar clase'));
    } else {
      controls = h('div', { class: 'board-actions' },
        h('button', { class: 'btn btn-chalk btn-lg', id: 'btn-pause', disabled: rec.state === 'stopping', onclick: () => (paused ? rec.resume() : rec.pause()) },
          icon(paused ? 'play' : 'pause'), paused ? 'Reanudar' : 'Pausar'),
        h('button', { class: 'btn btn-ghost-light', id: 'btn-stop', disabled: rec.state === 'stopping', onclick: async () => {
          if (await confirmDialog('¿Terminar la clase?', 'Se guardará el último segmento. Luego podrás transcribirla.', 'Terminar')) finish();
        } }, icon('stop', 18), 'Terminar'),
        markButton('btn btn-mark btn-lg', 'btn-mark', viewListeners),
        photoButton('btn btn-photo btn-lg', 'btn-photo', viewListeners),
        jotButton('btn btn-jot btn-lg', 'btn-jot', viewListeners));
    }

    const board = h('section', { class: `board board-live${interrupted ? ' is-interrupted' : ''}${paused ? ' is-paused' : ''}` },
      h('div', { class: 'board-top' },
        h('p', { class: 'board-date' }, subject ? subject.name : ''),
        interrupted ? null : h('button', { class: 'btn-dark-mode', id: 'btn-black', onclick: () => enterBlack() }, icon('moon', 18), 'Pantalla negra')),
      h('h1', { class: 'board-title' }, cls ? cls.title : 'Clase'),
      statusLine,
      timer,
      interrupted ? null : meter,
      segInfo,
      interrupted ? null : savedInfo,
      controls,
    );

    const notices = [];
    if (interrupted) {
      notices.push(h('div', { class: 'card card-alert', role: 'alert' },
        h('h2', {}, icon('alert', 18), 'Se cortó la grabación'),
        h('p', {}, session.interruption.reason),
        h('p', {}, `Lo grabado hasta ${fmtDuration(session.interruption.elapsedMs)} está guardado. Toca "Seguir grabando" para continuar en esta misma clase.`)));
    } else {
      if (session.warning) notices.push(h('div', { class: 'card card-alert', role: 'alert' }, h('p', {}, session.warning)));
      notices.push(h('p', { class: 'keep-open' }, icon('alert', 16), 'No bloquees el teléfono ni cambies de app.'));
    }

    // ---------- Pantalla negra (OLED: el negro apaga los píxeles) ----------
    const blackTimer = h('p', { class: 'blackout-timer mono' }, timer.textContent);
    const overlay = interrupted ? null : h('div', {
      class: 'blackout', id: 'blackout', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Pantalla negra. Toca para volver.',
      onclick: (e) => { if (!e.target.closest('.blackout-mark')) exitBlack(); },
    },
    h('div', { class: 'blackout-center' },
      blackTimer,
      h('p', { class: 'blackout-status' },
        paused ? 'En pausa' : h('span', {}, h('span', { class: 'rec-dot live', 'aria-hidden': 'true' }), 'Grabando')),
      session.warning ? h('p', { class: 'blackout-warn', role: 'alert' }, session.warning) : null),
    markButton('blackout-mark', 'btn-mark-black', viewListeners),
    h('p', { class: 'blackout-hint' }, 'Toca la pantalla para volver'));

    let shiftTimer = 0;
    // 0.16: hay un theme-color por tema (claro/oscuro); se tiñen todos y se restauran sus valores originales.
    const themeMetas = [...document.querySelectorAll('meta[name="theme-color"]')];
    themeMetas.forEach((m) => { if (!themeBase.has(m)) themeBase.set(m, m.getAttribute('content')); });
    function enterBlack() {
      if (!overlay) return;
      blackMode = true;
      document.body.append(overlay);
      themeMetas.forEach((m) => m.setAttribute('content', '#000000'));
      stopLoop();
      // Mover el reloj unos píxeles cada minuto para no marcar la pantalla.
      shiftTimer = setInterval(() => {
        const dx = Math.round((Math.random() - 0.5) * 40);
        const dy = Math.round((Math.random() - 0.5) * 60);
        overlay.firstChild.style.transform = `translate(${dx}px, ${dy}px)`;
      }, 60_000);
    }
    function exitBlack({ keepMode = false } = {}) {
      if (!keepMode) blackMode = false;
      clearInterval(shiftTimer);
      if (overlay) overlay.remove();
      themeMetas.forEach((m) => m.setAttribute('content', themeBase.get(m)));
      if (!keepMode) startLoop();
    }

    // ---------- Reloj y medidor ----------
    let raf = 0;
    let offTick = null;
    const bars = [...meter.children];
    const history = new Array(bars.length).fill(0);
    let last = 0;
    const loop = (t) => {
      raf = requestAnimationFrame(loop);
      if (t - last < 90) return; // ~11 fps basta y ahorra batería
      last = t;
      history.shift();
      history.push(rec.state === 'recording' ? rec.level() : 0);
      bars.forEach((b, i) => { b.style.transform = `scaleY(${0.06 + history[i] * 0.94})`; });
      if (rec.lastChunkAt) {
        const s = Math.round((Date.now() - rec.lastChunkAt) / 1000);
        savedInfo.textContent = `Guardado en el dispositivo hace ${s} s`;
      }
    };
    function startLoop() { cancelAnimationFrame(raf); if (!interrupted) raf = requestAnimationFrame(loop); }
    function stopLoop() { cancelAnimationFrame(raf); raf = 0; }

    if (!interrupted) {
      const onTick = (e) => {
        const t = fmtDuration(e.detail.elapsedMs);
        timer.textContent = t;
        if (blackMode) blackTimer.textContent = t;
      };
      const onSeg = () => updateInfo();
      const onChunk = () => updateInfo();
      rec.addEventListener('tick', onTick);
      rec.addEventListener('segment', onSeg);
      rec.addEventListener('chunk', onChunk);
      offTick = () => {
        rec.removeEventListener('tick', onTick);
        rec.removeEventListener('segment', onSeg);
        rec.removeEventListener('chunk', onChunk);
      };
    } else {
      blackMode = false; // una interrupción siempre te saca de la pantalla negra
    }

    return {
      el: h('div', { class: 'stack' }, board, ...notices),
      mounted() {
        if (interrupted) return;
        if (blackMode) enterBlack(); else startLoop();
      },
      stop() {
        stopLoop();
        if (offTick) offTick();
        exitBlack({ keepMode: true });
        viewListeners.forEach((off) => off());
      },
    };
  }

  // ---------- Botón "Importante" ----------
  function markButton(cls, id, listeners) {
    const count = h('span', { class: 'mark-count' });
    const btn = h('button', { class: cls, id, type: 'button', onclick: async (e) => {
      e.stopPropagation();
      const res = await addMark();
      if (res) toast(`⭐ Marcado en ${fmtDuration(res.mark.atMs)}`, { ms: 1800 });
    } }, icon('star', 20), 'Importante', count);
    const paintCount = (n) => { count.textContent = n ? String(n) : ''; count.hidden = !n; };
    db.get('classes', session.classId).then((c) => paintCount((c && c.marks && c.marks.length) || 0));
    const onMark = (e) => paintCount(e.detail.count);
    session.addEventListener('mark', onMark);
    listeners.push(() => session.removeEventListener('mark', onMark));
    return btn;
  }

  // ---------- Botón "Nota" (0.15): escribir una idea en el minuto del toque ----------
  function jotButton(cls, id, listeners) {
    const count = h('span', { class: 'mark-count' });
    const btn = h('button', { class: cls, id, type: 'button', onclick: async (e) => {
      e.stopPropagation();
      const classId = session.classId;
      if (!classId) return;
      // El minuto se toma al tocar: mientras escribes, la clase sigue avanzando.
      const atMs = session.recorder ? Math.round(session.recorder.elapsedMs) : 0;
      const area = h('textarea', {
        id: 'jot-text', class: 'jot-input', rows: 4, maxLength: JOT_MAX, autofocus: true,
        placeholder: 'Lo que quieres recordar de este momento', 'aria-label': `Nota en el minuto ${fmtDuration(atMs)}`,
      });
      const ok = await dialog({
        title: `Nota en ${fmtDuration(atMs)}`,
        body: [area, h('p', { class: 'muted small' }, 'Se guarda en ese minuto de la clase. La grabación sigue mientras escribes.')],
        buttons: [{ label: 'Cancelar', value: false, kind: 'ghost', novalidate: true }, { label: 'Guardar nota', value: true, kind: 'primary' }],
      });
      if (!ok) return;
      if (!cleanJot(area.value)) { toast('La nota estaba vacía, así que no se guardó.', { kind: 'warn' }); return; }
      try {
        const res = await addJot({ classId, atMs, text: area.value });
        if (res) toast(`Nota guardada en ${fmtDuration(res.jot.atMs)}`, { ms: 1800 });
      } catch (err) {
        toast(`No se pudo guardar la nota: ${err.message}`, { kind: 'warn', ms: 6000 });
      }
    } }, icon('edit', 20), 'Nota', count);
    const paintCount = (n) => { count.textContent = n ? String(n) : ''; count.hidden = !n; };
    db.get('classes', session.classId).then((c) => paintCount((c && c.jots && c.jots.length) || 0));
    const onJot = (e) => { if (e.detail.classId === session.classId) paintCount(e.detail.count); };
    session.addEventListener('jot', onJot);
    listeners.push(() => session.removeEventListener('jot', onJot));
    return btn;
  }

  // ---------- Botón "Foto" del pizarrón (0.11) ----------
  function photoButton(cls, id, listeners) {
    const count = h('span', { class: 'mark-count' });
    const btn = h('button', { class: cls, id, type: 'button', onclick: (e) => {
      e.stopPropagation();
      // El minuto es el del toque (lo que estaba en el pizarrón), no el del disparo.
      const classId = session.classId;
      const atMs = session.recorder ? Math.round(session.recorder.elapsedMs) : 0;
      // pickPhoto va directo en el toque: Safari solo abre la cámara así.
      pickPhoto({ camera: true }).then(async (file) => {
        if (!file) return;
        try {
          const ph = await savePhoto(file, { classId, atMs, source: 'camara' });
          toast(`📷 Foto en ${fmtDuration(ph.atMs)}`, { ms: 1800 });
        } catch (err) {
          toast(err.message, { kind: 'warn', ms: 6000 });
        }
      });
    } }, icon('camera', 20), 'Foto', count);
    const paintCount = async () => {
      const n = session.classId ? (await db.getPhotosOfClass(session.classId)).length : 0;
      count.textContent = n ? String(n) : '';
      count.hidden = !n;
    };
    paintCount();
    const onPhoto = (e) => { if (e.detail && e.detail.classId === session.classId) paintCount(); };
    photosEvents.addEventListener('change', onPhoto);
    listeners.push(() => photosEvents.removeEventListener('change', onPhoto));
    return btn;
  }

  async function finish() {
    const cls = await finishClass();
    toast('Clase guardada.', { kind: 'ok' });
    location.hash = cls && cls.segmentCount ? `#/clase/${encodeURIComponent(cls.id)}` : '#/';
  }

  session.addEventListener('change', paint);
  await paint();

  return {
    el: root,
    cleanup() {
      paintToken++;
      if (stopView) stopView();
      session.removeEventListener('change', paint);
    },
  };
}
