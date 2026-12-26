// Horario semanal: lógica pura (sin DOM ni base de datos), para poder probarla en Node.
// Un bloque es { id, subjectId, day (0 = domingo … 6 = sábado, como Date.getDay), start 'HH:MM', end 'HH:MM' }.

export const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const WEEK = [1, 2, 3, 4, 5, 6, 0]; // la semana escolar empieza en lunes
export const EARLY_MIN = 15; // Grabar ya propone la clase 15 min antes de que empiece
export const SWITCH_MIN = 10; // si la clase en curso termina en ≤ 10 min y la siguiente empieza pronto, gana la siguiente

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const dayName = (d, { capital = true } = {}) => (capital ? cap(DAY_NAMES[d] || '') : DAY_NAMES[d] || '');

/** 'HH:MM' → minutos desde medianoche, o null si no es una hora válida. */
export function toMin(hm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || '').trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  return h > 23 || mm > 59 ? null : h * 60 + mm;
}

/** '08:05' → '8:05'. */
export function fmtHM(hm) {
  const n = toMin(hm);
  return n == null ? '' : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
}

export const slotRange = (s) => `${fmtHM(s.start)}–${fmtHM(s.end)}`;

/** Revisa un bloque; lanza un Error con un mensaje para la persona si algo no cuadra. */
export function cleanSlot(s) {
  const day = Number(s.day);
  if (!Number.isInteger(day) || day < 0 || day > 6) throw new Error('Elige el día.');
  if (!s.subjectId) throw new Error('Elige la materia.');
  const a = toMin(s.start);
  const b = toMin(s.end);
  if (a == null || b == null) throw new Error('Escribe la hora de inicio y de fin.');
  if (b <= a) throw new Error('La hora de fin va después de la de inicio.');
  const pad = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  return { id: s.id, subjectId: s.subjectId, day, start: pad(a), end: pad(b) };
}

/** De lunes a domingo y por hora de inicio. */
export function sortSlots(slots) {
  return slots.slice().sort((x, y) => WEEK.indexOf(x.day) - WEEK.indexOf(y.day) || toMin(x.start) - toMin(y.start) || toMin(x.end) - toMin(y.end));
}

/** Bloques del mismo día que se enciman con este (sin contarlo a él). */
export function overlaps(slots, slot) {
  const a = toMin(slot.start);
  const b = toMin(slot.end);
  return slots.filter((s) => s.id !== slot.id && s.day === slot.day && toMin(s.start) < b && a < toMin(s.end));
}

const minutesOf = (now) => now.getHours() * 60 + now.getMinutes();

/**
 * La clase de "ahora": la que está en curso o la que empieza en los próximos 15 min.
 * Si la que está en curso ya casi termina y la siguiente empieza pronto, gana la siguiente.
 */
export function slotAt(slots, now = new Date(), { early = EARLY_MIN, switchMin = SWITCH_MIN } = {}) {
  const t = minutesOf(now);
  const today = slots
    .filter((s) => s.day === now.getDay())
    .map((s) => ({ s, a: toMin(s.start), b: toMin(s.end) }))
    .filter((x) => x.a != null && x.b != null);
  const running = today.filter((x) => x.a <= t && t < x.b).sort((x, y) => y.a - x.a)[0] || null;
  const soon = today.filter((x) => x.a > t && x.a - t <= early).sort((x, y) => x.a - y.a)[0] || null;
  if (running && soon && running.b - t <= switchMin) return soon.s;
  return (running || soon || {}).s || null;
}

/** Bloques de hoy, por hora. */
export function todaySlots(slots, now = new Date()) {
  return sortSlots(slots.filter((s) => s.day === now.getDay()));
}

/**
 * Título sugerido: "Clase 7 · lun 9 dic", contando las clases que ya hay de esa materia
 * (sirve para encontrarla luego y para que no queden todas como "Clase").
 */
export function suggestTitle({ subjectId, classes = [], now = new Date() }) {
  const n = classes.filter((c) => c.subjectId === subjectId).length + 1;
  const day = new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).format(now).replace(/\.(?=\s|$)/g, '').replace(/,/g, '').replace(/ de /g, ' ');
  return `Clase ${n} · ${day}`;
}

/**
 * Junta el horario de un respaldo con el del dispositivo sin borrar nada: agrega los
 * bloques que no estén (por id o por ser idénticos) y cuya materia exista aquí.
 * subjectMap: Map(id de la materia en el respaldo → id aquí).
 */
export function mergeSchedule(current = [], incoming = [], subjectMap = new Map(), knownSubjects = new Set()) {
  const out = current.slice();
  const key = (s) => `${s.subjectId}|${s.day}|${s.start}|${s.end}`;
  const ids = new Set(out.map((s) => s.id));
  const same = new Set(out.map(key));
  let added = 0;
  for (const raw of Array.isArray(incoming) ? incoming : []) {
    let s;
    try {
      s = cleanSlot({ ...raw, subjectId: subjectMap.get(raw.subjectId) || raw.subjectId });
    } catch {
      continue;
    }
    if (!s.id || ids.has(s.id) || same.has(key(s)) || (knownSubjects.size && !knownSubjects.has(s.subjectId))) continue;
    out.push(s);
    ids.add(s.id);
    same.add(key(s));
    added++;
  }
  return { slots: sortSlots(out), added };
}
