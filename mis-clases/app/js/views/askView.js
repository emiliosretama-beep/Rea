// Panel "Pregúntale a tu clase": caja de pregunta + respuestas con sus fuentes.
// Se usa dentro de una clase (las citas suenan ahí mismo) y en #/preguntar.

import { h, icon, fmtDuration, fmtShortDate, toast, confirmDialog } from '../ui.js';
import { ask, listAsks, deleteAsk, asksEvents, askState, scopeKey } from '../ask.js';
import { answerParts, NOT_FOUND } from '../askCore.js';

const KIND = { texto: 'dicho en clase', apuntes: 'apuntes', resumen: 'resumen', pizarron: 'pizarrón', nota: 'tu nota' };
const EXAMPLES = {
  clase: 'Ej.: ¿Qué dijo del Plan de San Luis?',
  otro: 'Ej.: ¿Cuándo es el examen de francés?',
};

/** Dónde está una fuente, en palabras: "Revolución · 12:30 · dicho en clase". */
export function sourceWhere(s, { withClass = true } = {}) {
  return [
    withClass ? `${s.classTitle} (${fmtShortDate(s.startedAt)})` : null,
    s.atS != null ? fmtDuration(s.atS * 1000) : null,
    KIND[s.kind] || s.kind,
  ].filter(Boolean).join(' · ');
}

/**
 * scope: { kind: 'clase'|'materia'|'todo', classId?, subjectId? }
 * onCite(source): qué hacer al tocar una cita (escuchar, abrir la foto o ir a la clase).
 */
export async function askPanel({ scope, onCite, title = null, intro = true }) {
  const single = scope.kind === 'clase';
  const input = h('textarea', {
    id: 'ask-input', rows: 2, maxlength: 300, required: true, autocomplete: 'off', enterkeyhint: 'send',
    placeholder: single ? EXAMPLES.clase : EXAMPLES.otro,
    onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); form.requestSubmit(); } },
  });
  const btn = h('button', { class: 'btn btn-primary', id: 'btn-ask', type: 'submit' }, icon('search', 20), 'Preguntar');
  const form = h('form', { class: 'ask-form', id: 'ask-form', onsubmit: async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    btn.disabled = true;
    try { await ask(scope, q); } finally { btn.disabled = false; }
  } },
  h('label', { class: 'visually-hidden', for: 'ask-input' }, 'Tu pregunta'),
  input, btn);
  const list = h('div', { class: 'ask-list', id: 'ask-list', 'aria-live': 'polite' });

  async function paint() {
    const asks = (await listAsks(scope)).map((r) => askState(r));
    list.replaceChildren(...asks.map(card));
  }

  function card(rec) {
    const head = h('p', { class: 'answer-q' }, rec.question);
    const del = h('button', { class: 'btn-link answer-del', type: 'button', 'aria-label': `Borrar la pregunta «${rec.question}»`, onclick: async () => {
      if (await confirmDialog('¿Borrar esta pregunta?', 'Se borra solo la pregunta y su respuesta; tus clases no cambian.', 'Borrar', 'danger')) deleteAsk(rec);
    } }, icon('trash', 16), 'Borrar');
    const body = [];
    if (rec.status === 'working') {
      body.push(h('p', { class: 'tr-line', role: 'status' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), 'Buscando en tus clases y preguntando a Groq…'));
    } else if (rec.status === 'error') {
      const e = rec.error || {};
      body.push(h('p', { class: 'inline-alert card-alert', role: 'alert' }, e.message || 'Algo falló.'));
      body.push(e.kind === 'auth'
        ? h('a', { class: 'btn btn-primary btn-sm', href: '#/ajustes' }, 'Ir a Ajustes')
        : h('button', { class: 'btn btn-ghost btn-sm', type: 'button', dataset: { retry: rec.id }, onclick: () => ask(scope, rec.question, { retryOf: rec }) },
          icon('refresh', 18), e.kind === 'rate' && e.retryAfterS ? `Reintentar (espera ${Math.ceil(e.retryAfterS)} s)` : 'Reintentar'));
    } else if (!rec.found) {
      body.push(h('p', { class: 'answer-text answer-none' }, NOT_FOUND));
      body.push(h('p', { class: 'muted small' }, rec.local
        ? 'Ninguna parte de tus clases usa esas palabras (no se gastó Groq). Prueba con otras, o con el nombre del tema.'
        : 'Groq revisó lo más parecido y no encontró la respuesta. Prueba con otras palabras.'));
    } else {
      const byN = new Map((rec.sources || []).map((s) => [s.n, s]));
      body.push(h('p', { class: 'answer-text' }, answerParts(rec.text).map((p) => {
        if (p.text != null) return p.text;
        const s = byN.get(p.n);
        return s ? h('button', { class: 'cite', type: 'button', dataset: { n: String(p.n) }, 'aria-label': `Fuente ${p.n}: ${sourceWhere(s, { withClass: !single })}`, onclick: () => onCite(s) }, String(p.n)) : '';
      })));
      if (rec.uncited) body.push(h('p', { class: 'muted small' }, '⚠ Esta respuesta no citó tus clases: revísala antes de creerle.'));
      const used = (rec.sources || []).filter((s) => (rec.cited || []).includes(s.n));
      if (used.length) {
        body.push(h('details', { class: 'answer-sources' },
          h('summary', {}, `${used.length === 1 ? 'De dónde salió' : `De dónde salió (${used.length})`}`),
          h('ol', {}, used.map((s) => h('li', { value: s.n },
            h('button', { class: 'source', type: 'button', onclick: () => onCite(s) },
              h('span', { class: 'source-where' }, sourceWhere(s, { withClass: !single })),
              h('span', { class: 'source-text' }, `«${s.text}${s.text.length >= 280 ? '…' : ''}»`)))))));
      }
      body.push(h('p', { class: 'muted small' }, 'Respuesta hecha con IA solo con tus clases. Toca un número para ver de dónde salió.'));
    }
    return h('article', { class: 'answer', dataset: { status: rec.status, id: rec.id } }, head, ...body, h('div', { class: 'answer-foot' }, del));
  }

  const onAsk = (e) => { if (e.detail && e.detail.scopeKey === scopeKey(scope)) paint(); };
  asksEvents.addEventListener('change', onAsk);
  await paint();

  const el = h(single ? 'section' : 'div', { class: single ? 'section ask' : 'ask', id: 'ask' },
    title ? h('h2', { class: 'section-title' }, title) : null,
    intro ? h('p', { class: 'muted small' }, single
      ? 'Pregunta lo que quieras de esta clase. La respuesta sale solo de lo que se dijo, de los apuntes y del pizarrón, con el minuto de donde salió.'
      : 'La app busca primero en tus clases (en el dispositivo) y solo manda a Groq los trozos que tienen que ver.') : null,
    form,
    list);
  return {
    el,
    focus: () => input.focus(),
    cleanup: () => asksEvents.removeEventListener('change', onAsk),
    toastSoon: () => toast('Pregunta enviada.'),
  };
}
