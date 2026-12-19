// Uso: node herramientas/exportar.mjs <url-base> [carpeta-three-local]
// Genera glb/*.glb, capturas/quad-*.png y capturas del visor (iPhone 360 px e iPad).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // preinstalado globalmente
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] || 'http://localhost:8765/';
const threeLocal = process.argv[3]; // opcional: sirve three@0.160.0 desde disco si no hay CDN
const ids = ['rally', 'pickup', 'deportivo', 'escaladora', 'hotel'];
const errores = [];

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function nueva(opts) {
  const ctx = await browser.newContext(opts);
  if (threeLocal) await ctx.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**', r => {
    const ruta = join(threeLocal, new URL(r.request().url()).pathname.replace('/npm/three@0.160.0/', ''));
    return existsSync(ruta) ? r.fulfill({ body: readFileSync(ruta), contentType: 'text/javascript' }) : r.abort();
  });
  const p = await ctx.newPage();
  p.on('console', m => m.type() === 'error' && errores.push(m.text()));
  p.on('pageerror', e => errores.push(String(e)));
  return p;
}

// 1) Exportar GLB
let t0 = Date.now();
const pe = await nueva({});
await pe.goto(base + 'exportar.html');
await pe.waitForFunction(() => window.listo);
for (const id of ids) {
  const b64 = await pe.evaluate(id => window.exportarBase64(id), id);
  writeFileSync(join(raiz, 'glb', id + '.glb'), Buffer.from(b64, 'base64'));
}
console.log('GLB exportados en', Date.now() - t0, 'ms');

// 2) Quads
for (const id of ids) {
  const p = await nueva({ viewport: { width: 1200, height: 800 } });
  await p.goto(`${base}index.html?carro=${id}&vista=quad`);
  await p.waitForFunction(() => window.quadListo, null, { timeout: 30000 });
  await p.locator('canvas').screenshot({ path: join(raiz, 'capturas', `quad-${id}.png`) });
  console.log(id, JSON.stringify(await p.evaluate(() => window.infoCarro)));
}

// 3) Visor en iPhone 360 px (táctil) e iPad
const tel = await nueva({ viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await tel.goto(base + 'index.html');
await tel.waitForFunction(() => window.infoCarro);
await tel.waitForTimeout(800);
await tel.screenshot({ path: join(raiz, 'capturas', 'iphone-rally.png') });
for (const id of ['pickup', 'deportivo']) {
  await tel.tap(`.selector button[data-id="${id}"]`);
  await tel.waitForFunction(id => window.infoCarro?.id === id, id);
  await tel.waitForTimeout(600);
  await tel.screenshot({ path: join(raiz, 'capturas', `iphone-${id}.png`) });
}
await tel.tap('#btnRuedas');
await tel.waitForTimeout(700);
await tel.screenshot({ path: join(raiz, 'capturas', 'iphone-ruedas.png') });
const scrollX = await tel.evaluate(() => document.documentElement.scrollWidth - innerWidth);
console.log('desborde horizontal 360px:', scrollX);

const ipad = await nueva({ viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
await ipad.goto(base + 'index.html?carro=pickup');
await ipad.waitForFunction(() => window.infoCarro);
await ipad.waitForTimeout(800);
await ipad.screenshot({ path: join(raiz, 'capturas', 'ipad-pickup.png') });

console.log('errores de consola:', errores.length ? errores : 'ninguno');
await browser.close();
