// Estudiar: tarjetas (repaso espaciado) y quiz con las preguntas de los apuntes.
//   #/estudiar                       resumen: lo de hoy y por materia
//   #/estudiar?clase=ID|materia=ID|todo=1|guia=ID (las clases de una guía para el examen)
//   …&modo=tarjetas (&todas=1: repasar todas sin cambiar el avance) | &modo=quiz
// El avance se guarda tarjeta por tarjeta: si cierras la app a la mitad, no se pierde.

import * as db from '../db.js';
import { h, icon, toast, confirmDialog } from '../ui.js';
import { todayISO } from '../items.js';
import { fmtDay } from '../dates.js';
import { loadGuide, listGuides } from '../guide.js';
import { rangeText } from '../guideCore.js';
import { relativeDue } from './itemCard.js';
import { buildDeck, deckStats, sessionQueue, grade, quizPool, prepareQuiz, quizRunId, verdict, shuffle, SESSION_MAX, QUIZ_MAX } from '../study.js';

const enc = encodeURIComponent;
const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const quizMax = (scope) => (scope.kind === 'clase' ? 12 : QUIZ_MAX);

async function load() {
  const [classes, subjects, notes, study] = await Promise.all([db.getAll('classes'), db.getAll('subjects'), db.getAll('notes'), db.getAll('study')]);
  return {
    classes: classes.filter((c) => c.status !== 'recording'),
    subjects,
    notes: notes.filter((n) => n.result),
    study,
    progress: new Map(study.map((r) => [r.id, r])),
  };
}
const hiddenQuiz = (all) => new Set(all.study.filter((r) => r.type === 'quizq' && r.hidden).map((r) => r.id));

/** Lee y guarda un registro de "study" en una sola transacción (lo crea si no existe). */
function upsert(id, fn) {
  return db.withTx('study', 'readwrite', (tx) => {
    const os = tx.objectStore('study');
    const r = os.get(id);
    r.onsuccess = () => {
      const next = fn(r.result || null);
      if (next) os.put(next);
    };
  });
}
const saveFailed = () => toast('No se pudo guardar el avance en este dispositivo.', { kind: 'warn' });

function resolveScope(params, all) {
  if (params.clase) {
    const cls = all.classes.find((c) => c.id === params.clase);
    if (!cls) return null;
    const subject = all.subjects.find((s) => s.id === cls.subjectId) || null;
    return { kind: 'clase', classId: cls.id, subjectId: cls.subjectId, subject, title: cls.title, classes: [cls], qs: `clase=${enc(cls.id)}`, back: `#/clase/${enc(cls.id)}`, backLabel: 'Volver a la clase' };
  }
  if (params.materia) {
    const subject = all.subjects.find((s) => s.id === params.materia);
    if (!subject) return null;
    return { kind: 'materia', subjectId: subject.id, subject, title: subject.name, classes: all.classes.filter((c) => c.subjectId === subject.id), qs: `materia=${enc(subject.id)}`, back: '#/estudiar', backLabel: 'Estudiar' };
  }
  if (params.todo) return { kind: 'todo', title: 'Todas las materias', classes: all.classes, qs: 'todo=1', back: '#/estudiar', backLabel: 'Estudiar' };
  return null;
}

/** Alcance de una guía para el examen: solo sus clases. */
async function guideScope(id, all) {
  const data = await loadGuide(id);
  if (!data) return null;
  const ids = new Set(data.classes.map((c) => c.id));
  return {
    kind: 'guia', guideId: id, subjectId: data.guide.subjectId, subject: data.subject, title: data.title,
    classes: all.classes.filter((c) => ids.has(c.id)), qs: `guia=${enc(id)}`, back: `#/guia/${enc(id)}`, backLabel: 'Volver a la guía',
  };
}

export async function render(params = {}) {
  const all = await load();
  if (!params.clase && !params.materia && !params.todo && !params.guia) return overview(all, await guidesInfo(all));
  const scope = params.guia ? await guideScope(params.guia, all) : resolveScope(params, all);
  if (!scope) {
    return h('div', { class: 'page empty' }, h('p', {}, 'Esto ya no existe.'), h('a', { class: 'btn btn-ghost', href: '#/estudiar' }, 'Ir a Estudiar'));
  }
  if (params.modo === 'tarjetas') return cardsSession(scope, all, params.todas === '1');
  if (params.modo === 'quiz') return quizSession(scope, all);
  return scopePage(scope);
}

