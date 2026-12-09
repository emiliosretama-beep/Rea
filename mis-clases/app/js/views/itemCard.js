// Tarjeta de un pendiente: lo que dijo el profe, la fecha calculada y qué hacer con ella.
import { h, icon, dialog, toast, fmtDuration } from '../ui.js';
import { KIND_LABEL, confirmItem, setDue, dismissItem, restoreItem, setDone, todayISO } from '../items.js';
import { fmtDay, fromISO } from '../dates.js';

/** "Hoy", "Mañana", "En 3 días", "Venció hace 2 días". */
export function relativeDue(due, now = Date.now()) {
  const days = Math.round((fromISO(due) - fromISO(todayISO(now))) / 86_400_000);
  if (days === 0) return { text: 'Hoy', kind: 'soon' };
  if (days === 1) return { text: 'Mañana', kind: 'soon' };
  if (days < 0) return { text: days === -1 ? 'Venció ayer' : `Venció hace ${-days} días`, kind: 'late' };
  return { text: `En ${days} días`, kind: days <= 3 ? 'soon' : '' };
}

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Pide una fecha. Devuelve 'YYYY-MM-DD', null (sin fecha) o undefined (cancelado). */
export async function askDate(item) {
  const input = h('input', { type: 'date', class: 'date-input', value: item.due || '', 'aria-label': 'Fecha' });
  const parts = [input];
  if (item.whenText) parts.unshift(h('p', { class: 'muted' }, `El profe dijo: «${item.whenText}»`));
  if (item.dueHint) parts.push(h('p', { class: 'muted small' }, item.dueHint));
  const v = await dialog({
    title: 'Elegir fecha', body: parts,
    buttons: [{ label: 'Cancelar', value: 'cancel' }, { label: 'Sin fecha', value: 'none' }, { label: 'Guardar', value: 'save', kind: 'primary' }],
  });
  if (v === 'none') return null;
  if (v === 'save') return input.value || null;
  return undefined;
}

/**
 * @param item  registro de "items"
 * @param opts  { subject, classLink, onPlay(atS), onChange(updated) }
 */
