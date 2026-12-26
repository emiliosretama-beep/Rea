// Pregúntale a tus clases (#/preguntar, ?materia=ID): todas o una materia.
// Las citas llevan a la clase, al minuto, a los apuntes o a la foto.

import * as db from '../db.js';
import { h, icon } from '../ui.js';
import { askPanel } from './askView.js';

const enc = encodeURIComponent;

export async function render(params = {}) {
  const subjects = (await db.getAll('subjects')).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const subject = params.materia ? subjects.find((s) => s.id === params.materia) : null;
  const scope = subject ? { kind: 'materia', subjectId: subject.id } : { kind: 'todo' };
  const select = h('select', { id: 'ask-scope', onchange: (e) => { location.hash = e.target.value ? `#/preguntar?materia=${enc(e.target.value)}` : '#/preguntar'; } },
    h('option', { value: '' }, 'Todas las materias'),
    subjects.map((s) => h('option', { value: s.id, selected: !!subject && s.id === subject.id }, s.name)));
  const panel = await askPanel({
    scope,
    onCite: (s) => {
      location.hash = s.photoId ? `#/clase/${enc(s.classId)}?foto=${enc(s.photoId)}`
        : s.atS != null ? `#/clase/${enc(s.classId)}?t=${Math.floor(s.atS)}`
          : `#/clase/${enc(s.classId)}?ver=apuntes`;
    },
  });
  const el = h('div', { class: 'page' },
    h('a', { class: 'back', href: '#/buscar' }, icon('back', 18), 'Buscar'),
    h('header', { class: 'page-head' }, h('h1', { class: 'page-title' }, 'Pregúntale a tus clases')),
    subjects.length > 1 ? h('label', { class: 'field' }, h('span', {}, 'Buscar en'), select) : null,
    panel.el);
  return { el, cleanup: panel.cleanup };
}