// ---------- Resumen y alcance ----------

/** Tarjeta "para hoy": cuántas tocan y el botón para empezar. */
function todayCard(st, qs) {
  const reviews = st.due - st.fresh;
  const parts = [st.fresh ? pl(st.fresh, 'nueva', 'nuevas') : '', reviews ? `${reviews} de repaso` : ''].filter(Boolean);
  return h('section', { class: 'card stack', id: 'cards-card' },
    h('p', { class: 'eyebrow' }, icon('cards', 18), 'Tarjetas'),
    st.due
      ? h('div', { class: 'study-big' }, h('span', { class: 'num' }, String(st.due)), h('span', {}, `${st.due === 1 ? 'tarjeta' : 'tarjetas'} para hoy`))
      : h('p', { class: 'tr-line tr-ok' }, icon('check', 20), 'Todo al día'),
    h('p', { class: 'muted small' }, [
      st.due ? parts.join(' y ') : st.next ? `Próximo repaso: ${fmtDay(st.next)}` : '',
      `Aprendidas: ${st.learned} de ${st.total}`,
    ].filter(Boolean).join(' · ')),
    st.due
      ? h('a', { class: 'btn btn-primary btn-lg', id: 'btn-cards', href: `#/estudiar?${qs}&modo=tarjetas` }, icon('cards', 20),
        st.due > SESSION_MAX ? `Repasar ${SESSION_MAX} de ${st.due}` : 'Repasar ahora')
      : h('a', { class: 'btn btn-ghost', id: 'btn-cards-all', href: `#/estudiar?${qs}&modo=tarjetas&todas=1` }, icon('refresh', 18), 'Repasar todas igual'));
}

function quizCard(scope, pool, run, primary = true) {
  const n = Math.min(pool.length, quizMax(scope));
  return h('section', { class: 'card stack', id: 'quiz-card' },
    h('p', { class: 'eyebrow' }, icon('quiz', 18), 'Quiz'),
    h('p', {}, `${pl(n, 'pregunta', 'preguntas')} de opción múltiple${pool.length > n ? `, al azar de ${pool.length}` : ''}.`),
    run && run.best ? h('p', { class: 'muted small', id: 'quiz-best' }, `Mejor: ${run.best.score} de ${run.best.total} · Último: ${run.last.score} de ${run.last.total}`) : null,
    // Una sola acción principal por pantalla: si hay tarjetas para hoy, el quiz va en segundo plano
    h('a', { class: `btn ${primary ? 'btn-primary' : 'btn-ghost'} btn-lg`, id: 'btn-quiz', href: `#/estudiar?${scope.qs}&modo=quiz` }, icon('quiz', 20), 'Hacer el quiz'));
}

/** Guías guardadas y exámenes próximos, para el resumen de Estudiar. */
async function guidesInfo(all) {
  const today = todayISO();
  const [guides, items] = await Promise.all([listGuides(), db.getAll('items')]);
  const exams = items.filter((i) => i.kind === 'examen' && i.status === 'confirmed' && i.due && i.due >= today)
    .sort((a, b) => a.due.localeCompare(b.due));
  return { guides: guides.filter((g) => !g.examId), exams, withGuide: new Set(guides.map((g) => g.examId).filter(Boolean)), hasClasses: all.classes.length > 0 };
}

