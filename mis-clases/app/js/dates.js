// Fechas dichas en clase ("el viernes", "le 15 décembre") → fecha del calendario.
//
// Regla de oro: NUNCA inventar. La fecha se calcula aquí, con reglas fijas,
// desde el día de la clase; la IA solo copia las palabras del profe. Si la
// frase es vaga ("la próxima clase", "la semana que viene") no se pone fecha:
// se da una pista y tú eliges. Toda fecha se muestra con la frase original y
// espera tu confirmación.
//
// Módulo puro (sin DOM): se prueba directo con Node.

const WEEKDAYS = {
  es: ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'],
  fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
};
const MONTHS = {
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  fr: ['janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout', 'septembre', 'octobre', 'novembre', 'decembre'],
};
const NUMBERS = {
  un: 1, una: 1, uno: 1, une: 1, dos: 2, deux: 2, tres: 3, trois: 3, cuatro: 4, quatre: 4, cinco: 5, cinq: 5,
  seis: 6, six: 6, siete: 7, sept: 7, ocho: 8, huit: 8, nueve: 9, neuf: 9, diez: 10, dix: 10,
  once: 11, onze: 11, doce: 12, douze: 12, trece: 13, treize: 13, catorce: 14, quatorze: 14, quince: 15, quinze: 15,
};

const DAY_FMT = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
const DM_FMT = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'long' });

