// Guía para el examen. #/guia: nueva guía (materia y fechas) · #/guia?examen=ID: la guía de
// ese examen (la crea si no hay) · #/guia/ID: la guía con apuntes clase por clase,
// tarjetas y quiz de esas clases y un panorama opcional con IA.
import * as db from '../db.js';
import { h, icon, toast, confirmDialog } from '../ui.js';
import { createGuide, deleteGuide, guideForExam, guidesEvents, loadGuide, makeOverview, overviewState } from '../guide.js';
import { guideClasses, guideDoc, rangeText, previousExam } from '../guideCore.js';
import { buildDeck, quizPool, addDays } from '../study.js';
import { todayISO } from '../items.js';
import { relativeDue } from './itemCard.js';
import { notesQueue } from '../notes.js';
import { toMarkdown } from '../exporter.js';
import { shareFiles, safeName } from '../share.js';
import { mmss } from '../askCore.js';

const enc = encodeURIComponent;

export async function render(params = {}) {
  if (params.id) return guidePage(params.id);
  if (params.examen) {
    const g = await guideForExam(params.examen);
    if (g) {
      location.replace(`#/guia/${enc(g.id)}`);
      return h('div', { class: 'page' });
    }
    toast('Ese examen no tiene materia: elígela aquí.');
  }
  return newGuide(params);
}

// ── Nueva guía ──

async function newGuide(params) {
  const [subjects, classes, notes, items] = await Promise.all([
    db.getAll('subjects'), db.getAll('classes'), db.getAll('notes'), db.getAll('items'),
  ]);
  subjects.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const back = h('a', { class: 'back', href: '#/estudiar' }, icon('back', 18), 'Estudiar');
  const head = h('header', { class: 'page-head' }, h('h1', { class: 'page-title' }, 'Nueva guía para el examen'));
  if (!subjects.length) {
    return h('div', { class: 'page' }, back, head,
      h('div', { class: 'empty' }, h('p', {}, 'Primero agrega una materia y graba alguna clase.'), h('a', { class: 'btn btn-primary', href: '#/materias' }, 'Ir a Materias')));
  }
  const withNotes = new Set(notes.filter((n) => n.result).map((n) => n.classId));
  const today = todayISO();
  const subjectSel = h('select', { id: 'guide-subject', required: true },
    subjects.map((s) => h('option', { value: s.id, selected: s.id === params.materia }, s.name)));
  const fromIn = h('input', { type: 'date', id: 'guide-from', class: 'date-input' });
  const toIn = h('input', { type: 'date', id: 'guide-to', class: 'date-input', value: today });
  const count = h('p', { id: 'guide-count', class: 'muted small', 'aria-live': 'polite' });

  // Desde: el día después del último examen de esa materia (si hay).
  function defaults() {
    const last = previousExam({ id: null, subjectId: subjectSel.value, due: addDays(today, 1) }, items);
    fromIn.value = last ? addDays(last.due, 1) : '';
    update();
  }
  function update() {
    const list = guideClasses(classes, { subjectId: subjectSel.value, from: fromIn.value || null, to: toIn.value || null });
    const ready = list.filter((c) => withNotes.has(c.id)).length;
    count.textContent = !list.length ? 'No hay clases en esas fechas.'
      : `${list.length} clase${list.length === 1 ? '' : 's'}, ${ready} con apuntes.`;
    btn.disabled = !list.length;
  }
  subjectSel.addEventListener('change', defaults);
  fromIn.addEventListener('change', update);
  toIn.addEventListener('change', update);

  const btn = h('button', { class: 'btn btn-primary btn-lg', type: 'submit', id: 'btn-guide-create' }, 'Hacer guía');
  const form = h('form', { class: 'card stack', id: 'guide-form', onsubmit: async (e) => {
    e.preventDefault();
    if (fromIn.value && toIn.value && fromIn.value > toIn.value) return toast('La fecha "desde" va antes que "hasta".');
    btn.disabled = true;
    const g = await createGuide({ subjectId: subjectSel.value, from: fromIn.value || null, to: toIn.value || null });
    location.hash = `#/guia/${enc(g.id)}`;
  } },
  h('label', { class: 'field' }, h('span', {}, 'Materia'), subjectSel),
  h('div', { class: 'field-row' },
    h('label', { class: 'field' }, h('span', {}, 'Desde'), fromIn),
    h('label', { class: 'field' }, h('span', {}, 'Hasta'), toIn)),
  h('p', { class: 'muted small' }, '"Desde" vacío = desde la primera clase. Se propone el día después de tu último examen de esa materia.'),
  count, btn);

  // Exámenes próximos: un toque y la guía sale con sus fechas.
  const upcoming = items.filter((i) => i.kind === 'examen' && i.status === 'confirmed' && i.due && i.due >= today).sort((a, b) => a.due.localeCompare(b.due));
  const exams = upcoming.length ? [
    h('h2', { class: 'section-title' }, 'O prepárala para un examen'),
    h('ul', { class: 'list', id: 'guide-exams' }, upcoming.map((x) => h('li', {}, h('a', { class: 'row', href: `#/guia?examen=${enc(x.id)}` },
      h('span', { class: 'row-main' }, h('span', { class: 'row-title' }, x.title), h('span', { class: 'row-sub' }, relativeDue(x.due).text)),
      icon('list', 18))))),
  ] : [];

  defaults();
  return h('div', { class: 'page' }, back, head, form, ...exams);
}

