import * as db from '../db.js';
import { h, icon, toast, dialog, confirmDialog } from '../ui.js';
import { LANG_LABEL } from './home.js';

export const SUBJECT_COLORS = [
  { name: 'Pizarra', value: '#1f4a3c' },
  { name: 'Azul tinta', value: '#2c5d8f' },
  { name: 'Ciruela', value: '#7a3b69' },
  { name: 'Ocre', value: '#a86f12' },
  { name: 'Ladrillo', value: '#a5432f' },
  { name: 'Petróleo', value: '#1f6f78' },
];

export async function render() {
  const root = h('div', { class: 'page' });

  const paint = async () => {
    const [subjects, classes] = await Promise.all([db.getAll('subjects'), db.getAll('classes')]);
    subjects.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const count = new Map();
    for (const c of classes) count.set(c.subjectId, (count.get(c.subjectId) || 0) + 1);

    root.replaceChildren(
      h('a', { class: 'back', href: '#/ajustes' }, icon('back', 18), 'Ajustes'),
      h('h1', { class: 'page-title' }, 'Materias'),
      subjectForm({ onSaved: paint }),
      subjects.length
        ? h('ul', { class: 'list' }, subjects.map((s) => h('li', {},
          h('div', { class: 'row', style: { '--dot': s.color } },
            h('span', { class: 'dot', 'aria-hidden': 'true' }),
            h('span', { class: 'row-main' },
              h('span', { class: 'row-title' }, s.name),
              h('span', { class: 'row-sub' }, `${LANG_LABEL[s.lang] || s.lang} · ${count.get(s.id) || 0} ${(count.get(s.id) || 0) === 1 ? 'clase' : 'clases'}`)),
            h('span', { class: 'row-end' },
              h('button', { class: 'icon-btn', 'aria-label': `Editar ${s.name}`, onclick: () => edit(s) }, icon('edit', 20)),
              h('button', { class: 'icon-btn', 'aria-label': `Borrar ${s.name}`, onclick: () => remove(s, count.get(s.id) || 0) }, icon('trash', 20))),
          ))))
        : h('p', { class: 'empty muted' }, 'Todavía no tienes materias.'),
    );
  };

  async function edit(s) {
    const form = subjectForm({ subject: s, inDialog: true });
    const ok = await dialog({ title: 'Editar materia', body: form, buttons: [{ label: 'Cancelar', value: false }, { label: 'Guardar', value: true, kind: 'primary' }] });
    if (!ok) return;
    const data = form.readValues();
    if (!data.name) return toast('La materia necesita un nombre.', { kind: 'warn' });
    await db.put('subjects', { ...s, ...data });
    toast('Materia actualizada.', { kind: 'ok' });
    paint();
  }

  async function remove(s, n) {
    if (n > 0) {
      return dialog({ title: 'No se puede borrar todavía', body: `"${s.name}" tiene ${n} ${n === 1 ? 'clase' : 'clases'}. Bórralas primero para no perder nada por accidente.` });
    }
    if (await confirmDialog('¿Borrar materia?', `Se borrará "${s.name}".`, 'Borrar', 'danger')) {
      await db.del('subjects', s.id);
      paint();
    }
  }

  await paint();
  return root;
}

function subjectForm({ subject = null, onSaved, inDialog = false }) {
  const name = h('input', { type: 'text', required: !inDialog, maxLength: 60, placeholder: 'Ej. Historia', value: subject ? subject.name : '', autocomplete: 'off', 'aria-label': 'Nombre de la materia' });
  const lang = h('select', { 'aria-label': 'Idioma de la clase' },
    Object.entries(LANG_LABEL).map(([v, label]) => h('option', { value: v, selected: subject ? subject.lang === v : v === 'es' }, label)));
  let color = subject ? subject.color : SUBJECT_COLORS[0].value;
  const swatches = h('div', { class: 'swatches', role: 'radiogroup', 'aria-label': 'Color' },
    SUBJECT_COLORS.map((c) => h('button', {
      type: 'button', class: 'swatch', role: 'radio', 'aria-label': c.name, 'aria-checked': String(c.value === color),
      style: { '--dot': c.value },
      onclick: (e) => {
        color = c.value;
        for (const b of swatches.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
      },
    })));

  const vocab = h('textarea', {
    rows: 2, maxLength: 250, autocapitalize: 'sentences',
    placeholder: 'Ej. Porfiriato, Madero, Plan de Ayala, Zapata',
    'aria-label': 'Palabras difíciles de la materia',
  });
  vocab.value = subject && subject.vocab ? subject.vocab : '';

  const readValues = () => ({ name: name.value.trim(), lang: lang.value, color, vocab: vocab.value.trim().slice(0, 250) });
  const vocabField = h('label', { class: 'field' },
    h('span', {}, 'Palabras difíciles (opcional)'),
    vocab,
    h('small', { class: 'muted' }, 'Nombres, términos o siglas que dice el profe. Ayudan a que la transcripción los escriba bien.'));

  if (inDialog) {
    const wrap = h('div', { class: 'stack' },
      h('label', { class: 'field' }, h('span', {}, 'Nombre'), name),
      h('label', { class: 'field' }, h('span', {}, 'Idioma de la clase'), lang),
      h('div', { class: 'field' }, h('span', {}, 'Color'), swatches),
      vocabField);
    wrap.readValues = readValues;
    return wrap;
  }

  return h('form', { class: 'card stack', onsubmit: async (e) => {
    e.preventDefault();
    const data = readValues();
    if (!data.name) return;
    await db.put('subjects', { id: db.uid(), createdAt: Date.now(), ...data });
    toast(`Materia "${data.name}" creada.`, { kind: 'ok' });
    onSaved && onSaved();
  } },
  h('h2', { class: 'card-title' }, 'Nueva materia'),
  h('label', { class: 'field' }, h('span', {}, 'Nombre'), name),
  h('label', { class: 'field' }, h('span', {}, 'Idioma de la clase'), lang),
  h('div', { class: 'field' }, h('span', {}, 'Color'), swatches),
  vocabField,
  h('button', { class: 'btn btn-primary', type: 'submit' }, icon('plus', 18), 'Agregar materia'));
}
