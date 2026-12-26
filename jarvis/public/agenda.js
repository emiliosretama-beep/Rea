// Agenda de ERA: eventos con fecha y, si se quiere, hora. Aquí solo hay
// funciones puras de fechas (siempre en la hora local de Emilio); store.js
// guarda los eventos, prompt.js se los enseña a ERA y deskview.js dibuja el
// calendario.

export const AGENDA_LIMITS = { events: 300, text: 200 };

const pad2 = (number) => String(number).padStart(2, "0");

// Fecha local → "2026-12-05". Se guarda así para ordenar y comparar texto.
export function dateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

// "2026-12-05" → Date local, o null si no es una fecha real (p. ej. 31 de febrero).
export function parseDateKey(key) {
  const found = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(key ?? ""));
  if (!found) return null;
  const date = new Date(Number(found[1]), Number(found[2]) - 1, Number(found[3]));
  return dateKey(date) === found[0] ? date : null;
}

// "9:5" no vale; "9:05" → "09:05". Vacío si no es una hora.
export function cleanTime(value) {
  const found = /^(\d{1,2}):(\d{2})$/.exec(String(value ?? "").trim());
  if (!found) return "";
  const hours = Number(found[1]);
  const minutes = Number(found[2]);
  return hours < 24 && minutes < 60 ? `${pad2(hours)}:${pad2(minutes)}` : "";
}

// Por fecha; dentro del día, primero los que tienen hora.
export function sortEvents(events) {
  return [...events].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.time || "99").localeCompare(b.time || "99") ||
      a.createdAt - b.createdAt,
  );
}

// Los eventos desde hoy y durante `days` días.
export function upcomingEvents(events, today, days = 14) {
  const end = new Date(today);
  end.setDate(end.getDate() + days);
  const from = dateKey(today);
  const to = dateKey(end);
  return sortEvents(events).filter((event) => event.date >= from && event.date < to);
}

const EVENT_DAY = new Intl.DateTimeFormat("es-MX", {
  weekday: "short",
  day: "numeric",
  month: "short",
});

// "vie, 5 dic, 17:00 · Dentista"
export function eventLabel(event) {
  const date = parseDateKey(event.date);
  const day = date ? EVENT_DAY.format(date) : event.date;
  return `${day}${event.time ? `, ${event.time}` : ""} · ${event.text}`;
}

// «Hoy · 17:30», «Mañana», «Sáb 5 de dic · 9:00»: cuándo, visto desde `now`.
export function eventWhen(event, now) {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const date = parseDateKey(event.date);
  const day =
    event.date === dateKey(now)
      ? "Hoy"
      : event.date === dateKey(tomorrow)
        ? "Mañana"
        : date
          ? EVENT_DAY.format(date).replace(/^./, (first) => first.toUpperCase())
          : event.date;
  return event.time ? `${day} · ${event.time}` : day;
}

// Las semanas de un mes para el calendario, de lunes a domingo. Cada día:
// { key, day, inMonth }. Entre 4 y 6 semanas, sin filas sobrantes.
export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const weeks = [];
  for (let week = 0; week < 6; week++) {
    const days = [];
    for (let weekday = 0; weekday < 7; weekday++) {
      const date = new Date(year, month, 1 - offset + week * 7 + weekday);
      days.push({
        key: dateKey(date),
        day: date.getDate(),
        inMonth: date.getMonth() === month,
      });
    }
    weeks.push(days);
    const next = new Date(year, month, 1 - offset + (week + 1) * 7);
    if (next.getMonth() !== month) break;
  }
  return weeks;
}