/** "Para tus exámenes": exámenes próximos (un toque arma su guía) y guías propias. */
function guidesSection(info, subjects) {
  if (!info || (!info.hasClasses && !info.guides.length)) return null;
  const name = (id) => (subjects.find((s) => s.id === id) || {}).name || '';
  const rows = [
    ...info.exams.map((x) => ({
      href: `#/guia?examen=${enc(x.id)}`, title: x.title,
      sub: [name(x.subjectId), relativeDue(x.due).text].filter(Boolean).join(' · '),
      end: info.withGuide.has(x.id) ? 'Ver guía' : 'Preparar guía', id: x.id,
    })),
    ...info.guides.slice(0, 6).map((g) => ({
      href: `#/guia/${enc(g.id)}`, title: `Repaso de ${name(g.subjectId) || 'la materia'}`,
      sub: rangeText({ from: g.from, to: g.to }), end: 'Ver guía', id: g.id,
    })),
  ];
  return h('section', { class: 'study-guides', id: 'study-guides' },
    h('div', { class: 'section-head' },
      h('h2', { class: 'section-title' }, 'Para tus exámenes'),
      h('a', { class: 'btn btn-ghost btn-sm', id: 'btn-new-guide', href: '#/guia' }, icon('plus', 18), 'Nueva guía')),
    rows.length
      ? h('ul', { class: 'list', id: 'guides-list' }, rows.map((r) => h('li', {}, h('a', { class: 'row', href: r.href, dataset: { id: r.id } },
        h('span', { class: 'row-main' }, h('span', { class: 'row-title' }, r.title), h('span', { class: 'row-sub' }, r.sub)),
        h('span', { class: 'row-end' }, r.end, icon('list', 18))))))
      : h('p', { class: 'muted small' }, 'Junta los apuntes de varias clases en una guía, con tarjetas y quiz solo de esas clases. Si confirmas un examen en Pendientes, aparece aquí.'));
}

function overview(all, info = null) {
  const today = todayISO();
  const deck = buildDeck(all);
  const st = deckStats(deck, today);
  const pool = quizPool({ ...all, hidden: hiddenQuiz(all) }).filter((q) => !q.hidden);
  const page = h('div', { class: 'page' }, h('h1', { class: 'page-title' }, 'Estudiar'));
  if (!st.total && !pool.length) {
    page.append(h('div', { class: 'empty' },
      h('p', {}, 'Aquí vas a repasar con tarjetas y con quiz.'),
      h('p', { class: 'muted' }, 'Salen de las preguntas de repaso de los apuntes. Cuando una clase tenga apuntes, aparecerá aquí.'),
      h('a', { class: 'btn btn-ghost', href: '#/' }, icon('classes', 20), 'Ver mis clases')));
    const g = guidesSection(info, all.subjects);
    if (g) page.append(g);
    return page;
  }
  if (st.total) page.append(todayCard(st, 'todo=1'));
  const g = guidesSection(info, all.subjects);
  if (g) page.append(g);

  const rows = all.subjects.slice().sort((a, b) => a.name.localeCompare(b.name, 'es')).map((s) => {
    const ids = new Set(all.classes.filter((c) => c.subjectId === s.id).map((c) => c.id));
    return { s, st: deckStats(deck.filter((c) => ids.has(c.classId)), today), quiz: pool.filter((q) => ids.has(q.classId)).length };
  }).filter((r) => r.st.total || r.quiz);
  page.append(
    h('h2', { class: 'section-title' }, 'Por materia'),
    h('ul', { class: 'list' }, rows.map(({ s, st: x, quiz }) => h('li', {},
      h('a', { class: 'row', href: `#/estudiar?materia=${enc(s.id)}`, style: { '--dot': s.color } },
        h('span', { class: 'dot', 'aria-hidden': 'true' }),
        h('span', { class: 'row-main' },
          h('span', { class: 'row-title' }, s.name),
          h('span', { class: 'row-sub' }, [x.total ? pl(x.total, 'tarjeta', 'tarjetas') : '', quiz ? `${quiz} de quiz` : ''].filter(Boolean).join(' · '))),
        x.due ? h('span', { class: 'study-due' }, `${x.due} para hoy`) : h('span', { class: 'row-end' }, icon('check', 18), h('span', { class: 'visually-hidden' }, 'Al día')))))));
  return page;
}

