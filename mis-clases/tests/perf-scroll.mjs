// Mide qué tan fluido es el scroll en una transcripción larga (no es parte de npm test).
//
//   node tests/perf-scroll.mjs [etiqueta] [--sin-vidrio] [--ipad]
//
// Pantalla de iPhone 15 (393×852 a 3x; con --ipad, 1024×1366 a 2x), clase de 180 párrafos (~2 h), scroll con
// la rueda del ratón (pasa por el mismo camino que un dedo: el compositor).
// Se mide el tiempo entre cuadros con requestAnimationFrame, con la CPU normal
// y 4 veces más lenta, 3 veces cada una (se reporta la mediana).
//
// OJO: esto es Chromium en Linux sin tarjeta de video, no Safari en un iPhone.
// Sirve para COMPARAR (antes y después, con y sin vidrio), no como número real.
import { startServer, makeFakeAudio, launch, newContext, ready } from './helpers.mjs';
import { seedClass, longLines } from './groq-mock.mjs';

const label = process.argv.find((a, i) => i > 1 && !a.startsWith('--')) || 'medicion';
const noGlass = process.argv.includes('--sin-vidrio');
const ipad = process.argv.includes('--ipad');
const RUNS = 3;

const srv = await startServer();
const browser = await launch(await makeFakeAudio(2));
const ctx = await newContext(browser, ipad ? { viewport: { width: 1024, height: 1366 }, deviceScaleFactor: 2 } : { viewport: { width: 393, height: 852 }, deviceScaleFactor: 3 });
if (noGlass) await ctx.addInitScript(() => { try { localStorage.setItem('mis-clases:glass', 'off'); } catch { /* about:blank */ } });
const p = await ctx.newPage();
await p.goto(srv.base + '?prueba');
await ready(p);
await p.evaluate(async () => { const db = await import('./js/db.js'); await db.setSetting('autoNotes', false); });
const id = await seedClass(p, { lines: longLines(180), title: 'Clase larga' });
await p.goto(srv.base + `?prueba#/clase/${id}`);
await ready(p);
await p.locator('.para').nth(170).waitFor({ state: 'attached' });
const cdp = await ctx.newCDPSession(p);

async function run(rate) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.mouse.move(196, 420);
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    window.__frames = [];
    let last = performance.now();
    const tick = (t) => { window.__frames.push(t - last); last = t; if (!window.__stop) requestAnimationFrame(tick); };
    window.__stop = false;
    requestAnimationFrame(tick);
  });
  const start = Date.now();
  for (let i = 0; i < 120; i++) {
    await p.mouse.wheel(0, 120);
    await p.waitForTimeout(16);
  }
  await p.waitForTimeout(300);
  const frames = await p.evaluate(() => { window.__stop = true; return window.__frames.slice(3); });
  const ms = Date.now() - start;
  const y = await p.evaluate(() => window.scrollY);
  const sorted = [...frames].sort((a, b) => a - b);
  return {
    fps: +(frames.length / (frames.reduce((a, b) => a + b, 0) / 1000)).toFixed(1),
    p95: +sorted[Math.floor(sorted.length * 0.95)].toFixed(1),
    lentos: +((frames.filter((f) => f > 25).length / frames.length) * 100).toFixed(1),
    px: Math.round(y), ms,
  };
}

const median = (list, k) => [...list].sort((a, b) => a[k] - b[k])[Math.floor(list.length / 2)][k];
const out = { etiqueta: label, pantalla: ipad ? 'iPad 1024×1366 @2x' : 'iPhone 393×852 @3x', vidrio: noGlass ? 'apagado' : 'normal' };
for (const rate of [1, 4]) {
  const runs = [];
  for (let i = 0; i < RUNS; i++) runs.push(await run(rate));
  out[`cpu x${rate}`] = { fps: median(runs, 'fps'), 'cuadro p95 (ms)': median(runs, 'p95'), 'cuadros > 25 ms (%)': median(runs, 'lentos'), 'px recorridos': median(runs, 'px') };
}
// Solo los que se dibujan (la píldora oculta no cuesta nada)
const glassEls = await p.evaluate(() => [...document.querySelectorAll('*')].filter((el) => {
  const cs = getComputedStyle(el);
  const on = (cs.backdropFilter && cs.backdropFilter !== 'none') || (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none');
  return on && el.getClientRects().length && cs.visibility !== 'hidden';
}).map((el) => el.id || el.className));
out['elementos con desenfoque a la vista'] = glassEls;
console.log(JSON.stringify(out, null, 2));
await browser.close();
srv.server.close();
