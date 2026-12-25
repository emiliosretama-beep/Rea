#!/usr/bin/env node
// revisar.js — abre la página en Chromium real (Playwright), toma capturas a
// 360, 768 y 1440 px y revisa fallos mecánicos y "sabor a IA".
// Uso:  node revisar.js <index.html | http://...> [carpeta-salida]
// Salida: capturas PNG + informe.txt en la carpeta (por defecto ./capturas).
// No modifica la página ni manda datos a ningún servidor.
'use strict';
const path = require('path');
const fs = require('fs');

let chromium;
try { ({ chromium } = require('playwright')); }
catch (e) {
  console.error('Falta Playwright. En la nube de Claude Code ya viene instalado; en otro equipo: npm i -D playwright && npx playwright install chromium');
  process.exit(2);
}

const objetivo = process.argv[2];
if (!objetivo) { console.error('Uso: node revisar.js <archivo.html|url> [carpeta]'); process.exit(2); }
const url = /^https?:|^file:/.test(objetivo) ? objetivo : 'file://' + path.resolve(objetivo);
const salida = path.resolve(process.argv[3] || 'capturas');
fs.mkdirSync(salida, { recursive: true });

const VISTAS = [
  { nombre: 'movil-360', width: 360, height: 780, isMobile: true, hasTouch: true },
  { nombre: 'tablet-768', width: 768, height: 1024, isMobile: true, hasTouch: true },
  { nombre: 'escritorio-1440', width: 1440, height: 900, isMobile: false, hasTouch: false },
];

