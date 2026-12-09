// Arranque y navegación (rutas con #, sin servidor).

import { openDB } from './db.js';
import { h, icon, toast, fmtDuration } from './ui.js';
import { session, isActive } from './session.js';
import { recoverOpenRecordings } from './recorder.js';
import * as home from './views/home.js';
import * as record from './views/record.js';
import * as subjects from './views/subjects.js';
import * as settings from './views/settings.js';
import * as classDetail from './views/classDetail.js';
import * as importView from './views/import.js';
import * as pending from './views/pending.js';
import * as searchView from './views/search.js';
import * as exportView from './views/export.js';
import * as studyView from './views/study.js';
import * as diagnosticView from './views/diagnostic.js';
import * as askView from './views/ask.js';
import * as guideView from './views/guide.js';
import * as scheduleView from './views/schedule.js';
import * as db from './db.js';
import { itemsEvents, todayISO } from './items.js';
import { recoverImports } from './importer.js';
import { resumeQueue, transcriber } from './transcriber.js';
import { kick as resumeNotes, notesQueue } from './notes.js';
import { startAutoSync, schedule as scheduleSync, syncEvents } from './sync.js';
import { asksEvents } from './ask.js';
import { guidesEvents } from './guide.js';
import { photosEvents } from './photos.js';
import { scheduleEvents } from './schedule.js';

const ROUTES = [
  { re: /^\/$/, view: home, tab: 'clases' },
  { re: /^\/grabar$/, view: record, tab: 'grabar' },
  { re: /^\/importar$/, view: importView, tab: 'grabar' },
  { re: /^\/pendientes$/, view: pending, tab: 'pendientes' },
  { re: /^\/buscar$/, view: searchView, tab: 'clases' },
  { re: /^\/preguntar$/, view: askView, tab: 'clases' },
  { re: /^\/exportar$/, view: exportView, tab: 'clases' },
  { re: /^\/estudiar$/, view: studyView, tab: 'estudiar' },
  { re: /^\/guia$/, view: guideView, tab: 'estudiar' },
  { re: /^\/guia\/([^/]+)$/, view: guideView, tab: 'estudiar', params: (m) => ({ id: decodeURIComponent(m[1]) }) },
  { re: /^\/materias$/, view: subjects, tab: 'ajustes' },
  { re: /^\/horario$/, view: scheduleView, tab: 'ajustes' },
  { re: /^\/ajustes$/, view: settings, tab: 'ajustes' },
  { re: /^\/diagnostico$/, view: diagnosticView, tab: 'ajustes' },
  { re: /^\/clase\/([^/]+)$/, view: classDetail, tab: 'clases', params: (m) => ({ id: decodeURIComponent(m[1]) }) },
];

const main = document.getElementById('main');
let current = null;
let navToken = 0;

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs] = raw.split('?');
  return { path, query: Object.fromEntries(new URLSearchParams(qs || '')) };
}

async function navigate({ keepScroll = false } = {}) {
  const token = ++navToken;
  const scrollY = window.scrollY;
  const { path, query } = parseHash();
  let route = null;
  let m = null;
  for (const r of ROUTES) {
    m = r.re.exec(path);
    if (m) { route = r; break; }
  }
  if (!route) { location.hash = '#/'; return; }

  if (current && current.cleanup) current.cleanup();
  current = null;

  const params = { ...query, ...(route.params ? route.params(m) : {}) };
  let out;
  try {
    out = await route.view.render(params);
  } catch (err) {
    console.error(err);
    out = h('div', { class: 'page card card-alert' }, h('h1', {}, 'Algo falló'), h('p', {}, err.message));
  }
  if (token !== navToken) { if (out && out.cleanup) out.cleanup(); return; }
  const el = out instanceof Node ? out : out.el;
  current = out instanceof Node ? null : out;
  main.replaceChildren(el);
  if (!keepScroll) main.focus({ preventScroll: true });
  window.scrollTo(0, keepScroll ? scrollY : 0);
  bindTopbar();
  for (const a of document.querySelectorAll('.tabbar a')) {
    a.setAttribute('aria-current', a.dataset.tab === route.tab ? 'page' : 'false');
  }
  updatePill();
  updateBadge().catch(() => {});
}

