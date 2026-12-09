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
import * as db from './db.js';
import { itemsEvents, todayISO } from './items.js';
import { recoverImports } from './importer.js';
import { resumeQueue, transcriber } from './transcriber.js';
import { kick as resumeNotes, notesQueue } from './notes.js';

const ROUTES = [
  { re: /^\/$/, view: home, tab: 'clases' },
  { re: /^\/grabar$/, view: record, tab: 'grabar' },
  { re: /^\/importar$/, view: importView, tab: 'grabar' },
  { re: /^\/pendientes$/, view: pending, tab: 'pendientes' },
  { re: /^\/buscar$/, view: searchView, tab: 'clases' },
  { re: /^\/exportar$/, view: exportView, tab: 'clases' },
  { re: /^\/estudiar$/, view: studyView, tab: 'estudiar' },
  { re: /^\/materias$/, view: subjects, tab: 'ajustes' },
  { re: /^\/ajustes$/, view: settings, tab: 'ajustes' },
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

async function navigate() {
  const token = ++navToken;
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
  main.focus({ preventScroll: true });
  window.scrollTo(0, 0);
  for (const a of document.querySelectorAll('.tabbar a')) {
    a.setAttribute('aria-current', a.dataset.tab === route.tab ? 'page' : 'false');
  }
  updatePill();
  updateBadge().catch(() => {});
}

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
if (new URLSearchParams(location.search).has('prueba')) window.__mc = { session, transcriber, notesQueue };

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
  window.addEventListener('hashchange', navigate);
  await navigate();
  registerSW();
  document.documentElement.dataset.ready = '1';
}

boot();
