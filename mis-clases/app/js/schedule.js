// Horario semanal: se guarda en ajustes ("schedule") como una lista de bloques.
import * as db from './db.js';
import { sortSlots, cleanSlot, slotAt } from './scheduleCore.js';

export const scheduleEvents = new EventTarget();
const emit = () => scheduleEvents.dispatchEvent(new Event('change'));

const raw = async () => {
  const v = await db.getSetting('schedule', []);
  return Array.isArray(v) ? v : [];
};

/** Bloques del horario cuya materia todavía existe, de lunes a domingo. */
export async function getSchedule() {
  const [slots, subjects] = await Promise.all([raw(), db.getAll('subjects')]);
  const known = new Set(subjects.map((s) => s.id));
  return sortSlots(slots.filter((s) => known.has(s.subjectId)));
}

/** Guarda un bloque nuevo o editado (lanza un Error con mensaje si no es válido). */
export async function saveSlot(slot) {
  const clean = cleanSlot({ ...slot, id: slot.id || db.uid() });
  const all = await raw();
  await db.setSetting('schedule', sortSlots(all.filter((s) => s.id !== clean.id).concat(clean)));
  emit();
  return clean;
}

export async function deleteSlot(id) {
  const all = await raw();
  await db.setSetting('schedule', all.filter((s) => s.id !== id));
  emit();
}

/** El bloque de "ahora" (en curso o por empezar), o null. */
export async function currentSlot(now = new Date()) {
  return slotAt(await getSchedule(), now);
}
