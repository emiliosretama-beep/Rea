// La DEV (/mis-clases/dev/) y la estable (/mis-clases/) viven en el mismo sitio:
// cada una debe usar sus propias cachés y su propia carpeta de sincronización.
// Corre solo en Node: el service worker se carga en un "self" simulado.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const SW = await readFile(new URL('../app/sw.js', import.meta.url), 'utf8');
const BASE = 'https://emiliosretama-beep.github.io/Rea/mis-clases/';

function loadSW(scriptUrl, cacheNames) {
  const store = new Map(cacheNames.map((n) => [n, new Map()]));
  const listeners = {};
  const caches = {
    keys: async () => [...store.keys()],
    delete: async (n) => store.delete(n),
    open: async (n) => { if (!store.has(n)) store.set(n, new Map()); return { addAll: async () => {}, match: async () => undefined }; },
  };
  const self = {
    location: new URL(scriptUrl),
    addEventListener: (type, fn) => { listeners[type] = fn; },
    clients: { claim: async () => {} },
    skipWaiting: () => {},
  };
  vm.runInNewContext(SW, { self, caches, URL, Request: class { constructor(u) { this.url = u; } }, Response, fetch: async () => new Response('red') });
  return { store, listeners };
}

async function activate(sw) {
  let p;
  sw.listeners.install({ waitUntil: (x) => { p = x; } });
  await p;
  sw.listeners.activate({ waitUntil: (x) => { p = x; } });
  await p;
  return [...sw.store.keys()].sort();
}

function handles(sw, url, mode = 'navigate') {
  let used = false;
  sw.listeners.fetch({ request: { url, method: 'GET', mode }, respondWith: () => { used = true; } });
  return used;
}

test('caché: cada canal borra solo sus versiones viejas', async () => {
  const VERSION = SW.match(/const VERSION = '([\d.]+)'/)[1];
  const all = ['mis-clases-0.17.0', 'mis-clases-dev-0.16.9', 'mis-clases-estable-0.16.9', 'otra-cosa'];

  const dev = loadSW(BASE + 'dev/sw.js', all);
  assert.deepEqual(await activate(dev), ['mis-clases-dev-' + VERSION, 'mis-clases-estable-0.16.9', 'otra-cosa'].sort(),
    'la DEV borra sus cachés viejas y la antigua "mis-clases-0.17.0", pero no la de la estable');

  const est = loadSW(BASE + 'sw.js', all);
  assert.deepEqual(await activate(est), ['mis-clases-0.17.0', 'mis-clases-dev-0.16.9', 'mis-clases-estable-' + VERSION, 'otra-cosa'].sort(),
    'la estable solo borra sus cachés viejas');
});

test('la estable no atiende las páginas de la DEV (su alcance las incluye)', () => {
  const est = loadSW(BASE + 'sw.js', []);
  assert.equal(handles(est, BASE), true);
  assert.equal(handles(est, BASE + 'js/app.js', 'no-cors'), true);
  assert.equal(handles(est, BASE + 'dev/'), false);
  assert.equal(handles(est, BASE + 'dev/js/app.js', 'no-cors'), false);
  const dev = loadSW(BASE + 'dev/sw.js', []);
  assert.equal(handles(dev, BASE + 'dev/'), true);
});

test('sincronizar: la DEV conserva "mis-clases" y la estable usa otra carpeta', async () => {
  const url = new URL('../app/js/syncCore.js', import.meta.url).href;
  const load = async (path) => {
    globalThis.location = new URL(BASE + path);
    try { return await import(url + '?canal=' + encodeURIComponent(path)); } finally { delete globalThis.location; }
  };
  const dev = await load('dev/');
  const est = await load('');
  assert.equal(dev.ROOT, 'mis-clases');
  assert.equal(est.ROOT, 'mis-clases-estable');
  assert.equal(dev.fileOf('classes', { id: 'A' }), 'mis-clases/clases/A.json');
  assert.equal(est.isDataPath('mis-clases/clases/A.json'), false, 'la estable ignora los archivos de la DEV');
  assert.equal(dev.isDataPath('mis-clases-estable/clases/A.json'), false, 'y la DEV los de la estable');
});