function scopePage(scope) {
  const root = h('div', { class: 'page' });
  async function paint() {
    const all = await load();
    const fresh = resolveScope({ clase: scope.classId, materia: scope.kind === 'materia' ? scope.subjectId : undefined, todo: scope.kind === 'todo' ? '1' : undefined }, all) || scope;
    const today = todayISO();
    const deck = buildDeck({ ...all, classes: fresh.classes });
    const st = deckStats(deck, today);
    const poolAll = quizPool({ ...all, classes: fresh.classes, hidden: hiddenQuiz(all) });
    const pool = poolAll.filter((q) => !q.hidden);
    const hiddenN = st.hidden + poolAll.length - pool.length;
    const kids = [
      h('a', { class: 'back', href: scope.back }, icon('back', 18), scope.backLabel),
      scope.kind === 'clase' && scope.subject
        ? h('p', { class: 'eyebrow', style: { '--dot': scope.subject.color } }, h('span', { class: 'dot', 'aria-hidden': 'true' }), scope.subject.name) : null,
      h('h1', { class: 'page-title' }, scope.title),
    ];
    if (!st.total && !pool.length) {
      kids.push(h('div', { class: 'empty' },
        h('p', {}, scope.kind === 'clase' ? 'Esta clase todavía no tiene preguntas para estudiar.' : 'Estas clases todavía no tienen preguntas para estudiar.'),
        h('p', { class: 'muted' }, 'Las tarjetas y el quiz salen de los apuntes de la clase.'),
        scope.kind === 'clase' ? h('a', { class: 'btn btn-ghost', href: scope.back }, 'Ver la clase') : null));
    }
    if (st.total) kids.push(todayCard(st, scope.qs));
    if (pool.length) kids.push(quizCard(scope, pool, all.progress.get(quizRunId(scope)), !st.due));
    if (hiddenN) {
      kids.push(h('p', { class: 'muted small center', id: 'hidden-note' }, `Quitaste ${pl(hiddenN, 'pregunta', 'preguntas')}. `,
        h('button', { class: 'link-btn', id: 'btn-unhide', type: 'button', onclick: async () => {
          const ids = new Set(fresh.classes.map((c) => c.id));
          await db.withTx('study', 'readwrite', (tx) => {
            for (const r of all.study) if (r.hidden && ids.has(r.classId)) tx.objectStore('study').put({ ...r, hidden: false });
          }).catch(saveFailed);
          toast('Preguntas recuperadas.', { kind: 'ok' });
          paint();
        } }, 'Recuperarlas')));
    }
    if (scope.kind !== 'clase') {
      const rows = fresh.classes.slice().sort((a, b) => b.startedAt - a.startedAt).map((c) => {
        const x = deckStats(deck.filter((d) => d.classId === c.id), today);
        const q = pool.filter((p) => p.classId === c.id).length;
        return { c, x, q };
      }).filter((r) => r.x.total || r.q);
      if (rows.length > 1) {
        const color = (c) => (all.subjects.find((s) => s.id === c.subjectId) || {}).color || 'var(--graphite)';
        kids.push(h('h2', { class: 'section-title' }, 'Por clase'), h('ul', { class: 'list' }, rows.map(({ c, x, q }) => h('li', {},
          h('a', { class: 'row', href: `#/estudiar?clase=${enc(c.id)}`, style: { '--dot': color(c) } },
            h('span', { class: 'dot', 'aria-hidden': 'true' }),
            h('span', { class: 'row-main' }, h('span', { class: 'row-title' }, c.title),
              h('span', { class: 'row-sub' }, [x.total ? pl(x.total, 'tarjeta', 'tarjetas') : '', q ? `${q} de quiz` : ''].filter(Boolean).join(' · '))),
            x.due ? h('span', { class: 'study-due' }, `${x.due} para hoy`) : null)))));
      }
    }
    root.replaceChildren(...kids.filter(Boolean));
  }
  return paint().then(() => root);
}

// ---------- Tarjetas ----------

