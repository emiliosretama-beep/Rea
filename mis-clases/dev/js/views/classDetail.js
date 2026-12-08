import * as db from '../db.js';
import { h, icon, fmtDuration, fmtBytes, fmtDate, fmtTime, confirmDialog, toast } from '../ui.js';
import { session } from '../session.js';
import { capitalize } from './home.js';

const STATUS_LABEL = { saved: 'Guardado', recovered: 'Recuperado tras un corte', open: 'Grabando…' };
const MARK_LEAD_S = 5; // al tocar una marca, reproducir desde 5 s antes

export async function render({ id }) {
  const cls = await db.get('classes', id);
  if (!cls) {
    return h('div', { class: 'page empty' }, h('p', {}, 'Esta clase ya no existe.'), h('a', { class: 'btn btn-ghost', href: '#/' }, 'Volver'));
  }
  const subject = await db.get('subjects', cls.subjectId);
  const segs = await db.getSegmentsOfClass(id);
  const urls = [];
  const live = session.classId === id;
  const players = new Map(); // segmentId → { li, audio }
  const files = []; // File listos para compartir (Safari exige compartir justo al tocar)

  const segList = h('ol', { class: 'segments' }, await Promise.all(segs.map(async (s) => {
    let player = null;
    if (s.status !== 'open') {
      const data = await db.getSegmentAudio(s.id);
      if (data) {
        const type = (s.mime || 'audio/mp4').split(';')[0];
        const blob = new Blob([data], { type });
        const url = URL.createObjectURL(blob);
        urls.push(url);
        player = h('audio', { controls: true, preload: 'metadata', src: url });
        files.push(new File([blob], fileName(subject, cls, s), { type, lastModified: s.savedAt || s.startedAt }));
      }
    }
    const li = h('li', { class: 'segment', dataset: { status: s.status, index: s.index } },
      h('div', { class: 'segment-head' },
        h('span', { class: 'segment-n' }, `Parte ${s.index + 1}`),
        h('span', { class: 'mono muted' }, `${s.durationApprox ? '≈ ' : ''}${fmtDuration(s.startOffsetMs || 0)} – ${fmtDuration((s.startOffsetMs || 0) + (s.durationMs || 0))}`),
        h('span', { class: 'muted small segment-size' }, `${fmtBytes(s.sizeBytes)} · ${s.ext}`)),
      s.status === 'recovered' ? h('p', { class: 'badge badge-warn' }, STATUS_LABEL.recovered) : null,
      player);
    players.set(s.id, { li, audio: player });
    return li;
  })));

  // ---------- Momentos importantes ----------
  const marksSection = h('section', { class: 'section', id: 'marks' });
  const paintMarks = (marks) => {
    const sorted = [...(marks || [])].sort((a, b) => a.atMs - b.atMs);
    marksSection.replaceChildren(
      h('h2', { class: 'section-title' }, 'Momentos importantes'),
      sorted.length
        ? h('ul', { class: 'marks' }, sorted.map((m) => h('li', { class: 'mark-chip' },
          h('button', { class: 'mark-play', 'aria-label': `Escuchar desde ${fmtDuration(m.atMs)}`, onclick: () => playFrom(m.atMs) },
            icon('star', 16), fmtDuration(m.atMs)),
          live ? null : h('button', { class: 'mark-del', 'aria-label': `Quitar marca ${fmtDuration(m.atMs)}`, onclick: () => removeMark(m.id) }, icon('close', 16)))))
        : h('p', { class: 'muted' }, 'Mientras grabas, toca "Importante" cuando el profe diga algo clave (examen, entrega, "esto viene"). Aquí aparecerá ese minuto.'),
    );
  };
  paintMarks(cls.marks);

  async function removeMark(markId) {
    const updated = await db.update('classes', id, (c) => ({ ...c, marks: (c.marks || []).filter((m) => m.id !== markId) }));
    paintMarks(updated && updated.marks);
  }

  function playFrom(atMs) {
    const seg = segs.find((s) => atMs >= (s.startOffsetMs || 0) && atMs < (s.startOffsetMs || 0) + (s.durationMs || 0))
      || segs[segs.length - 1];
    const p = seg && players.get(seg.id);
    if (!p || !p.audio) return toast('Esa parte todavía no tiene audio.');
    for (const other of players.values()) {
      other.li.classList.remove('is-target');
      if (other.audio && other.audio !== p.audio) other.audio.pause();
    }
    p.li.classList.add('is-target');
    p.audio.currentTime = Math.max(0, (atMs - (seg.startOffsetMs || 0)) / 1000 - MARK_LEAD_S);
    p.audio.play().catch(() => {});
    p.li.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  // ---------- Guardar en Archivos ----------
  const saveCard = files.length && !live ? h('section', { class: 'card save-card' },
    h('h2', { class: 'card-title' }, 'Copia de seguridad'),
    h('p', { class: 'muted' }, `Guarda ${files.length === 1 ? 'el audio' : `las ${files.length} partes`} en tu iPhone: en el menú que se abre, elige "Guardar en Archivos".`),
    h('button', { class: 'btn btn-primary', id: 'btn-save-audio', onclick: () => saveAudio(files, cls.title) }, icon('share', 20), 'Guardar audio en Archivos'))
    : null;

  const el = h('div', { class: 'page' },
    h('a', { class: 'back', href: '#/' }, icon('back', 18), 'Clases'),
    h('header', { class: 'class-head', style: { '--dot': subject ? subject.color : 'var(--graphite)' } },
      h('p', { class: 'eyebrow' }, h('span', { class: 'dot', 'aria-hidden': 'true' }), subject ? subject.name : 'Sin materia'),
      h('h1', { class: 'page-title' }, cls.title),
      h('p', { class: 'muted' }, `${capitalize(fmtDate(cls.startedAt))}, ${fmtTime(cls.startedAt)}`),
      h('p', { class: 'meta' },
        h('span', { class: 'mono' }, fmtDuration(cls.durationMs)),
        h('span', {}, `${segs.length} ${segs.length === 1 ? 'parte' : 'partes'}`))),
    live ? h('a', { class: 'btn btn-rec', href: '#/grabar' }, h('span', { class: 'rec-dot live', 'aria-hidden': 'true' }), 'Esta clase se está grabando') : null,
    cls.status === 'interrupted' && !live
      ? h('div', { class: 'card card-alert' }, h('p', {}, cls.importIncomplete
        ? 'La importación quedó a medias. Las partes guardadas están abajo; para tener la clase completa, vuelve a importar el archivo.'
        : 'Esta grabación se interrumpió. Las partes guardadas están abajo y se pueden transcribir igual.'))
      : null,
    cls.source === 'import' && cls.fileName ? h('p', { class: 'muted small' }, `Importada de "${cls.fileName}"`) : null,
    marksSection,
    h('section', { class: 'section' },
      h('h2', { class: 'section-title' }, 'Audio'),
      segs.length ? segList : h('p', { class: 'muted' }, 'Sin audio.')),
    saveCard,
    h('section', { class: 'card card-soon' },
      h('h2', { class: 'card-title' }, 'Transcripción y apuntes'),
      h('p', { class: 'muted' }, 'Llegan en las fases 3 y 4.')),
    live ? null : h('button', { class: 'btn btn-danger-ghost', id: 'btn-delete-class', onclick: async () => {
      if (!(await confirmDialog('¿Borrar esta clase?', 'Se borrará el audio de todas sus partes. No se puede deshacer.', 'Borrar', 'danger'))) return;
      await db.deleteClass(id);
      toast('Clase borrada.');
      location.hash = '#/';
    } }, icon('trash', 18), 'Borrar clase'),
  );

  return {
    el,
    cleanup: () => {
      for (const p of players.values()) if (p.audio) p.audio.pause();
      urls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}

/** "Historia 2026-12-08 0815 parte 1.m4a" (sin caracteres que iOS no acepta). */
function fileName(subject, cls, seg) {
  const d = new Date(cls.startedAt);
  const p = (n) => String(n).padStart(2, '0');
  const stamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}${p(d.getMinutes())}`;
  const base = `${subject ? subject.name : 'Clase'} ${stamp} parte ${seg.index + 1}`;
  return base.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').replace(/\s+/g, ' ').trim() + '.' + (seg.ext || 'audio');
}

/**
 * Abre el menú de compartir de iOS con los archivos. Debe llamarse
 * directamente desde el toque (sin esperas antes), o Safari lo bloquea.
 */
function saveAudio(files, title) {
  if (navigator.canShare && navigator.canShare({ files })) {
    navigator.share({ files, title }).catch((err) => {
      if (err && err.name === 'AbortError') return; // cancelaste el menú
      downloadFiles(files);
    });
    return;
  }
  downloadFiles(files);
}

/** Respaldo cuando no hay menú de compartir: descarga cada archivo. */
function downloadFiles(files) {
  for (const f of files) {
    const url = URL.createObjectURL(f);
    const a = h('a', { href: url, download: f.name, hidden: true });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
  toast(files.length === 1 ? 'Descargando el audio…' : `Descargando ${files.length} archivos…`);
}
