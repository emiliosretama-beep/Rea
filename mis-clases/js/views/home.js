import * as db from '../db.js';
import { h, icon, fmtDuration, fmtDate, fmtShortDate, fmtTime } from '../ui.js';
import { session, isActive } from '../session.js';
import { transcriber, summarize } from '../transcriber.js';
import { notesQueue } from '../notes.js';
import { backupReminder, daysAgo, SNOOZE_DAYS } from '../health.js';

export const LANG_LABEL = { es: 'Español', fr: 'Français' };

export async function render() {
  const [subjects, classes, allSegs, allNotes, backupTimes, snoozeUntil] = await Promise.all([
    db.getAll('subjects'), db.getAll('classes'), db.getAll('segments'), db.getAll('notes'),
    db.getSetting('backupTimes', {}), db.getSetting('backupSnoozeUntil', 0),
  ]);
  const notesByClass = new Map(allNotes.map((n) => [n.classId, n]));
  const segsByClass = new Map();
  for (const s of allSegs) {
    if (!segsByClass.has(s.classId)) segsByClass.set(s.classId, []);
    segsByClass.get(s.classId).push(s);
  }
  const trSpans = new Map(); // classId → <span> con el estado de transcripción
  const bySubject = new Map(subjects.map((s) => [s.id, s]));
  classes.sort((a, b) => b.startedAt - a.startedAt);

  const hero = h('section', { class: 'board' },
    h('p', { class: 'board-date' }, capitalize(fmtDate(Date.now()))),
    h('h1', { class: 'board-title', dataset: { topbar: 'Clases' } }, isActive() ? 'Tienes una clase en curso' : '¿Qué clase toca?'),
    isActive()
      ? h('a', { class: 'btn btn-chalk btn-lg', href: '#/grabar' }, icon('mic'), 'Volver a la grabación')
      : subjects.length
        ? h('div', { class: 'stack' },
          h('p', { class: 'board-hint' }, 'Toca la materia para empezar a grabar.'),
          h('div', { class: 'chip-row' },
            subjects.map((s) => h('a', { class: 'chip', href: `#/grabar?materia=${encodeURIComponent(s.id)}`, style: { '--dot': s.color }, 'aria-label': `Grabar ${s.name}` },
              h('span', { class: 'dot', 'aria-hidden': 'true' }), s.name, icon('mic', 18))),
          ),
          h('a', { class: 'board-link', href: '#/importar' }, 'o importa un audio de Notas de Voz'))
        : h('div', {},
          h('p', { class: 'board-hint' }, 'Primero crea tus materias (por ejemplo, Historia en español o Francés).'),
          h('a', { class: 'btn btn-chalk btn-lg', href: '#/materias' }, icon('plus'), 'Crear mi primera materia')),
  );

  const list = classes.length
    ? h('ul', { class: 'list' }, classes.map((c) => {
      const span = h('span', { class: 'tr-mini' });
      paintTr(span, segsByClass.get(c.id) || [], notesByClass.get(c.id));
      trSpans.set(c.id, span);
      return classRow(c, bySubject.get(c.subjectId), span);
    }))
    : h('div', { class: 'empty' },
      h('p', {}, 'Aún no hay clases grabadas.'),
      h('p', { class: 'muted' }, subjects.length ? 'Toca una materia en la pizarra para empezar.' : 'Crea una materia y luego graba tu primera clase.'));

  // Al avanzar la cola, se actualiza solo el estado de esa fila.
  const onSegment = async (e) => {
    const span = e.detail && trSpans.get(e.detail.classId);
    if (span) paintTr(span, await db.getSegmentsOfClass(e.detail.classId), await db.get('notes', e.detail.classId));
  };
  // Si la cola se pausa o sigue (clave, internet, límite), cambia el texto.
  const onChange = async () => {
    for (const [classId, span] of trSpans) {
      if (span.dataset.kind === 'busy') paintTr(span, await db.getSegmentsOfClass(classId), await db.get('notes', classId));
    }
  };
  transcriber.addEventListener('segment', onSegment);
  transcriber.addEventListener('change', onChange);
  notesQueue.addEventListener('class', onSegment);

  return {
    el: h('div', { class: 'page' },
      hero,
      backupNudge(backupReminder({ classes, times: backupTimes, snoozeUntil })),
      h('section', { class: 'section' },
        h('div', { class: 'section-head' },
          h('h2', { class: 'section-title' }, 'Clases'),
          classes.length ? h('a', { class: 'btn btn-ghost btn-sm', id: 'btn-search', href: '#/buscar' }, icon('search', 18), 'Buscar') : null),
        list,
      ),
    ),
    cleanup: () => {
      transcriber.removeEventListener('segment', onSegment);
      transcriber.removeEventListener('change', onChange);
      notesQueue.removeEventListener('class', onSegment);
    },
  };
}

