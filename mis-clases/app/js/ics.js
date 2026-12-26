// Calendario .ics (RFC 5545) con los pendientes confirmados que tienen fecha.
// Cada pendiente es un evento de día completo con aviso el día anterior a las 9:00.
// Módulo puro (sin DOM): se prueba directo con Node.

import { fromISO, toISO } from './dates.js';

const CRLF = '\r\n';
const KIND = { entrega: 'Entrega', examen: 'Examen', tarea: 'Tarea', aviso: 'Aviso' };
const enc = new TextEncoder();

/** Escapa texto: \ ; , y saltos de línea (sección 3.3.11). */
export const escapeText = (s) => String(s ?? '')
  .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Corta líneas de más de 75 bytes; la continuación empieza con un espacio (sección 3.1). */
export function fold(line) {
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = '';
  let bytes = 0;
  let limit = 75;
  for (const ch of line) { // por carácter: nunca parte una letra con acento o un emoji
    const b = enc.encode(ch).length;
    if (bytes + b > limit) {
      out.push(cur);
      cur = '';
      bytes = 0;
      limit = 74; // el espacio inicial cuenta
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join(CRLF + ' ');
}

const ymd = (iso) => iso.replace(/-/g, '');
const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const nextDay = (iso) => {
  const d = fromISO(iso);
  d.setDate(d.getDate() + 1);
  return toISO(d);
};

/**
 * Versión del evento (SEQUENCE). El UID es siempre el mismo para cada pendiente; si se
 * vuelve a mandar con otra fecha, la versión sube para que el calendario lo tome como
 * una actualización del mismo evento y no como uno nuevo.
 */
export const icsSequence = (it) => (it.calSeq || 0) + (it.calDue && it.calDue !== it.due ? 1 : 0);

/** ¿Se puede poner en el calendario? Confirmado, con fecha y sin hacer. */
export const exportable = (it) => it.status === 'confirmed' && !!it.due;

/**
 * @param items     pendientes (solo se usan los exportables)
 * @param subjects  Map id → materia
 * @param classes   Map id → clase
 */
export function buildICS(items, { subjects = new Map(), classes = new Map(), now = Date.now() } = {}) {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Mis Clases//Pendientes//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Mis Clases',
  ];
  for (const it of items.filter(exportable)) {
    const subject = subjects.get(it.subjectId);
    const cls = classes.get(it.classId);
    const summary = `${KIND[it.kind] || 'Pendiente'}: ${it.title}${subject ? ` · ${subject.name}` : ''}`;
    const desc = [
      it.quote ? `El profe dijo: «${it.quote}»` : null,
      it.whenText ? `Cuándo: «${it.whenText}»` : null,
      cls ? `Clase: ${cls.title} (${new Date(cls.startedAt).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })})` : null,
      'Desde Mis Clases.',
    ].filter(Boolean).join('\n');
    lines.push(
      'BEGIN:VEVENT',
      `UID:${it.id}@mis-clases`,
      `DTSTAMP:${stamp(now)}`,
      `LAST-MODIFIED:${stamp(now)}`,
      `SEQUENCE:${icsSequence(it)}`,
      `DTSTART;VALUE=DATE:${ymd(it.due)}`,
      `DTEND;VALUE=DATE:${ymd(nextDay(it.due))}`,
      `SUMMARY:${escapeText(summary)}`,
      `DESCRIPTION:${escapeText(desc)}`,
      'TRANSP:TRANSPARENT',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`Mañana: ${summary}`)}`,
      'TRIGGER:-PT15H', // el día anterior a las 9:00
      'END:VALARM',
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join(CRLF) + CRLF;
}