// Barra superior de vidrio: aparece cuando el título de la pantalla se va hacia
// arriba. IntersectionObserver en vez de escuchar el scroll: no trabaja en cada cuadro.
const topbar = document.getElementById('topbar');
const topTitle = topbar.querySelector('.topbar-title');
const topBack = topbar.querySelector('.topbar-back');
const topAction = topbar.querySelector('.topbar-action');
let topObserver = null;
let watchedTitle = null;
const titleText = (h1) => h1.dataset.topbar || h1.textContent.trim();
function setTitle(h1) {
  const text = titleText(h1);
  if (topTitle.textContent === text) return;
  topTitle.textContent = text;
  topTitle.setAttribute('aria-label', `${text}. Volver arriba`);
}
function bindTopbar() {
  const h1 = main.querySelector('h1');
  if (h1 === watchedTitle) { if (h1) setTitle(h1); return; }
  if (topObserver) topObserver.disconnect();
  watchedTitle = h1;
  topbar.classList.remove('is-shown');
  if (!h1) return;
  setTitle(h1);
  // "Volver" de la pantalla, como botón redondo (en 360 px no cabe el texto)
  const back = main.querySelector('.back');
  const svgOf = (el) => { const s = el.querySelector('svg'); return s ? s.cloneNode(true) : el.textContent.trim(); };
  const hasBack = back && back.tagName === 'A' && back.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING;
  topBack.replaceChildren(...(hasBack ? [h('a', { class: 'icon-btn topbar-btn', href: back.getAttribute('href'), 'aria-label': back.textContent.trim() }, svgOf(back))] : []));
  // La acción principal junto al título (p. ej. "Agregar" en Pendientes) sigue a la mano.
  const action = h1.closest('.page-head') && h1.closest('.page-head').querySelector('.btn');
  topAction.replaceChildren(...(action ? [h('button', {
    type: 'button', class: 'icon-btn topbar-btn', 'aria-label': action.textContent.trim(),
    onclick: () => action.click(),
  }, svgOf(action))] : []));
  topObserver = new IntersectionObserver(([e]) => {
    topbar.classList.toggle('is-shown', !e.isIntersecting && e.boundingClientRect.bottom < 120);
  }, { rootMargin: '-20px 0px 0px 0px' });
  topObserver.observe(h1);
}
// Algunas pantallas cambian su contenido sin cambiar de ruta (empezar a grabar, estudiar).
new MutationObserver(() => bindTopbar()).observe(main, { childList: true, subtree: true });
topTitle.addEventListener('click', () => {
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
});

// Píldora "Grabando 12:34" visible fuera de la pantalla de grabar.
const pill = document.getElementById('rec-pill');
let pillRec = null;
const onPillTick = (e) => { pill.querySelector('.mono').textContent = fmtDuration(e.detail.elapsedMs); };
function updatePill() {
  const onRecord = parseHash().path === '/grabar';
  const show = isActive() && !onRecord;
  pill.hidden = !show;
  if (pillRec && pillRec !== session.recorder) { pillRec.removeEventListener('tick', onPillTick); pillRec = null; }
  if (show && session.recorder && !pillRec) {
    pillRec = session.recorder;
    pillRec.addEventListener('tick', onPillTick);
  }
  pill.querySelector('.pill-label').textContent = session.interruption ? 'Grabación interrumpida' : session.recorder && session.recorder.state === 'paused' ? 'En pausa' : 'Grabando';
  pill.dataset.state = session.interruption ? 'interrupted' : 'live';
}
session.addEventListener('change', updatePill);

// Solo para las pruebas automáticas (?prueba en la URL).
if (new URLSearchParams(location.search).has('prueba')) window.__mc = { session, transcriber, notesQueue, syncEvents };

// Construye la barra de pestañas (los íconos se dibujan aquí).
function buildTabbar() {
  const tabs = [
    { tab: 'clases', href: '#/', label: 'Clases', icon: 'classes' },
    { tab: 'pendientes', href: '#/pendientes', label: 'Pendientes', icon: 'calendar' },
    { tab: 'grabar', href: '#/grabar', label: 'Grabar', icon: 'mic' },
    { tab: 'estudiar', href: '#/estudiar', label: 'Estudiar', icon: 'cards' },
    { tab: 'ajustes', href: '#/ajustes', label: 'Ajustes', icon: 'settings' },
  ];
  document.getElementById('tabbar').replaceChildren(...tabs.map((t) =>
    h('a', { href: t.href, dataset: { tab: t.tab }, class: t.tab === 'grabar' ? 'tab-rec' : '' }, icon(t.icon, 24), h('span', {}, t.label))));
}

