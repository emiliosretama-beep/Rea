// Buscar en títulos, apuntes, pendientes y en todo lo que se dijo en clase.
import * as db from '../db.js';
import { h, icon, fmtDuration, fmtShortDate } from '../ui.js';
import { groupParagraphs } from '../transcriber.js';
import { searchAll } from '../search.js';
import { KIND_LABEL } from '../items.js';

const KIND = { clase: 'Clase', texto: 'Dicho en clase', apuntes: 'Apuntes', pendiente: 'Pendiente', pizarron: 'Pizarrón', nota: 'Tu nota' };

export async function render(params = {}) {
  const input = h('input', {
    type: 'search', id: 'search-input', placeholder: 'Ej.: Madero, examen, passé composé', autocomplete: 'off',
    enterkeyhint: 'search', 'aria-label': 'Buscar en mis clases', value: params.q || '',
  });
  const results = h('div', { class: 'search-results', id: 'search-results', 'aria-live': 'polite' });
  const page = h('div', { class: 'page' },
    h('a', { class: 'back', href: '#/' }, icon('back', 18), 'Clases'),
    h('header', { class: 'page-head' },
      h('h1', { class: 'page-title' }, 'Buscar'),
      h('a', { class: 'btn btn-ghost btn-sm', id: 'btn-ask-all', href: '#/preguntar' }, icon('text', 18), 'Preguntar')),
    h('label', { class: 'search-box' }, icon('search', 20), input),
    results);

  // Todo se carga una vez; buscar es en memoria (rápido aunque haya muchas clases).
  const [classes, subjects, transcripts, notes, items, photos] = await Promise.all([
    db.getAll('classes'), db.getAll('subjects'), db.getAll('transcripts'), db.getAll('notes'), db.getAll('items'), db.getAll('photos'),
  ]);
  const byClass = new Map();
  for (const t of transcripts.sort((a, b) => a.index - b.index)) {
    if (!byClass.has(t.classId)) byClass.set(t.classId, []);
    byClass.get(t.classId).push(...(t.segments || []));
  }
  const paragraphsByClass = new Map([...byClass].map(([id, segs]) => [id, groupParagraphs(segs)]));
  const data = { classes, subjects, paragraphsByClass, notes, items, photos };

  const marked = (parts) => parts.map((p) => (p.hit ? h('mark', {}, p.text) : p.text));
  const hitRow = (cls, hit) => {
    const href = hit.kind === 'texto' || hit.kind === 'nota' ? `#/clase/${encodeURIComponent(cls.id)}?t=${Math.floor(hit.atS)}`
      : hit.kind === 'apuntes' ? `#/clase/${encodeURIComponent(cls.id)}?ver=apuntes`
      : hit.kind === 'pizarron' ? `#/clase/${encodeURIComponent(cls.id)}?foto=${encodeURIComponent(hit.photoId)}`
        : `#/clase/${encodeURIComponent(cls.id)}`;
    return h('li', {}, h('a', { class: 'hit', href },
      h('span', { class: 'hit-kind' }, hit.kind === 'pendiente' ? (KIND_LABEL[hit.item.kind] || KIND.pendiente) : KIND[hit.kind],
        hit.kind === 'texto' || hit.kind === 'pizarron' || hit.kind === 'nota' ? h('span', { class: 'mono' }, ` · ${fmtDuration(hit.atS * 1000)}`) : null),
      h('span', { class: 'hit-text' }, marked(hit.parts))));
  };

  // replaceChildren escribiría "null": se quitan los vacíos
  const put = (...kids) => results.replaceChildren(...kids.flat().filter(Boolean));

  function run() {
    const q = input.value.trim();
    history.replaceState(null, '', `#/buscar${q ? `?q=${encodeURIComponent(q)}` : ''}`); // al volver, sigue la búsqueda
    if (!q) {
      results.replaceChildren(h('p', { class: 'muted' }, 'Busca en títulos, apuntes, pendientes y en todo lo que se dijo en clase. Sin acentos también funciona.'));
      return;
    }
    const r = searchAll(q, data);
    if (!r.terms.length) { results.replaceChildren(h('p', { class: 'muted' }, 'Escribe al menos 2 letras.')); return; }
    if (!r.total) {
      put(h('p', { class: 'muted' }, `No encontré «${q}».`),
        transcripts.length ? null : h('p', { class: 'muted small' }, 'Tus clases todavía no tienen texto: transcríbelas para poder buscar en lo que se dijo.'));
      return;
    }
    put(
      h('p', { class: 'muted small' }, `${r.total} ${r.total === 1 ? 'resultado' : 'resultados'}`),
      ...r.groups.map((g) => h('section', { class: 'hit-group' },
        h('a', { class: 'hit-class', href: `#/clase/${encodeURIComponent(g.cls.id)}`, style: { '--dot': g.subject ? g.subject.color : 'var(--graphite)' } },
          h('span', { class: 'dot', 'aria-hidden': 'true' }),
          h('span', { class: 'row-main' }, h('strong', {}, g.cls.title),
            h('span', { class: 'muted small' }, `${g.subject ? g.subject.name + ' · ' : ''}${fmtShortDate(g.cls.startedAt)}`))),
        h('ul', { class: 'hits' }, g.hits.map((hit) => hitRow(g.cls, hit))),
        g.more ? h('p', { class: 'muted small' }, `y ${g.more} más en esta clase`) : null)),
      r.loose.length ? h('section', { class: 'hit-group' },
        h('a', { class: 'hit-class', href: '#/pendientes' }, h('span', { class: 'row-main' }, h('strong', {}, 'Pendientes agregados a mano'))),
        h('ul', { class: 'hits' }, r.loose.map((hit) => h('li', {}, h('a', { class: 'hit', href: '#/pendientes' },
          h('span', { class: 'hit-kind' }, KIND_LABEL[hit.item.kind] || KIND.pendiente), h('span', { class: 'hit-text' }, marked(hit.parts))))))) : null,
    );
  }

  let timer = null;
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 180); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(timer); run(); input.blur(); } });
  run();
  setTimeout(() => { if (!params.q) input.focus(); }, 50);
  return { el: page, cleanup: () => clearTimeout(timer) };
}
