// Horario semanal (#/horario): qué materia tienes cada día y a qué hora.
// Con él, Grabar ya trae elegida la materia de esa hora y un título sugerido.
import * as db from '../db.js';
import { h, icon, toast, dialog, confirmDialog } from '../ui.js';
import { getSchedule, saveSlot, deleteSlot, scheduleEvents } from '../schedule.js';
import { WEEK, dayName, slotRange, overlaps, cleanSlot, slotAt, todaySlots, toMin } from '../scheduleCore.js';

const enc = encodeURIComponent;
const pad = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;

export async function render() {
  const el = h('div', { class: 'page schedule-page' });
  let alive = true;
  let lastDay = null;

  async function paint() {
    const [slots, subjects] = await Promise.all([getSchedule(), db.getAll('subjects')]);
    if (!alive) return;
    subjects.sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const byId = new Map(subjects.map((s) => [s.id, s]));
    const name = (s) => (byId.get(s.subjectId) || {}).name || 'Materia';
    const back = h('a', { class: 'back', href: '#/ajustes' }, icon('back', 18), 'Ajustes');
    const head = h('header', { class: 'page-head' },
      h('h1', { class: 'page-title' }, 'Horario'),
      h('p', { class: 'page-sub' }, 'Al abrir Grabar, la materia de esa hora ya viene elegida y el título, sugerido.'));

    if (!subjects.length) {
      el.replaceChildren(back, head, h('div', { class: 'empty' },
        h('p', {}, 'Primero crea tus materias.'),
        h('a', { class: 'btn btn-primary', href: '#/materias' }, icon('subjects', 20), 'Crear materia')));
      return;
    }

    // Formulario de un bloque (nuevo o para editar). Se repite hasta que sea válido o se cancele.
    async function editSlot(slot) {
      const wd = new Date().getDay();
      const day = slot ? slot.day : lastDay != null ? lastDay : wd === 0 || wd === 6 ? 1 : wd;
      // Un bloque nuevo empieza cuando termina el último de ese día.
      const sameDay = slots.filter((s) => s.day === day);
      const start = slot ? slot.start : sameDay.length ? sameDay[sameDay.length - 1].end : '08:00';
      const end = slot ? slot.end : pad(Math.min(toMin(start) + 60, 23 * 60 + 59));
      const subjSel = h('select', { id: 'slot-subject' }, subjects.map((s) => h('option', { value: s.id, selected: slot && s.id === slot.subjectId }, s.name)));
      const daySel = h('select', { id: 'slot-day' }, WEEK.map((d) => h('option', { value: String(d), selected: d === day }, dayName(d))));
      const startIn = h('input', { type: 'time', id: 'slot-start', class: 'date-input', value: start, step: 300, required: true });
      const endIn = h('input', { type: 'time', id: 'slot-end', class: 'date-input', value: end, step: 300, required: true });
      const body = h('div', { class: 'stack slot-form' },
        h('label', { class: 'field' }, h('span', {}, 'Materia'), subjSel),
        h('label', { class: 'field' }, h('span', {}, 'Día'), daySel),
        h('div', { class: 'field-row' },
          h('label', { class: 'field' }, h('span', {}, 'Empieza'), startIn),
          h('label', { class: 'field' }, h('span', {}, 'Termina'), endIn)));
      for (;;) {
        const ok = await dialog({
          title: slot ? 'Editar clase del horario' : 'Agregar clase al horario',
          body,
          buttons: [{ label: 'Cancelar', value: false }, { label: 'Guardar', value: true, kind: 'primary' }],
        });
        if (!ok) return;
        let clean;
        try {
          clean = cleanSlot({ id: slot ? slot.id : null, subjectId: subjSel.value, day: daySel.value, start: startIn.value, end: endIn.value });
        } catch (err) {
          toast(err.message, { kind: 'warn' });
          continue;
        }
        const clash = overlaps(slots, clean)[0];
        if (clash) {
          toast(`Se encima con ${name(clash)} (${dayName(clash.day, { capital: false })} ${slotRange(clash)}).`, { kind: 'warn' });
          continue;
        }
        lastDay = clean.day;
        await saveSlot(clean);
        toast('Guardado en tu horario.', { kind: 'ok' });
        return;
      }
    }

    async function remove(slot) {
      if (await confirmDialog('¿Quitar del horario?', `${name(slot)} · ${dayName(slot.day, { capital: false })} ${slotRange(slot)}`, 'Quitar', 'danger')) await deleteSlot(slot.id);
    }

    const add = h('button', { class: 'btn btn-primary', type: 'button', id: 'btn-add-slot', onclick: () => editSlot(null) }, icon('plus', 20), 'Agregar clase al horario');

    if (!slots.length) {
      el.replaceChildren(back, head, h('div', { class: 'empty', id: 'schedule-empty' },
        h('p', {}, 'Todavía no tienes horario.'),
        h('p', { class: 'muted' }, 'Anota qué materia tienes cada día y a qué hora. Si una materia va dos días, agrégala dos veces.'),
        add));
      return;
    }

    // Hoy.
    const now = new Date();
    const today = todaySlots(slots, now);
    const current = slotAt(slots, now);
    const todayCard = h('section', { class: 'card stack', id: 'schedule-today' },
      h('h2', { class: 'card-title' }, `Hoy, ${dayName(now.getDay(), { capital: false })}`),
      today.length
        ? h('ul', { class: 'schedule-today-list' }, today.map((s) => h('li', { class: current && current.id === s.id ? 'is-now' : null, style: { '--dot': (byId.get(s.subjectId) || {}).color } },
          h('span', { class: 'dot', 'aria-hidden': 'true' }), h('span', { class: 'schedule-time' }, slotRange(s)), ' ', h('span', {}, name(s)),
          current && current.id === s.id ? [' ', h('span', { class: 'badge' }, 'Ahora')] : null)))
        : h('p', { class: 'muted' }, 'Hoy no tienes clases en tu horario.'),
      current ? h('a', { class: 'btn btn-rec', id: 'btn-record-now', href: `#/grabar?materia=${enc(current.subjectId)}` }, icon('mic', 20), `Grabar ${name(current)}`) : null);

    const days = WEEK.filter((d) => slots.some((s) => s.day === d)).map((d) => [
      h('h2', { class: 'section-title' }, dayName(d)),
      h('ul', { class: 'list', id: `schedule-day-${d}` }, slots.filter((s) => s.day === d).map((s) => {
        const subj = byId.get(s.subjectId) || {};
        return h('li', {}, h('div', { class: 'row', dataset: { id: s.id }, style: { '--dot': subj.color } },
          h('span', { class: 'dot', 'aria-hidden': 'true' }),
          h('span', { class: 'row-main' }, h('span', { class: 'row-title' }, name(s)), h('span', { class: 'row-sub' }, slotRange(s))),
          h('span', { class: 'row-end' },
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Editar ${name(s)} del ${dayName(d, { capital: false })}`, onclick: () => editSlot(s) }, icon('edit', 20)),
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': `Quitar ${name(s)} del ${dayName(d, { capital: false })}`, onclick: () => remove(s) }, icon('trash', 20)))));
      })),
    ]);
    el.replaceChildren(back, head, todayCard, add, ...days.flat());
  }

  const onChange = () => paint();
  scheduleEvents.addEventListener('change', onChange);
  await paint();
  return {
    el,
    cleanup: () => {
      alive = false;
      scheduleEvents.removeEventListener('change', onChange);
    },
  };
}
