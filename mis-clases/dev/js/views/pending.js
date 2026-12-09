// Pendientes de todas las clases: por confirmar, atrasados, próximos (por fecha),
// sin fecha y hechos. Se pueden agregar a mano y mandar al calendario (.ics).
import * as db from '../db.js';
import { h, icon, dialog, toast, fmtShortDate } from '../ui.js';
import { itemCard } from './itemCard.js';
import { KIND_LABEL, addItem, byDue, todayISO, itemsEvents, needsCalendar, markSentToCalendar } from '../items.js';
import { buildICS, exportable } from '../ics.js';
import { shareFiles } from '../share.js';
import { notesQueue } from '../notes.js';

export async function render() {
  const body = h('div', { class: 'pending-body' });
  const page = h('div', { class: 'page' },
    h('header', { class: 'page-head' },
      h('h1', { class: 'page-title' }, 'Pendientes'),
      h('button', { class: 'btn btn-primary btn-sm', id: 'btn-add-item', onclick: () => addDialog() }, icon('plus', 18), 'Agregar')),
    body);

  let filter = 'all';
  let subjects = [];
  let files = { fresh: null, all: null }; // listos antes del toque (Safari lo exige)
  let token = 0;

  async function paint() {
    const t = ++token;
    const [items, subs, classes] = await Promise.all([db.getAll('items'), db.getAll('subjects'), db.getAll('classes')]);
    if (t !== token) return;
    subjects = subs.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const subjectMap = new Map(subjects.map((s) => [s.id, s]));
    const classMap = new Map(classes.map((c) => [c.id, c]));
    const today = todayISO();

    const shown = items.filter((i) => filter === 'all' || i.subjectId === filter);
    const card = (it) => itemCard(it, {
      subject: subjectMap.get(it.subjectId),
      classLink: classMap.get(it.classId)
        ? { href: `#/clase/${encodeURIComponent(it.classId)}`, text: `De la clase: ${classMap.get(it.classId).title} · ${fmtShortDate(classMap.get(it.classId).startedAt)}` }
        : null,
      onChange: () => {}, // itemsEvents repinta todo: el pendiente cambia de grupo
    });
    const group = (id, title, list, note) => (list.length ? h('section', { class: 'section', id },
      h('h2', { class: 'section-title' }, title, h('span', { class: 'count' }, String(list.length))),
      note ? h('p', { class: 'muted small' }, note) : null,
      h('div', { class: 'items' }, list.map(card))) : null);

    const suggested = shown.filter((i) => i.status === 'suggested').sort(byDue);
    const confirmed = shown.filter((i) => i.status === 'confirmed').sort(byDue);
    const late = confirmed.filter((i) => i.due && i.due < today);
    const next = confirmed.filter((i) => i.due && i.due >= today);
    const noDate = confirmed.filter((i) => !i.due);
    const done = shown.filter((i) => i.status === 'done').sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
    const dismissed = shown.filter((i) => i.status === 'dismissed');

    // Calendario: los nuevos o con fecha cambiada, y todos otra vez
    const toSend = items.filter(needsCalendar);
    const withDate = items.filter(exportable);
    const ics = (list) => new File([buildICS(list, { subjects: subjectMap, classes: classMap })], 'pendientes-mis-clases.ics', { type: 'text/calendar' });
    files = { fresh: toSend.length ? { file: ics(toSend), ids: toSend.map((i) => i.id) } : null, all: withDate.length ? { file: ics(withDate), ids: withDate.map((i) => i.id) } : null };

    const used = new Set(items.map((i) => i.subjectId).filter(Boolean));
    const chips = subjects.filter((s) => used.has(s.id));
    const kids = [];
    if (chips.length > 1) {
      kids.push(h('div', { class: 'chip-row filter-row', role: 'group', 'aria-label': 'Filtrar por materia' },
        h('button', { class: 'chip chip-filter', 'aria-pressed': String(filter === 'all'), onclick: () => { filter = 'all'; paint(); } }, 'Todas'),
        chips.map((s) => h('button', { class: 'chip chip-filter', style: { '--dot': s.color }, 'aria-pressed': String(filter === s.id), onclick: () => { filter = s.id; paint(); } },
          h('span', { class: 'dot', 'aria-hidden': 'true' }), s.name))));
    }

    if (!items.length) {
      kids.push(h('div', { class: 'empty' },
        h('p', {}, 'No hay pendientes.'),
        h('p', { class: 'muted' }, 'Cuando el profe deje una tarea o anuncie un examen, aparecerá aquí al hacer los apuntes de la clase. También puedes agregarlos a mano.')));
    } else {
      kids.push(
        group('g-suggested', 'Por confirmar', suggested, 'La IA los encontró en tus clases. Revisa la fecha con lo que dijo el profe y confirma.'),
        group('g-late', 'Atrasados', late),
        group('g-next', 'Próximos', next),
        group('g-nodate', 'Sin fecha', noDate),
      );
      if (!suggested.length && !confirmed.length) kids.push(h('p', { class: 'empty muted' }, filter === 'all' ? 'Todo al día. 🎉' : 'Nada pendiente en esta materia.'));
      // El calendario va después de lo urgente
      if (withDate.length) kids.push(calendarCard(toSend.length, withDate.length));
      if (done.length) {
        kids.push(h('details', { class: 'removed', id: 'g-done' }, h('summary', {}, `${done.length} ${done.length === 1 ? 'hecho' : 'hechos'}`),
          h('div', { class: 'items' }, done.slice(0, 50).map(card))));
      }
      if (dismissed.length) {
        kids.push(h('details', { class: 'removed', id: 'g-dismissed' }, h('summary', {}, `${dismissed.length} ${dismissed.length === 1 ? 'descartado' : 'descartados'}`),
          h('div', { class: 'items' }, dismissed.map(card))));
      }
    }
    // Conserva qué grupos plegables estaban abiertos
    const open = new Set([...body.querySelectorAll('details[open]')].map((d) => d.id));
    body.replaceChildren(...kids.filter(Boolean));
    for (const id of open) { const d = body.querySelector(`#${id}`); if (d) d.open = true; }
  }

  function calendarCard(fresh, total) {
    const send = (which) => {
      const f = files[which];
      if (!f) return;
      // Sin awaits antes de compartir: Safari solo abre el menú en el mismo toque.
      shareFiles([f.file], 'Pendientes').then(async (how) => {
        if (how === 'cancelled') return;
        await markSentToCalendar(f.ids);
        toast(how === 'shared' ? 'Listo. En el menú, elige Calendario (o guárdalo y ábrelo desde Archivos).' : 'Abre el archivo descargado para agregarlo al calendario.', { kind: 'ok', ms: 6000 });
        paint();
      });
    };
    return h('div', { class: 'card cal-card', id: 'cal-card' },
      h('div', { class: 'cal-head' }, icon('calendar', 22),
        h('div', {},
          h('h2', { class: 'card-title' }, 'Calendario del iPhone'),
          h('p', { class: 'muted small' }, fresh
            ? `${fresh} ${fresh === 1 ? 'pendiente nuevo o con fecha cambiada' : 'pendientes nuevos o con fecha cambiada'}. Con aviso el día anterior a las 9:00.`
            : 'Todo lo confirmado ya se mandó al calendario.'))),
      h('div', { class: 'btn-row' },
        fresh ? h('button', { class: 'btn btn-primary btn-sm', id: 'btn-ics', onclick: () => send('fresh') }, icon('calendar', 18), `Agregar ${fresh} al calendario`) : null,
        h('button', { class: 'btn btn-ghost btn-sm', id: 'btn-ics-all', onclick: () => send('all') }, `Exportar todos (${total})`)),
      h('p', { class: 'muted small' }, 'Solo van los confirmados con fecha. Cada pendiente va siempre con el mismo identificador, así que si cambias la fecha y lo mandas otra vez, el calendario debería actualizarlo. Si aun así aparece dos veces, borra el viejo.'));
  }

  async function addDialog() {
    const title = h('input', { type: 'text', id: 'new-title', required: true, maxLength: 200, autocomplete: 'off', placeholder: 'Ej.: Ensayo sobre Madero' });
    const kind = h('select', { id: 'new-kind' }, Object.entries(KIND_LABEL).map(([v, l]) => h('option', { value: v, selected: v === 'tarea' }, l)));
    const subject = h('select', { id: 'new-subject' }, h('option', { value: '' }, 'Sin materia'), subjects.map((s) => h('option', { value: s.id, selected: filter === s.id }, s.name)));
    const due = h('input', { type: 'date', id: 'new-due', class: 'date-input' });
    const v = await dialog({
      title: 'Agregar pendiente',
      body: [
        h('label', { class: 'field' }, h('span', {}, '¿Qué hay que hacer?'), title),
        h('div', { class: 'field-row' },
          h('label', { class: 'field' }, h('span', {}, 'Tipo'), kind),
          h('label', { class: 'field' }, h('span', {}, 'Materia'), subject)),
        h('label', { class: 'field' }, h('span', {}, 'Fecha (opcional)'), due),
      ],
      buttons: [{ label: 'Cancelar', value: 'cancel', novalidate: true }, { label: 'Agregar', value: 'add', kind: 'primary' }],
    });
    if (v !== 'add' || !title.value.trim()) return;
    await addItem({ title: title.value.trim(), kind: kind.value, subjectId: subject.value || null, due: due.value || null });
    toast('Pendiente agregado.', { kind: 'ok' });
    paint();
  }

  const refresh = () => paint();
  itemsEvents.addEventListener('change', refresh);
  notesQueue.addEventListener('class', refresh);
  await paint();
  return {
    el: page,
    cleanup: () => {
      token++;
      itemsEvents.removeEventListener('change', refresh);
      notesQueue.removeEventListener('class', refresh);
    },
  };
}