// Se ejecuta dentro de la página. Devuelve una lista de hallazgos.
function revisarEnPagina(esMovil) {
  const hallazgos = [];
  const add = (nivel, regla, detalle) => hallazgos.push({ nivel, regla, detalle });
  const visible = (el) => {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.05;
  };
  const txt = (el) => (el.innerText || el.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40);

  // 1. Scroll horizontal
  const ancho = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > ancho + 1) {
    const culpables = [...document.querySelectorAll('body *')].filter(el => el.getBoundingClientRect().right > ancho + 1 && visible(el)).slice(0, 3).map(el => el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''));
    add('ERROR', 'scroll-horizontal', `la página mide ${document.documentElement.scrollWidth}px en una pantalla de ${ancho}px (${culpables.join(', ')})`);
  }
  // 2. Estructura básica
  const h1 = document.querySelectorAll('h1').length;
  if (h1 !== 1) add('ERROR', 'un-solo-h1', `hay ${h1} h1`);
  if (!document.title) add('ERROR', 'title', 'falta <title>');
  if (!document.querySelector('meta[name="description"]')) add('AVISO', 'meta-description', 'falta meta description');
  document.querySelectorAll('img').forEach(img => { if (!img.hasAttribute('alt')) add('ERROR', 'alt', `imagen sin alt: ${img.src.slice(-40)}`); });

  // 3. Objetivos táctiles (solo en móvil/tablet): mínimo 44x44 px
  if (esMovil) {
    const chicos = [...document.querySelectorAll('a, button, input, select, textarea, summary, [role="button"]')]
      .filter(visible).filter(el => {
        const r = el.getBoundingClientRect();
        const enLinea = getComputedStyle(el).display === 'inline' && el.closest('p, li, dd');
        return !enLinea && (r.height < 44 || r.width < 44);
      });
    if (chicos.length) add('AVISO', 'toque-44px', `${chicos.length} controles miden menos de 44 px: ${chicos.slice(0, 4).map(el => `"${txt(el)}" ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`).join('; ')}`);
  }
  // 4. Texto demasiado pequeño
  const diminutos = [...document.querySelectorAll('p, li, span, small, a, td, label')].filter(el => visible(el) && el.childNodes.length && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 13);
  if (diminutos.length) add('AVISO', 'texto-menor-13px', `${diminutos.length} textos bajo 13 px (ej. "${txt(diminutos[0])}")`);

  // 5. Sabor a IA (heurísticas: confirmar a ojo en la captura)
  const todo = [...document.querySelectorAll('body *')].filter(visible);
  const etiquetas = todo.filter(el => {
    const cs = getComputedStyle(el);
    return cs.textTransform === 'uppercase' && parseFloat(cs.letterSpacing) > 1 && parseFloat(cs.fontSize) < 15 && el.innerText.trim().length > 3;
  });
  if (etiquetas.length >= 2) add('IA', 'etiquetas-mayusculas', `${etiquetas.length} etiquetas en MAYÚSCULAS espaciadas (ej. "${txt(etiquetas[0])}")`);
  const degradadoTexto = todo.filter(el => /text/.test(getComputedStyle(el).backgroundClip || getComputedStyle(el).webkitBackgroundClip || ''));
  if (degradadoTexto.length) add('IA', 'texto-degradado', `${degradadoTexto.length} textos con degradado`);
  const emojiRe = /\p{Extended_Pictographic}/u;
  const conEmoji = [...document.querySelectorAll('h1,h2,h3,button,a,li,.icon,.ico')].filter(el => visible(el) && emojiRe.test(el.innerText || ''));
  if (conEmoji.length) add('IA', 'emoji-como-icono', `${conEmoji.length} títulos/botones con emoji (ej. "${txt(conEmoji[0])}")`);
  const flechas = [...document.querySelectorAll('a,button')].filter(el => visible(el) && /[→↗➜]\s*$/.test(el.innerText || ''));
  if (flechas.length >= 3) add('IA', 'flecha-en-todo', `${flechas.length} botones/enlaces terminan en flecha`);
  const fuentes = new Set(todo.map(el => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase()));
  ['inter', 'roboto', 'arial', 'open sans', 'poppins', 'montserrat'].forEach(f => { if (fuentes.has(f)) add('IA', 'fuente-por-defecto', `usa ${f} (válido solo si es la marca del cliente)`); });
  const violeta = todo.some(el => {
    const m = getComputedStyle(el).backgroundImage.match(/rgba?\([^)]+\)/g); if (!m) return false;
    return m.some(c => { const [r, g, b] = c.match(/[\d.]+/g).map(Number); return b > 150 && r > 90 && g < 110 && r < 200; });
  });
  if (violeta) add('IA', 'degradado-morado', 'degradado con morado/violeta');
  const centrados = [...document.querySelectorAll('h2')].filter(el => visible(el) && getComputedStyle(el).textAlign === 'center').length;
  const h2s = [...document.querySelectorAll('h2')].filter(visible).length;
  if (h2s >= 3 && centrados / h2s > 0.75) add('IA', 'todo-centrado', `${centrados} de ${h2s} títulos de sección centrados`);
  // Rejillas de tarjetas idénticas (icono + título + texto)
  let rejillas = 0;
  document.querySelectorAll('section, div').forEach(cont => {
    const hijos = [...cont.children].filter(visible);
    if (hijos.length < 3) return;
    const firma = hijos.map(h => [...h.children].map(c => c.tagName).join('-') + '|' + getComputedStyle(h).borderRadius);
    if (firma.every(f => f === firma[0]) && hijos[0].querySelector('h3') && hijos[0].querySelector('svg, img, .ico, .icon')) rejillas++;
  });
  if (rejillas >= 1) add('IA', 'tarjetas-identicas', `${rejillas} rejillas de tarjetas icono+título+texto idénticas`);
  // Copy de relleno
  const cuerpo = document.body.innerText.toLowerCase();
  const muletillas = ['con pasión', 'en el corazón de', 'mucho más que', 'lleva tu', 'al siguiente nivel', 'experiencia única', 'de calidad', 'somos líderes', 'lo que dicen nuestros clientes', '¿listo para', 'descubre', 'sin igual', 'cada detalle', 'lorem ipsum'];
  const halladas = muletillas.filter(m => cuerpo.includes(m));
  if (halladas.length) add('IA', 'copy-de-relleno', `frases genéricas: ${halladas.map(h => '"' + h + '"').join(', ')}`);
  // Hover sin @media(hover:hover): en táctil se queda "pegado"
  try {
    let hoverSueltos = 0;
    for (const hoja of document.styleSheets) {
      let reglas; try { reglas = hoja.cssRules; } catch (e) { continue; }
      for (const r of reglas) if (r.selectorText && /:hover/.test(r.selectorText) && /transform|translate|scale/.test(r.cssText)) hoverSueltos++;
    }
    if (hoverSueltos) add('AVISO', 'hover-sin-media', `${hoverSueltos} reglas :hover que mueven elementos fuera de @media (hover:hover); en iPhone se quedan pegadas`);
    let transicionAll = 0;
    for (const hoja of document.styleSheets) { let reglas; try { reglas = hoja.cssRules; } catch (e) { continue; } for (const r of reglas) if (r.style && /(^|\s)all(\s|$)/.test(r.style.transitionProperty || '')) transicionAll++; }
    if (transicionAll) add('AVISO', 'transition-all', `${transicionAll} reglas con transition: all`);
    let foco = 0; for (const hoja of document.styleSheets) { let reglas; try { reglas = hoja.cssRules; } catch (e) { continue; } for (const r of reglas) if (r.selectorText && /focus-visible/.test(r.selectorText)) foco++; }
    if (!foco) add('AVISO', 'foco-visible', 'no hay estilos :focus-visible propios');
  } catch (e) { /* hojas externas sin permiso */ }
  return hallazgos;
}

