import * as db from '../db.js';
import { h, icon, fmtDuration, fmtBytes, fmtDate, fmtTime, confirmDialog, toast } from '../ui.js';
import { session } from '../session.js';
import { capitalize } from './home.js';

const STATUS_LABEL = { saved: 'Guardado', recovered: 'Recuperado tras un corte', open: 'Grabando…' };

export async function render({ id }) {
  const cls = await db.get('classes', id);
  if (!cls) {
    return h('div', { class: 'page empty' }, h('p', {}, 'Esta clase ya no existe.'), h('a', { class: 'btn btn-ghost', href: '#/' }, 'Volver'));
  }
  const subject = await db.get('subjects', cls.subjectId);
  const segs = await db.getSegmentsOfClass(id);
  const urls = [];
  const live = session.classId === id;

  const segList = h('ol', { class: 'segments' }, await Promise.all(segs.map(async (s) => {
    let player = null;
    if (s.status !== 'open') {
      const data = await db.getSegmentAudio(s.id);
      if (data) {
        const url = URL.createObjectURL(new Blob([data], { type: s.mime || 'audio/mp4' }));
        urls.push(url);
        player = h('audio', { controls: true, preload: 'metadata', src: url });
      }
    }
    return h('li', { class: 'segment', dataset: { status: s.status } },
      h('div', { class: 'segment-head' },
        h('span', { class: 'segment-n' }, `Parte ${s.index + 1}`),
        h('span', { class: 'mono muted' }, `${s.durationApprox ? '≈ ' : ''}${fmtDuration(s.startOffsetMs || 0)} – ${fmtDuration((s.startOffsetMs || 0) + (s.durationMs || 0))}`),
        h('span', { class: 'muted small segment-size' }, `${fmtBytes(s.sizeBytes)} · ${s.ext}`)),
      s.status === 'recovered' ? h('p', { class: 'badge badge-warn' }, STATUS_LABEL.recovered) : null,
      player);
  })));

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
      ? h('div', { class: 'card card-alert' }, h('p', {}, 'Esta grabación se interrumpió. Las partes guardadas están abajo y se pueden transcribir igual.'))
      : null,
    h('section', { class: 'section' },
      h('h2', { class: 'section-title' }, 'Audio'),
      segs.length ? segList : h('p', { class: 'muted' }, 'Sin audio.')),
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

  return { el, cleanup: () => urls.forEach((u) => URL.revokeObjectURL(u)) };
}
