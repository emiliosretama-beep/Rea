// Fotos del pizarrón dentro de una clase: galería, visor y lectura con IA.

import * as db from '../db.js';
import { h, icon, fmtDuration, toast, dialog, confirmDialog } from '../ui.js';
import {
  photosEvents, pickPhoto, savePhoto, removePhoto, movePhoto, readPhoto, readingState, guessAtMs, parseClock,
} from '../photos.js';

/** Miniatura tocable (galería y transcripción). */
export function photoThumb(photo, onOpen, cls = 'photo-thumb') {
  const t = fmtDuration(photo.atMs);
  const st = readingState(photo);
  return h('button', { class: cls, type: 'button', dataset: { id: photo.id }, 'aria-label': `Foto del pizarrón, minuto ${t}`, onclick: () => onOpen(photo) },
    h('img', { src: photo.thumb, alt: '', width: 120, height: Math.round(120 * (photo.height / photo.width || 0.75)), loading: 'lazy', decoding: 'async' }),
    h('span', { class: 'photo-time mono' }, t),
    st.status === 'done' && !st.illegible ? h('span', { class: 'photo-badge' }, icon('text', 12), 'Texto') : null);
}

/** Pide el minuto (mm:ss). Devuelve ms, o null si cancelas. */
async function askMinute(title, atMs, maxMs) {
  const input = h('input', { type: 'text', inputmode: 'numeric', id: 'photo-minute', value: fmtDuration(atMs), autocomplete: 'off', pattern: '[0-9:]*', 'aria-describedby': 'photo-minute-hint' });
  for (;;) {
    const ok = await dialog({
      title,
      body: [
        h('label', { class: 'field' }, h('span', {}, 'Minuto de la clase (mm:ss)'), input),
        h('p', { class: 'muted small', id: 'photo-minute-hint' }, maxMs ? `La clase dura ${fmtDuration(maxMs)}.` : 'Ejemplo: 12:30'),
      ],
      buttons: [{ label: 'Cancelar', value: false, kind: 'ghost' }, { label: 'Guardar', value: true, kind: 'primary' }],
    });
    if (!ok) return null;
    const ms = parseClock(input.value);
    if (ms != null) return maxMs ? Math.min(ms, maxMs) : ms;
    toast('Escribe el minuto como 12:30.', { kind: 'warn' });
  }
}

/**
 * Sección "Pizarrón" de una clase.
 * Devuelve { el, list() (fotos actuales), open(photo), cleanup() }.
 * onChange se llama cuando cambian las fotos (para repintar la transcripción).
 */