(async () => {
  const navegador = await chromium.launch();
  const lineas = [`Revisión de ${url}`, `Fecha: ${new Date().toISOString()}`, ''];
  let errores = 0, ia = 0;
  for (const v of VISTAS) {
    const ctx = await navegador.newContext({ viewport: { width: v.width, height: v.height }, isMobile: v.isMobile, hasTouch: v.hasTouch, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const pagina = await ctx.newPage();
    const consola = [];
    pagina.on('console', m => { if (m.type() === 'error') consola.push(m.text()); });
    pagina.on('pageerror', e => consola.push(e.message));
    await pagina.goto(url, { waitUntil: 'networkidle', timeout: 30000 }).catch(e => consola.push('carga: ' + e.message));
    await pagina.evaluate(() => document.fonts && document.fonts.ready);
    // Recorre la página para disparar las revelaciones por scroll antes de capturar.
    await pagina.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } window.scrollTo(0, 0); });
    await pagina.waitForTimeout(800); // deja terminar transiciones (barras fijas, revelaciones)
    await pagina.screenshot({ path: path.join(salida, `${v.nombre}-pantalla1.png`) });
    await pagina.screenshot({ path: path.join(salida, `${v.nombre}-completa.png`), fullPage: true });
    const hallazgos = await pagina.evaluate(revisarEnPagina, v.isMobile);
    consola.forEach(c => hallazgos.push({ nivel: 'ERROR', regla: 'consola', detalle: c }));
    lineas.push(`## ${v.nombre} (${v.width}x${v.height})`);
    if (!hallazgos.length) lineas.push('  sin hallazgos automáticos');
    hallazgos.forEach(h => { lineas.push(`  [${h.nivel}] ${h.regla}: ${h.detalle}`); if (h.nivel === 'ERROR') errores++; if (h.nivel === 'IA') ia++; });
    lineas.push('');
    await ctx.close();
  }
  await navegador.close();
  lineas.push(`Total: ${errores} errores, ${ia} señales de sabor a IA.`);
  lineas.push('Lo automático no basta: abre las capturas y revisa a ojo el checklist de la skill.');
  fs.writeFileSync(path.join(salida, 'informe.txt'), lineas.join('\n'));
  console.log(lineas.join('\n'));
  console.log(`\nCapturas en ${salida}`);
  process.exitCode = errores ? 1 : 0;
})();
