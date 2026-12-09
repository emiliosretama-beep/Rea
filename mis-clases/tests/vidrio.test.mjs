// Vidrio en la capa de navegación (inspirado en iOS 26): dónde se usa, contraste con el
// peor fondo detrás, respaldo sólido y la barra superior que aparece al bajar.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { startServer, makeFakeAudio, launch, newContext, ready } from './helpers.mjs';
import { seedClass, seedSubject, seedItems, longLines, realErrors, noHorizontalScroll } from './groq-mock.mjs';
import { contrastIssues } from './a11y.mjs';
import { hasFfmpeg } from './media.mjs';

const SKIP = !hasFfmpeg() && 'ffmpeg no está instalado';
const SHOTS = process.env.SHOTS_DIR;
const CSS = readFileSync(new URL('../app/css/app.css', import.meta.url), 'utf8');
// Lo único que puede desenfocar lo de atrás. Nada de esto se repite en una lista.
// #now-playing (0.15): barra flotante del audio de la clase, también es navegación.
const ALLOWED = '#tabbar, #topbar, #rec-pill, #now-playing, dialog.sheet, .btn-glass';
let srv, browser;

before(async () => {
  if (SKIP) return;
  srv = await startServer();
  browser = await launch(await makeFakeAudio(8));
});
after(async () => {
  await browser?.close();
  srv?.server.close();
});

async function open({ theme = 'light', glass } = {}) {
  const ctx = await newContext(browser, { viewport: { width: 360, height: 780 }, timezoneId: 'America/Mexico_City' });
  await ctx.addInitScript(([t, g]) => {
    try {
      localStorage.setItem('mis-clases:theme', t);
      if (g) localStorage.setItem('mis-clases:glass', g);
    } catch { /* about:blank no tiene localStorage */ }
  }, [theme, glass]);
  const p = await ctx.newPage();
  await p.goto(srv.base + '?prueba');
  await ready(p);
  await p.evaluate(async () => { const db = await import('./js/db.js'); await db.setSetting('autoNotes', false); });
  const hist = await seedSubject(p, 'Historia', '#b5562f');
  for (let i = 0; i < 7; i++) await seedClass(p, { lines: [[0, 4, 'Hola.']], title: `Clase corta ${i + 1}`, startedAt: Date.UTC(2026, 10, 10 + i, 15) });
  const long = await seedClass(p, { lines: longLines(180), title: 'Repaso general para el examen', startedAt: Date.UTC(2026, 11, 8, 15) });
  await seedItems(p, Array.from({ length: 8 }, (_, i) => ({ title: `Tarea ${i + 1}`, in: i - 1, subjectId: hist, kind: i === 2 ? 'examen' : 'tarea' })));
  return { ctx, p, long };
}

async function go(p, hash, y = 0) {
  await p.evaluate((h) => { location.hash = h; }, hash);
  await p.locator('main h1').first().waitFor();
  await p.waitForTimeout(150);
  if (y) await p.evaluate((y) => window.scrollTo(0, y), y);
  await p.waitForTimeout(400); // la barra superior se anima
}

const blurred = (p) => p.evaluate((allowed) => [...document.querySelectorAll('*')].filter((el) => {
  const cs = getComputedStyle(el);
  return [cs.backdropFilter, cs.webkitBackdropFilter].some((v) => v && v !== 'none');
}).map((el) => ({
  who: el.id ? `#${el.id}` : `${el.tagName.toLowerCase()}.${[...el.classList].join('.')}`,
  allowed: el.matches(allowed),
  inList: !!el.parentElement.closest('ul, ol, li, .list, .paras, .para, .row, .item, .card, .hit, .topic'),
})), ALLOWED);

const glassState = (p, sel) => p.evaluate((sel) => {
  const cs = getComputedStyle(document.querySelector(sel));
  const a = cs.backgroundColor.match(/rgba?\(([^)]+)\)/)[1].split(/[\s,/]+/).filter(Boolean).map(Number)[3];
  return { blur: [cs.backdropFilter, cs.webkitBackdropFilter].some((v) => v && v !== 'none'), alpha: a === undefined ? 1 : a };
}, sel);

async function startRecording(p) {
  await go(p, '#/grabar');
  await p.getByRole('button', { name: 'Empezar a grabar' }).click();
  await p.getByRole('button', { name: 'Sí, tengo permiso' }).click();
  await p.locator('.board-live').waitFor();
  await p.evaluate(() => { location.hash = '#/'; });
  await p.locator('#rec-pill:not([hidden])').waitFor();
}