const BLOCKED_SHORT = { key: 'Falta la clave de Groq', auth: 'Revisa tu clave de Groq', offline: 'Esperando internet', rate: 'En pausa por el límite' };

/** "Texto listo", "Transcribiendo 3/9" o "Error al transcribir" (vacío si no aplica). */
function paintTr(span, segs, notes) {
  const sum = summarize(segs.filter((s) => s.status !== 'open'));
  let text = '';
  let kind = '';
  if (notes && notes.status === 'done') { text = 'Apuntes listos'; kind = 'ok'; }
  else if (notes && (notes.status === 'queued' || notes.status === 'working')) { text = 'Haciendo apuntes…'; kind = 'busy'; }
  else if (notes && notes.status === 'error') { text = 'Error en los apuntes'; kind = 'warn'; }
  else if (sum.total && sum.done === sum.total) { text = 'Texto listo'; kind = 'ok'; }
  else if (sum.queued + sum.working > 0) {
    const blocked = transcriber.state.blocked;
    text = blocked ? `${BLOCKED_SHORT[blocked] || 'En pausa'} · ${sum.done}/${sum.total}` : `Transcribiendo ${sum.done}/${sum.total}`;
    kind = 'busy';
  }
  else if (sum.error > 0) { text = 'Error al transcribir'; kind = 'warn'; }
  span.textContent = text;
  span.dataset.kind = kind;
  span.hidden = !text;
}

function classRow(c, subject, trSpan) {
  const badge =
    c.status === 'recording' && session.classId === c.id ? h('span', { class: 'badge badge-rec' }, 'Grabando')
      : c.status === 'interrupted' || c.status === 'recording' ? h('span', { class: 'badge badge-warn' }, 'Interrumpida')
        : c.source === 'import' ? h('span', { class: 'badge' }, 'Importada') : null;
  return h('li', {},
    h('a', { class: 'row', href: `#/clase/${encodeURIComponent(c.id)}`, style: { '--dot': subject ? subject.color : 'var(--graphite)' } },
      h('span', { class: 'dot', 'aria-hidden': 'true' }),
      h('span', { class: 'row-main' },
        h('span', { class: 'row-title' }, c.title),
        h('span', { class: 'row-sub' },
          `${subject ? subject.name : 'Sin materia'} · ${fmtShortDate(c.startedAt)}, ${fmtTime(c.startedAt)}${c.marks && c.marks.length ? ` · ★ ${c.marks.length}` : ''}`),
        trSpan,
      ),
      h('span', { class: 'row-end' },
        h('span', { class: 'mono' }, fmtDuration(c.durationMs)),
        badge),
    ),
  );
}

export function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Aviso de respaldo: tus clases solo viven en este dispositivo. */
function backupNudge(due) {
  if (!due) return null;
  const n = due.pending;
  const el = h('section', { class: 'card card-alert backup-nudge', id: 'backup-nudge', role: 'note' },
    h('h2', {}, icon('alert', 20), 'Respalda tus clases'),
    h('p', {}, `${n} ${n === 1 ? 'clase solo está' : 'clases solo están'} en este dispositivo. `
      + (due.lastAt ? `Tu último respaldo fue ${daysAgo(due.lastAt)}.` : 'Aún no has guardado ningún respaldo.')
      + ' Si lo pierdes, las pierdes.'),
    h('div', { class: 'btn-row' },
      h('a', { class: 'btn btn-primary btn-sm', id: 'btn-nudge-backup', href: '#/ajustes?ir=respaldo' }, icon('download', 18), 'Respaldar ahora'),
      h('button', { class: 'btn btn-ghost btn-sm', id: 'btn-nudge-later', type: 'button', onclick: async () => {
        el.remove();
        await db.setSetting('backupSnoozeUntil', Date.now() + SNOOZE_DAYS * 86_400_000);
      } }, `Recordar en ${SNOOZE_DAYS} días`)));
  return el;
}
