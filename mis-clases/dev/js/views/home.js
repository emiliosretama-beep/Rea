import * as db from '../db.js';
import { h, icon, fmtDuration, fmtDate, fmtShortDate, fmtTime } from '../ui.js';
import { session, isActive } from '../session.js';

export const LANG_LABEL = { es: 'Español', fr: 'Français' };

export async function render() {
  const [subjects, classes] = await Promise.all([db.getAll('subjects'), db.getAll('classes')]);
  const bySubject = new Map(subjects.map((s) => [s.id, s]));
  classes.sort((a, b) => b.startedAt - a.startedAt);

  const hero = h('section', { class: 'board' },
    h('p', { class: 'board-date' }, capitalize(fmtDate(Date.now()))),
    h('h1', { class: 'board-title' }, isActive() ? 'Tienes una clase en curso' : '¿Qué clase toca?'),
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
    ? h('ul', { class: 'list' }, classes.map((c) => classRow(c, bySubject.get(c.subjectId))))
    : h('div', { class: 'empty' },
      h('p', {}, 'Aún no hay clases grabadas.'),
      h('p', { class: 'muted' }, subjects.length ? 'Toca una materia en la pizarra para empezar.' : 'Crea una materia y luego graba tu primera clase.'));

  return h('div', { class: 'page' },
    hero,
    h('section', { class: 'section' },
      h('h2', { class: 'section-title' }, 'Clases'),
      list,
    ),
  );
}

function classRow(c, subject) {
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
