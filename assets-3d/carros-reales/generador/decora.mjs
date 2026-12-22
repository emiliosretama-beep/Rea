// Dibuja patrocinadores FICTICIOS, números y placas sobre las hojas de librea.  node decora.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const ENT=process.env.ENT||'salida/', FU=process.env.FUENTES||'./node_modules/@fontsource/';
const F={Russo:'russo-one/files/russo-one-latin-400-normal',Racing:'racing-sans-one/files/racing-sans-one-latin-400-normal',Ops:'black-ops-one/files/black-ops-one-latin-400-normal',Kanit:'kanit/files/kanit-latin-900-italic',Bungee:'bungee/files/bungee-latin-400-normal',Orb:'orbitron/files/orbitron-latin-900-normal',Aud:'audiowide/files/audiowide-latin-400-normal'};
const css=Object.entries(F).map(([k,v])=>`@font-face{font-family:${k};src:url(data:font/woff2;base64,${readFileSync(FU+v+'.woff2').toString('base64')})}`).join('');
const AUTOS={
 hy:{n:'hyundai_i20n_rally1',e:654,lo:[-.94,-2.04],hi:[.94,2.17,1.40],o:{d:[39,39],i:[39,915],a:[39,1792],f:[2829,39],t:[2829,915]}},
 sk:{n:'skoda_fabia_rs_rally2',e:664,lo:[-.91,-2.05],hi:[.91,2.11,1.42],o:{d:[40,40],i:[40,957],a:[40,1874],f:[2845,40],t:[2845,957]}},
 p208:{n:'peugeot_208_rally4',e:691,lo:[-.85,-1.95],hi:[.85,2.08,1.44],o:{d:[41,41],i:[41,947],a:[41,1852],f:[2875,41],t:[2875,947]}}};