// Numerito en "Pendientes": propuestas por revisar + atrasados.
async function updateBadge() {
  const a = document.querySelector('.tabbar a[data-tab="pendientes"]');
  if (!a) return;
  const items = await db.getAll('items');
  const today = todayISO();
  const n = items.filter((i) => i.status === 'suggested' || (i.status === 'confirmed' && i.due && i.due < today)).length;
  let badge = a.querySelector('.tab-badge');
  if (!n) { if (badge) badge.remove(); a.setAttribute('aria-label', 'Pendientes'); return; }
  if (!badge) { badge = h('span', { class: 'tab-badge', 'aria-hidden': 'true' }); a.append(badge); }
  badge.textContent = n > 99 ? '99+' : String(n);
  a.setAttribute('aria-label', `Pendientes (${n} por revisar)`);
}
itemsEvents.addEventListener('change', () => updateBadge());
notesQueue.addEventListener('class', () => updateBadge());

// Sincronización: cada cambio pide una (se juntan en un solo envío unos segundos después).
const askSync = () => scheduleSync();
for (const [target, type] of [[itemsEvents, 'change'], [asksEvents, 'change'], [guidesEvents, 'change'], [photosEvents, 'change'],
  [scheduleEvents, 'change'], [notesQueue, 'class'], [transcriber, 'segment'], [session, 'change']]) target.addEventListener(type, askSync);
window.addEventListener('hashchange', askSync);

// Si llegaron cambios de otro dispositivo, se actualiza la pantalla cuando no
// interrumpe nada (sin diálogos abiertos, sin escribir, sin audio sonando).
const REFRESHABLE = [/^\/$/, /^\/pendientes$/, /^\/materias$/, /^\/horario$/, /^\/clase\/[^/]+$/];
syncEvents.addEventListener('pulled', () => {
  updateBadge().catch(() => {});
  const { path } = parseHash();
  const busy = document.querySelector('dialog[open]') || document.activeElement?.matches?.('input, textarea, select, [contenteditable]')
    || [...document.querySelectorAll('audio')].some((a) => !a.paused);
  if (busy || !REFRESHABLE.some((re) => re.test(path))) return;
  navigate({ keepScroll: true });
});

// Service worker: funciona sin internet y avisa cuando hay versión nueva.
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('./sw.js').then((reg) => {
    const offer = (worker) => {
      const tryOffer = () => {
        if (isActive()) { setTimeout(tryOffer, 30_000); return; } // nunca recargar mientras grabas
        toast('Hay una versión nueva de Mis Clases. Cierra y vuelve a abrir la app para usarla.', { ms: 8000 });
        worker.postMessage({ type: 'SKIP_WAITING' });
      };
      tryOffer();
    };
    if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w);
      });
    });
  }).catch((err) => console.warn('SW no registrado:', err));
}

// Avisa (una vez) antes de cerrar la pestaña mientras se graba.
window.addEventListener('beforeunload', (e) => {
  if (session.recorder && ['recording', 'paused'].includes(session.recorder.state)) {
    e.preventDefault();
    e.returnValue = '';
  }
});

async function boot() {
  buildTabbar();
  try {
    await openDB();
  } catch (err) {
    main.replaceChildren(h('div', { class: 'page card card-alert' }, h('h1', {}, 'No se pudo abrir el almacenamiento'), h('p', {}, err.message)));
    return;
  }
  try {
    const n = await recoverOpenRecordings();
    if (n > 0) toast(`Se recuperó audio de una grabación que se cortó (${n} ${n === 1 ? 'parte' : 'partes'}).`, { kind: 'warn', ms: 7000 });
    const m = await recoverImports();
    if (m > 0) toast('Una importación quedó a medias: lo importado está guardado. Vuelve a importar el archivo para tenerla completa.', { kind: 'warn', ms: 8000 });
  } catch (err) {
    console.error('Recuperación', err);
  }
  // La cola de transcripción sigue donde se quedó (sin bloquear el arranque).
  resumeQueue().catch((err) => console.error('Cola de transcripción', err));
  resumeNotes().catch((err) => console.error('Cola de apuntes', err));
  window.addEventListener('hashchange', () => navigate());
  await navigate();
  registerSW();
  startAutoSync();
  document.documentElement.dataset.ready = '1';
}

boot();