export function itemCard(item, opts = {}) {
  const { subject, classLink, onPlay } = opts;
  let el;
  const after = (updated) => {
    if (!updated) return;
    if (opts.onChange) opts.onChange(updated);
    else el.replaceWith(itemCard(updated, opts));
  };

  const head = h('div', { class: 'item-head' },
    h('span', { class: `badge badge-kind kind-${item.kind}` }, KIND_LABEL[item.kind] || 'Pendiente'),
    subject ? h('span', { class: 'item-subject', style: { '--dot': subject.color } }, h('span', { class: 'dot', 'aria-hidden': 'true' }), subject.name) : null,
    item.status === 'suggested' ? h('span', { class: 'badge badge-warn' }, 'Por confirmar') : null);

  const quote = item.quote ? h('blockquote', { class: 'item-quote' },
    h('span', {}, `«${item.quote}»`),
    onPlay && item.atS != null
      ? h('button', { class: 'para-time', 'aria-label': `Escuchar desde ${fmtDuration(item.atS * 1000)}`, onclick: () => onPlay(item.atS) }, icon('play', 14), fmtDuration(item.atS * 1000))
      : null) : null;
  const unverified = item.quote && !item.quoteVerified
    ? h('p', { class: 'muted small' }, '⚠ No encontré esta frase exacta en la transcripción: revísala escuchando el audio.') : null;

  let dateLine;
  if (item.due) {
    const rel = relativeDue(item.due);
    dateLine = h('div', { class: 'item-date' },
      h('p', { class: 'item-due' }, icon('calendar', 18), h('strong', {}, cap(fmtDay(item.due))),
        item.status === 'done' ? null : h('span', { class: `due-rel ${rel.kind}` }, rel.text)),
      item.status === 'suggested' && item.dueSource === 'auto' && item.dueRule ? h('p', { class: 'muted small' }, `Calculada: ${item.dueRule.replace(/ → .*$/, '')}`) : null,
      // Dudas (conflicto o "el próximo viernes"): se avisan mientras esté por confirmar
      item.status === 'suggested' && (item.dueKind === 'conflicto' || item.dueKind === 'ambigua') && item.dueHint
        ? h('p', { class: 'inline-alert card-alert small' }, item.dueHint) : null);
  } else {
    dateLine = h('div', { class: 'item-date' },
      h('p', { class: 'item-due muted' }, icon('calendar', 18), item.whenText ? `Sin fecha exacta («${item.whenText}»)` : 'Sin fecha'),
      item.dueHint ? h('p', { class: 'muted small' }, `Pista: ${item.dueHint}`) : null,
      item.dueRule && item.whenText && item.dueSource !== 'manual' && !item.dueHint ? h('p', { class: 'muted small' }, item.dueRule) : null);
  }

  const changeDate = async () => {
    const d = await askDate(item);
    if (d === undefined) return;
    after(item.status === 'suggested' ? await confirmItem(item.id, d) : await setDue(item.id, d));
    toast(d ? `Fecha: ${fmtDay(d)}.` : 'Quedó sin fecha.', { kind: 'ok' });
  };

  let actions;
  if (item.status === 'suggested') {
    const alt = item.due && item.dueAlt && item.dueAlt !== item.due ? item.dueAlt : null;
    const short = (iso) => `${fmtDay(iso).replace(/,.*$/, '')} ${fromISO(iso).getDate()}`;
    const confirm = async (due) => {
      after(await confirmItem(item.id, due));
      toast(due ? `Fecha: ${fmtDay(due)}.` : 'Pendiente confirmado.', { kind: 'ok' });
    };
    actions = h('div', { class: 'item-actions item-choose' },
      // Con duda, las dos fechas pesan igual y van juntas: que elijas tú, no la app.
      alt ? h('div', { class: 'choice-row', role: 'group', 'aria-label': '¿Qué fecha es?' },
        h('button', { class: 'btn btn-choice btn-sm', onclick: () => confirm(undefined) }, `Es el ${short(item.due)}`),
        h('button', { class: 'btn btn-choice btn-sm', onclick: () => confirm(alt) }, `Es el ${short(alt)}`)) : null,
      h('div', { class: 'btn-row' },
        alt ? null : h('button', { class: 'btn btn-primary btn-sm', onclick: () => confirm(undefined) }, icon('check', 18), item.due ? 'Confirmar' : 'Guardar sin fecha'),
        h('button', { class: 'btn btn-ghost btn-sm', onclick: changeDate }, alt ? 'Otra fecha' : item.due ? 'Cambiar fecha' : 'Poner fecha'),
        h('button', { class: 'btn btn-ghost btn-sm', onclick: async () => after(await dismissItem(item.id)) }, 'Descartar')));
  } else if (item.status === 'dismissed') {
    actions = h('div', { class: 'btn-row item-actions' },
      h('button', { class: 'btn btn-ghost btn-sm', onclick: async () => after(await restoreItem(item.id)) }, 'Recuperar'));
  } else {
    actions = h('div', { class: 'item-actions item-actions-row' },
      h('label', { class: 'check' },
        h('input', { type: 'checkbox', checked: item.status === 'done', onchange: async (e) => after(await setDone(item.id, e.target.checked)) }),
        h('span', {}, 'Hecho')),
      item.status === 'done' ? null : h('button', { class: 'btn btn-ghost btn-sm', onclick: changeDate }, icon('calendar', 18), 'Cambiar fecha'),
      item.kind === 'examen' && item.status === 'confirmed'
        ? h('a', { class: 'btn btn-ghost btn-sm btn-guide', href: `#/guia?examen=${encodeURIComponent(item.id)}` }, icon('list', 18), 'Guía')
        : null);
  }

  el = h('article', { class: 'item', dataset: { status: item.status, kind: item.kind, id: item.id } },
    head,
    h('h3', { class: 'item-title' }, item.title),
    quote, unverified, dateLine,
    classLink ? h('a', { class: 'item-class', href: classLink.href }, classLink.text) : null,
    actions);
  return el;
}
