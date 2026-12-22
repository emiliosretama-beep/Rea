// Renderiza una página de las skills cuadro por cuadro sin límite de tiempo por cuadro (hyperframes se rinde a los 60 s).
//   node frames.js <url> <carpeta> <fps> <duración> <worker> <workers>
const { chromium } = require('/home/user/artemnovitckii/claude-animation-skills/kit/node_modules/playwright');
const [url, out, fps, dur, w, W] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch({ timeout: 0, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.setDefaultTimeout(0);
  await p.goto(url); await p.evaluate(() => document.fonts.ready);
  const n = Math.round(+fps * +dur);
  for (let i = +w; i < n; i += +W) {
    const f = `${out}/f_${String(i).padStart(4, '0')}.png`;
    if (require('fs').existsSync(f)) continue;
    const t0 = Date.now();
    await p.evaluate((t) => window.dispatchEvent(new CustomEvent('hf-seek', { detail: { time: t } })), i / +fps);
    await p.locator('#root').screenshot({ path: f, timeout: 0 });
    console.log(`frame ${i}/${n} ${Date.now() - t0} ms`);
  }
  await b.close();
})();