// ── Página de la guía ──

async function guidePage(id) {
  const el = h('div', { class: 'page guide-page' });
  let alive = true;
  let busy = false;
  async function paint() {
    if (busy) return;
    busy = true;
    try {
      const data = await loadGuide(id);
      if (!alive) return;
      if (!data) {
        el.replaceChildren(h('a', { class: 'back', href: '#/estudiar' }, icon('back', 18), 'Estudiar'),
          h('div', { class: 'empty' }, h('p', {}, 'Esta guía ya no existe.')));
        return;
      }
      el.replaceChildren(...view(data).flat().filter(Boolean));
    } finally {
      busy = false;
    }
  }
  const onGuide = (e) => { if (!e.detail || e.detail.id === id) paint(); };
  guidesEvents.addEventListener('change', onGuide);
  notesQueue.addEventListener('class', paint);
  await paint();
  return {
    el,
    cleanup: () => {
      alive = false;
      guidesEvents.removeEventListener('change', onGuide);
      notesQueue.removeEventListener('class', paint);
    },
  };
}

function view(data) {
  const { guide, subject, range, classes, notes, progress, content, title } = data;
  const sub = [subject ? subject.name : null, rangeText(range), `${classes.length} clase${classes.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ');
  const due = range.exam && range.exam.due ? relativeDue(range.exam.due) : null;
  const head = h('header', { class: 'page-head guide-head' },
    range.exam ? h('span', { class: 'badge badge-kind kind-examen' }, 'Examen') : null,
    h('h1', { class: 'page-title' }, title),
    h('p', { class: 'page-sub', id: 'guide-sub' }, sub, due ? h('span', { class: `guide-due ${due.kind ? `due-${due.kind}` : ''}` }, ` · ${due.text}`) : null));
  const out = [h('a', { class: 'back', href: '#/estudiar' }, icon('back', 18), 'Estudiar'), head];

  if (!classes.length) {
    out.push(h('div', { class: 'empty' },
      h('p', {}, `No hay clases de ${subject ? subject.name : 'esta materia'} ${rangeText(range)}.`),
      h('p', { class: 'muted small' }, 'Cuando grabes clases en esas fechas aparecerán aquí.')));
    out.push(foot(data));
    return out;
  }

  // Estudiar solo estas clases.
  const deck = buildDeck({ classes, notes, progress }).filter((c) => !c.hidden);
  const pool = quizPool({ classes, notes, hidden: new Set([...progress.values()].filter((r) => r.hidden).map((r) => r.id)) }).filter((q) => !q.hidden);
  const qs = `guia=${enc(guide.id)}`;
  out.push(h('section', { class: 'card stack guide-study', id: 'guide-study' },
    h('p', { class: 'guide-stats' },
      h('span', {}, h('strong', {}, String(notes.length)), ` de ${classes.length} con apuntes`),
      h('span', {}, h('strong', {}, String(deck.length)), ' tarjetas'),
      h('span', {}, h('strong', {}, String(pool.length)), ' de quiz')),
    h('div', { class: 'guide-actions' },
      deck.length ? h('a', { class: 'btn btn-primary', id: 'btn-guide-cards', href: `#/estudiar?${qs}&modo=tarjetas&todas=1` }, icon('cards', 18), 'Repasar tarjetas') : null,
      pool.length ? h('a', { class: 'btn btn-ghost', id: 'btn-guide-quiz', href: `#/estudiar?${qs}&modo=quiz` }, icon('quiz', 18), 'Hacer quiz') : null),
    !deck.length && !pool.length ? h('p', { class: 'muted small' }, 'Estas clases todavía no tienen tarjetas ni quiz: salen de los apuntes.') : null));

  if (content.missing.length) {
    out.push(h('section', { class: 'card card-alert stack', id: 'guide-missing' },
      h('p', {}, h('strong', {}, `${content.missing.length} clase${content.missing.length === 1 ? '' : 's'} sin apuntes. `), 'Haz sus apuntes para que entren a la guía.'),
      h('ul', { class: 'guide-missing-list' }, content.missing.map((c) => h('li', {},
        h('a', { href: `#/clase/${enc(c.id)}?ver=apuntes` }, `${c.title} (${dayLabel(c)})`))))));
  }

  out.push(overviewCard(data));

  out.push(h('h2', { class: 'section-title' }, 'Clase por clase'));
  for (const s of content.sections) {
    if (!s.result) continue;
    const r = s.result;
    out.push(h('article', { class: 'card guide-class', dataset: { id: s.cls.id } },
      h('header', { class: 'guide-class-head' },
        h('h3', {}, h('a', { href: `#/clase/${enc(s.cls.id)}` }, s.cls.title)),
        h('span', { class: 'muted small' }, dayLabel(s.cls))),
      r.resumen ? h('p', { class: 'guide-resumen' }, r.resumen) : null,
      (r.temas || []).length ? h('ul', { class: 'guide-temas' }, r.temas.map((t) => h('li', {},
        h('strong', {}, t.titulo),
        (t.puntos || []).length ? h('ul', {}, t.puntos.map((p) => h('li', {}, p))) : null))) : null,
      (r.recalco || []).length ? [
        h('h4', { class: 'guide-sub' }, 'Lo que recalcó'),
        h('ul', { class: 'guide-recalco' }, r.recalco.map((x) => h('li', {},
          x.atS != null ? h('a', { href: `#/clase/${enc(s.cls.id)}?t=${Math.floor(x.atS)}`, class: 'guide-min' }, mmss(x.atS)) : null,
          ' ', x.idea))),
      ] : null));
  }

  if (content.pending.length) {
    out.push(h('h2', { class: 'section-title' }, 'Entregas y exámenes'),
      h('ul', { class: 'list guide-pending' }, content.pending.map((i) => h('li', { class: 'row', dataset: { status: i.status } },
        h('span', { class: 'row-main' }, h('span', { class: 'row-title' }, i.title),
          h('span', { class: 'row-sub' }, [i.due ? relativeDue(i.due).text : 'Sin fecha', i.status === 'done' ? 'Hecho' : null].filter(Boolean).join(' · ')))))));
  }

  out.push(foot(data));
  return out;
}

