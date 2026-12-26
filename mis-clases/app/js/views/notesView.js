// Sección "Apuntes" de una clase: estado de la cola y los apuntes ya hechos.
import * as db from '../db.js';
import { h, icon, fmtDuration, fmtShortDate, confirmDialog } from '../ui.js';
import { notesQueue, enqueueNotes, getNotes, buildSource, NOTES_MODELS } from '../notes.js';
import { summarize } from '../transcriber.js';
import { itemCard } from './itemCard.js';
import { byDue } from '../items.js';

const BLOCKED = {
  key: 'Esperando tu clave de Groq',
  auth: 'La clave de Groq no funciona',
  offline: 'Esperando internet',
  rate: 'En pausa por el límite de Groq',
};

export async function notesSection({ cls, subject, playFrom, live }) {
  const status = h('div', { class: 'tr-status', id: 'notes-status', role: 'status' });
  const content = h('div', { class: 'notes', id: 'notes-content' });
  const el = h('section', { class: 'section', id: 'apuntes' }, h('h2', { class: 'section-title' }, 'Apuntes'), status, content);
  let token = 0;
  let contentKey = '';

  async function paint() {
    const t = ++token;
    const [rec, segs, items, src] = await Promise.all([
      getNotes(cls.id), db.getSegmentsOfClass(cls.id), db.getAll('items', 'classId', cls.id), buildSource(cls),
    ]);
    if (t !== token) return;
    paintStatus(rec, summarize(segs.filter((s) => s.status !== 'open')), src);
    const key = rec && rec.result ? `${rec.createdAt}|${items.length}` : '';
    if (key !== contentKey) {
      contentKey = key;
      content.replaceChildren(...(rec && rec.result ? renderNotes(rec, items) : []));
    }
  }

  const ask = (label, opts = {}) => h('button', { class: `btn ${opts.ghost ? 'btn-ghost' : 'btn-primary'}`, id: opts.id || 'btn-notes', onclick: async (e) => {
    const btn = e.currentTarget; // después de un await, e.currentTarget ya es null
    if (opts.confirm && !(await confirmDialog('¿Rehacer los apuntes?', 'Se reemplazan el resumen, los temas y las preguntas. Los pendientes que ya confirmaste, hiciste o descartaste se quedan como están.', 'Rehacer'))) return;
    btn.disabled = true;
    await enqueueNotes(cls.id, { force: !!opts.force });
    paint();
  } }, icon(opts.icon || 'text', 20), label);

  function paintStatus(rec, sum, src) {
    const st = notesQueue.state;
    const kids = [];
    const busy = rec && (rec.status === 'queued' || rec.status === 'working');
    if (live) {
      kids.push(h('p', { class: 'muted' }, 'Los apuntes se hacen cuando termines la clase.'));
    } else if (!rec) {
      if (!src.lines.length) {
        kids.push(h('p', { class: 'muted' }, sum.total ? 'Los apuntes se hacen cuando la clase tenga texto.' : 'No hay audio para hacer apuntes.'));
      } else {
        kids.push(h('p', { class: 'muted' }, sum.done === sum.total
          ? 'Resumen, temas, lo que recalcó el profe, entregas, exámenes y preguntas de repaso.'
          : `Solo ${sum.done} de ${sum.total} partes tienen texto: los apuntes saldrán incompletos.`));
        kids.push(ask(sum.done === sum.total ? 'Hacer apuntes' : 'Hacer apuntes con lo que hay'));
      }
    } else if (busy) {
      const mine = st.classId === cls.id && st.step;
      const label = st.blocked ? BLOCKED[st.blocked] || 'En pausa'
        : !mine ? 'En cola para hacer apuntes…'
          : st.step.phase === 'join' ? 'Uniendo los apuntes…'
            : `Haciendo apuntes… parte ${Math.min(st.step.done + 1, st.step.total)} de ${st.step.total}`;
      kids.push(h('p', { class: 'tr-line' }, st.blocked ? icon('alert', 18) : h('span', { class: 'spinner', 'aria-hidden': 'true' }), label));
      if (mine) {
        kids.push(h('div', { class: 'progress progress-ink', role: 'progressbar', 'aria-label': 'Avance de los apuntes', 'aria-valuemin': 0, 'aria-valuemax': st.step.total, 'aria-valuenow': st.step.done },
          h('i', { style: { transform: `scaleX(${st.step.done / st.step.total})` } })));
      }
      if (st.message) kids.push(h('p', { class: 'muted small' }, st.message));
      if (st.blocked === 'key' || st.blocked === 'auth') kids.push(h('a', { class: 'btn btn-primary', href: '#/ajustes' }, 'Ir a Ajustes'));
      if (!st.blocked) kids.push(h('p', { class: 'muted small' }, 'Puedes salir de esta pantalla: se guarda cada parte. Una clase larga tarda unos minutos por el límite gratis de Groq.'));
    } else if (rec.status === 'error') {
      kids.push(h('p', { class: 'tr-line tr-warn' }, icon('alert', 18), 'No se pudieron hacer los apuntes'));
      if (rec.error) kids.push(h('p', { class: 'muted small' }, rec.error.message));
      kids.push(ask('Reintentar', { icon: 'refresh' }));
    } else if (rec.status === 'done' && rec.sourceKey && src.key && rec.sourceKey !== src.key) {
      kids.push(h('p', { class: 'muted small' }, 'El texto de la clase cambió desde que se hicieron estos apuntes.'));
      kids.push(ask('Rehacer apuntes', { icon: 'refresh', force: true, ghost: true }));
    }
    status.replaceChildren(...kids);
  }

  function renderNotes(rec, items) {
    const r = rec.result;
    const out = [];
    if (r.resumen) out.push(h('div', { class: 'notes-block' }, h('h3', {}, 'Resumen'), h('p', { class: 'notes-summary' }, r.resumen)));

    // Por confirmar primero; dentro de cada grupo, por fecha (la más cercana arriba).
    const visible = items.filter((i) => i.status !== 'dismissed').sort((a, b) => (a.status === 'suggested' ? 0 : 1) - (b.status === 'suggested' ? 0 : 1) || byDue(a, b));
    const dismissed = items.filter((i) => i.status === 'dismissed');
    out.push(h('div', { class: 'notes-block', id: 'notes-items' },
      h('h3', {}, 'Entregas y exámenes'),
      visible.length
        ? h('div', { class: 'items' }, visible.map((it) => itemCard(it, { onPlay: (s) => playFrom(s * 1000, 2) })))
        : h('p', { class: 'muted' }, 'El profe no dejó entregas, tareas ni exámenes en esta clase.'),
      dismissed.length ? h('details', { class: 'removed' },
        h('summary', {}, `${dismissed.length} ${dismissed.length === 1 ? 'descartado' : 'descartados'}`),
        h('div', { class: 'items' }, dismissed.map((it) => itemCard(it, { onPlay: (s) => playFrom(s * 1000, 2) })))) : null));

    if (r.recalco && r.recalco.length) {
      out.push(h('div', { class: 'notes-block' }, h('h3', {}, 'Lo que el profe recalcó'),
        h('ul', { class: 'emph' }, r.recalco.map((x) => h('li', {},
          h('p', {}, x.idea || x.cita),
          x.cita && x.idea ? h('p', { class: 'emph-quote' }, `«${x.cita}»`) : null,
          x.atS != null ? h('button', { class: 'para-time', 'aria-label': `Escuchar desde ${fmtDuration(x.atS * 1000)}`, onclick: () => playFrom(x.atS * 1000, 2) }, icon('play', 14), fmtDuration(x.atS * 1000)) : null)))));
    }
    if (r.temas && r.temas.length) {
      out.push(h('div', { class: 'notes-block' }, h('h3', {}, 'Temas'),
        ...r.temas.map((t) => h('div', { class: 'topic' }, h('h4', {}, t.titulo), h('ul', {}, t.puntos.map((p) => h('li', {}, p)))))));
    }
    if (r.preguntas && r.preguntas.length) {
      out.push(h('div', { class: 'notes-block' }, h('h3', {}, 'Preguntas de repaso'),
        h('div', { class: 'qa' }, r.preguntas.map((q) => h('details', { class: 'qa-item' }, h('summary', {}, q.pregunta), h('p', {}, q.respuesta)))),
        h('a', { class: 'btn btn-primary', id: 'btn-study', href: `#/estudiar?clase=${encodeURIComponent(cls.id)}` }, icon('cards', 20), 'Estudiar esta clase')));
    }
    out.push(h('div', { class: 'notes-foot' },
      h('p', { class: 'muted small' }, `Hechos con ${(NOTES_MODELS[rec.model] || rec.model).replace(/ \(.*\)$/, '')} el ${fmtShortDate(rec.createdAt)}. La IA puede equivocarse: revisa lo importante con el audio.`),
      h('div', { class: 'btn-row' },
        h('a', { class: 'btn btn-ghost btn-sm', id: 'btn-export', href: `#/exportar?clase=${encodeURIComponent(cls.id)}` }, icon('share', 18), 'Exportar'),
        ask('Rehacer apuntes', { icon: 'refresh', force: true, confirm: true, ghost: true, id: 'btn-redo-notes' }))));
    return out;
  }

  const onClass = (e) => { if (e.detail.classId === cls.id) paint(); };
  const onChange = () => paint();
  notesQueue.addEventListener('class', onClass);
  notesQueue.addEventListener('change', onChange);
  await paint();

  return {
    el,
    refresh: paint,
    cleanup: () => {
      token++;
      notesQueue.removeEventListener('class', onClass);
      notesQueue.removeEventListener('change', onChange);
    },
  };
}
