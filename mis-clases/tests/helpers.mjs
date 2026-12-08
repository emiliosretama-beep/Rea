// Utilidades para las pruebas: servidor estático, audio falso y navegador.
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';

const require = createRequire(import.meta.url);
export const { chromium } = require('playwright');

const APP_DIR = new URL('../app/', import.meta.url).pathname;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain',
};

/** Sirve app/ en http://127.0.0.1:PUERTO (localhost cuenta como contexto seguro). */
export async function startServer() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    let path = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, '');
    if (path.endsWith('/')) path += 'index.html';
    try {
      const body = await readFile(join(APP_DIR, path));
      res.writeHead(200, { 'Content-Type': TYPES[extname(path)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('404');
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { server, base: `http://127.0.0.1:${server.address().port}/` };
}

/** WAV mono 48 kHz: tono de 300 Hz que sube y baja (para que el medidor se mueva). */
export async function makeFakeAudio(seconds = 12) {
  const rate = 48000;
  const n = rate * seconds;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const env = 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.5 * t);
    buf.writeInt16LE(Math.round(Math.sin(2 * Math.PI * 300 * t) * env * 0.6 * 32767), 44 + i * 2);
  }
  const dir = join(tmpdir(), 'mis-clases-tests');
  await mkdir(dir, { recursive: true });
  const file = join(dir, 'tono.wav');
  await writeFile(file, buf);
  return file;
}

export async function launch(audioFile) {
  return chromium.launch({
    args: [
      '--use-fake-ui-for-media-stream',
      '--use-fake-device-for-media-stream',
      `--use-file-for-fake-audio-capture=${audioFile}`,
      '--autoplay-policy=no-user-gesture-required',
    ],
  });
}

/** Contexto nuevo con micrófono permitido y registro de errores de consola. */
export async function newContext(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts });
  await ctx.grantPermissions(['microphone']);
  ctx.errors = [];
  ctx.on('page', (p) => watch(p, ctx.errors));
  return ctx;
}

export function watch(page, errors) {
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
}

export async function ready(page) {
  await page.waitForSelector('html[data-ready="1"]');
}

/** Lee una store de IndexedDB desde la página. */
export function idbAll(page, store, dbName = 'mis-clases') {
  return page.evaluate(([store, dbName]) => new Promise((resolve, reject) => {
    const r = indexedDB.open(dbName);
    r.onsuccess = () => {
      const q = r.result.transaction(store).objectStore(store).getAll();
      q.onsuccess = () => {
        resolve(q.result.map((x) => {
          const o = { ...x };
          if (o.data instanceof ArrayBuffer) o.data = { byteLength: o.data.byteLength };
          return o;
        }));
        r.result.close();
      };
      q.onerror = () => reject(q.error);
    };
    r.onerror = () => reject(r.error);
  }), [store, dbName]);
}

/** Intenta decodificar el audio de cada segmento: prueba que el archivo es válido. */
export function decodeSegments(page, dbName = 'mis-clases') {
  return page.evaluate((dbName) => new Promise((resolve, reject) => {
    const r = indexedDB.open(dbName);
    r.onsuccess = () => {
      const q = r.result.transaction('audio').objectStore('audio').getAll();
      q.onsuccess = async () => {
        const ctx = new OfflineAudioContext(1, 48000, 48000);
        const out = [];
        for (const row of q.result) {
          try {
            const ab = await ctx.decodeAudioData(row.data.slice(0));
            out.push({ segmentId: row.segmentId, ok: true, seconds: ab.duration });
          } catch (e) {
            out.push({ segmentId: row.segmentId, ok: false, error: String(e) });
          }
        }
        r.result.close();
        resolve(out);
      };
    };
    r.onerror = () => reject(r.error);
  }), dbName);
}