const dayLabel = (cls) => new Intl.DateTimeFormat('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(cls.startedAt));

function overviewCard(data) {
  const { guide, notes, content } = data;
  const ov = guide.overview;
  const state = overviewState(ov);
  const kids = [h('h2', {}, 'Panorama con IA')];
  const run = () => makeOverview(guide.id);
  const result = ov && ov.result;
  if (state === 'working') {
    kids.push(h('p', { class: 'tr-line', role: 'status' }, h('span', { class: 'spinner', 'aria-hidden': 'true' }), 'Juntando tus apuntes y preguntando a Groq…'));
  } else if (!result) {
    kids.push(h('p', { class: 'muted' }, 'Un resumen de todo junto: el hilo del tema, ideas clave y preguntas que pueden venir. Usa una sola consulta a Groq y sale solo de tus apuntes.'));
  }
  if (state === 'error') {
    const e = (ov && ov.error) || {};
    kids.push(h('p', { class: 'inline-alert card-alert', role: 'alert' }, e.message || 'Algo falló.'));
    if (e.kind === 'auth') kids.push(h('a', { class: 'btn btn-primary btn-sm', href: '#/ajustes' }, 'Ir a Ajustes'));
  }
  if (result && state !== 'working') {
    kids.push(h('p', { class: 'guide-panorama' }, result.panorama));
    if (result.repasar.length) kids.push(h('h3', {}, 'Lo que más hay que repasar'), h('ul', { class: 'guide-repasar' }, result.repasar.map((t) => h('li', {}, t))));
    if (result.claves.length) kids.push(h('h3', {}, 'Ideas clave'), h('ul', { class: 'guide-temas' }, result.claves.map((c) => h('li', {}, h('strong', {}, c.tema),
      c.puntos.length ? h('ul', {}, c.puntos.map((p) => h('li', {}, p))) : null))));
    if (result.preguntas.length) kids.push(h('h3', {}, 'Preguntas que pueden venir'), h('ol', { class: 'guide-preguntas' }, result.preguntas.map((t) => h('li', {}, t))));
    kids.push(h('p', { class: 'muted small' }, `Hecho con IA a partir de tus apuntes: revísalo.${ov.cut ? ' Eran muchos apuntes y se usó una versión recortada.' : ''}`));
    if (ov.sourceKey && ov.sourceKey !== content.sourceKey) kids.push(h('p', { class: 'notice', id: 'guide-stale' }, 'Hay apuntes nuevos desde que se hizo este panorama.'));
  }
  if (state !== 'working' && notes.length && !(state === 'error' && ov.error && ov.error.kind === 'auth')) {
    const e = ov && ov.error;
    const label = state === 'error' ? (e && e.kind === 'rate' && e.retryAfterS ? `Reintentar (espera ${Math.ceil(e.retryAfterS)} s)` : 'Reintentar')
      : result ? 'Rehacer panorama' : 'Hacer panorama';
    kids.push(h('button', { class: `btn ${result && state !== 'error' ? 'btn-ghost' : 'btn-primary'}`, type: 'button', id: 'btn-overview', onclick: run },
      icon(result || state === 'error' ? 'refresh' : 'star', 18), label));
  }
  return h('section', { class: 'card stack guide-overview', id: 'guide-overview', dataset: { state } }, kids);
}

function foot(data) {
  const { guide, title, subject, range, content } = data;
  const ov = guide.overview && guide.overview.result;
  return h('div', { class: 'guide-foot' },
    content.sections.length ? h('button', { class: 'btn btn-ghost', type: 'button', id: 'btn-guide-share', onclick: async () => {
      // Se arma y se comparte en el mismo toque (Safari lo exige).
      const md = toMarkdown(guideDoc({ title, subject: subject && subject.name, range, guide: content, overview: ov || null }));
      // Nombre sin acentos: algunos navegadores descartan el nombre si los tiene.
      const name = safeName(`Guia - ${title}`).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const file = new File([md], `${name}.md`, { type: 'text/markdown' });
      const res = await shareFiles([file], title);
      if (res === 'downloaded') toast('Guía descargada.');
    } }, icon('share', 18), 'Compartir .md') : null,
    h('button', { class: 'btn btn-ghost btn-danger-text', type: 'button', id: 'btn-guide-delete', onclick: async () => {
      if (!(await confirmDialog('¿Borrar esta guía?', 'Se borra la guía y su panorama. Tus clases, apuntes y tarjetas no cambian.', 'Borrar', 'danger'))) return;
      await deleteGuide(guide.id);
      location.hash = '#/estudiar';
    } }, icon('trash', 18), 'Borrar guía'));
}
