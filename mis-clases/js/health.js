// Salud de la app: recordatorio de respaldo e informe de diagnóstico.
// Módulo puro (sin DOM ni base de datos): se prueba directo con Node.

export const BACKUP_EVERY_DAYS = 14;
export const SNOOZE_DAYS = 3;
const DAY = 86_400_000;

/**
 * Anota un respaldo guardado. times: { all?: ms, [subjectId]: ms }.
 * Un respaldo de una sola materia solo cubre las clases de esa materia.
 */
export function recordBackup(times, subjectId, now = Date.now()) {
  return { ...(times || {}), [subjectId || 'all']: now };
}

/** ¿La clase ya estaba cuando se guardó un respaldo que la incluye? */
export function covered(cls, times) {
  const t = Math.max((times && times.all) || 0, (times && times[cls.subjectId]) || 0);
  return !!t && cls.startedAt <= t;
}

/** Fecha del respaldo más reciente (de lo que sea) o null. */
export function lastBackupAt(times) {
  const vals = Object.values(times || {}).filter((v) => typeof v === 'number');
  return vals.length ? Math.max(...vals) : null;
}

/**
 * ¿Toca recordar el respaldo? null si no. Si sí: { days, pending, lastAt }.
 * Cuenta desde la clase más vieja que no está en ningún respaldo, así que
 * quien respalda cada dos semanas nunca ve el aviso.
 */
export function backupReminder({ classes, times, snoozeUntil = 0, now = Date.now(), every = BACKUP_EVERY_DAYS }) {
  if (now < (snoozeUntil || 0)) return null;
  const pending = classes.filter((c) => c.status !== 'recording' && c.status !== 'importing' && !covered(c, times));
  if (!pending.length) return null;
  const oldest = Math.min(...pending.map((c) => c.startedAt));
  const days = Math.floor((now - oldest) / DAY);
  if (days < every) return null;
  return { days, pending: pending.length, lastAt: lastBackupAt(times) };
}

/** "hoy", "ayer" o "hace N días". */
export function daysAgo(t, now = Date.now()) {
  const d = Math.floor((startOfDay(now) - startOfDay(t)) / DAY);
  if (d <= 0) return 'hoy';
  if (d === 1) return 'ayer';
  return `hace ${d} días`;
}

function startOfDay(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

const MARK = { ok: '✓', warn: '!', fail: '✗', info: '·' };

/** Quita cualquier cosa con forma de clave de Groq (por si acaso). */
export function scrub(text) {
  return String(text ?? '').replace(/gsk_[A-Za-z0-9_-]+/g, 'gsk_…');
}

/**
 * Informe de texto para copiar y mandar. Nunca lleva la clave.
 * checks: [{ label, status: 'ok'|'warn'|'fail'|'info', detail }]
 */
export function formatReport({ version, dbName, when = Date.now(), userAgent = '', checks }) {
  const lines = [
    `Mis Clases ${version} · base de datos "${dbName}"`,
    `Fecha: ${new Date(when).toISOString()}`,
    userAgent ? `Navegador: ${userAgent}` : null,
    '',
    ...checks.map((c) => `${MARK[c.status] || '·'} ${c.label}: ${c.detail}`),
  ].filter((l) => l !== null);
  const bad = checks.filter((c) => c.status === 'fail').length;
  const warn = checks.filter((c) => c.status === 'warn').length;
  lines.push('', bad || warn ? `Resumen: ${bad} con error, ${warn} con aviso.` : 'Resumen: todo bien.');
  return scrub(lines.join('\n'));
}

/** El peor estado de una lista: fail > warn > ok/info. */
export function worst(checks) {
  if (checks.some((c) => c.status === 'fail')) return 'fail';
  if (checks.some((c) => c.status === 'warn')) return 'warn';
  return 'ok';
}
