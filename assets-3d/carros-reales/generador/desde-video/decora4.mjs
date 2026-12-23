// Dibuja patrocinadores FICTICIOS, números y placas sobre las hojas de librea.  node decora.mjs
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright'); import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const ENT=process.env.ENT||'./', FU=process.env.FUENTES||'../../fuentes/node_modules/@fontsource/';
const F={Russo:'russo-one/files/russo-one-latin-400-normal',Racing:'racing-sans-one/files/racing-sans-one-latin-400-normal',Ops:'black-ops-one/files/black-ops-one-latin-400-normal',Kanit:'kanit/files/kanit-latin-900-italic',Bungee:'bungee/files/bungee-latin-400-normal',Orb:'orbitron/files/orbitron-latin-900-normal',Aud:'audiowide/files/audiowide-latin-400-normal'};
const css=Object.entries(F).map(([k,v])=>`@font-face{font-family:${k};src:url(data:font/woff2;base64,${readFileSync(FU+v+'.woff2').toString('base64')})}`).join('');
const AUTOS=JSON.parse(readFileSync('hojas.json'));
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
function diseno({k,A}){
 const s=document.getElementById('s');s.setAttribute('width',4096);s.setAttribute('height',3200);s.innerHTML='';crudo(`<rect width="4096" height="3200" fill="${A.base}"/>`);
 const e=A.e,D=(y,z)=>[A.o.d[0]+(y-A.lo[1])*e,A.o.d[1]+(A.hi[2]-z)*e],I=(y,z)=>[A.o.i[0]+(A.hi[1]-y)*e,A.o.i[1]+(A.hi[2]-z)*e];
 const lado=(h,y,z,w,al,rot=0)=>{pon(h,...D(y,z),w*e,al*e,-rot);pon(h,...I(y,z),w*e,al*e,rot)};
 const arriba=(h,y,x,w,al,rot)=>pon(h,A.o.a[0]+(y-A.lo[1])*e,A.o.a[1]+(x-A.lo[0])*e,w*e,al*e,rot);
 const frente=(h,x,z,w,al)=>pon(h,A.o.f[0]+(A.hi[0]-x)*e,A.o.f[1]+(A.hi[2]-z)*e,w*e,al*e), atras=(h,x,z,w,al)=>pon(h,A.o.t[0]+(x-A.lo[0])*e,A.o.t[1]+(A.hi[2]-z)*e,w*e,al*e);
 const poli=(pts,c)=>{for(const V of [D,I])crudo(`<polygon points="${pts.map(p=>V(...p).join()).join(' ')}" fill="${c}"/>`)};
 const L=LOGOS, placa=(n,y,z,w,al,banda)=>{for(const V of [D,I]){const [cx,cy]=V(y,z),W=w*e,H=al*e;crudo(`<rect x="${cx-W/2}" y="${cy-H/2}" width="${W}" height="${H}" rx="14" fill="#fff" stroke="#0b1530" stroke-width="6"/><rect x="${cx-W/2+3}" y="${cy-H/2+3}" width="${W-6}" height="${H*.22}" rx="11" fill="${banda}"/>`);pon(`<text font-family="Russo" font-size="40" fill="#fff">RALLY SIERRA ERA</text>`,cx,cy-H*.385,W*.86,H*.13);pon(L.num('#0b1530','',n),cx,cy+H*.02,W*.9,H*.98);pon(L.eragames('#0b1530','#f04e23'),cx,cy+H*.39,W*.6,H*.11);}};
 const W='#ffffff',N='#111827',O='#f04e23',Y='#ffd21f',M='#17204a';
 const forma=(o,u,v,pts,c)=>crudo(`<polygon points="${pts.map(p=>[o[0]+u(p)*e,o[1]+v(p)*e].join()).join(' ')}" fill="${c}"/>`), techo=(pts,c)=>{for(const g of [1,-1])forma(A.o.a,p=>p[0]-A.lo[1],p=>p[1]*g-A.lo[0],pts,c)}, cara=(pts,c)=>{for(const g of [1,-1])forma(A.o.f,p=>A.hi[0]-p[0]*g,p=>A.hi[2]-p[1],pts,c)}, cola=(pts,c)=>{for(const g of [1,-1])forma(A.o.t,p=>p[0]*g-A.lo[0],p=>A.hi[2]-p[1],pts,c)};
 if(k=='puma'){ const T='#16c2b0',R='#ff3f7d',B='#10142e';
  poli([[2.3,.05],[2.3,.62],[1.55,.80],[.95,.90],[.55,.05]],T); poli([[.55,.05],[.95,.90],[.80,.92],[.36,.05]],R); poli([[-2.2,.05],[-2.2,.62],[-1.45,.62],[-.95,.05]],T); poli([[-.95,.05],[-1.45,.62],[-1.62,.62],[-1.12,.05]],R); poli([[-2.2,.98],[-2.2,1.6],[-.9,1.6],[-1.35,.98]],T);
  techo([[1.05,0],[1.05,1],[2.3,1],[2.3,0]],T); techo([[1.05,0],[1.05,.40],[1.62,.22],[2.3,.10],[2.3,0]],B); techo([[1.05,.40],[1.05,.47],[1.66,.28],[2.3,.16],[2.3,.10],[1.62,.22]],R); techo([[-.55,0],[-.55,1],[-.72,1],[-.72,0]],R); techo([[-.72,0],[-.72,1],[-2.3,1],[-2.3,0]],T);
  cara([[0,.05],[1,.05],[1,.95],[0,.95]],T); cara([[0,.60],[.16,.62],[.10,.95],[0,.95]],B); cola([[0,.05],[1,.05],[1,.62],[0,.62]],T); cola([[0,.62],[1,.62],[1,.655],[0,.655]],R);
  placa('7',.28,.62,.48,.34,R); lado(L.garrazo(W,R),-.53,.60,.60,.17); lado(L.eragames(W,R),-.35,.885,.44,.055); lado(L.relampo(B,W),1.27,.785,.30,.055); lado(L.nopalub(B,W),-1.80,.42,.22,.10);
  arriba(L.garrazo(W,R),1.50,0,.40,.13,-90); arriba(L.num(W,'','7'),-.30,0,.55,.42,90); arriba(L.eragames(B,W),-1.02,0,.80,.12,90); atras(L.garrazo(W,R),0,.75,.72,.13); atras(L.relampo(B,W),-.47,.52,.36,.09); atras(L.turbotaco(B,W),.47,.52,.30,.10); atras(L.num(W,'','7'),0,.525,.2,.13); frente(L.frenazzo(B,R),0,.31,.42,.05); }
 if(k=='lancia'){ const G='#0e5a3e',R='#e8502a',C='#f5efe0';
  poli([[2.2,.05],[2.2,.44],[1.2,.40],[.2,.36],[-.6,.42],[-1.2,.62],[-2.1,.84],[-2.1,.05]],G); poli([[2.2,.44],[2.2,.50],[1.2,.455],[.2,.415],[-.62,.475],[-1.2,.68],[-2.1,.90],[-2.1,.84],[-1.2,.62],[-.6,.42],[.2,.36],[1.2,.40]],R); poli([[-.55,.96],[-.95,1.6],[-2.1,1.6],[-2.1,.96]],G);
  techo([[-.35,0],[-.35,1],[-2.2,1],[-2.2,0]],G); techo([[-.27,0],[-.27,1],[-.35,1],[-.35,0]],R); techo([[.95,.26],[.95,.40],[2.2,.24],[2.2,.10]],G); techo([[.95,.42],[.95,.46],[2.2,.30],[2.2,.26]],R);
  cara([[0,.05],[1,.05],[1,.44],[0,.40]],G); cara([[0,.40],[1,.44],[1,.50],[0,.46]],R); cola([[0,.05],[1,.05],[1,.60],[0,.60]],G); cola([[0,.60],[1,.60],[1,.635],[0,.635]],R);
  placa('31',.42,.62,.46,.33,G); lado(L.turbotaco('#7a1f0e','#f5a300'),-.30,.66,.44,.20); lado(L.eragames(G,R),-1.27,.885,.42,.055,-3); lado(L.garrazo(G,R),1.24,.80,.34,.055); lado(L.nopalub(W,'#8fdc5a'),-.10,.28,.40,.09); lado(L.frenazzo(W,R),1.79,.33,.20,.05);
  arriba(L.turbotaco('#7a1f0e','#f5a300'),1.36,0,.42,.20,-90); arriba(L.num(W,'','31'),-.88,0,.62,.62,90); arriba(L.eragames(G,R),-.10,0,.70,.10,90); atras(L.turbotaco('#7a1f0e','#f5a300'),0,.695,.40,.10); atras(L.gravazul(W,'#8fdc5a'),-.42,.49,.40,.08); atras(L.relampo(W,'#f5a300'),.42,.49,.36,.08); }
 if(k=='fiesta'){ const K='#17181c',R='#e8251f';
  poli([[-.02,.05],[-.62,.96],[-.62,1.6],[-2.1,1.6],[-2.1,.05]],K); poli([[.06,.05],[-.54,.96],[-.62,.96],[-.02,.05]],R); poli([[.14,.05],[-.46,.96],[-.50,.96],[.10,.05]],K); poli([[2.1,.05],[2.1,.30],[.10,.30],[.10,.05]],K);
  techo([[-.62,0],[-.62,1],[-2.1,1],[-2.1,0]],K); techo([[-.54,0],[-.54,1],[-.62,1],[-.62,0]],R); techo([[.95,.0],[.95,.17],[2.1,.10],[2.1,0]],K); techo([[.95,.21],[.95,.25],[2.1,.17],[2.1,.13]],K);
  cara([[0,.05],[1,.05],[1,.30],[0,.30]],K); cola([[0,.05],[1,.05],[1,1.5],[0,1.5]],K); cola([[0,.60],[1,.60],[1,.635],[0,.635]],R);
  placa('52',.52,.62,.48,.34,R); lado(L.frenazzo(W,R),-.74,.66,.48,.10); lado(L.eragames(W,O),-1.02,.80,.46,.06); lado(L.garrazo(K,R),1.23,.745,.32,.055); lado(L.relampo(W,'#ffc914'),-.62,.40,.36,.09); lado(L.turbotaco(W,'#ffc914'),-1.76,.55,.18,.10);
  arriba(L.frenazzo(K,R),1.42,.34,.30,.05,-90); arriba(L.frenazzo(K,R),1.42,-.34,.30,.05,-90); arriba(L.num(W,'','52'),-.98,0,.66,.60,90); arriba(L.eragames(K,R),-.40,0,.80,.12,90); atras(L.frenazzo(W,R),0,.80,.72,.10); atras(L.nopalub(W,'#8fdc5a'),-.46,.51,.36,.09); atras(L.garrazo(W,'#ffc914'),.46,.51,.36,.09); }
 if(k=='clio'){ const B='#1f6fe5',M='#0d2150',R='#f07d1a';
  poli([[.05,.05],[-.50,.98],[-.50,1.6],[-2.1,1.6],[-2.1,.05]],B); poli([[-.75,.05],[-1.30,.98],[-1.30,1.6],[-2.1,1.6],[-2.1,.05]],M); poli([[.05,.05],[-.50,.98],[-.40,.98],[.15,.05]],R); poli([[2.3,.05],[2.3,.52],[1.70,.36],[1.0,.26],[1.0,.05]],B); poli([[2.3,.52],[2.3,.58],[1.70,.42],[1.0,.30],[1.0,.26],[1.70,.36]],R);
  techo([[-.50,0],[-.50,1],[-2.2,1],[-2.2,0]],B); techo([[-1.30,0],[-1.30,1],[-2.2,1],[-2.2,0]],M); techo([[-.40,0],[-.40,1],[-.50,1],[-.50,0]],R); techo([[.95,.34],[.95,.62],[1.55,.62],[2.2,.40],[2.2,.24]],B); techo([[.95,.29],[.95,.34],[2.2,.24],[2.2,.20]],R);
  cara([[0,.05],[1,.05],[1,.52],[.5,.44],[0,.44]],B); cola([[0,.05],[1,.05],[1,1.5],[0,1.5]],M);
  placa('68',.42,.60,.48,.34,B); lado(L.gravazul(W,'#8fc1ff'),-.72,.66,.50,.12); lado(L.eragames(W,R),-1.52,.77,.34,.05); lado(L.nopalub(M,'#5bb531'),1.23,.76,.32,.06); lado(L.garrazo(W,R),-.42,.38,.34,.08); lado(L.frenazzo(W,R),-1.82,.55,.16,.05);
  arriba(L.gravazul(M,B),1.42,0,.50,.12,-90); arriba(L.num(W,'','68'),-.85,0,.62,.60,90); arriba(L.eragames(M,R),-.12,0,.80,.12,90); atras(L.gravazul(W,'#8fc1ff'),0,.80,.62,.10); atras(L.eragames(W,R),0,.665,.40,.05); }
}
const b=await chromium.launch(),p=await b.newPage({viewport:{width:4096,height:3200}}); p.on('pageerror',x=>console.log(String(x)));
await p.setContent(pagina); await p.evaluate(enPagina); await p.evaluate(async()=>{await Promise.all(['Russo','Racing','Ops','Kanit','Bungee','Orb','Aud'].map(f=>document.fonts.load('40px '+f)))});
for(const [k,A] of Object.entries(AUTOS)){ await p.evaluate(diseno,{k,A}); await p.waitForTimeout(100); await p.screenshot({path:k+'_librea_4096.png'}); }
await b.close();
