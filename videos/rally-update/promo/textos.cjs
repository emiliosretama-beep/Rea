// Dibuja los textos del promo como PNG transparentes con el estilo del juego (Saira Condensed 900 inclinada, rojo/amarillo/negro).
// node textos.cjs <carpeta_trabajo>   lee guion.json; escribe txt/<id>.png y txt/lista.json
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const W = process.argv[2], G = JSON.parse(fs.readFileSync(process.env.GUION || path.join(__dirname, 'guion.json'), 'utf8')); const out = path.join(W, 'txt'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const font = w => fs.readFileSync(path.join(__dirname, 'fuentes', fs.readdirSync(path.join(__dirname, 'fuentes')).find(f => f.startsWith(`SairaCondensed-${w}`)))).toString('base64');
const css = `@font-face{font-family:S;font-weight:900;src:url(data:font/woff2;base64,${font(900)})}@font-face{font-family:S;font-weight:700;src:url(data:font/woff2;base64,${font(700)})}
*{margin:0;box-sizing:border-box}body{background:transparent;font-family:S;font-weight:900;color:#fff;text-transform:uppercase;white-space:nowrap}
#c{display:inline-block;padding:60px 80px;text-align:center;line-height:1}
.k{display:inline-block;transform:skewX(-10deg);letter-spacing:-1px}
.w{display:inline-block;color:#fff;-webkit-text-stroke:.13em #101216;paint-order:stroke fill;filter:drop-shadow(0 .05em 0 #101216) drop-shadow(0 .06em .1em rgba(0,0,0,.55))}
.h{display:inline-block;background:#ffdd00;color:#101216;padding:.0em .16em .03em;margin:0 .08em;box-shadow:.05em .07em 0 #101216}
.lodo{background:#7a4a1f;color:#fff}.nieve{background:#fff}
.pl{transform:skewX(-10deg);display:inline-flex;flex-direction:column;align-items:center}
.pl b{background:#d9000d;font-size:104px;padding:2px 40px 8px;box-shadow:8px 10px 0 rgba(16,18,22,.95);letter-spacing:1px}
.pl i{font-style:normal;background:#ffdd00;color:#101216;font-size:50px;padding:2px 24px 4px;margin-top:-8px;letter-spacing:2px}
.cl b{background:var(--c);font-size:150px;padding:0 46px 8px}.cl b.o{color:#101216}.cl i{font-size:66px;padding:2px 30px 6px;background:#101216;color:#fff}
.lg{transform:skewX(-10deg);display:inline-block;text-align:left}.lg b{display:inline-block;background:#d9000d;font-size:120px;padding:0 34px 6px;letter-spacing:1px;margin-left:22px}
.lg span{display:block;font-size:380px;line-height:.86;letter-spacing:-6px;text-shadow:0 14px 0 rgba(16,18,22,.85),0 18px 40px rgba(0,0,0,.45);padding-top:14px}
.bt{display:inline-flex;transform:skewX(-10deg);background:#ffdd00;color:#101216;height:170px;width:800px;align-items:center;font-size:120px;padding-left:50px;box-shadow:0 16px 0 #101216,0 26px 50px rgba(0,0,0,.45);position:relative;letter-spacing:1px}
.bt em{font-style:normal;margin-left:auto;margin-right:190px;font-size:84px;letter-spacing:0}.bt u{position:absolute;right:0;top:0;bottom:0;width:160px;background:repeating-linear-gradient(-55deg,#101216 0 26px,#ffdd00 26px 52px)}
.url{display:inline-flex;align-items:center;gap:22px;margin-top:40px;transform:skewX(-10deg);background:#fff;color:#101216;border:9px solid #101216;box-shadow:0 14px 0 #101216,0 26px 50px rgba(0,0,0,.45);padding:2px 34px 12px 28px;font-size:122px;letter-spacing:0;text-transform:none}
.url svg{width:66px;height:66px;margin-top:10px;flex:none}
.es{display:inline-flex;gap:12px;transform:skewX(-10deg)}.es b{width:112px;height:128px;display:flex;align-items:center;justify-content:center;font-size:104px;background:rgba(16,18,22,.82);color:#7b808a;box-shadow:0 8px 0 rgba(16,18,22,.6)}.es b.on{color:#101216;transform:scale(1.18);box-shadow:0 10px 0 #101216}
.ps{display:inline-flex;align-items:stretch;transform:skewX(-10deg);box-shadow:0 14px 0 #101216,0 24px 40px rgba(0,0,0,.4)}.ps b{background:#d9000d;font-size:170px;padding:0 44px 10px;line-height:1.05}.ps i{font-style:normal;background:#ffdd00;color:#101216;font-size:124px;padding:0 44px 6px 36px;display:flex;align-items:center}
.rd{display:inline-flex;flex-direction:column;align-items:flex-start;transform:skewX(-10deg)}.rd i{font-style:normal;background:#d9000d;font-size:60px;padding:0 26px 4px;letter-spacing:2px;margin-left:16px}.rd b{background:#101216;color:#ffdd00;font-size:142px;padding:0 40px 10px;line-height:1.08;box-shadow:0 0 0 7px #ffdd00}
.sb{margin-top:44px;font-size:62px;letter-spacing:2px;transform:skewX(-10deg)}.sb span{display:inline-block;background:#101216;padding:6px 30px 10px}`;
const ln = s => s.split(/(\*[^*]+\*|\^[^^]+\^|~[^~]+~)/).filter(Boolean).map(p => p[0] === '^' ? `<span class="h lodo">${p.slice(1, -1)}</span>` : p[0] === '~' ? `<span class="h nieve">${p.slice(1, -1)}</span>` : p[0] === '*' ? `<span class="h">${p.slice(1, -1)}</span>` : `<span class="w">${p.trim().replace(/ /g, '&nbsp;')}</span>`).join(' ');
const mk = (s, tam) => `<div class="k" style="font-size:${tam}px;line-height:1.12">` + s.split('|').map(ln).join('<br>') + '</div>';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 2400, height: 1000 } }), L = [];
  const T = JSON.parse(fs.readFileSync(path.join(W, 'voz/tiempos.json'), 'utf8'));
  const dib = async (id, html, o, max) => { await p.setContent(`<style>${css}</style><div id="c">${html}</div>`); await p.evaluate(() => document.fonts.ready);
    if (max) await p.evaluate(m => { const k = document.querySelector('.k'); let s = parseFloat(k.style.fontSize); while (k.getBoundingClientRect().width > m && s > 60) k.style.fontSize = (s -= 4) + 'px'; }, max);
    await p.locator('#c').screenshot({ path: path.join(out, id + '.png'), omitBackground: true }); L.push({ id, ...o }); };
  for (const v of G.voz) for (let i = 0; i < v.sub.length; i++) { const [w, s] = v.sub[i], t = T[v.id], a = v.en + t.palabras[w][1], sig = v.sub[i + 1]; const fin = sig ? v.en + t.palabras[sig[0]][1] : v.en + t.dur + (v.cola ?? .1);
    await dib(`${v.id}_${i}`, mk(s, v.tam || 176), { a: v.ya && !i ? 0 : +a.toFixed(3), b: +fin.toFixed(3), y: v.sub[i][2] || v.y || 455, anim: 'golpe' }, 810); }
  for (let i = 0; i < G.placas.length; i++) { const q = G.placas[i]; const h = q.tipo === 'escala' ? `<div class="es">${[1, 2, 3, 4, 5, 6].map(n => `<b class="${q.n.includes(n) ? 'on' : ''}" style="${q.n.includes(n) ? 'background:' + ['', '#ff3b30', '#ff6a2a', '#ffb02a', '#ffdd00', '#9be22d', '#2fd15a'][n] : ''}">${n}</b>`).join('')}</div>` : q.tipo === 'radio' ? `<div class="rd"><i>● ${q.a}</i><b>${q.b}</b></div>` : q.tipo === 'paso' ? `<div class="ps"><b>${q.a}</b><i>${q.b}</i></div>` : q.tipo === 'logo' ? '<div class="lg"><b>Born to</b><span>Rally</span></div>' : q.tipo === 'boton' ? `<div class="bt">${q.a}<em>»»»</em><u></u></div><br>${q.link ? `<div class="url"><svg viewBox="0 0 24 24" fill="none" stroke="#d9000d" stroke-width="2.6"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2c6 6 6 14 0 20M12 2c-6 6-6 14 0 20"/></svg>${q.link}</div><br>` : ''}<div class="sb"${q.link ? ' style="margin-top:34px"' : ''}><span>${q.b}</span></div>` : q.tipo === 'cifra' ? `<div class="k" style="font-size:330px;line-height:.9"><span class="w" style="color:#ffdd00">${q.a}</span> <span class="w" style="font-size:.62em">${q.b}</span></div>` : q.tipo === 'clase' ? `<div class="pl cl" style="--c:${q.color}"><b class="${/ff/.test(q.color.slice(1, 3)) ? 'o' : ''}">${q.a}</b><i>${q.b}</i></div>` : `<div class="pl"><b>${q.a}</b><i>${q.b}</i></div>`;
    await dib('p' + i, h, { a: q.en, b: +(q.en + q.dur).toFixed(3), y: q.y, anim: { escala: 'clase', paso: 'clase', radio: 'clase' }[q.tipo] || q.tipo || 'placa', corta: q.si === 'corta' }); }
  fs.writeFileSync(path.join(out, 'lista.json'), JSON.stringify(L)); await b.close(); console.log(L.length, 'textos');
})();
