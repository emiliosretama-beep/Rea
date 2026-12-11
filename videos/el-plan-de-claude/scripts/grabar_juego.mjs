// Graba Born to Rally cuadro a cuadro (reloj falso: 30 fps exactos aunque el render sea lento).
// El juego se sirve en http://127.0.0.1:8765 (python3 -m http.server 8765 desde la carpeta del juego).
// El piloto automatico del menu (botInput) maneja; los "sesgos" fuerzan el volante entre dos segundos.
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? 'playwright');
import { INIT } from './reloj-falso.mjs';
import fs from 'fs';
// uso: node grab.mjs <pagina> <tramo> <carpeta> <cuadros> <saltar_s> '<sesgos [[t0,t1,steer],...]>' [cam] [noche]
const [page, stage, dir, nf, skip, biasJ, cam = '0', night = '0', gas = ''] = process.argv.slice(2);
fs.mkdirSync(dir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
p.on('pageerror', e => console.log('PAGEERR', e.message));
await p.addInitScript(`localStorage.setItem('tramo3d:settings', JSON.stringify({lang:'es',gfx:'alta',voice:false,sound:false,map:false,ghost:false,shake:true,cam:${+cam},night:${night==='1'}}));`);
await p.addInitScript(INIT);
await p.goto('http://127.0.0.1:8765/' + page);
await p.waitForTimeout(5000);
await p.addStyleTag({ content: 'body>*:not(#game){display:none!important}' });
const bias = JSON.parse(biasJ || '[]');
await p.evaluate(([stage, bias, gas]) => {
  window.__T = 0;
  const orig = playerInput;
  playerInput = function (c) { const base = orig(c) || {}; const bi = botInput(S.car, S.st, S.trk, 1.45);
    const o = Object.assign({}, base, bi);
    for (const [a, z, s] of bias) if (__T >= a && __T < z) { o.steer = s; o.brake = 0; o.gas = 1; o.hand = 0; }
    if (gas) o.gas = Math.min(o.gas, +gas);
    return o; };
  startRace(stage); window.__manual(); perfN=-1e9;
}, [+stage, bias, gas]);
const dt = 1000 / 30;
for (let i = 0; i < Math.round(+skip * 30); i++) await p.evaluate(d => { __step(d); if (S.mode === 'run') __T += d / 1000; }, dt);
for (let f = 0; f < +nf; f++) {
  await p.evaluate(d => { for (let k = 0; k < 1; k++) { __step(d); if (S.mode === 'run') __T += d / 1000; } }, dt);
  await p.screenshot({ path: `${dir}/f${String(f).padStart(4, '0')}.jpg`, quality: 92, type: 'jpeg' });
  if (f % 60 === 0) console.log(f, await p.evaluate(() => [S.mode, __T.toFixed(1), Math.round(S.car.vf || 0), S.car.ti, S.hits]));
}
await b.close();
