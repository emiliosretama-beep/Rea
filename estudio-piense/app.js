/* Estudio PIENSE II: interfaz, práctica, exámenes y progreso. */
(() => {
const { AREAS, TOPICS, G, shuf } = window.PIENSE;
const TB = Object.fromEntries(TOPICS.map(t => [t.id, t]));
const AB = Object.fromEntries(AREAS.map(a => [a.id, a]));
const $ = s => document.querySelector(s);
const V = $('#v');
const KEY = 'piense2:v1';
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = () => ymd(new Date());
const pct = (o, n) => (n ? Math.round(o / n * 100) : 0);
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const yt = (canal, q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(canal + ' ' + q)}`;
const CANALES = ['Julioprofe', 'Math2me', 'Khan Academy Español'];
const OFICIAL = 'https://latam.collegeboard.org/piense/';

/* ---------- Estado guardado ---------- */
const blank = () => ({ st: {}, n: 0, ok: 0, days: [], hist: [], wrong: [], cur: null, plan: null });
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
const tabOf = v => ({ topic: 'temas', exam: 'exams', res: 'exams', plan: 'home' }[v] || v);
function render() { V.innerHTML = ({ home, temas, topic, prac, exams, exam, res, prog, plan })[view](); if (view === 'exam') tick(true); }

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
      ${planCard()}
      ${installCard()}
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


/* ---------- Plan para el examen ---------- */
// Tareas por día según lo que tiene evidencia: ponerse a prueba, mezclar temas,
// repasar errores en días distintos y dormir antes del examen.
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const addDays = (a, n) => { const d = new Date(a + 'T12:00'); d.setDate(d.getDate() + n); return ymd(d); };
function nextFri() { const d = new Date(); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7)); return ymd(d); }
const longDay = a => new Date(a + 'T12:00').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
function weakArea() {
  let best = null;
  for (const a of AREAS) { const r = areaAcc(a.id); if (r.n && (!best || r.p < best.p)) best = { id: a.id, p: r.p }; }
  return best ? best.id : 'alg';
}
function tasksFor(off) {
  if (off === 0) return [
    { id: 'cal', t: 'Calienta con 5 ejercicios fáciles. Hoy no estudies temas nuevos.', btn: 'Calentar', a: 'practice', sel: 'all' },
    { id: 'esc', t: 'Si estás nervioso, escribe 10 minutos lo que te preocupa del examen antes de entrar.', why: 'Evidencia mixta: en un estudio de Science (2011) subió las calificaciones de los alumnos nerviosos; una réplica de 2021 no encontró efecto. No hace daño.' },
    { id: 'lle', t: 'Desayuna y lleva lo que pide el Tec (identificación, lápiz y lo que diga tu convocatoria).' },
    { id: 'reg', t: 'En el examen: si una pregunta te toma más de 2 minutos, márcala y sigue. Prueba sustituir las opciones.' },
  ];
  const ar = weakArea();
  if (off === 1) return [
    { id: 'err', t: 'Repasa los ejercicios que fallaste.', btn: 'Repasar', a: 'start', k: 'err', auto: 'err', need: 'wrong' },
    { id: 'mix', t: '20 ejercicios en Todo mezclado, para entrenar a reconocer qué método usar.', btn: 'Practicar', a: 'practice', sel: 'all' },
    { id: 'cor', t: `Examen corto de ${AB[ar].short.toLowerCase()} (15 preguntas), tu área más baja.`, btn: 'Empezar', a: 'start', k: 'area', ar, n: 15, auto: 'area' },
    { id: 'dor', t: 'Deja listas tus cosas y no te desveles: dormir ayuda a fijar lo que estudiaste.' },
  ];
  if (off === 2) return [
    { id: 'sim', t: 'Simulacro completo con tiempo, todas las preguntas en una página, como en el Tec.', btn: 'Empezar', a: 'start', k: 'full', fmt: 'pag', auto: 'full' },
    { id: 'deb', t: 'Practica 10 ejercicios de cada uno de tus 3 temas más débiles. Lee la teoría o ve un video solo si no entiendes.', weak: 3 },
  ];
  const r = [
    { id: 'mix', t: '10 ejercicios en Todo mezclado.', btn: 'Practicar', a: 'practice', sel: 'all' },
    { id: 'deb', t: '10 ejercicios de tu tema más débil.', weak: 1 },
  ];
  if (off % 3 === 0) r.push({ id: 'err', t: 'Repasa los ejercicios que fallaste.', btn: 'Repasar', a: 'start', k: 'err', auto: 'err', need: 'wrong' });
  if (off % 7 === 0) r.push({ id: 'sim', t: 'Simulacro de matemáticas con tiempo (35 preguntas).', btn: 'Empezar', a: 'start', k: 'mat', fmt: 'pag', auto: 'mat' });
  return r;
}
// Una tarea cuenta como hecha si la palomeaste o si terminaste ese examen ese día.
const isDone = (date, t) => !!(S.plan && S.plan.done[`${date}:${t.id}`]) || (!!t.auto && S.hist.some(h => h.d === date && h.k === t.auto));
function planDays() {
  if (!S.plan) return [];
  const ex = S.plan.date, from = today(), n = dayDiff(from, ex);
  if (n < 0) return [];
  const out = [];
  for (let off = Math.min(n, 13); off >= 0; off--) { const date = addDays(ex, -off); out.push({ date, off, tasks: tasksFor(off) }); }
  return out;
}
function todayPlan() {
  const d = planDays().find(x => x.date === today());
  return d ? { ...d, ok: d.tasks.filter(t => isDone(d.date, t)).length } : null;
}
const dayName = off => (off === 0 ? 'Día del examen' : off === 1 ? 'Un día antes' : `Faltan ${off} días`);
function taskRow(date, t, live) {
  const done = isDone(date, t), w = t.weak ? weak(t.weak) : [];
  const act = !live ? '' : t.a === 'practice' ? `<button class="btn sm" data-act="practice" data-sel="${t.sel}">${t.btn}</button>`
    : t.a === 'start' ? `<button class="btn sm" data-act="start" data-k="${t.k}"${t.ar ? ` data-ar="${t.ar}" data-n="${t.n}"` : ''}${t.fmt ? ` data-fmt="${t.fmt}"` : ''}${t.need === 'wrong' && !S.wrong.length ? ' disabled' : ''}>${t.btn}</button>` : '';
  return `<li class="task${done ? ' done' : ''}">
    <button class="tick" data-act="ptask" data-day="${date}" data-id="${t.id}" aria-pressed="${done}" aria-label="${done ? 'Hecho' : 'Marcar como hecho'}"${live ? '' : ' disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></button>
    <div class="tbody"><p>${t.t}</p>${t.why ? `<small>${t.why}</small>` : ''}
      ${t.need === 'wrong' && !S.wrong.length && live ? '<small>No tienes errores guardados todavía: si no hay, márcala como hecha.</small>' : ''}
      ${t.weak && live ? (w.length ? `<div class="chips">${w.map(x => `<button class="btn sm" data-act="practice" data-sel="${x.id}">${x.name} · ${acc(x.id)}%</button>`).join('')}</div>`
        : '<small>Aún no sé cuáles son tus temas débiles: haz primero el simulacro o unos ejercicios en Práctica.</small>') : ''}
      ${act ? `<div class="row">${act}</div>` : ''}</div></li>`;
}
function plan() {
  const p = S.plan, ds = planDays(), td = today();
  const left = p ? dayDiff(td, p.date) : null;
  const dateField = `<label class="field"><span>Fecha de tu examen</span><input type="date" id="pdate" value="${p ? p.date : nextFri()}" min="${td}"></label>`;
  if (!p) return `<section class="band plan"><h1>Plan para tu examen</h1>
    <p class="lead">Dime cuándo es tu examen y te armo las tareas de cada día: simulacro, tus temas débiles, repaso de errores y qué hacer el día del examen.</p>
    <div class="setup">${dateField}</div><div class="row"><button class="btn pri big" data-act="pset">Armar mi plan</button></div></section>`;
  if (left < 0) return `<section class="band plan"><h1>Plan para tu examen</h1>
    <p class="lead">Tu examen fue el ${longDay(p.date)}. ¿Tienes otro? Cambia la fecha y armo un plan nuevo.</p>
    <div class="setup">${dateField}</div><div class="row"><button class="btn pri" data-act="pset">Armar plan nuevo</button><button class="btn ghost" data-act="pdel">Quitar el plan</button></div></section>`;
  const cur = ds.find(d => d.date === td), rest = ds.filter(d => d.date !== td);
  return `<section class="band plan"><h1>Plan para tu examen</h1>
    <p class="lead"><b>${left === 0 ? 'Tu examen es hoy.' : left === 1 ? 'Tu examen es mañana.' : `Faltan ${left} días.`}</b> Examen: ${longDay(p.date)}. Las tareas con examen se palomean solas cuando lo terminas.</p>
    ${cur ? `<div class="pday today"><h2>Hoy · ${dayName(cur.off)}</h2><p class="meta">${cur.tasks.filter(t => isDone(cur.date, t)).length} de ${cur.tasks.length} hechas</p><ul class="tasks">${cur.tasks.map(t => taskRow(cur.date, t, true)).join('')}</ul></div>` : ''}
    ${rest.length ? `<h2>Lo que sigue</h2>${rest.map(d => `<details class="pday"><summary><span>${dayName(d.off)}</span><small>${longDay(d.date)}</small></summary><ul class="tasks">${d.tasks.map(t => taskRow(d.date, t, false)).join('')}</ul></details>`).join('')}` : ''}
    <details class="pday"><summary><span>Cambiar la fecha</span></summary><div class="setup">${dateField}</div><div class="row"><button class="btn" data-act="pset">Guardar fecha</button><button class="btn ghost" data-act="pdel">Quitar el plan</button></div></details>
    <p class="note">Por qué estas tareas: hacer ejercicios sin ver la respuesta, mezclar temas y repasar en días distintos son las técnicas con más evidencia (Dunlosky 2013; Rohrer 2014). Releer y subrayar rinden poco.</p>
  </section>`;
}
// Aviso para instalarla: solo fuera de la vista previa de Claude (que va dentro de un iframe) y si no está instalada ya.
let topLevel = false; try { topLevel = window.top === window; } catch (e) { topLevel = false; }
const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
function installCard() {
  if (!topLevel || installed() || S.noInstall) return '';
  return `<div class="install" role="note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/></svg>
    <p><b>Instálala en tu iPhone o iPad.</b> En Safari toca <b>Compartir</b> y luego <b>Agregar a pantalla de inicio</b>. Se abre como app y funciona sin internet.</p>
    <button class="x" data-act="noinst" aria-label="Ocultar este aviso">×</button></div>`;
}
function planCard() {
  const p = S.plan;
  if (!p || dayDiff(today(), p.date) < 0) return `<button class="plancard" data-act="go" data-v="plan"><span>¿Cuándo es tu examen?</span><b>Arma tu plan día por día</b><em>Armar plan</em></button>`;
  const left = dayDiff(today(), p.date), tp = todayPlan();
  return `<button class="plancard" data-act="go" data-v="plan"><span>${left === 0 ? 'Hoy es tu examen' : left === 1 ? 'Tu examen es mañana' : `Faltan ${left} días para tu examen`}</span><b>${tp ? `Hoy: ${tp.ok} de ${tp.tasks.length} tareas hechas` : 'Ver mi plan'}</b><em>Ver plan</em></button>`;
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
  else if (k === 'area') { const ar = opt.ar || $('#ar').value, n = +(opt.n || $('#cnt').value); qs = pool(n, ofArea(ar)); title = `Examen de ${AB[ar].short.toLowerCase()}`; min = Math.round(n * 1.6); }
  else if (k === 'act') { const ar = $('#ar2').value; qs = pool(10, ofArea(ar)); title = `Actividad de ${AB[ar].short.toLowerCase()}`; min = 0; }
  else if (k === 'topic') { qs = pool(10, [opt.t]); title = `Examen: ${TB[opt.t].name}`; min = 16; }
  else { qs = S.wrong.slice(0, 20).map(q => ({ ...q })); title = 'Repaso de errores'; min = Math.round(qs.length * 1.6); }
  const lim = limSel === 'auto' ? min : +limSel;
  const act = k === 'act', page = act || (opt.fmt || $('#fmt')?.value || S.fmt) === 'pag';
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
  S.hist.push({ title: E.title, d: today(), ok, n: qs.length, el: E.el, k: E.k });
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
    <div class="row"><button class="btn" data-act="bak">Pasar mi progreso a otro lugar</button><button class="btn" data-act="go" data-v="plan">Plan para tu examen</button></div>
    <button class="btn ghost danger" data-act="reset">Borrar mi progreso</button>
  </section>`;
}

/* ---------- Diálogo propio (sin confirm) ---------- */
function ask(msg, yes, onYes) {
  const d = $('#dlg');
  d.innerHTML = `<div class="dlg-box" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t"><p id="dlg-t">${msg}</p><div class="row"><button class="btn" data-act="dno">Cancelar</button><button class="btn pri" data-act="dyes">${yes}</button></div></div>`;
  d.hidden = false; d._yes = onYes; d.querySelector('[data-act=dyes]').focus();
}
function backup() {
  const d = $('#dlg');
  d.innerHTML = `<div class="dlg-box wide" role="dialog" aria-modal="true" aria-labelledby="bak-t"><h2 id="bak-t">Pasar tu progreso a otro lugar</h2>
    <p>Cada versión de la app (la del link de Claude y la instalada en tu iPhone) guarda su propio progreso. Para pasarlo: aquí copia el código; en la otra, abre este mismo cuadro, pega el código y toca Cargar.</p>
    <h3>1. Copia tu progreso de aquí</h3>
    <textarea id="baktxt" rows="3" readonly spellcheck="false" aria-label="Código de tu progreso">${JSON.stringify({ ...S, cur: null }).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</textarea>
    <div class="row"><button class="btn" data-act="bakcopy">Copiar código</button></div>
    <h3>2. O pega aquí el código que copiaste en la otra versión</h3>
    <textarea id="bakin" rows="3" spellcheck="false" aria-label="Pega aquí el código" placeholder="Pega aquí el código"></textarea>
    <p id="bakmsg" class="note" role="status"></p>
    <div class="row"><button class="btn pri" data-act="bakload">Cargar (reemplaza el progreso de aquí)</button><button class="btn ghost" data-act="dno">Cerrar</button></div></div>`;
  d.hidden = false;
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
    if (S.cur) ask('Tienes un examen sin terminar. Si empiezas otro, se perderá. ¿Continuar?', 'Empezar nuevo', () => start(ds.k, { t: ds.t, ar: ds.ar, n: ds.n, fmt: ds.fmt }));
    else start(ds.k, { t: ds.t, ar: ds.ar, n: ds.n, fmt: ds.fmt });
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
  else if (a === 'pset') { const v = $('#pdate')?.value; if (!v) return; S.plan = { date: v, done: (S.plan && S.plan.done) || {} }; save(); go('plan'); }
  else if (a === 'pdel') ask('¿Quitar tu plan de estudio? Tu progreso no se borra.', 'Quitar plan', () => { S.plan = null; save(); go('plan'); });
  else if (a === 'ptask') {
    const key = `${ds.day}:${ds.id}`; S.plan.done[key] = !S.plan.done[key]; if (!S.plan.done[key]) delete S.plan.done[key];
    save(); const y = window.scrollY; render(); window.scrollTo(0, y);
  }
  else if (a === 'noinst') { S.noInstall = true; save(); render(); }
  else if (a === 'bak') backup();
  else if (a === 'bakcopy') { const t = $('#baktxt'); t.select(); navigator.clipboard?.writeText(t.value).then(() => { b.textContent = '¡Copiado!'; }, () => { b.textContent = 'Selecciona y copia el texto'; }); }
  else if (a === 'bakload') {
    try { const d = JSON.parse($('#bakin').value.trim()); if (!d || typeof d.st !== 'object' || !Array.isArray(d.hist)) throw 0; S = Object.assign(blank(), d, { cur: null }); save(); closeDlg(); go('prog'); }
    catch (err) { $('#bakmsg').textContent = 'Ese texto no es un respaldo válido. Copia el código completo desde la otra versión de la app.'; }
  }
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
if (topLevel && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => { /* sin modo sin conexión */ });
window.claude?.hot?.snapshot?.(() => ({ view, tid, P, last }));
const boot = d => {
  if (d && d.view) { tid = d.tid; Object.assign(P, d.P || {}); last = d.last || null; view = d.view === 'exam' && !S.cur ? 'home' : d.view; if (view === 'exam') E = S.cur; }
  go(view);
};
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
})();
