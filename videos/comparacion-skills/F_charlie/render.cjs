const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const [a, b, out] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
  fs.mkdirSync(out, { recursive: true });
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await br.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('file://' + __dirname + '/index.html?render');
  await p.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  await p.evaluate(() => document.fonts.ready);
  const list = process.argv[5] ? process.argv[5].split(',').map(Number) : null;
  const frames = list ? list.map(s => Math.round(s * 30)) : Array.from({ length: b - a }, (_, i) => a + i);
  for (const i of frames) {
    await p.evaluate(t => window.seek(t), i / 30);
    await p.screenshot({ path: `${out}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await br.close();
})();