/** Quita acentos, mayúsculas y signos (deja / y - para fechas como 15/12). */
export function normalize(text) {
  return (text || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[’']/g, ' ').replace(/[^a-z0-9/\-\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

/** Fecha local a mediodía (evita saltos por horario de verano). */
const atNoon = (y, m, d) => new Date(y, m, d, 12);
const fromMs = (ms) => { const d = new Date(ms); return atNoon(d.getFullYear(), d.getMonth(), d.getDate()); };
const addDays = (date, n) => atNoon(date.getFullYear(), date.getMonth(), date.getDate() + n);
export const toISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromISO = (s) => { const [y, m, d] = s.split('-').map(Number); return atNoon(y, m - 1, d); };
export const fmtDay = (iso) => DAY_FMT.format(fromISO(iso));

/** Lunes de la semana de esa fecha (semanas de lunes a domingo). */
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));

/** Próximo día de la semana `wd` (0 = domingo) estrictamente después de `from` (o el mismo día si allowSame). */
function nextWeekday(from, wd, allowSame = false) {
  let diff = (wd - from.getDay() + 7) % 7;
  if (diff === 0 && !allowSame) diff = 7;
  return addDays(from, diff);
}

function validDate(y, m, d) {
  const x = atNoon(y, m, d);
  return x.getMonth() === m && x.getDate() === d ? x : null;
}

const num = (w) => (/^\d+$/.test(w) ? Number(w) : NUMBERS[w] ?? null);

/**
 * Convierte lo que dijo el profe en una fecha.
 * @param {string} text  palabras exactas ("el viernes", "dans deux semaines")
 * @param {number} classMs  momento de la clase (ms)
 * @param {'es'|'fr'} lang
 * @returns {{ date: string|null, kind: 'exacta'|'ambigua'|'conflicto'|'vaga'|'ninguna', rule: string, hint: string|null, alt: string|null }}
 *   alt: la otra fecha posible (ambigua o conflicto), para elegirla con un toque.
 */
export function resolveWhen(text, classMs, lang = 'es') {
  const t = normalize(text);
  const base = fromMs(classMs);
  const said = `«${(text || '').trim()}»`;
  const exact = (d, why) => ({ date: toISO(d), kind: 'exacta', rule: `${said} ${why} → ${fmtDay(toISO(d))}`, hint: null, alt: null });
  const vague = (hint) => ({ date: null, kind: 'vaga', rule: `${said} no dice un día exacto`, hint, alt: null });
  if (!t) return { date: null, kind: 'ninguna', rule: 'El profe no dijo cuándo', hint: null, alt: null };

  const L = WEEKDAYS[lang] ? lang : 'es';
  const months = [...MONTHS.es, ...MONTHS.fr];
  const monthIdx = (w) => months.indexOf(w) % 12;
  const weekdayIn = (s) => {
    for (const l of ['es', 'fr']) {
      const i = WEEKDAYS[l].findIndex((w) => new RegExp(`\\b${w}\\b`).test(s));
      if (i >= 0) return i;
    }
    return -1;
  };
  const statedWd = weekdayIn(t);
  /** Si además dijo un día de la semana que no coincide con la fecha, avisa. */
  const checkWeekday = (d, why) => {
    const r = exact(d, why);
    if (statedWd >= 0 && statedWd !== d.getDay()) {
      const name = (i) => WEEKDAYS.es[i].replace('miercoles', 'miércoles').replace('sabado', 'sábado');
      // la otra opción: el ${name(statedWd)} más cercano a esa fecha
      let diff = (statedWd - d.getDay() + 7) % 7;
      if (diff > 3) diff -= 7;
      return { ...r, kind: 'conflicto', alt: toISO(addDays(d, diff)), hint: `Dijo ${name(statedWd)}, pero el ${DM_FMT.format(d)} es ${name(d.getDay())}. Revisa cuál es.` };
    }
    return r;
  };
  /** Día y mes sin año: el más cercano que no haya pasado hace más de una semana. */
  const dayMonth = (day, m, year) => {
    let y = year ?? base.getFullYear();
    let d = validDate(y, m, day);
    if (!d) return null;
    if (year == null && d < addDays(base, -7)) d = validDate(++y, m, day);
    return d;
  };

  // 1) Numérica: 15/12, 15-12-2026 (día/mes, como en México y Francia)
  let m = /\b(\d{1,2})[/\-.](\d{1,2})(?:[/\-.](\d{2,4}))?\b/.exec(t);
  if (m) {
    const year = m[3] ? (m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])) : null;
    const d = dayMonth(Number(m[1]), Number(m[2]) - 1, year);
    if (d) return checkWeekday(d, 'es una fecha');
  }

  // 2) "15 de diciembre", "le 15 décembre", "1er mars"
  const monthRe = months.join('|');
  m = new RegExp(`\\b(\\d{1,2}|primero|premier|1er)\\s+(?:de\\s+)?(${monthRe})\\b(?:\\s+(?:de\\s+|del\\s+)?(\\d{4}))?`).exec(t);
  if (m) {
    const day = /^\d+$/.test(m[1]) ? Number(m[1]) : 1;
    const d = dayMonth(day, monthIdx(m[2]), m[3] ? Number(m[3]) : null);
    if (d) return checkWeekday(d, 'es una fecha');
  }

  // 2b) Solo el día: "el 15", "para el día 3", "le 15" → este mes, o el siguiente si ya pasó
  m = /\b(?:el|para el|hasta el|le|pour le|avant le)\s+(?:dia\s+)?(\d{1,2})\b(?!\s*(?:de\b|minutos|horas|dias|semanas|h\b|heures|minutes|jours|semaines|[/\-.]))/.exec(t);
  if (m) {
    const day = Number(m[1]);
    let d = validDate(base.getFullYear(), base.getMonth(), day);
    if (!d || day < base.getDate()) {
      const nm = atNoon(base.getFullYear(), base.getMonth() + 1, 1); // mes siguiente (cruza de año)
      d = validDate(nm.getFullYear(), nm.getMonth(), day);
    }
    if (d) return checkWeekday(d, day < base.getDate() ? 'es ese día del mes siguiente' : 'es ese día de este mes');
  }

  // 3) Expresiones idiomáticas: "en ocho días" = una semana; "en quince días" = dos
  m = /\b(?:en|dentro de|dans|d ici)\s+(?:(\d+|[a-z]+)\s+)?(dias|dia|jours|jour|semanas|semana|semaines|semaine)\b/.exec(t);
  if (m) {
    const n = m[1] ? num(m[1]) : 1;
    if (n != null) {
      const weeks = /^sem/.test(m[2]);
      let days = weeks ? n * 7 : n;
      let why = weeks ? `son ${n * 7} días después de la clase` : `son ${n} días después de la clase`;
      if (!weeks && (n === 8 || n === 15)) {
        days = n === 8 ? 7 : 14;
        why = `en el habla quiere decir ${n === 8 ? 'una semana' : 'dos semanas'}`;
      }
      return checkWeekday(addDays(base, days), why);
    }
  }

  // 4) Hoy, mañana, pasado mañana (cuidando "en la mañana")
  if (/\b(pasado manana|apres demain|apres-demain)\b/.test(t)) return exact(addDays(base, 2), 'son dos días después de la clase');
  if (/\b(hoy|aujourd hui|esta tarde|esta noche|ce soir)\b/.test(t)) return exact(base, 'es el mismo día de la clase');
  // "en la mañana" o "esta mañana" es la hora del día, no el día siguiente
  const sinHora = t.replace(/\b(?:(?:en|por|de) )?(?:la|esta) manana\b/g, ' ');
  if (/\bdemain\b/.test(t) || /\bmanana\b/.test(sinHora)) {
    return exact(addDays(base, 1), 'es el día siguiente a la clase');
  }

  // 5) Días de la semana
  if (statedWd >= 0) {
    const nextWeek = /\b(de la (proxima|siguiente) semana|de la semana que viene|de la semaine prochaine|de la semana entrante)\b/.test(t);
    if (nextWeek) return exact(addDays(mondayOf(base), 7 + ((statedWd + 6) % 7)), 'es ese día de la semana siguiente a la clase');
    const thisOne = /\b(este|esta|ce)\s+[a-z]+\b/.test(t) && !/\b(proximo|siguiente|prochain)\b/.test(t);
    const d = nextWeekday(base, statedWd, thisOne);
    const r = exact(d, thisOne ? 'es el más cercano desde el día de la clase' : 'es el siguiente después de la clase');
    // "el próximo viernes" dicho un lunes: ¿este viernes o el de la otra semana? Se avisa.
    if (/\b(proximo|proxima|siguiente|prochain|prochaine|que viene|entrante)\b/.test(t) && mondayOf(d).getTime() === mondayOf(base).getTime()) {
      const alt = addDays(d, 7);
      const short = (x) => `${WEEKDAYS.es[x.getDay()].replace('miercoles', 'miércoles').replace('sabado', 'sábado')} ${x.getDate()}`;
      return { ...r, kind: 'ambigua', alt: toISO(alt), hint: `¿${short(d).replace(/^./, (c) => c.toUpperCase())} o ${short(alt)}? «${(text || '').trim()}» puede ser este o el de la otra semana.` };
    }
    return r;
  }

  // 6) Vagas: se da una pista, no una fecha
  if (/\b(proxima|siguiente|otra) clase\b|\bprochain cours\b|\bcours prochain\b/.test(t)) return vague('Tu próxima clase de esta materia');
  if (/\b(proxima|siguiente) semana\b|\bsemana que viene\b|\bsemaine prochaine\b/.test(t)) {
    const mon = addDays(mondayOf(base), 7);
    return vague(`La semana del ${fmtDay(toISO(mon))}`);
  }
  if (/\bfin de mes\b|\bfin du mois\b/.test(t)) return vague('Antes de que termine el mes');
  return vague(null);
}
