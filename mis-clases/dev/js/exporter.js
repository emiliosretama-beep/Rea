// Apuntes de una clase como documento: la misma estructura sirve para el
// Markdown (compartir, copiar) y para la vista que se imprime o guarda en PDF.
// Módulo puro (sin DOM): se prueba directo con Node.

import { fmtDay } from './dates.js';

const KIND = { entrega: 'Entrega', examen: 'Examen', tarea: 'Tarea', aviso: 'Aviso' };
const mmss = (s) => {
  const t = Math.max(0, Math.floor(s || 0));
  const p = (n) => String(n).padStart(2, '0');
  return t >= 3600 ? `${Math.floor(t / 3600)}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}` : `${p(Math.floor(t / 60))}:${p(t % 60)}`;
};
const longDate = (ms) => new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(ms));

/**
 * Bloques: { t: 'h1'|'h2'|'h3'|'meta'|'p'|'ul'|'ol'|'note', text?, items?: [{ text, sub? }] }
 */
export function buildDoc({ cls, subject, notes, items = [], paragraphs = [], includeTranscript = false, photos = [] }) {
  const doc = [
    { t: 'h1', text: cls.title },
    { t: 'meta', text: `${subject ? subject.name + ' · ' : ''}${longDate(cls.startedAt)}` },
  ];
  const r = notes && notes.result;
  if (r && r.resumen) doc.push({ t: 'h2', text: 'Resumen' }, { t: 'p', text: r.resumen });

  const its = items.filter((i) => i.status !== 'dismissed').sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'));
  if (its.length) {
    doc.push({ t: 'h2', text: 'Entregas y exámenes' }, {
      t: 'ul',
      items: its.map((i) => ({
        text: `${KIND[i.kind] || 'Pendiente'}: ${i.title} — ${i.due ? fmtDay(i.due) : i.whenText ? `«${i.whenText}» (sin fecha exacta)` : 'sin fecha'}`
          + (i.status === 'suggested' ? ' (por confirmar)' : i.status === 'done' ? ' (hecho)' : ''),
        sub: i.quote ? `El profe dijo: «${i.quote}»` : null,
      })),
    });
  }
  if (r && r.recalco && r.recalco.length) {
    doc.push({ t: 'h2', text: 'Lo que el profe recalcó' }, {
      t: 'ul',
      items: r.recalco.map((x) => ({ text: x.idea || x.cita, sub: x.idea && x.cita ? `«${x.cita}»${x.atS != null ? ` (${mmss(x.atS)})` : ''}` : null })),
    });
  }
  if (r && r.temas && r.temas.length) {
    doc.push({ t: 'h2', text: 'Temas' });
    for (const t of r.temas) doc.push({ t: 'h3', text: t.titulo }, { t: 'ul', items: t.puntos.map((p) => ({ text: p })) });
  }
  if (r && r.preguntas && r.preguntas.length) {
    doc.push({ t: 'h2', text: 'Preguntas de repaso' }, { t: 'ol', items: r.preguntas.map((q) => ({ text: q.pregunta, sub: q.respuesta })) });
  }
  // Mis notas (0.15): lo que escribiste durante la clase, en su minuto.
  const jots = (cls.jots || []).slice().sort((a, b) => a.atMs - b.atMs);
  if (jots.length) {
    doc.push({ t: 'h2', text: 'Mis notas' }, { t: 'ul', items: jots.map((j) => ({ text: `[${mmss(j.atMs / 1000)}] ${j.text}` })) });
  }
  // Pizarrón: solo el texto leído con IA (las fotos se quedan en la app).
  const read = photos.filter((p) => p.reading && p.reading.status === 'done' && p.reading.text);
  if (read.length) {
    doc.push({ t: 'h2', text: 'Pizarrón' });
    for (const p of read) {
      doc.push({ t: 'h3', text: `Foto del minuto ${mmss(p.atMs / 1000)}` },
        { t: 'ul', items: p.reading.text.split(/\r?\n/).map((l) => l.replace(/^\s*[-•*]\s+/, '').trim()).filter(Boolean).map((text) => ({ text })) });
    }
  }
  if (includeTranscript && paragraphs.length) {
    doc.push({ t: 'h2', text: 'Transcripción' });
    for (const p of paragraphs) doc.push({ t: 'p', text: `[${mmss(p.start)}] ${p.text}` });
  }
  if (!r && !(includeTranscript && paragraphs.length)) doc.push({ t: 'note', text: 'Esta clase todavía no tiene apuntes.' });
  doc.push({ t: 'note', text: r ? 'Apuntes hechos con IA desde la grabación de la clase (Mis Clases). Pueden tener errores: revisa lo importante.' : 'Desde Mis Clases.' });
  return doc;
}

/** Evita que el texto se lea como formato de Markdown al inicio de una línea. */
const safe = (s) => String(s ?? '').replace(/\r?\n/g, ' ').replace(/^([#>*+-]|\d+\.)\s/, '\\$1 ');

export function toMarkdown(doc) {
  const out = [];
  for (const b of doc) {
    if (b.t === 'h1') out.push(`# ${safe(b.text)}`, '');
    else if (b.t === 'h2') out.push(`## ${safe(b.text)}`, '');
    else if (b.t === 'h3') out.push(`### ${safe(b.text)}`, '');
    else if (b.t === 'meta') out.push(`*${safe(b.text)}*`, '');
    else if (b.t === 'p') out.push(safe(b.text), '');
    else if (b.t === 'note') out.push('---', '', `*${safe(b.text)}*`, '');
    else if (b.t === 'ul' || b.t === 'ol') {
      b.items.forEach((it, i) => {
        out.push(`${b.t === 'ol' ? `${i + 1}.` : '-'} ${safe(it.text)}`);
        if (it.sub) out.push(`   ${safe(it.sub)}`);
      });
      out.push('');
    }
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
