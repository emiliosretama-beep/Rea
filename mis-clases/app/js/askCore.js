// "Pregúntale a tu clase": parte pura (sin DOM ni base de datos), se prueba en Node.
// 1) Junta trozos de tus clases (lo dicho, los apuntes y lo leído del pizarrón).
// 2) Elige los que más tienen que ver con la pregunta (sin IA, en el dispositivo).
// 3) Solo esos trozos van a Groq, numerados, y la respuesta debe citarlos: [2].

import { fold } from './search.js';

// Sin acentos (ya pasaron por fold): palabras que no ayudan a buscar.
const STOP = new Set(('que el la los las lo un una unos unas de del al a ante en y e o u ni es son fue fueron era ser estar esta este esto estos estas ese esa eso '
  + 'por para con sin se le les su sus mi mis tu tus me te nos como cuando donde cual cuales quien quienes cuanto cuantos cuanta cuantas '
  + 'mas muy ya pero si no hay tiene tienen tenemos tengo hacer hace hizo va van vamos dijo dice decia explico explica hablo habla menciono '
  + 'profe profesor profesora maestro maestra clase clases sobre tema temas algo alguna algun todo toda todos todas otra otro otros '
  + 'qu le the of and to is what').split(/\s+/));

export const CONTEXT_CHARS = 12_000; // ~3 800 tokens: cabe con margen en 8 000 por minuto
export const PASSAGE_CHARS = 900;
export const MAX_SOURCES = 12;
const KIND_BOOST = { apuntes: 1.25, nota: 1.2, pizarron: 1.15, texto: 1, resumen: 0.6 };

/** Palabras útiles de la pregunta (sin acentos, sin palabras vacías, 3+ letras). */
export function queryTerms(question) {
  const words = fold(String(question || '')).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 3 && !STOP.has(w));
  return [...new Set(words)];
}

const wordsOf = (text) => fold(String(text || '')).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** ¿La palabra coincide con el término? Igual, o misma raíz en palabras largas (revolución ~ revolucionario). */
export function matches(word, term) {
  if (word === term) return true;
  // Raíz de al menos 5 letras: «clase» no debe coincidir con «claro» ni «tarea» con «tarde».
  if (term.length >= 5) return word.startsWith(term.slice(0, Math.max(5, term.length - 2)));
  return /^\d+$/.test(term) ? false : word === term + 's' || word === term + 'es';
}

/**
 * Trozos de las clases del alcance. classes: [{ id, title, startedAt, subjectId }].
 * paragraphsByClass: Map(classId → [{ start, text }]); notes: [{ classId, result }]; photos: [{ classId, atMs, reading }].
 */
export function buildPassages({ classes, subjects = [], paragraphsByClass = new Map(), notes = [], photos = [] }) {
  const subj = new Map(subjects.map((s) => [s.id, s.name]));
  const byId = new Map(classes.map((c) => [c.id, c]));
  const out = [];
  const add = (cls, kind, text, atS = null, extra = {}) => {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return;
    out.push({ classId: cls.id, classTitle: cls.title, subject: subj.get(cls.subjectId) || '', startedAt: cls.startedAt, kind, atS, text: t.slice(0, PASSAGE_CHARS), ...extra });
  };
  for (const cls of classes) {
    for (const p of paragraphsByClass.get(cls.id) || []) add(cls, 'texto', p.text, p.start);
    for (const j of cls.jots || []) add(cls, 'nota', j.text, j.atMs / 1000);
  }
  for (const n of notes) {
    const cls = byId.get(n.classId);
    const r = n && n.result;
    if (!cls || !r) continue;
    add(cls, 'resumen', r.resumen);
    for (const t of r.temas || []) add(cls, 'apuntes', `${t.titulo}: ${(t.puntos || []).join('; ')}`);
    for (const x of r.recalco || []) add(cls, 'apuntes', `${x.idea}${x.cita ? ` — «${x.cita}»` : ''}`, x.atS != null ? x.atS : null);
  }
  for (const ph of photos) {
    const cls = byId.get(ph.classId);
    const text = ph.reading && ph.reading.status === 'done' ? ph.reading.text : '';
    if (cls && text) add(cls, 'pizarron', text, ph.atMs / 1000, { photoId: ph.id });
  }
  return out;
}