function cardsSession(scope, all, practice) {
  const today = todayISO();
  const backHref = scope.kind === 'guia' ? scope.back : `#/estudiar?${scope.qs}`;
  const deck = buildDeck({ ...all, classes: scope.classes });
  const queue = practice ? shuffle(deck.filter((c) => !c.hidden)) : sessionQueue(deck, today);
  const root = h('div', { class: 'page study-page' });
  if (!queue.length) {
    root.append(h('a', { class: 'back', href: backHref }, icon('back', 18), 'Volver'),
      h('div', { class: 'empty' }, h('p', {}, 'No hay tarjetas para hoy.'), h('a', { class: 'btn btn-ghost', href: backHref }, 'Volver')));
    return root;
  }
  const first = new Map(); // id → ¿se la sabía a la primera?
  const tries = new Map();
  let finished = 0;
  let busy = false;

  function top() {
    const pct = Math.round((finished / (finished + queue.length)) * 100);
    return [
      h('div', { class: 'study-top' },
        h('a', { class: 'back', href: backHref }, icon('close', 18), 'Terminar'),
        h('span', { class: 'muted small', id: 'cards-left' }, `Quedan ${queue.length}`)),
      h('div', { class: 'study-progress', role: 'progressbar', 'aria-label': 'Avance', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) },
        h('span', { style: { width: `${pct}%` } })),
      practice ? h('p', { class: 'muted small' }, 'Repaso libre: no cambia cuándo te toca cada tarjeta.') : null,
    ];
  }

  function paintCard() {
    const card = queue[0];
    let revealed = false;
    const answer = h('div', { class: 'flash-answer', hidden: true },
      h('hr', { class: 'flash-sep' }),
      h('p', { class: 'flash-label' }, 'Respuesta'),
      h('p', { class: 'flash-a', id: 'flash-a' }, card.a));
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      answer.hidden = false;
      actions.replaceChildren(
        h('div', { class: 'study-grade' },
          h('button', { class: 'btn btn-ghost', id: 'btn-wrong', type: 'button', onclick: () => grade_(false) }, icon('close', 18), 'No la sabía'),
          h('button', { class: 'btn btn-primary', id: 'btn-right', type: 'button', onclick: () => grade_(true) }, icon('check', 18), 'Sí la sabía')));
      actions.querySelector('#btn-right').focus();
    };
    const actions = h('div', { class: 'stack' },
      h('button', { class: 'btn btn-primary btn-lg', id: 'btn-reveal', type: 'button', onclick: reveal }, 'Ver respuesta'));
    const hide = h('button', { class: 'link-btn', id: 'btn-hide-card', type: 'button', onclick: async () => {
      if (!(await confirmDialog('¿Quitar esta tarjeta?', 'No volverá a salir. La puedes recuperar en la página de Estudiar de esta clase.', 'Quitar'))) return;
      await upsert(card.id, (x) => ({ ...(x || { id: card.id, type: 'card', classId: card.classId, subjectId: card.subjectId }), hidden: true })).catch(saveFailed);
      for (let i = queue.length - 1; i >= 0; i--) if (queue[i].id === card.id) queue.splice(i, 1);
      toast('Tarjeta quitada.');
      queue.length ? paintCard() : paintEnd();
    } }, 'Quitar esta tarjeta (está mal)');

    root.replaceChildren(...top().filter(Boolean),
      h('article', { class: 'flashcard', onclick: (e) => { if (!e.target.closest('button')) reveal(); } },
        scope.kind !== 'clase' ? h('p', { class: 'flash-meta' }, card.classTitle) : null,
        h('p', { class: 'flash-label' }, 'Pregunta'),
        h('h2', { class: 'flash-q', id: 'flash-q' }, card.q),
        answer),
      actions,
      hide);
  }

  async function grade_(knew) {
    if (busy) return;
    busy = true;
    const card = queue.shift();
    const n = (tries.get(card.id) || 0) + 1;
    tries.set(card.id, n);
    if (!first.has(card.id)) {
      first.set(card.id, knew);
      if (!practice) {
        await upsert(card.id, (x) => grade(x || { id: card.id, type: 'card', classId: card.classId, subjectId: card.subjectId }, knew, today)).catch(saveFailed);
      }
    }
    // La que no te sabías vuelve al final de la sesión (hasta 3 veces)
    if (!knew && n < 3) queue.push(card);
    else finished++;
    busy = false;
    if (queue.length) paintCard();
    else paintEnd();
  }

  async function paintEnd() {
    const knewFirst = [...first.values()].filter(Boolean).length;
    const missed = first.size - knewFirst;
    const after = await load();
    const st = deckStats(buildDeck({ ...after, classes: scope.classes }), todayISO());
    const hasQuiz = quizPool({ ...after, classes: scope.classes, hidden: hiddenQuiz(after) }).some((q) => !q.hidden);
    root.replaceChildren(
      h('a', { class: 'back', href: backHref }, icon('back', 18), 'Volver'),
      h('section', { class: 'card stack study-end', id: 'cards-end' },
        h('h1', { class: 'page-title' }, '¡Listo!'),
        first.size
          ? h('p', { class: 'study-result' }, `Te sabías ${knewFirst} de ${first.size} a la primera.`)
          : h('p', {}, 'No contestaste ninguna tarjeta.'),
        missed && !practice ? h('p', {}, `${missed === 1 ? 'La que no te sabías vuelve' : 'Las que no te sabías vuelven'} mañana.`) : null,
        !missed && first.size ? h('p', {}, 'Todas a la primera. 👏') : null,
        !practice && st.due ? h('p', { class: 'muted small' }, `Todavía te quedan ${st.due} para hoy.`) : null,
        !practice && !st.due && st.next ? h('p', { class: 'muted small' }, `Próximo repaso: ${fmtDay(st.next)}.`) : null,
        h('div', { class: 'btn-row' },
          h('a', { class: 'btn btn-primary', id: 'btn-done', href: backHref }, 'Terminar'),
          hasQuiz ? h('a', { class: 'btn btn-ghost', href: `#/estudiar?${scope.qs}&modo=quiz` }, icon('quiz', 18), 'Hacer el quiz') : null)));
    root.querySelector('#btn-done').focus();
  }

  paintCard();
  return root;
}

