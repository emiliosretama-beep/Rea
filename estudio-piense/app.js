/* Estudio PIENSE II: interfaz, práctica, exámenes y progreso. */
(() => {
const { AREAS, TOPICS, G, shuf } = window.PIENSE;
const TB = Object.fromEntries(TOPICS.map(t => [t.id, t]));
const AB = Object.fromEntries(AREAS.map(a => [a.id, a]));
const $ = s => document.querySelector(s);
const V = $('#v');
const KEY = 'piense2:v1';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const pct = (o, n) => (n ? Math.round(o / n * 100) : 0);
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const yt = (canal, q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(canal + ' ' + q)}`;
const CANALES = ['Julioprofe', 'Math2me', 'Khan Academy Español'];
const OFICIAL = 'https://latam.collegeboard.org/piense/';

/* ---------- Estado guardado ---------- */
const blank = () => ({ st: {}, n: 0, ok: 0, days: [], hist: [], wrong: [], cur: null });
let S;
try { S = Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { S = blank(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* sin almacenamiento: sigue en memoria */ } };
function rec(q, good) {
  const s = S.st[q.t] || (S.st[q.t] = [0, 0]);
  s[1]++; if (good) s[0]++;
  S.n++; if (good) S.ok++;
  const d = today(); if (!S.days.includes(d)) S.days.push(d);
  if (!good) { S.wrong = [q, ...S.wrong.filter(w => w.q !== q.q)].slice(0, 60); }
}
function streak() {
  const set = new Set(S.days); let n = 0; const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1);
  for (;;) { const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; if (!set.has(k)) break; n++; d.setDate(d.getDate() - 1); }
  return n;
}
const acc = tid => { const s = S.st[tid]; return s ? pct(s[0], s[1]) : null; };
function areaAcc(ar) { let o = 0, n = 0; for (const t of TOPICS) if (t.ar === ar && S.st[t.id]) { o += S.st[t.id][0]; n += S.st[t.id][1]; } return { o, n, p: pct(o, n) }; }
function weak(k = 3) {
  return TOPICS.filter(t => S.st[t.id] && S.st[t.id][1] >= 3).sort((a, b) => acc(a.id) - acc(b.id)).filter(t => acc(t.id) < 85).slice(0, k);
}

/* ---------- Generar preguntas ---------- */
const gen = tid => Object.assign(G[tid](), { t: tid });
function pool(n, tids, seen = new Set()) {
  const out = []; let bag = [];
  while (out.length < n) {
    if (!bag.length) bag = shuf(tids.slice());
    const tid = bag.pop(); let q, g = 0;
    do { q = gen(tid); } while (seen.has(q.q) && g++ < 8);
    seen.add(q.q); out.push(q);
  }
  return out;
}
const ofArea = ar => TOPICS.filter(t => t.ar === ar).map(t => t.id);
const KINDS = {
  mat: { title: 'Simulacro PIENSE II · Matemáticas', min: 60, build: () => shuf([...pool(10, ofArea('num')), ...pool(11, ofArea('alg')), ...pool(8, ofArea('geo')), ...pool(6, ofArea('est'))]) },
  raz: { title: 'Simulacro de razonamiento', min: 25, build: () => pool(20, ofArea('raz')) },
  full: { title: 'Simulacro completo', min: 85, build: () => [...pool(20, ofArea('raz')), ...KINDS.mat.build()] },
};

/* ---------- Vistas ---------- */
let view = 'home', tid = null, E = null, last = null;
const P = { sel: 'all', q: null, pick: null, n: 0, ok: 0 }; // práctica
const D = { q: null, pick: null }; // pregunta del día (inicio)

function go(v, opt = {}) {
  view = v; if (opt.tid !== undefined) tid = opt.tid;
  for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-current', b.dataset.v === tabOf(v) ? 'page' : 'false');
  document.body.dataset.view = v;
  render(); window.scrollTo(0, 0);
}
const tabOf = v => ({ topic: 'temas', exam: 'exams', res: 'exams' }[v] || v);
function render() { V.innerHTML = ({ home, temas, topic, prac, exams, exam, res, prog })[view](); if (view === 'exam') tick(true); }

const bar = (p, lbl) => `<div class="meter" role="img" aria-label="${lbl}: ${p}%"><i style="--w:${p}%"></i></div>`;
const pill = p => (p == null ? '<span class="pill">Sin intentos</span>' : `<span class="pill ${p >= 80 ? 'hi' : p >= 60 ? 'mid' : 'lo'}">${p}%</span>`);
const vids = t => `<div class="vids">${CANALES.map(c => `<a href="${yt(c, t.vid)}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 8.5v7l6-3.5z"/></svg><span>${c}<small>Buscar: ${t.name.toLowerCase()}</small></span></a>`).join('')}</div>`;

// Tarjeta de pregunta con respuesta inmediata (práctica y pregunta del día)
function card(ctx, name) {
  const q = ctx.q, t = TB[q.t], done = ctx.pick != null;
  return `<article class="qcard">
    <header><span class="chip">${AB[t.ar].short}</span><span class="tname">${t.name}</span></header>
    <div class="q">${q.q}</div>
    <div class="opts">${q.ch.map((c, i) => `<button class="opt${done ? (i === q.a ? ' right' : i === ctx.pick ? ' wrong' : ' dim') : ''}" data-act="pick" data-ctx="${name}" data-i="${i}" ${done ? 'disabled' : ''}><b>${'ABCD'[i]}</b><span>${c}</span></button>`).join('')}</div>
    ${done ? `<div class="fb ${ctx.pick === q.a ? 'good' : 'bad'}" role="status"><strong>${ctx.pick === q.a ? '¡Correcto!' : `La respuesta es la ${'ABCD'[q.a]}.`}</strong>
      <div class="ex"><h3>Paso a paso</h3>${q.ex}</div>
      <details class="more"><summary>Videos de apoyo sobre ${t.name.toLowerCase()}</summary>${vids(t)}</details>
      <div class="row"><button class="btn pri" data-act="next" data-ctx="${name}">Siguiente ejercicio</button><button class="btn ghost" data-act="topic" data-t="${t.id}">Ver teoría</button></div></div>` : ''}
  </article>`;
}

function home() {
  if (!D.q) D.q = gen(TOPICS[Math.floor(Math.random() * TOPICS.length)].id);
  const w = weak(), hist = S.hist.slice(-3).reverse();
  return `<section class="hero">
    <div class="hero-text"><h1>Prepárate para el PIENSE II</h1>
      <p>Ejercicios ilimitados sin calculadora, como en el examen: ${TOPICS.length} temas de matemáticas y razonamiento, con explicación paso a paso y simulacros cronometrados.</p>
      <div class="row"><button class="btn pri big" data-act="start" data-k="mat">Simulacro de matemáticas · 35 preguntas</button><button class="btn" data-act="go" data-v="prac">Práctica rápida</button></div>
      ${S.cur ? `<button class="resume" data-act="resume"><span>Tienes un examen a medias</span><b>${S.cur.title} · pregunta ${S.cur.i + 1} de ${S.cur.qs.length}</b><em>Continuar</em></button>` : ''}
    </div>
    <div class="hero-q"><h2 class="lbl">Ejercicio para calentar</h2>${card(D, 'D')}</div>
  </section>
  <section class="band stats">
    <div><b>${S.n}</b><span>ejercicios resueltos</span></div>
    <div><b>${S.n ? pct(S.ok, S.n) + '%' : '—'}</b><span>aciertos</span></div>
    <div><b>${streak()}</b><span>${streak() === 1 ? 'día seguido' : 'días seguidos'} estudiando</span></div>
  </section>
  <section class="band two">
    <div><h2>Temas para reforzar</h2>
      ${w.length ? `<ul class="list">${w.map(t => `<li><button data-act="topic" data-t="${t.id}"><span>${t.name}<small>${AB[t.ar].short}</small></span>${pill(acc(t.id))}</button></li>`).join('')}</ul>`
        : '<p class="empty">Cuando resuelvas al menos 3 ejercicios de un tema, aquí aparecerán los que más te cuestan.</p>'}
    </div>
    <div><h2>Tu avance por área</h2>
      <ul class="areas">${AREAS.map(a => { const r = areaAcc(a.id); return `<li><span>${a.short}</span>${bar(r.p, a.name)}<b>${r.n ? r.p + '%' : '—'}</b></li>`; }).join('')}</ul>
      ${hist.length ? `<h3>Últimos exámenes</h3><ul class="hist">${hist.map(h => `<li><span>${h.title}<small>${h.d}</small></span><b>${h.ok}/${h.n}</b></li>`).join('')}</ul>` : ''}
    </div>
  </section>`;
}

function temas() {
  return `<section class="band"><h1>Temas del examen</h1>
    <p class="lead">Basados en la guía oficial de College Board: la prueba de Matemáticas mide numeración y operaciones, álgebra, geometría y medición, y estadística y probabilidad (35 preguntas, sin calculadora). Las series y patrones son de la prueba de Habilidad Cognoscitiva. <a href="${OFICIAL}" target="_blank" rel="noopener">Guía oficial</a></p>
    ${AREAS.map(a => `<div class="area"><h2>${a.name}</h2><ul class="list">${TOPICS.filter(t => t.ar === a.id).map(t => `<li><button data-act="topic" data-t="${t.id}"><span>${t.name}</span>${pill(acc(t.id))}</button></li>`).join('')}</ul></div>`).join('')}
  </section>`;
}

function topic() {
  const t = TB[tid], s = S.st[t.id];
  return `<section class="band">
    <button class="back" data-act="go" data-v="temas">Todos los temas</button>
    <p class="kicker">${AB[t.ar].name}</p><h1>${t.name}</h1>
    <div class="theory">${t.th}</div>
    <div class="row"><button class="btn pri" data-act="practice" data-sel="${t.id}">Practicar este tema</button><button class="btn" data-act="start" data-k="topic" data-t="${t.id}">Examen de 10 preguntas</button></div>
    <h2>Videos de apoyo</h2><p class="note">Cada botón abre una búsqueda en YouTube con canales de matemáticas en español.</p>${vids(t)}
    <p class="note">${s ? `Llevas ${s[1]} ejercicios de este tema con ${pct(s[0], s[1])}% de aciertos.` : 'Aún no has practicado este tema.'}</p>
  </section>`;
}

function prac() {
  if (!P.q) P.q = gen(pickTid(P.sel));
  return `<section class="band prac">
    <div class="prac-top"><h1>Práctica</h1>
      <label class="field"><span>¿Qué quieres practicar?</span><select id="sel">
        <option value="all">Todo mezclado</option>
        <optgroup label="Por área">${AREAS.map(a => `<option value="a:${a.id}">${a.name}</option>`).join('')}</optgroup>
        ${AREAS.map(a => `<optgroup label="${a.short}">${TOPICS.filter(t => t.ar === a.id).map(t => `<option value="${t.id}">${t.name}</option>`).join('')}</optgroup>`).join('')}
        ${S.wrong.length ? '<option value="err">Mis errores</option>' : ''}
      </select></label>
      <p class="score">${P.n ? `En esta sesión: <b>${P.ok} de ${P.n}</b> correctas` : 'Responde y verás la explicación al momento.'}</p>
    </div>
    ${card(P, 'P')}
  </section>`;
}
function pickTid(sel) {
  if (sel === 'all') return TOPICS[Math.floor(Math.random() * TOPICS.length)].id;
  if (sel.startsWith('a:')) { const l = ofArea(sel.slice(2)); return l[Math.floor(Math.random() * l.length)]; }
  return sel;
}

function exams() {
  const lim = `<label class="field"><span>Tiempo límite</span><select id="lim">
    <option value="auto">Sugerido para cada examen</option><option value="0">Sin límite</option>
    ${[20, 30, 45, 60, 75, 90, 120].map(m => `<option value="${m}">${m} minutos</option>`).join('')}</select></label>`;
  const box = (k, n, txt) => `<article class="exam-card"><h2>${KINDS[k].title}</h2><p>${txt}</p><p class="meta">${n} preguntas · ${KINDS[k].min} min sugeridos</p><button class="btn pri" data-act="start" data-k="${k}">Empezar</button></article>`;
  return `<section class="band"><h1>Exámenes y simulacros</h1>
    <p class="lead">En un simulacro no ves si acertaste hasta terminar, igual que en el examen real. Puedes marcar preguntas para revisarlas y saltar entre ellas.</p>
    <div class="setup">${lim}
    <label class="field"><span>Formato</span><select id="fmt">
      <option value="una"${S.fmt === 'pag' ? '' : ' selected'}>Una pregunta a la vez</option>
      <option value="pag"${S.fmt === 'pag' ? ' selected' : ''}>Todas en una página (como el curso del Tec)</option></select></label></div>
    <p class="note">El tiempo sugerido es una referencia para practicar a buen ritmo, no el tiempo oficial. Revisa el de tu convocatoria.</p>
    <div class="grid">
      ${box('mat', 35, 'Las cuatro áreas de la prueba de Matemáticas, mezcladas: numeración, álgebra, geometría y estadística.')}
      ${box('raz', 20, 'Series numéricas, de letras, matrices y analogías, como en la prueba de Habilidad Cognoscitiva.')}
      ${box('full', 55, 'Primero razonamiento y después matemáticas, de corrido. Ideal para medir tu resistencia.')}
      <article class="exam-card"><h2>Examen por área</h2><p>Concéntrate en una sola área.</p>
        <label class="field"><span>Área</span><select id="ar">${AREAS.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select></label>
        <label class="field"><span>Preguntas</span><select id="cnt">${[10, 15, 20, 30].map(n => `<option value="${n}">${n}</option>`).join('')}</select></label>
        <button class="btn pri" data-act="start" data-k="area">Empezar</button></article>
      <article class="exam-card"><h2>Actividad con Comprobar</h2><p>10 preguntas en una página. Respondes, tocas Comprobar y ves al momento si acertaste y el paso a paso.</p>
        <label class="field"><span>Área</span><select id="ar2">${AREAS.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select></label>
        <button class="btn pri" data-act="start" data-k="act">Empezar actividad</button></article>
      <article class="exam-card"><h2>Repasar mis errores</h2><p>${S.wrong.length ? `Tienes ${S.wrong.length} ejercicio${S.wrong.length > 1 ? 's' : ''} que fallaste. Si lo aciertas aquí, sale de la lista.` : 'Todavía no hay errores guardados. Aparecerán aquí cuando falles un ejercicio.'}</p>
        <button class="btn pri" data-act="start" data-k="err" ${S.wrong.length ? '' : 'disabled'}>Repasar</button></article>
    </div>
    <p class="note">¿Quieres el examen de práctica oficial? Descárgalo en la <a href="${OFICIAL}" target="_blank" rel="noopener">página de PIENSE de College Board</a>.</p>
  </section>`;
}

function start(k, opt = {}) {
  const limSel = $('#lim')?.value || 'auto';
  let qs, title, min;
  if (KINDS[k]) { qs = KINDS[k].build(); title = KINDS[k].title; min = KINDS[k].min; }
  else if (k === 'area') { const ar = $('#ar').value, n = +$('#cnt').value; qs = pool(n, ofArea(ar)); title = `Examen de ${AB[ar].short.toLowerCase()}`; min = Math.round(n * 1.6); }
  else if (k === 'act') { const ar = $('#ar2').value; qs = pool(10, ofArea(ar)); title = `Actividad de ${AB[ar].short.toLowerCase()}`; min = 0; }
  else if (k === 'topic') { qs = pool(10, [opt.t]); title = `Examen: ${TB[opt.t].name}`; min = 16; }
  else { qs = S.wrong.slice(0, 20).map(q => ({ ...q })); title = 'Repaso de errores'; min = Math.round(qs.length * 1.6); }
  const lim = limSel === 'auto' ? min : +limSel;
  const act = k === 'act', page = act || ($('#fmt')?.value || S.fmt) === 'pag';
  E = { k, title, qs, ans: qs.map(() => null), flag: qs.map(() => false), chk: qs.map(() => false), i: 0, lim: act && limSel === 'auto' ? 0 : lim * 60, el: 0, grid: false, page, act };
  S.cur = E; save(); go('exam');
}

// Formato de página completa (como el curso del Tec) y actividad con Comprobar
const secH = i => (E.k === 'full' && (i === 0 || i === 20) ? `<h2 class="sec">${i ? 'Matemáticas' : 'Razonamiento'}</h2>` : '');
function pq(i) {
  const q = E.qs[i], t = TB[q.t], a = E.ans[i], ck = E.act && E.chk[i];
  return `<article class="qcard pq" id="q${i}">
    <header><span class="chip">${i + 1}</span><span class="tname">${E.act ? t.name : AB[t.ar].short}</span>
      ${E.act ? '' : `<button class="flag${E.flag[i] ? ' on' : ''}" data-act="flag" data-n="${i}" aria-pressed="${E.flag[i]}">${E.flag[i] ? 'Marcada' : 'Marcar'}</button>`}</header>
    <div class="q">${q.q}</div>
    <div class="opts">${q.ch.map((c, j) => `<button class="opt${ck ? (j === q.a ? ' right' : j === a ? ' wrong' : ' dim') : a === j ? ' sel' : ''}" data-act="ans" data-n="${i}" data-i="${j}" aria-pressed="${a === j}" ${ck ? 'disabled' : ''}><b>${'ABCD'[j]}</b><span>${c}</span></button>`).join('')}</div>
    ${E.act ? (ck ? `<div class="fb ${a === q.a ? 'good' : 'bad'}" role="status"><strong>${a === q.a ? '¡Correcto!' : `La respuesta es la ${'ABCD'[q.a]}.`}</strong><div class="ex"><h3>Paso a paso</h3>${q.ex}</div><details class="more"><summary>Videos de apoyo sobre ${t.name.toLowerCase()}</summary>${vids(t)}</details></div>`
      : `<div class="row"><button class="btn pri chk" data-act="chk" data-n="${i}" ${a == null ? 'disabled' : ''}>Comprobar</button></div>`) : ''}
  </article>`;
}
function examPage() {
  const n = E.qs.length, done = E.ans.filter(a => a != null).length;
  return `<section class="band exam page">
    <div class="exam-bar">
      <div><b>${E.title}</b><span id="cnt">${done} de ${n} respondidas</span></div>
      <div class="timer" id="tm" aria-live="off">${E.lim ? mmss(Math.max(0, E.lim - E.el)) : mmss(E.el)}</div>
    </div>
    <div class="progress" id="pg" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}"><i style="--w:${pct(done, n)}%"></i></div>
    <div class="plist">${E.qs.map((_, i) => secH(i) + pq(i)).join('')}</div>
    <div class="row end"><button class="btn pri" data-act="fin">${E.act ? 'Terminar actividad' : 'Terminar y calificar'}</button><button class="btn ghost" data-act="pause">Pausar y salir</button><button class="btn ghost" data-act="quit">Salir sin calificar</button></div>
  </section>`;
}
function paint(i) {
  const el = $('#q' + i); if (el) el.outerHTML = pq(i);
  const n = E.qs.length, done = E.ans.filter(a => a != null).length;
  const c = $('#cnt'); if (c) c.textContent = `${done} de ${n} respondidas`;
  const g = $('#pg'); if (g) { g.setAttribute('aria-valuenow', done); g.firstElementChild.style.setProperty('--w', pct(done, n) + '%'); }
}

function exam() {
  if (E.page) return examPage();
  const q = E.qs[E.i], t = TB[q.t], n = E.qs.length, done = E.ans.filter(a => a != null).length;
  const sec = E.k === 'full' ? (E.i < 20 ? 'Parte 1 · Razonamiento' : 'Parte 2 · Matemáticas') : '';
  return `<section class="band exam">
    <div class="exam-bar">
      <div><b>${E.title}</b><span>${sec || `${done} de ${n} respondidas`}</span></div>
      <div class="timer" id="tm" aria-live="off">${E.lim ? mmss(Math.max(0, E.lim - E.el)) : mmss(E.el)}</div>
    </div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${n}" aria-valuenow="${done}"><i style="--w:${pct(done, n)}%"></i></div>
    <article class="qcard">
      <header><span class="chip">Pregunta ${E.i + 1} de ${n}</span><span class="tname">${AB[t.ar].short}</span>
        <button class="flag${E.flag[E.i] ? ' on' : ''}" data-act="flag" aria-pressed="${E.flag[E.i]}">${E.flag[E.i] ? 'Marcada' : 'Marcar para revisar'}</button></header>
      <div class="q">${q.q}</div>
      <div class="opts">${q.ch.map((c, i) => `<button class="opt${E.ans[E.i] === i ? ' sel' : ''}" data-act="ans" data-i="${i}" aria-pressed="${E.ans[E.i] === i}"><b>${'ABCD'[i]}</b><span>${c}</span></button>`).join('')}</div>
    </article>
    <div class="exam-nav">
      <button class="btn" data-act="mv" data-d="-1" ${E.i ? '' : 'disabled'}>Anterior</button>
      <button class="btn ghost" data-act="grid">${E.grid ? 'Ocultar mapa' : 'Ver todas'}</button>
      ${E.i < n - 1 ? '<button class="btn pri" data-act="mv" data-d="1">Siguiente</button>' : '<button class="btn pri" data-act="fin">Terminar</button>'}
    </div>
    ${E.grid ? `<div class="qgrid">${E.qs.map((_, i) => `<button class="${i === E.i ? 'cur ' : ''}${E.ans[i] != null ? 'done ' : ''}${E.flag[i] ? 'fl' : ''}" data-act="jump" data-i="${i}" aria-label="Pregunta ${i + 1}">${i + 1}</button>`).join('')}</div>` : ''}
    <div class="row end"><button class="btn ghost" data-act="fin">Terminar examen</button><button class="btn ghost" data-act="pause">Pausar y salir</button><button class="btn ghost" data-act="quit">Salir sin calificar</button></div>
  </section>`;
}

function finish() {
  const qs = E.qs, by = {};
  let ok = 0;
  qs.forEach((q, i) => {
    const good = E.ans[i] === q.a, ar = TB[q.t].ar;
    if (good) ok++;
    (by[ar] = by[ar] || [0, 0])[1]++; if (good) by[ar][0]++;
    if (E.ans[i] != null) rec(q, good);
    if (E.k === 'err' && good) S.wrong = S.wrong.filter(w => w.q !== q.q);
  });
  last = { title: E.title, qs, ans: E.ans.slice(), ok, n: qs.length, el: E.el, by };
  S.hist.push({ title: E.title, d: today(), ok, n: qs.length, el: E.el });
  S.hist = S.hist.slice(-50);
  S.cur = null; E = null; save(); go('res');
}

function res() {
  if (!last) return exams();
  const r = last, p = pct(r.ok, r.n), blanks = r.ans.filter(a => a == null).length;
  const worst = Object.entries(r.by).sort((a, b) => a[1][0] / a[1][1] - b[1][0] / b[1][1])[0];
  const wt = TOPICS.filter(t => r.qs.some((q, i) => q.t === t.id && r.ans[i] !== q.a));
  return `<section class="band res">
    <p class="kicker">${r.title}</p>
    <div class="score-big"><b>${r.ok}<small>/${r.n}</small></b><span>${p}% de aciertos · ${mmss(r.el)} min${blanks ? ` · ${blanks} sin responder` : ''}</span></div>
    <p class="verdict">${p >= 85 ? 'Excelente nivel. Mantén el ritmo con simulacros completos.' : p >= 65 ? 'Vas bien. Repasa los temas que fallaste y vuelve a intentarlo.' : 'Todavía hay temas por reforzar. Empieza por la teoría y los videos de los que fallaste.'}</p>
    <h2>Resultado por área</h2>
    <ul class="areas">${Object.entries(r.by).map(([a, [o, n]]) => `<li><span>${AB[a].short}</span>${bar(pct(o, n), AB[a].name)}<b>${o}/${n}</b></li>`).join('')}</ul>
    <div class="row">${worst ? `<button class="btn pri" data-act="practice" data-sel="a:${worst[0]}">Practicar ${AB[worst[0]].short.toLowerCase()}</button>` : ''}<button class="btn" data-act="go" data-v="exams">Otro examen</button></div>
    ${wt.length ? `<h2>Temas que fallaste</h2><ul class="list">${wt.map(t => `<li><button data-act="topic" data-t="${t.id}"><span>${t.name}<small>Teoría y videos</small></span>${pill(acc(t.id))}</button></li>`).join('')}</ul>` : ''}
    <h2>Revisa tus respuestas</h2>
    <ol class="review">${r.qs.map((q, i) => { const a = r.ans[i], good = a === q.a; return `<li class="${good ? 'good' : 'bad'}">
      <div class="rv-h"><span class="mark">${good ? 'Correcta' : a == null ? 'Sin responder' : 'Incorrecta'}</span><span class="tname">${TB[q.t].name}</span></div>
      <div class="q">${q.q}</div>
      <p class="rv-a">${a != null && !good ? `Tu respuesta: <span class="x">${q.ch[a]}</span> · ` : ''}Correcta: <span class="ok">${q.ch[q.a]}</span></p>
      <details><summary>Ver explicación</summary><div class="ex">${q.ex}</div>${vids(TB[q.t])}</details></li>`; }).join('')}</ol>
  </section>`;
}

function prog() {
  const rows = TOPICS.filter(t => S.st[t.id]).sort((a, b) => acc(a.id) - acc(b.id));
  return `<section class="band"><h1>Tu progreso</h1>
    <div class="stats inline"><div><b>${S.n}</b><span>ejercicios</span></div><div><b>${S.n ? pct(S.ok, S.n) + '%' : '—'}</b><span>aciertos</span></div><div><b>${S.hist.length}</b><span>exámenes</span></div><div><b>${S.days.length}</b><span>días de estudio</span></div></div>
    <h2>Por área</h2>
    <ul class="areas">${AREAS.map(a => { const r = areaAcc(a.id); return `<li><span>${a.short}</span>${bar(r.p, a.name)}<b>${r.n ? r.p + '%' : '—'}</b></li>`; }).join('')}</ul>
    <h2>Por tema</h2>
    ${rows.length ? `<table class="tbl"><thead><tr><th>Tema</th><th>Intentos</th><th>Aciertos</th></tr></thead><tbody>${rows.map(t => `<tr><td><button class="lnk" data-act="topic" data-t="${t.id}">${t.name}</button></td><td>${S.st[t.id][1]}</td><td>${pill(acc(t.id))}</td></tr>`).join('')}</tbody></table>`
      : '<p class="empty">Aún no hay datos. Resuelve algunos ejercicios en Práctica.</p>'}
    ${S.hist.length ? `<h2>Historial de exámenes</h2><ul class="hist">${S.hist.slice().reverse().map(h => `<li><span>${h.title}<small>${h.d} · ${mmss(h.el)} min</small></span><b>${h.ok}/${h.n} · ${pct(h.ok, h.n)}%</b></li>`).join('')}</ul>` : ''}
    <p class="note">Tu progreso se guarda solo en este navegador y dispositivo.</p>
    <button class="btn ghost danger" data-act="reset">Borrar mi progreso</button>
  </section>`;
}

/* ---------- Diálogo propio (sin confirm) ---------- */
function ask(msg, yes, onYes) {
  const d = $('#dlg');
  d.innerHTML = `<div class="dlg-box" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t"><p id="dlg-t">${msg}</p><div class="row"><button class="btn" data-act="dno">Cancelar</button><button class="btn pri" data-act="dyes">${yes}</button></div></div>`;
  d.hidden = false; d._yes = onYes; d.querySelector('[data-act=dyes]').focus();
}
const closeDlg = () => { const d = $('#dlg'); d.hidden = true; d.innerHTML = ''; };

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, ds = b.dataset;
  if (a === 'go') go(ds.v);
  else if (a === 'topic') go('topic', { tid: ds.t });
  else if (a === 'practice') { P.sel = ds.sel; P.q = null; P.pick = null; go('prac'); }
  else if (a === 'pick') {
    const c = ds.ctx === 'P' ? P : D; if (c.pick != null) return;
    c.pick = +ds.i; const good = c.pick === c.q.a; rec(c.q, good);
    if (c === P) { P.n++; if (good) P.ok++; if (P.sel === 'err' && good) S.wrong = S.wrong.filter(w => w.q !== P.q.q); }
    save(); render();
    const fb = V.querySelector('.fb'); if (fb) fb.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  else if (a === 'next') {
    const c = ds.ctx === 'P' ? P : D; c.pick = null;
    if (c === P && P.sel === 'err') { if (!S.wrong.length) P.sel = 'all'; c.q = P.sel === 'err' ? { ...S.wrong[Math.floor(Math.random() * S.wrong.length)] } : null; }
    else c.q = null;
    render(); if (c === P) V.querySelector('.qcard')?.scrollIntoView({ block: 'start' });
  }
  else if (a === 'start') {
    if (S.cur) ask('Tienes un examen sin terminar. Si empiezas otro, se perderá. ¿Continuar?', 'Empezar nuevo', () => start(ds.k, { t: ds.t }));
    else start(ds.k, { t: ds.t });
  }
  else if (a === 'resume') { E = S.cur; go('exam'); }
  else if (a === 'ans') {
    const n = ds.n != null ? +ds.n : E.i; if (E.act && E.chk[n]) return;
    E.ans[n] = E.ans[n] === +ds.i ? null : +ds.i; S.cur = E; save(); E.page ? paint(n) : render();
  }
  else if (a === 'flag') { const n = ds.n != null ? +ds.n : E.i; E.flag[n] = !E.flag[n]; S.cur = E; save(); E.page ? paint(n) : render(); }
  else if (a === 'chk') { const n = +ds.n; if (E.ans[n] == null) return; E.chk[n] = true; S.cur = E; save(); paint(n); }
  else if (a === 'mv') { E.i = Math.max(0, Math.min(E.qs.length - 1, E.i + +ds.d)); S.cur = E; save(); render(); }
  else if (a === 'jump') { E.i = +ds.i; render(); }
  else if (a === 'grid') { E.grid = !E.grid; render(); }
  else if (a === 'fin') {
    const left = E.ans.filter(x => x == null).length, fl = E.flag.filter(Boolean).length;
    if (left || fl) ask(`${left ? `Te faltan ${left} pregunta${left > 1 ? 's' : ''} por responder. ` : ''}${fl ? `Tienes ${fl} marcada${fl > 1 ? 's' : ''} para revisar. ` : ''}¿Quieres calificar ya?`, 'Calificar', finish);
    else finish();
  }
  else if (a === 'pause') { S.cur = E; save(); E = null; go('home'); }
  else if (a === 'quit') ask('¿Salir del examen sin calificarlo? Se borrará este intento.', 'Salir', () => { S.cur = null; E = null; save(); go('exams'); });
  else if (a === 'reset') ask('¿Borrar todo tu progreso, historial y errores guardados? No se puede deshacer.', 'Borrar todo', () => { S = blank(); save(); go('prog'); });
  else if (a === 'dno') closeDlg();
  else if (a === 'dyes') { const f = $('#dlg')._yes; closeDlg(); f && f(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'fmt') { S.fmt = e.target.value; save(); return; }
  if (e.target.id === 'sel') { P.sel = e.target.value; P.pick = null; P.q = P.sel === 'err' ? { ...S.wrong[0] } : null; render(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#dlg').hidden) closeDlg();
  if (view !== 'exam' || !E || E.page || !$('#dlg').hidden || /SELECT|INPUT/.test(e.target.tagName)) return;
  const k = e.key.toUpperCase();
  if ('ABCD'.includes(k) && k.length === 1) { E.ans[E.i] = 'ABCD'.indexOf(k); S.cur = E; save(); render(); }
  else if (e.key === 'ArrowRight' && E.i < E.qs.length - 1) { E.i++; render(); }
  else if (e.key === 'ArrowLeft' && E.i > 0) { E.i--; render(); }
});

/* ---------- Cronómetro ---------- */
let ticks = 0;
function tick(paintOnly) {
  if (view !== 'exam' || !E) return;
  if (!paintOnly && document.visibilityState === 'visible') {
    E.el++; if (++ticks % 5 === 0) { S.cur = E; save(); }
  }
  const tm = $('#tm'); if (!tm) return;
  const left = E.lim - E.el;
  tm.textContent = E.lim ? mmss(Math.max(0, left)) : mmss(E.el);
  tm.classList.toggle('low', !!E.lim && left <= 300);
  if (E.lim && left <= 0 && !paintOnly) { closeDlg(); finish(); }
}
const timer = setInterval(() => tick(false), 1000);
void timer;

/* ---------- Inicio ---------- */
window.claude?.hot?.snapshot?.(() => ({ view, tid, P, last }));
const boot = d => {
  if (d && d.view) { tid = d.tid; Object.assign(P, d.P || {}); last = d.last || null; view = d.view === 'exam' && !S.cur ? 'home' : d.view; if (view === 'exam') E = S.cur; }
  go(view);
};
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
})();