/** Puntaje tipo BM25 simplificado: términos raros pesan más; los apuntes un poco más que el texto. */
export function rank(passages, terms) {
  if (!terms.length) return [];
  const words = passages.map((p) => wordsOf(p.text));
  const df = terms.map((t) => words.filter((ws) => ws.some((w) => matches(w, t))).length);
  const N = passages.length;
  const scored = [];
  passages.forEach((p, i) => {
    let score = 0;
    let hit = 0;
    terms.forEach((t, k) => {
      const tf = words[i].filter((w) => matches(w, t)).length;
      if (!tf) return;
      hit++;
      score += Math.log(1 + N / df[k]) * (1 + Math.log(tf));
    });
    if (!score) return;
    // Que estén varias palabras de la pregunta vale más que repetir una.
    score *= (KIND_BOOST[p.kind] || 1) * (1 + 0.5 * (hit - 1));
    scored.push({ ...p, score });
  });
  return scored.sort((a, b) => b.score - a.score);
}

/**
 * Elige las fuentes para la pregunta. Si ninguna coincide y el alcance es una
 * sola clase, usa su resumen y temas (sirve para "¿de qué trató la clase?").
 * Devuelve las fuentes en orden de clase y minuto, ya numeradas (n desde 1).
 */
export function pickSources(passages, question, { maxChars = CONTEXT_CHARS, max = MAX_SOURCES, singleClass = false } = {}) {
  let ranked = rank(passages, queryTerms(question));
  if (!ranked.length && singleClass) ranked = passages.filter((p) => p.kind === 'resumen' || p.kind === 'apuntes').map((p) => ({ ...p, score: 0 }));
  const picked = [];
  let chars = 0;
  for (const p of ranked) {
    if (picked.length >= max) break;
    if (chars + p.text.length > maxChars) continue;
    picked.push(p);
    chars += p.text.length;
  }
  picked.sort((a, b) => a.startedAt - b.startedAt || (a.atS ?? -1) - (b.atS ?? -1));
  return picked.map((p, i) => ({ ...p, n: i + 1 }));
}

const KIND_LABEL = { texto: 'dicho en clase', apuntes: 'apuntes', resumen: 'resumen de la clase', pizarron: 'pizarrón', nota: 'nota del estudiante' };

export function mmss(s) {
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const ss = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${String(m).padStart(2, '0')}:${ss}`;
}

const dateLabel = (ms) => new Date(ms).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' });

export const NOT_FOUND = 'No lo encontré en tus clases.';

export function askPrompt(question, sources) {
  return [
    'Eres el asistente de estudio de un estudiante. Responde su pregunta usando SOLO estas fuentes, que son fragmentos de sus propias clases.',
    '',
    `Pregunta: «${String(question).trim()}»`,
    '',
    'Fuentes:',
    ...sources.map((s) => `[${s.n}] (${[s.subject, s.classTitle, dateLabel(s.startedAt), s.atS != null ? `minuto ${mmss(s.atS)}` : null, KIND_LABEL[s.kind]].filter(Boolean).join(' · ')}) ${s.text}`),
    '',
    'Reglas:',
    '- Responde en español, claro y corto: máximo 6 oraciones o una lista corta con "- ".',
    '- Usa SOLO lo que dicen las fuentes. No agregues datos, fechas ni nombres que no estén ahí.',
    '- Después de cada dato pon el número de su fuente entre corchetes, por ejemplo [2]. Puedes citar varias: [1][3].',
    `- Si las fuentes no responden la pregunta, en "respuesta" escribe exactamente "${NOT_FOUND}" y pon "encontrado": false.`,
  ].join('\n');
}

const S = { type: 'string' };
export const ASK_SCHEMA = { type: 'object', additionalProperties: false, required: ['respuesta', 'encontrado'], properties: { respuesta: S, encontrado: { type: 'boolean' } } };

/**
 * Revisa la respuesta: quita citas a fuentes que no existen y dice cuáles se usaron.
 * Devuelve { text, found, cited: [n…], uncited: boolean }.
 */
export function checkAnswer(raw, sources) {
  const valid = new Set(sources.map((s) => s.n));
  let text = String((raw && raw.respuesta) || '').trim();
  const cited = [];
  text = text.replace(/\[(\d+)\]/g, (m, d) => {
    const n = Number(d);
    if (!valid.has(n)) return '';
    if (!cited.includes(n)) cited.push(n);
    return m;
  }).replace(/[ \t]{2,}/g, ' ').replace(/[ \t]+([.,;:])/g, '$1').trim();
  const found = !!(raw && raw.encontrado) && !!text && text !== NOT_FOUND;
  return { text: text || NOT_FOUND, found, cited, uncited: found && !cited.length };
}

/** Divide la respuesta en texto y citas para pintarla: [{ text } | { n }]. */
export function answerParts(text) {
  const parts = [];
  let last = 0;
  for (const m of String(text).matchAll(/\[(\d+)\]/g)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index) });
    parts.push({ n: Number(m[1]) });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}