export async function photosSection({ cls, playFrom, onChange = () => {} }) {
  let photos = await db.getPhotosOfClass(cls.id);
  const el = h('section', { class: 'section', id: 'photos' });
  let viewer = null; // { photoId, paint() }

  function paint() {
    el.replaceChildren(
      h('div', { class: 'section-head' },
        h('h2', { class: 'section-title' }, 'Pizarrón'),
        h('button', { class: 'btn btn-ghost btn-sm', id: 'btn-add-photo', type: 'button', onclick: addFromLibrary }, icon('image', 18), 'Agregar foto')),
      photos.length
        ? h('ul', { class: 'photo-grid', id: 'photo-grid' }, photos.map((p) => h('li', {}, photoThumb(p, open))))
        : h('p', { class: 'muted small' }, 'Mientras grabas, toca "Foto" y la foto del pizarrón queda en ese minuto de la clase. También puedes agregar fotos que ya tengas.'),
    );
  }

  function addFromLibrary() {
    // pickPhoto va directo en el toque (Safari solo abre el selector así).
    pickPhoto({ camera: false }).then(async (file) => {
      if (!file) return;
      const atMs = await askMinute('¿En qué minuto va la foto?', guessAtMs(file.lastModified, cls), cls.durationMs || 0);
      if (atMs == null) return;
      try {
        const rec = await savePhoto(file, { classId: cls.id, atMs, source: 'fototeca' });
        toast(`Foto guardada en ${fmtDuration(rec.atMs)}.`, { kind: 'ok' });
      } catch (err) {
        toast(err.message, { kind: 'warn', ms: 6000 });
      }
    });
  }

  async function refresh() {
    photos = await db.getPhotosOfClass(cls.id);
    paint();
    onChange();
    if (viewer) viewer.paint();
  }
  const onPhotos = (e) => { if (e.detail && e.detail.classId === cls.id) refresh(); };
  photosEvents.addEventListener('change', onPhotos);

  // ---------- Visor ----------
  async function open(photo) {
    const buf = await db.getPhotoBlob(photo.id);
    const url = buf ? URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' })) : null;
    const readBox = h('div', { class: 'photo-reading stack', id: 'photo-reading', 'aria-live': 'polite' });
    const timeLabel = h('span', { class: 'mono' });
    const dlg = h('dialog', { class: 'photo-viewer', id: 'photo-viewer', 'aria-label': 'Foto del pizarrón' },
      h('div', { class: 'photo-viewer-inner' },
        h('header', { class: 'photo-viewer-head' },
          h('p', { class: 'photo-viewer-title' }, icon('camera', 18), timeLabel),
          h('button', { class: 'icon-btn', id: 'btn-photo-close', type: 'button', 'aria-label': 'Cerrar', onclick: () => dlg.close() }, icon('close', 22))),
        h('img', { class: 'photo-full', src: url || photo.thumb, alt: 'Foto del pizarrón', width: photo.width, height: photo.height }),
        h('div', { class: 'btn-row photo-actions' },
          h('button', { class: 'btn btn-primary btn-sm', id: 'btn-photo-play', type: 'button', onclick: () => { const p = current(); dlg.close(); if (p) playFrom(p.atMs, 2); } }, icon('play', 18), 'Escuchar ese momento'),
          h('button', { class: 'btn btn-ghost btn-sm', id: 'btn-photo-move', type: 'button', onclick: moveIt }, icon('edit', 18), 'Cambiar minuto'),
          h('button', { class: 'btn btn-danger-ghost btn-sm', id: 'btn-photo-delete', type: 'button', onclick: deleteIt }, icon('trash', 18), 'Borrar')),
        readBox));
    const current = () => photos.find((p) => p.id === photo.id);

    function paintViewer() {
      const p = current();
      if (!p) { dlg.close(); return; }
      timeLabel.textContent = `Minuto ${fmtDuration(p.atMs)}`;
      const st = readingState(p);
      const readBtn = (label, id = 'btn-read-photo') => h('button', { class: 'btn btn-ghost btn-sm', id, type: 'button', onclick: () => readIt() }, icon('text', 18), label);
      if (st.status === 'working') {
        readBox.replaceChildren(h('p', { class: 'tr-line', role: 'status' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), 'Leyendo el pizarrón con IA…'));
      } else if (st.status === 'done') {
        readBox.replaceChildren(
          h('h3', { class: 'photo-reading-title' }, 'Lo que dice'),
          st.illegible
            ? h('p', { class: 'muted' }, 'La IA no alcanzó a leer nada en esta foto.')
            : h('p', { class: 'photo-text', id: 'photo-text' }, st.text),
          h('div', { class: 'btn-row' },
            st.illegible ? null : h('button', { class: 'btn btn-ghost btn-sm', id: 'btn-photo-copy', type: 'button', onclick: () => copyText(st.text) }, icon('copy', 18), 'Copiar'),
            readBtn('Volver a leer', 'btn-reread-photo')),
          h('p', { class: 'muted small' }, 'Leído por IA: revisa números y nombres contra la foto.'));
      } else if (st.status === 'error') {
        readBox.replaceChildren(
          h('p', { class: 'inline-alert card-alert', role: 'alert' }, st.message),
          st.kind === 'auth' ? h('a', { class: 'btn btn-primary btn-sm', href: '#/ajustes' }, 'Ir a Ajustes') : readBtn(st.kind === 'rate' && st.retryAfterS ? `Reintentar (espera ${Math.ceil(st.retryAfterS)} s)` : 'Reintentar'));
      } else {
        readBox.replaceChildren(
          h('p', { class: 'muted small' }, 'Puedes pasar a texto lo que dice el pizarrón con IA (Groq). Así también aparece en el buscador. Usa un poco de tu límite gratis.'),
          readBtn('Leer con IA'));
      }
    }

    async function readIt() {
      try {
        await readPhoto(photo.id);
      } catch {
        // El error ya quedó en la foto y se muestra en el visor; la foto no se toca.
      }
    }

    async function moveIt() {
      const p = current();
      if (!p) return;
      const ms = await askMinute('Cambiar minuto', p.atMs, cls.durationMs || 0);
      if (ms != null) await movePhoto(p, ms);
    }

    async function deleteIt() {
      const p = current();
      if (!p) return;
      if (!(await confirmDialog('¿Borrar esta foto?', 'Se borra solo la foto; el audio y el texto de la clase no cambian.', 'Borrar', 'danger'))) return;
      dlg.close();
      await removePhoto(p);
      toast('Foto borrada.');
    }

    viewer = { photoId: photo.id, paint: paintViewer };
    dlg.addEventListener('close', () => {
      viewer = null;
      dlg.remove();
      if (url) URL.revokeObjectURL(url);
    });
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    paintViewer();
    document.body.append(dlg);
    dlg.showModal();
  }

  paint();
  return {
    el,
    list: () => photos,
    open,
    cleanup() {
      photosEvents.removeEventListener('change', onPhotos);
      const d = document.getElementById('photo-viewer');
      if (d) d.close();
    },
  };
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(
    () => toast('Texto copiado.', { kind: 'ok' }),
    () => toast('No se pudo copiar. Mantén el dedo sobre el texto para copiarlo.', { kind: 'warn' }),
  );
}