const pagina=`<style>${css}body{margin:0;background:transparent}svg{display:block}</style><svg id=s xmlns="http://www.w3.org/2000/svg"></svg>`;
function enPagina(){
 const NS='http://www.w3.org/2000/svg',s=document.getElementById('s');
 const tx=(t,x,y,z,f,c,ex='')=>`<text x="${x}" y="${y}" font-family="${f}" font-size="${z}" fill="${c}" ${ex}>${t}</text>`;
 // cada logo: (color principal, acento) -> svg libre; luego se ajusta a la caja
 window.LOGOS={
  relampo:(a,b)=>`<path d="M52 -88 L4 -26 L34 -26 L14 26 L78 -44 L44 -44 L66 -88Z" fill="${b}"/>`+tx('RELAMPO',84,0,92,'Racing',a)+`<path d="M92 14 H410 L402 24 H86Z" fill="${b}"/>`,
  nopalub:(a,b)=>`<path d="M46 -98 C64 -64 88 -42 88 -14 A42 42 0 0 1 4 -14 C4 -42 28 -64 46 -98Z" fill="${b}"/><g fill="${a}"><ellipse cx="46" cy="-12" rx="13" ry="22"/><ellipse cx="27" cy="-24" rx="8" ry="13" transform="rotate(-32 27 -24)"/><ellipse cx="66" cy="-26" rx="8" ry="13" transform="rotate(32 66 -26)"/></g>`+tx('NOPALUB',104,0,88,'Kanit',a)+tx('LUBRICANTES',108,27,24,'Russo',b,'letter-spacing="14"'),
  garrazo:(a,b)=>`<g fill="${b}"><path d="M0 24 L34 -84 L48 -84 L18 24Z"/><path d="M28 24 L62 -84 L76 -84 L46 24Z"/><path d="M56 24 L90 -84 L104 -84 L74 24Z"/></g>`+tx('GARRAZO',112,0,80,'Ops',a)+tx('LLANTAS',116,25,24,'Russo',b,'letter-spacing="26"'),
  turbotaco:(a,b)=>`<path d="M0 0 A56 56 0 0 1 112 0Z" fill="${b}"/><path d="M10 -36 q10 -26 24 -16 q8 -24 24 -12 q18 -10 24 10 q18 -4 20 18" fill="none" stroke="${a}" stroke-width="10" stroke-linecap="round"/><g fill="${a}"><path d="M56 -6 l-6 -26 a26 26 0 0 1 24 8Z"/><path d="M56 -6 l22 -10 a26 26 0 0 1 4 14Z"/><path d="M56 -6 l-24 -12 a26 26 0 0 0 -2 14Z"/></g>`+tx('TURBO',122,-38,46,'Bungee',a)+tx('TACO',122,4,50,'Bungee',b),
  frenazzo:(a,b)=>`<circle cx="44" cy="-32" r="36" fill="none" stroke="${a}" stroke-width="13"/><circle cx="44" cy="-32" r="9" fill="${a}"/><path d="M44 -84 A52 52 0 0 1 96 -32 L74 -32 A30 30 0 0 0 44 -62Z" fill="${b}"/>`+tx('FRENAZZO',108,0,78,'Aud',a),
  gravazul:(a,b)=>`<path d="M0 0 L40 -72 L58 -40 L70 -60 L104 0Z" fill="${b}"/><path d="M40 -72 L52 -50 L40 -40 L29 -52Z" fill="${a}"/>`+tx('GRAVAZUL',114,0,72,'Orb',a)+tx('SUSPENSIONES',117,25,22,'Russo',b,'letter-spacing="12"'),
  eragames:(a,b)=>tx('ERA',0,0,96,'Russo',b)+tx('GAMES',190,0,96,'Russo',a),
  num:(a,b,n)=>tx(n,0,0,100,'Kanit',a)
 };
 window.pon=(html,x,y,w,h,rot=0)=>{const g=document.createElementNS(NS,'g');g.innerHTML=html;s.append(g);const b=g.getBBox(),k=Math.min(w/b.width,h/b.height);g.setAttribute('transform',`translate(${x} ${y}) rotate(${rot}) scale(${k}) translate(${-b.x-b.width/2} ${-b.y-b.height/2})`);return g};
 window.crudo=h=>{const g=document.createElementNS(NS,'g');g.innerHTML=h;s.append(g)};
}
function diseno({k,A,fondo}){
 const s=document.getElementById('s');s.setAttribute('width',4096);s.setAttribute('height',3200);s.innerHTML='';crudo(`<image href="${fondo}" width="4096" height="3200"/>`);
 const e=A.e,D=(y,z)=>[A.o.d[0]+(y-A.lo[1])*e,A.o.d[1]+(A.hi[2]-z)*e],I=(y,z)=>[A.o.i[0]+(A.hi[1]-y)*e,A.o.i[1]+(A.hi[2]-z)*e];
 const lado=(h,y,z,w,al,rot=0)=>{pon(h,...D(y,z),w*e,al*e,-rot);pon(h,...I(y,z),w*e,al*e,rot)};
 const arriba=(h,y,x,w,al,rot)=>pon(h,A.o.a[0]+(y-A.lo[1])*e,A.o.a[1]+(x-A.lo[0])*e,w*e,al*e,rot);
 const frente=(h,x,z,w,al)=>pon(h,A.o.f[0]+(A.hi[0]-x)*e,A.o.f[1]+(A.hi[2]-z)*e,w*e,al*e), atras=(h,x,z,w,al)=>pon(h,A.o.t[0]+(x-A.lo[0])*e,A.o.t[1]+(A.hi[2]-z)*e,w*e,al*e);
 const poli=(pts,c)=>{for(const V of [D,I])crudo(`<polygon points="${pts.map(p=>V(...p).join()).join(' ')}" fill="${c}"/>`)};
 const L=LOGOS, placa=(n,y,z,w,al,banda)=>{for(const V of [D,I]){const [cx,cy]=V(y,z),W=w*e,H=al*e;crudo(`<rect x="${cx-W/2}" y="${cy-H/2}" width="${W}" height="${H}" rx="14" fill="#fff" stroke="#0b1530" stroke-width="6"/><rect x="${cx-W/2+3}" y="${cy-H/2+3}" width="${W-6}" height="${H*.22}" rx="11" fill="${banda}"/>`);pon(`<text font-family="Russo" font-size="40" fill="#fff">RALLY SIERRA ERA</text>`,cx,cy-H*.385,W*.86,H*.13);pon(L.num('#0b1530','',n),cx,cy+H*.02,W*.9,H*.98);pon(L.eragames('#0b1530','#f04e23'),cx,cy+H*.39,W*.6,H*.11);}};
 const W='#ffffff',N='#111827',O='#f04e23',Y='#ffd21f',M='#17204a';
 if(k=='hy'){
  placa('11',.33,.63,.50,.34,O); lado(L.relampo(W,Y),-.29,.63,.55,.15,0); lado(L.eragames(M,'#e8251f'),-.98,.925,.50,.066,3);
  lado(L.garrazo(W,Y),1.16,.752,.27,.05); lado(L.frenazzo(W,Y),-1.36,.745,.34,.055); lado(L.gravazul(W,'#a9bfe2'),-1.785,.62,.235,.09); lado(L.nopalub(W,'#7ed957'),-1.79,.50,.22,.09);
  arriba(L.relampo(M,'#e8251f'),1.42,0,.50,.22,-90); arriba(L.eragames(M,'#e8251f'),1.70,0,.44,.08,-90); arriba(L.num(W,'','11'),-.93,0,.70,.92,90); arriba(L.relampo(W,Y),.27,0,.72,.13,-90); arriba(L.turbotaco(W,Y),-.17,.38,.22,.16,90); arriba(L.garrazo(W,Y),-.17,-.38,.24,.16,90);
  atras(L.relampo(M,'#e8251f'),0,.735,.62,.085); atras(L.nopalub(W,'#7ed957'),-.36,.53,.30,.08); atras(L.garrazo(W,Y),.36,.53,.30,.08); atras(L.num(W,'','11'),0,.53,.3,.19);
  frente(L.frenazzo(W,Y),.735,.30,.20,.05); frente(L.gravazul(W,'#a9bfe2'),-.735,.30,.20,.05);
 }
 if(k=='sk'){
  poli([[-.05,.05],[.18,.05],[-.62,.90],[-.95,.90]],N); poli([[.22,.05],[.28,.05],[-.52,.90],[-.58,.90]],W); poli([[-.95,.90],[-.62,.90],[-.05,.05],[-1.0,.05]],N); poli([[.83,.05],[1.25,.05],[1.05,.40],[.83,.62]],N);
  placa('23',.46,.47,.52,.36,'#3f7d00'); lado(L.nopalub(W,'#a6d617'),-.53,.47,.50,.17); lado(L.turbotaco(W,Y),-.45,.26,.24,.10); lado(L.frenazzo(N,'#ffffff'),.50,.205,.40,.06);
  lado(L.garrazo(N,W),1.32,.755,.42,.062); lado(L.eragames(N,O),-1.42,.93,.46,.075);
  arriba(L.nopalub(N,W),1.52,0,.62,.24,-90); arriba(L.eragames(N,O),1.80,0,.50,.08,-90); arriba(L.num(W,'','23'),-.66,0,.75,.95,90); arriba(L.relampo('#a6d617',W),-1.14,0,.70,.11,90);
  atras(L.nopalub(N,W),0,.735,.62,.14); atras(L.garrazo(N,W),-.40,.55,.29,.065); atras(L.relampo(N,W),.40,.55,.29,.065); atras(L.num(N,'','23'),0,.545,.3,.18);
  frente(L.eragames(N,O),0,.365,.40,.036); frente(L.gravazul(N,W),0,.145,.42,.05);
 }
 if(k=='p208'){
  placa('44',.34,.55,.52,.37,O); lado(L.eragames(W,O),-.50,.58,.58,.13); lado(L.turbotaco(W,Y),-.62,.385,.26,.11); lado(L.frenazzo(N,O),.56,.30,.36,.05);
  lado(L.garrazo(N,O),1.27,.835,.40,.055); lado(L.relampo(W,Y),-1.32,.885,.42,.085);
  arriba(L.eragames(W,N),1.835,0,.52,.085,-90); arriba(L.relampo(N,O),1.36,0,.56,.17,-90); arriba(L.num(W,'','44'),-.58,0,.75,.95,90); arriba(L.gravazul(W,'#9fb7ff'),-1.05,0,.62,.14,90);
  atras(L.eragames(W,O),0,.765,.72,.10); atras(L.garrazo(W,O),-.52,.585,.34,.065); atras(L.nopalub(W,'#7ed957'),.52,.585,.34,.065); atras(L.num(W,'','44'),0,.592,.3,.15);
  frente(L.garrazo(N,O),0,.232,.42,.042);
 }
}
const b=await chromium.launch(),p=await b.newPage({viewport:{width:4096,height:3200}}); p.on('pageerror',x=>console.log(String(x)));
await p.setContent(pagina); await p.evaluate(enPagina); await p.evaluate(async()=>{await Promise.all(['Russo','Racing','Ops','Kanit','Bungee','Orb','Aud'].map(f=>document.fonts.load('40px '+f)))});
for(const [k,A] of Object.entries(AUTOS)){ await p.evaluate(diseno,{k,A,fondo:'data:image/png;base64,'+readFileSync(ENT+A.n+'_lisa_4096.png').toString('base64')}); await p.evaluate(()=>document.querySelector('image').decode?.()); await p.waitForTimeout(150); await p.screenshot({path:ENT+A.n+'_librea_4096.png'}); }
// logos sueltos, fondo transparente
mkdirSync(ENT+'logos',{recursive:true});
const C={relampo:['#17204a','#f5b800'],nopalub:['#14401c','#5bb531'],garrazo:['#111827','#f04e23'],turbotaco:['#7a1f0e','#f5a300'],frenazzo:['#111827','#e8251f'],gravazul:['#0f2f6b','#2b7de9'],eragames:['#0b1530','#f04e23']};
for(const [n,c] of Object.entries(C)) for(const [suf,cc] of [['',c],['_blanco',['#ffffff',c[1]]]]){ await p.evaluate(([n,cc])=>{const s=document.getElementById('s');s.innerHTML='';s.setAttribute('width',2000);s.setAttribute('height',600);pon(LOGOS[n](...cc),1000,300,1900,520)},[n,cc]); await p.screenshot({path:`${ENT}logos/${n}${suf}.png`,omitBackground:true,clip:{x:0,y:0,width:2000,height:600}}); }
await b.close();
