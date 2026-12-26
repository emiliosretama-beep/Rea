// Pendientes: entregas, exámenes, tareas y avisos.
// Estados: 'suggested' (la IA lo propuso; falta que lo revises), 'confirmed',
// 'done' (hecho) y 'dismissed' (descartado; se puede recuperar). Nada se borra
// solo: lo que confirmaste, hiciste o descartaste se respeta al rehacer apuntes.

import * as db from './db.js';
import { icsSequence } from './ics.js';

export const KIND_LABEL = { entrega: 'Entrega', examen: 'Examen', tarea: 'Tarea', aviso: 'Aviso' };
export const itemsEvents = new EventTarget();
const changed = (item) => { itemsEvents.dispatchEvent(new CustomEvent('change', { detail: item })); return item; };

const patch = async (id, fn) => changed(await db.update('items', id, fn));

/** Confirmar la propuesta (con su fecha, o con la que elijas). */
export const confirmItem = (id, due) => patch(id, (x) => ({
  ...x, status: 'confirmed', confirmedAt: Date.now(),
  ...(due !== undefined && due !== x.due ? { due, dueSource: 'manual', dueKind: due ? 'exacta' : 'ninguna' } : {}),
}));

/** Cambiar la fecha (null = sin fecha). No cambia el estado. */
export const setDue = (id, due) => patch(id, (x) => ({ ...x, due: due || null, dueSource: due ? 'manual' : null, dueKind: due ? 'exacta' : 'ninguna' }));

export const dismissItem = (id) => patch(id, (x) => ({ ...x, status: 'dismissed', dismissedAt: Date.now() }));
export const restoreItem = (id) => patch(id, (x) => ({ ...x, status: x.confirmedAt ? 'confirmed' : 'suggested' }));
export const setDone = (id, done) => patch(id, (x) => ({ ...x, status: done ? 'done' : 'confirmed', doneAt: done ? Date.now() : null }));

/** Pendiente escrito a mano (ya confirmado). */
export async function addItem({ title, kind = 'tarea', due = null, subjectId = null, classId = null }) {
  const item = {
    id: db.uid(), classId, subjectId, kind, title, quote: '', quoteVerified: false, atS: null, whenText: '',
    due, dueKind: due ? 'exacta' : 'ninguna', dueSource: due ? 'manual' : null, dueRule: '', dueHint: null,
    status: 'confirmed', createdAt: Date.now(), confirmedAt: Date.now(), manual: true,
  };
  await db.put('items', item);
  return changed(item);
}

/** ¿Falta mandarlo al calendario? (confirmado, con fecha, y nuevo o con fecha cambiada) */
export const needsCalendar = (it) => it.status === 'confirmed' && !!it.due && it.calDue !== it.due;

/** Recuerda qué fecha se mandó al calendario, para no repetirlo la próxima vez. */
export async function markSentToCalendar(ids) {
  const at = Date.now();
  // Se guarda la versión que llevó el .ics, para que el próximo cambio de fecha la suba.
  for (const id of ids) await db.update('items', id, (x) => ({ ...x, calDue: x.due, calAt: at, calSeq: icsSequence(x) }));
  itemsEvents.dispatchEvent(new CustomEvent('change', { detail: null }));
}

/** Hoy en formato YYYY-MM-DD (hora local). */
export function todayISO(now = Date.now()) {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Ordena: con fecha primero (la más cercana arriba), luego sin fecha; a igual fecha, en el orden en que se dijo. */
export function byDue(a, b) {
  const tie = () => a.createdAt - b.createdAt || (a.atS ?? 0) - (b.atS ?? 0);
  if (a.due && b.due) return a.due.localeCompare(b.due) || tie();
  if (a.due) return -1;
  if (b.due) return 1;
  return tie();
}
