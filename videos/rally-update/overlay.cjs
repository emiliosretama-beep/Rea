// Dibuja los rótulos como PNG transparentes.  node overlay.cjs <overlays.json> <carpeta_salida> <ruta_fuente> [1920x1080|1080x1920]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [, , jf, out, font, size = '1920x1080'] = process.argv; const [W, H] = size.split('x').map(Number), V = H > W; const items = JSON.parse(fs.readFileSync(jf, 'utf8')); fs.mkdirSync(out, { recursive: true });
const ACC = '#f04e23', NAVY = '#0b1c2d';
const css = `@font-face{font-family:P;font-weight:700;src:url('file://${path.resolve(font)}')}
*{box-sizing:border-box;margin:0}body{width:${W}px;height:${H}px;background:transparent;font-family:P,sans-serif;font-weight:700;color:#fff;position:relative;overflow:hidden}
.sh{text-shadow:0 4px 18px rgba(0,0,0,.65),0 0 3px rgba(0,0,0,.8)}
.title{position:absolute;left:0;right:0;top:360px;text-align:center}.title h1{font-size:150px;letter-spacing:4px;line-height:1}.title h1 b{color:${ACC}}.title p{font-size:54px;margin-top:26px;letter-spacing:2px}
.band{position:absolute;left:0;right:0;top:300px;height:380px;background:linear-gradient(90deg,rgba(11,28,45,0),rgba(11,28,45,.62) 25%,rgba(11,28,45,.62) 75%,rgba(11,28,45,0))}
.lower{position:absolute;left:90px;bottom:230px;display:flex;align-items:stretch}.lower i{width:14px;background:${ACC};border-radius:7px;margin-right:22px}
.lower div{background:rgba(11,28,45,.78);padding:18px 34px 20px;border-radius:0 16px 16px 0}.lower small{display:block;font-size:30px;color:${ACC};letter-spacing:3px}.lower span{font-size:64px;line-height:1.1}
.badge{position:absolute;left:70px;top:60px;background:${ACC};padding:14px 36px;border-radius:44px;font-size:40px;letter-spacing:3px;box-shadow:0 8px 24px rgba(0,0,0,.4)}
.badge.r{left:auto;right:70px}
.stat{position:absolute;right:110px;top:260px;text-align:right;background:rgba(11,28,45,.7);padding:30px 56px;border-radius:26px;border-left:14px solid ${ACC}}.stat em{display:block;font-style:normal;font-size:210px;line-height:1;color:${ACC}}.stat span{font-size:56px}
.list{position:absolute;left:100px;top:250px;background:rgba(11,28,45,.78);padding:38px 56px;border-radius:26px;border-left:14px solid ${ACC}}.list h3{font-size:44px;color:${ACC};letter-spacing:3px;margin-bottom:18px}.list li{list-style:none;font-size:56px;line-height:1.35}.list li:before{content:'';display:inline-block;width:20px;height:20px;background:${ACC};border-radius:50%;margin-right:22px}
.end{position:absolute;left:0;right:0;top:340px;text-align:center}.end h1{font-size:120px}.end p{font-size:56px;margin-top:20px;color:${ACC}}
.word{position:absolute;left:40px;right:40px;top:400px;text-align:center;font-size:170px;line-height:1.02;letter-spacing:2px;text-shadow:0 6px 0 rgba(11,28,45,.85),0 0 28px rgba(0,0,0,.75)}.word b{color:${ACC};display:block}
/* vertical: todo dentro de la zona que los botones de TikTok/Reels/Shorts no tapan (x 60-940, y 220-1440) */
.v .title{top:520px}.v .title h1{font-size:170px}.v .band{top:470px;height:560px}
.v .lower{left:60px;bottom:720px;right:150px}
.v .badge{left:60px;top:230px}.v .badge.r{left:auto;right:150px}
.v .stat{left:60px;right:150px;top:420px;text-align:center}
.v .list{left:60px;right:150px;top:420px}
.v .end{left:60px;right:60px;top:640px}.v .end h1{font-size:128px;line-height:1.1}
.v .word{top:680px;left:60px;right:140px}`;
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const html = o => {
  if (o.type === 'title') return `<div class="band"></div><div class="title sh"><h1>${esc(o.text).replace(/\s*(RALLY)/, V ? '<br><b>$1</b>' : ' <b>$1</b>')}</h1>${o.sub ? `<p>${esc(o.sub)}</p>` : ''}</div>`;
  if (o.type === 'lower') return `<div class="lower sh"><i></i><div><small>${esc(o.kicker || 'NEW')}</small><span>${esc(o.text)}</span></div></div>`;
  if (o.type === 'badge') return `<div class="badge ${o.right ? 'r' : ''}">${esc(o.text)}</div>`;
  if (o.type === 'stat') return `<div class="stat sh"><em>${esc(o.big)}</em><span>${esc(o.text)}</span></div>`;
  if (o.type === 'list') return `<div class="list sh"><h3>${esc(o.head || 'WHAT\'S NEW')}</h3><ul>${o.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`;
  if (o.type === 'end') return `<div class="band" style="top:${V ? 560 : 280}px"></div><div class="end sh"><h1>${esc(o.text)}</h1>${o.sub ? `<p>${esc(o.sub)}</p>` : ''}</div>`;
  if (o.type === 'word') { const [a, ...r] = String(o.text).split(' '); return r.length ? `<div class="word"><b>${esc(a)}</b>${esc(r.join(' '))}</div>` : `<div class="word">${esc(a)}</div>`; }
  return '';
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  for (const o of items) { await p.setContent(`<style>${css}</style><body class="${V ? 'v' : ''}">${html(o)}</body>`); await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => { const e = document.querySelector('.word'); if (!e) return; let s = parseFloat(getComputedStyle(e).fontSize); while (e.scrollWidth > e.clientWidth && s > 60) e.style.fontSize = (s -= 4) + 'px'; }); await p.screenshot({ path: path.join(out, o.file), omitBackground: true }); }
  await b.close();
})();
