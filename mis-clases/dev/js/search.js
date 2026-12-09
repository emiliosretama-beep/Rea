// Búsqueda sin acentos ni mayúsculas ("revolucion" encuentra "Revolución").
// Módulo puro (sin DOM ni base de datos): se prueba directo con Node.

/** Minúsculas y sin acentos, con el MISMO largo que el texto (para resaltar en el original). */
export function fold(text) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    out += /[\u0000-\u007f]/.test(c) ? c.toLowerCase() : (c.normalize('NFD')[0] || c).toLowerCase()[0] || c;
  }
  return out;
}

/** Palabras de la búsqueda (2+ letras, sin repetir). */
export function terms(query) {
  return [...new Set(fold(query || '').split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 2))];
}

/** ¿Están todas las palabras? Devuelve la posición del primer acierto o -1. */
export function findAll(folded, ts) {
  let first = -1;
  for (const t of ts) {
    const i = folded.indexOf(t);
    if (i < 0) return -1;
    if (first < 0 || i < first) first = i;
  }
  return first;
}

/**
 * Trozo del texto alrededor del primer acierto, partido en pedazos para resaltar.
 * @returns {{ text: string, hit: boolean }[]}
 */
export function snippet(text, ts, radius = 70) {
  const folded = fold(text);
  const at = findAll(folded, ts);
  if (at < 0) return [{ text: text.slice(0, radius * 2), hit: false }];
  let start = Math.max(0, at - radius);
  let end = Math.min(text.length, at + radius * 1.6);
  // no cortar palabras a la mitad
  if (start > 0) { const sp = text.indexOf(' ', start); if (sp > 0 && sp < at) start = sp + 1; }
  if (end < text.length) { const sp = text.lastIndexOf(' ', end); if (sp > at) end = sp; }
  // marcar todas las apariciones dentro del trozo
  const marks = [];
  for (const t of ts) {
    for (let i = folded.indexOf(t, start); i >= 0 && i < end; i = folded.indexOf(t, i + t.length)) marks.push([i, Math.min(i + t.length, end)]);
  }
  marks.sort((a, b) => a[0] - b[0]);
  const parts = [];
  let pos = start;
  if (start > 0) parts.push({ text: '…', hit: false });
  for (const [a, b] of marks) {
    if (a < pos) continue; // solapado
    if (a > pos) parts.push({ text: text.slice(pos, a), hit: false });
    parts.push({ text: text.slice(a, b), hit: true });
    pos = b;
  }
  if (pos < end) parts.push({ text: text.slice(pos, end), hit: false });
  if (end < text.length) parts.push({ text: '…', hit: false });
  return parts;
}

/**
 * Busca en todo. data: { classes, subjects, paragraphsByClass: Map(classId → [{start, text}]), notes, items, photos? }.
 * Las fotos cuentan solo si ya se leyeron con IA (reading.text).
 * Devuelve grupos por clase (la más nueva primero) y pendientes sin clase.
 */
export function searchAll(query, data, { perClass = 6 } = {}) {
  const ts = terms(query);
  if (!ts.length) return { terms: ts, groups: [], loose: [], total: 0 };
  const subjects = new Map(data.subjects.map((s) => [s.id, s]));
  const notesBy = new Map(data.notes.map((n) => [n.classId, n]));
  const itemsBy = new Map();
  const loose = [];
  for (const it of data.items) {
    if (it.status === 'dismissed') continue;
    if (it.classId && data.classes.some((c) => c.id === it.classId)) {
      if (!itemsBy.has(it.classId)) itemsBy.set(it.classId, []);
      itemsBy.get(it.classId).push(it);
    } else if (findAll(fold(`${it.title} ${it.quote || ''}`), ts) >= 0) {
      loose.push({ kind: 'pendiente', item: it, parts: snippet(it.title, ts) });
    }
  }
  const has = (text) => !!text && findAll(fold(text), ts) >= 0;
  const photosBy = new Map();
  for (const ph of data.photos || []) {
    const text = ph.reading && ph.reading.status === 'done' ? ph.reading.text : '';
    if (!text) continue;
    if (!photosBy.has(ph.classId)) photosBy.set(ph.classId, []);
    photosBy.get(ph.classId).push({ ...ph, text });
  }
  let total = loose.length;
  const groups = [];
  for (const cls of [...data.classes].sort((a, b) => b.startedAt - a.startedAt)) {
    const subject = subjects.get(cls.subjectId);
    const hits = [];
    if (has(`${cls.title} ${subject ? subject.name : ''}`)) hits.push({ kind: 'clase', parts: snippet(cls.title, ts) });
    for (const it of itemsBy.get(cls.id) || []) {
      const t = `${it.title} ${it.quote || ''}`;
      if (has(t)) hits.push({ kind: 'pendiente', item: it, parts: snippet(has(it.title) ? it.title : it.quote, ts) });
    }
    const n = notesBy.get(cls.id);
    if (n && n.result) {
      const r = n.result;
      const blocks = [
        r.resumen,
        ...(r.temas || []).map((t) => `${t.titulo}: ${t.puntos.join('; ')}`),
        ...(r.recalco || []).map((x) => `${x.idea} — ${x.cita}`),
        ...(r.preguntas || []).map((q) => `${q.pregunta} ${q.respuesta}`),
      ];
      for (const b of blocks) if (has(b)) hits.push({ kind: 'apuntes', parts: snippet(b, ts) });
    }
    for (const ph of photosBy.get(cls.id) || []) {
      if (has(ph.text)) hits.push({ kind: 'pizarron', photoId: ph.id, atS: ph.atMs / 1000, parts: snippet(ph.text, ts) });
    }
    for (const j of cls.jots || []) {
      if (has(j.text)) hits.push({ kind: 'nota', atS: j.atMs / 1000, parts: snippet(j.text, ts) });
    }
    for (const p of data.paragraphsByClass.get(cls.id) || []) {
      if (has(p.text)) hits.push({ kind: 'texto', atS: p.start, parts: snippet(p.text, ts) });
    }
    if (hits.length) {
      total += hits.length;
      groups.push({ cls, subject, hits: hits.slice(0, perClass), more: Math.max(0, hits.length - perClass) });
    }
  }
  return { terms: ts, groups, loose, total };
}