test('el vidrio solo está en barras, píldora, diálogos y el botón de grabar; nunca en listas', { skip: SKIP }, async () => {
  const { ctx, p, long } = await open();
  const seen = new Map();
  const collect = async (where) => { for (const b of await blurred(p)) seen.set(b.who, { ...b, where }); };
  await go(p, '#/', 500); await collect('inicio');
  await go(p, `#/clase/${long}`, 3000); await collect('clase larga');
  await go(p, '#/pendientes', 300); await collect('pendientes');
  await p.locator('#btn-add-item').evaluate((b) => b.click());
  await p.locator('dialog[open]').waitFor(); await collect('diálogo');
  await p.keyboard.press('Escape');
  await go(p, '#/estudiar'); await collect('estudiar');
  await go(p, '#/ajustes', 600); await collect('ajustes');
  await go(p, '#/grabar'); await collect('grabar');
  await startRecording(p); await collect('píldora');
  const all = [...seen.values()];
  assert.deepEqual(all.filter((b) => !b.allowed), [], 'desenfoque fuera de la capa de navegación');
  assert.deepEqual(all.filter((b) => b.inList), [], 'desenfoque dentro de una lista o tarjeta');
  assert.deepEqual(all.map((b) => b.who).sort(), ['#now-playing', '#rec-pill', '#tabbar', '#topbar', 'button.btn.btn-rec.btn-glass.glass.btn-lg', 'dialog.sheet.glass'].sort());
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('el texto sobre el vidrio pasa AA con el peor fondo detrás (360 px, claro y oscuro)', { skip: SKIP }, async () => {
  const problems = [];
  for (const theme of ['light', 'dark']) {
    const { ctx, p, long } = await open({ theme });
    const name = theme === 'dark' ? 'oscuro' : 'claro';
    const check = async (label) => {
      await noHorizontalScroll(p, `${name} ${label}`);
      for (const x of await contrastIssues(p)) problems.push(`${name} ${label}: ${x}`);
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/vidrio-${name}-${label.replace(/\s+/g, '-')}.png` });
    };
    await go(p, '#/', 500);
    assert.equal(await p.locator('#topbar.is-shown').count(), 1, 'barra superior visible al bajar');
    await check('inicio');
    await go(p, `#/clase/${long}`, 3000); await check('clase larga');
    await go(p, '#/grabar'); await check('grabar');
    await go(p, '#/pendientes', 300);
    await p.locator('.topbar-action button').click();
    await p.locator('dialog[open]').waitFor();
    await p.waitForTimeout(200);
    await check('diálogo');
    await p.keyboard.press('Escape');
    await startRecording(p);
    await p.evaluate(() => window.scrollTo(0, 400));
    await p.waitForTimeout(400);
    await check('píldora');
    assert.deepEqual(realErrors(ctx), []);
    await ctx.close();
  }
  assert.deepEqual(problems, []);
});

test('la prueba de contraste sí atrapa un vidrio demasiado transparente', { skip: SKIP }, async () => {
  const { ctx, p } = await open({ theme: 'dark' });
  await go(p, '#/', 500);
  assert.deepEqual(await contrastIssues(p), []);
  // Mismo tinte con 30 % de opacidad: con blanco detrás, el texto claro ya no se lee.
  await p.evaluate(() => document.querySelector('#tabbar').style.setProperty('--glass-tint', 'rgba(22, 30, 26, 0.3)'));
  const issues = await contrastIssues(p);
  assert.ok(issues.some((x) => /Pendientes.*\(vidrio, peor fondo\)/.test(x)), issues.join('\n'));
  await ctx.close();
});

test('sin desenfoque si el sistema pide reducir transparencia o si lo activas en Ajustes', { skip: SKIP }, async () => {
  const { ctx, p } = await open();
  await go(p, '#/');
  assert.deepEqual(await glassState(p, '#tabbar'), { blur: true, alpha: 0.8 });
  assert.equal(await p.evaluate(() => localStorage.getItem('mis-clases:glass')), null, 'no guarda nada si no lo tocas');

  // Lo que manda Chrome/Edge (Safari todavía no lo avisa)
  const cdp = await ctx.newCDPSession(p);
  await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
  assert.deepEqual(await glassState(p, '#tabbar'), { blur: false, alpha: 1 });
  await cdp.send('Emulation.setEmulatedMedia', { features: [] });
  assert.deepEqual(await glassState(p, '#tabbar'), { blur: true, alpha: 0.8 });

  // Interruptor en Ajustes: se aplica al momento y sobrevive a cerrar la app
  await go(p, '#/ajustes');
  await p.getByLabel('Reducir transparencia').check();
  assert.equal(await p.evaluate(() => document.documentElement.dataset.glass), 'off');
  assert.deepEqual(await glassState(p, '#tabbar'), { blur: false, alpha: 1 });
  await p.reload();
  await ready(p);
  assert.deepEqual(await glassState(p, '#tabbar'), { blur: false, alpha: 1 });
  assert.equal(await p.getByLabel('Reducir transparencia').isChecked(), true);
  await p.evaluate(async () => { const { dialog } = await import('./js/ui.js'); dialog({ title: 'Prueba', body: 'Hola' }); });
  assert.deepEqual(await glassState(p, 'dialog.sheet'), { blur: false, alpha: 1 });
  await p.keyboard.press('Escape');
  await p.getByLabel('Reducir transparencia').uncheck();
  assert.equal(await p.evaluate(() => localStorage.getItem('mis-clases:glass')), null);
  assert.deepEqual(await glassState(p, '#tabbar'), { blur: true, alpha: 0.8 });
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('la barra superior aparece al bajar, lleva arriba y deja a la mano volver y agregar', { skip: SKIP }, async () => {
  const { ctx, p, long } = await open();
  await go(p, `#/clase/${long}`);
  const shown = () => p.locator('#topbar').evaluate((t) => t.classList.contains('is-shown') && getComputedStyle(t).visibility === 'visible');
  assert.equal(await shown(), false, 'arriba del todo no estorba');
  await p.evaluate(() => window.scrollTo(0, 2500));
  await p.waitForFunction(() => document.querySelector('#topbar').classList.contains('is-shown'));
  await p.waitForTimeout(400);
  assert.equal(await shown(), true);
  assert.equal(await p.locator('.topbar-title').textContent(), 'Repaso general para el examen');
  assert.equal(await p.locator('.topbar-back a').getAttribute('href'), '#/');
  assert.equal(await p.locator('.topbar-back a').getAttribute('aria-label'), 'Clases');
  await p.locator('.topbar-title').click();
  await p.waitForFunction(() => window.scrollY < 5);
  await p.waitForFunction(() => !document.querySelector('#topbar').classList.contains('is-shown'));

  // Con el título arriba no aparece (Grabar cabe en la pantalla)
  await go(p, '#/grabar');
  assert.equal(await shown(), false);

  // Pendientes: "Agregar" sigue a la mano aunque bajes
  await go(p, '#/pendientes', 400);
  assert.equal(await shown(), true);
  const add = p.locator('.topbar-action button');
  assert.equal(await add.getAttribute('aria-label'), 'Agregar');
  const box = await add.boundingBox();
  assert.ok(box.width >= 44 && box.height >= 44, 'botón de dedo');
  await add.click();
  await p.locator('dialog[open]').waitFor();
  await p.keyboard.press('Escape');

  // Volver con la barra superior
  await go(p, `#/clase/${long}`, 2500);
  await p.locator('.topbar-back a').click();
  await p.waitForFunction(() => location.hash === '#/');
  assert.deepEqual(realErrors(ctx), []);
  await ctx.close();
});

test('la barra de pestañas flota sin cortar texto ni tapar el final de la página', { skip: SKIP }, async () => {
  const { ctx, p } = await open({ theme: 'dark' });
  await go(p, '#/');
  const tabs = await p.evaluate(() => [...document.querySelectorAll('.tabbar a')].map((a) => {
    const s = a.querySelector('span'); const r = a.getBoundingClientRect();
    return { label: s.textContent, cut: s.scrollWidth > s.clientWidth + 1 || r.right > innerWidth, w: r.width, h: r.height };
  }));
  for (const t of tabs) {
    assert.equal(t.cut, false, `${t.label} cortado`);
    assert.ok(t.w >= 44 && t.h >= 44, `${t.label} mide ${t.w}×${t.h}`);
  }
  // Lo último de la página se puede subir por encima de la barra
  await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(200);
  const gap = await p.evaluate(() => {
    const last = [...document.querySelectorAll('main *')].filter((e) => e.offsetParent && e.children.length === 0).pop();
    return document.querySelector('#tabbar').getBoundingClientRect().top - last.getBoundingClientRect().bottom;
  });
  assert.ok(gap >= 8, `lo último queda ${gap}px sobre la barra`);
  await ctx.close();
});

test('CSS: desenfoque con -webkit- y valores escritos tal cual, solo dentro de @supports', () => {
  const decl = [...CSS.matchAll(/^\s*(-webkit-)?backdrop-filter:\s*([^;]+);/gm)].map((m) => ({ webkit: !!m[1], value: m[2].trim(), at: m.index }));
  const on = decl.filter((d) => d.value !== 'none');
  assert.ok(on.length >= 2);
  assert.equal(on.filter((d) => d.webkit).length, on.filter((d) => !d.webkit).length, 'cada backdrop-filter con su -webkit-');
  for (const d of on) assert.doesNotMatch(d.value, /var\(/, 'Safari 18.2+ ignora var() en -webkit-backdrop-filter');
  const sup = CSS.indexOf('@supports ((-webkit-backdrop-filter');
  const end = CSS.indexOf('\n}\n', sup);
  assert.ok(sup > 0);
  for (const d of on) assert.ok(d.at > sup && d.at < end, `"${d.value}" fuera de @supports: sin soporte quedaría transparente`);
  // El respaldo sólido es opaco en claro y en los dos bloques de oscuro
  const solids = [...CSS.matchAll(/--glass-solid:\s*([^;]+);/g)].map((m) => m[1].trim()).filter((v) => !v.startsWith('var('));
  assert.ok(solids.length >= 3);
  for (const v of solids) assert.match(v, /^#[0-9a-f]{6}$/i, `respaldo ${v} debe ser opaco`);
  assert.match(CSS, /@media \(prefers-reduced-transparency: reduce\)[^@]*backdrop-filter: none/);
});
