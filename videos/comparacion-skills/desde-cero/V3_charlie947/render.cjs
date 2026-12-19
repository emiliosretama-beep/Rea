// node render.cjs <frameInicio> <frameFin> <carpetaSalida> [listaDeSegundos]
// Con listaDeSegundos (p.ej. "1,20,39.5") renderiza esos instantes (frame = round(s*30)) e ignora el rango.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [a, b, out, list] = process.argv.slice(2);
  fs.mkdirSync(out, { recursive: true });
  let frames = [];
  if (list) frames = list.split(',').map(s => Math.round(parseFloat(s) * 30)); else for (let i = +a; i <= +b; i++) frames.push(i);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('pageerror', e => console.error('pageerror', e.message));
  await page.goto('file://' + path.resolve(__dirname, 'index.html') + '?render');
  await page.waitForFunction(() => window.__ready && window.__fonts, null, { timeout: 180000 });
  for (const i of frames) {
    await page.evaluate(t => window.seek(t), i / 30);
    await page.screenshot({ path: path.join(out, 'f' + String(i).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 92 });
    console.log('frame', i);
  }
  await browser.close();
})();