// ---------- Quiz ----------

function quizSession(scope, all) {
  const backHref = scope.kind === 'guia' ? scope.back : `#/estudiar?${scope.qs}`;
  const pool = quizPool({ ...all, classes: scope.classes, hidden: hiddenQuiz(all) });
  const classSubject = new Map(all.classes.map((c) => [c.id, c.subjectId]));
  const root = h('div', { class: 'page study-page' });
  let qs = [];
  let i = 0;
  let results = []; // { q, chosen, ok }
  const counted = () => results.filter((r) => !r.q.removed);

  function start() {
    qs = prepareQuiz(pool, { max: quizMax(scope) });
    i = 0;
    results = [];
    if (!qs.length) {
      root.replaceChildren(h('a', { class: 'back', href: backHref }, icon('back', 18), 'Volver'),
        h('div', { class: 'empty' }, h('p', {}, 'No hay preguntas de quiz aquí.'), h('a', { class: 'btn btn-ghost', href: backHref }, 'Volver')));
      return;
    }
    paintQ();
  }

  function paintQ() {
    const q = qs[i];
    let chosen = null;
    const right = counted().filter((r) => r.ok).length;
    const feedback = h('div', { class: 'quiz-feedback', id: 'quiz-feedback', 'aria-live': 'polite' });
    const next = h('button', { class: 'btn btn-primary btn-lg', id: 'btn-next', type: 'button', hidden: true, onclick: () => {
      i++;
      if (i < qs.length) paintQ();
      else finish();
    } }, i + 1 < qs.length ? 'Siguiente' : 'Ver resultado');
    const opts = q.opciones.map((o, k) => h('button', { class: 'quiz-opt', type: 'button', onclick: () => choose(k) },
      h('span', { class: 'quiz-letter', 'aria-hidden': 'true' }, 'ABCDEF'[k]),
      h('span', { class: 'quiz-text' }, o)));

    function choose(k) {
      if (chosen != null) return;
      chosen = k;
      const ok = k === q.correcta;
      results.push({ q, chosen: k, ok });
      opts.forEach((b, j) => {
        if (j === q.correcta) {
          b.classList.add('is-right');
          b.append(icon('check', 20), h('span', { class: 'visually-hidden' }, ' (correcta)'));
        } else if (j === k) {
          b.classList.add('is-wrong');
          b.append(icon('close', 20), h('span', { class: 'visually-hidden' }, ' (tu respuesta)'));
        }
        b.setAttribute('aria-pressed', String(j === k));
      });
      feedback.replaceChildren(...[
        ok ? h('p', { class: 'quiz-verdict ok' }, icon('check', 20), '¡Correcto!')
          : h('p', { class: 'quiz-verdict bad' }, icon('close', 20), h('span', {}, 'No. Era: ', h('strong', {}, q.opciones[q.correcta]))),
        q.explicacion ? h('p', { class: 'quiz-why' }, q.explicacion) : null,
        h('button', { class: 'link-btn', id: 'btn-hide-q', type: 'button', onclick: async (e) => {
          const btn = e.currentTarget;
          if (!(await confirmDialog('¿Quitar esta pregunta?', 'Si la pregunta o su respuesta está mal, quítala: no volverá a salir ni cuenta en este puntaje. La puedes recuperar en Estudiar.', 'Quitar'))) return;
          await upsert(q.id, (x) => ({ ...(x || { id: q.id, type: 'quizq', classId: q.classId, subjectId: classSubject.get(q.classId) || null }), hidden: true })).catch(saveFailed);
          q.removed = true;
          btn.replaceWith(h('p', { class: 'muted small' }, 'Pregunta quitada: no cuenta en el puntaje.'));
        } }, 'Quitar esta pregunta (está mal)'),
      ].filter(Boolean));
      next.hidden = false;
      next.focus();
    }

    root.replaceChildren(...[
      h('div', { class: 'study-top' },
        h('a', { class: 'back', href: backHref }, icon('close', 18), 'Terminar'),
        h('span', { class: 'muted small', id: 'quiz-count' }, `Pregunta ${i + 1} de ${qs.length} · ${pl(right, 'acierto', 'aciertos')}`)),
      h('div', { class: 'study-progress', 'aria-hidden': 'true' }, h('span', { style: { width: `${Math.round((i / qs.length) * 100)}%` } })),
      scope.kind !== 'clase' ? h('p', { class: 'flash-meta' }, q.classTitle) : null,
      h('h2', { class: 'quiz-q', id: 'quiz-q' }, q.pregunta),
      h('div', { class: 'quiz-opts', role: 'group', 'aria-label': 'Opciones' }, opts),
      feedback,
      next,
    ].filter(Boolean));
  }

  async function finish() {
    const list = counted();
    const score = list.filter((r) => r.ok).length;
    const total = list.length;
    if (total) {
      const id = quizRunId(scope);
      await upsert(id, (x) => {
        const r = x || { id, type: 'quiz', classId: scope.classId || null, subjectId: scope.subjectId || null, runs: 0 };
        const last = { score, total, at: Date.now() };
        const better = !r.best || score / total > r.best.score / r.best.total || (score / total === r.best.score / r.best.total && total > r.best.total);
        return { ...r, runs: (r.runs || 0) + 1, last, best: better ? last : r.best };
      }).catch(saveFailed);
    }
    const misses = list.filter((r) => !r.ok);
    root.replaceChildren(...[
      h('a', { class: 'back', href: backHref }, icon('back', 18), 'Volver'),
      h('section', { class: 'card stack', id: 'quiz-end' },
        h('p', { class: 'eyebrow' }, icon('quiz', 18), 'Resultado'),
        h('p', { class: 'quiz-score', id: 'quiz-score' }, `${score} de ${total}`),
        h('p', { class: 'study-result' }, verdict(score, total)),
        h('div', { class: 'btn-row' },
          h('button', { class: 'btn btn-primary', id: 'btn-again', type: 'button', onclick: start }, icon('refresh', 18), 'Otra vez'),
          h('a', { class: 'btn btn-ghost', href: backHref }, 'Terminar'))),
      misses.length ? h('h2', { class: 'section-title' }, 'Para repasar') : null,
      misses.length ? h('ul', { class: 'miss-list', id: 'quiz-misses' }, misses.map(({ q, chosen }) => h('li', { class: 'miss' },
        h('p', { class: 'miss-q' }, q.pregunta),
        h('p', { class: 'miss-yours' }, h('span', { class: 'visually-hidden' }, 'Tu respuesta: '), q.opciones[chosen]),
        h('p', { class: 'miss-right' }, icon('check', 16), q.opciones[q.correcta]),
        q.explicacion ? h('p', { class: 'muted small' }, q.explicacion) : null))) : null,
    ].filter(Boolean));
    root.querySelector('#btn-again').focus();
  }

  start();
  return root;
}
