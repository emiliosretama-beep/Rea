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
 const ac=(v,a,b)=>Math.min(Math.max(v,a),b),poli=(pts,c)=>{for(const V of [D,I])crudo(`<polygon points="${pts.map(p=>V(ac(p[0],A.lo[1]-.02,A.hi[1]+.02),ac(p[1],A.lo[2]-.02,A.hi[2]+.02)).join()).join(' ')}" fill="${c}"/>`)};
 const L=LOGOS, placa=(n,y,z,w,al,banda)=>{for(const V of [D,I]){const [cx,cy]=V(y,z),W=w*e,H=al*e;crudo(`<rect x="${cx-W/2}" y="${cy-H/2}" width="${W}" height="${H}" rx="14" fill="#fff" stroke="#0b1530" stroke-width="6"/><rect x="${cx-W/2+3}" y="${cy-H/2+3}" width="${W-6}" height="${H*.22}" rx="11" fill="${banda}"/>`);pon(`<text font-family="Russo" font-size="40" fill="#fff">RALLY SIERRA ERA</text>`,cx,cy-H*.385,W*.86,H*.13);pon(L.num('#0b1530','',n),cx,cy+H*.02,W*.9,H*.98);pon(L.eragames('#0b1530','#f04e23'),cx,cy+H*.39,W*.6,H*.11);}};
 const W='#ffffff',N='#111827',O='#f04e23',Y='#ffd21f',M='#17204a';
 const forma=(o,u,v,pts,c)=>crudo(`<polygon points="${pts.map(p=>[o[0]+u(p)*e,o[1]+v(p)*e].join()).join(' ')}" fill="${c}"/>`), techo=(pts,c)=>{for(const g of [1,-1])forma(A.o.a,p=>p[0]-A.lo[1],p=>p[1]*g-A.lo[0],pts,c)}, cara=(pts,c)=>{for(const g of [1,-1])forma(A.o.f,p=>A.hi[0]-p[0]*g,p=>A.hi[2]-p[1],pts,c)}, cola=(pts,c)=>{for(const g of [1,-1])forma(A.o.t,p=>p[0]*g-A.lo[0],p=>A.hi[2]-p[1],pts,c)};
 const ip=(C,y)=>{const c=[...C].sort((a,b)=>a[0]-b[0]);if(y<=c[0][0])return c[0][1];for(let i=1;i<c.length;i++)if(y<=c[i][0]){const t=(y-c[i-1][0])/(c[i][0]-c[i-1][0]);return c[i-1][1]+t*(c[i][1]-c[i-1][1])}return c.at(-1)[1]};
 // curva suave por los puntos (Catmull-Rom) y banda entre dos curvas
 const sv=(P,n=8)=>{const o=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(i-1,0)],b=P[i],c=P[i+1],d=P[Math.min(i+2,P.length-1)];for(let j=0;j<n;j++){const t=j/n,q=k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t*t*t);o.push([q(0),q(1)])}}o.push(P.at(-1));return o};
 const banda=(S,B,c,en=poli)=>en([...sv(S),...sv(B).reverse()],c);
 // rayado: n líneas entre dos curvas, de y0 a y1, con grosor que cambia de g0 a g1 (fracción del paso) e inclinación k
 const raya=(S,B,y0,y1,n,g0,g1,inc,c,en=poli)=>{const s=sv(S),b=sv(B),d=(y1-y0)/n;for(let i=0;i<n;i++){const y=y0+d*i,g=d*(g0+(g1-g0)*i/(n-1));en([[y,ip(s,y)],[y+g,ip(s,y+g)],[y+g+inc,ip(b,y+g+inc)],[y+inc,ip(b,y+inc)]],c)}};
 const linea=(P,g,c,en=poli)=>{const s=sv(P),u=[],v=[];s.forEach((p,i)=>{const a=s[Math.max(i-1,0)],b=s[Math.min(i+1,s.length-1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/l*g/2,ny=(b[0]-a[0])/l*g/2;u.push([p[0]+nx,p[1]+ny]);v.push([p[0]-nx,p[1]-ny])});en([...u,...v.reverse()],c)};
 const borde=(P,g,c)=>{for(const V of [D,I])crudo(`<polygon points="${P.map(p=>V(...p).join()).join(' ')}" fill="${c}" stroke="${c}" stroke-width="${g*e}" stroke-linejoin="miter" stroke-miterlimit="3"/>`)};
 const z0=A.lo[2],z1=A.hi[2],yt=A.lo[1],yd=A.hi[1];
 const chapa=(n,y,z,w,al,ac)=>{for(const V of [D,I]){const [cx,cy]=V(y,z),W=w*e,H=al*e;crudo(`<rect x="${cx-W/2}" y="${cy-H/2}" width="${W}" height="${H}" fill="#101114" stroke="#fff" stroke-width="5"/><rect x="${cx+W*.16}" y="${cy-H/2+3}" width="${W*.34-3}" height="${H*.74}" fill="${ac}"/><rect x="${cx-W/2+3}" y="${cy+H*.26}" width="${W-6}" height="${H*.24-3}" fill="#f4f5f6"/>`);pon(`<text font-family="Russo" font-size="40" fill="#fff">SIERRA</text>`,cx-W*.17,cy-H*.12,W*.56,H*.42);pon(L.num('#fff','',n),cx+W*.33,cy-H*.12,W*.28,H*.56);pon(L.eragames('#101114','#f04e23'),cx,cy+H*.38,W*.5,H*.14)}};
 if(k=='puma'){ const V='#3d3a9e',V2='#2c2a78',N='#11142c',AM='#ffc800',R='#e3202b',OR='#f0532d';
  crudo(`<rect width="4096" height="3200" fill="${V}"/>`);
  // camuflaje diagonal oscuro
  for(const [y,w,za,zb] of [[-1.62,.10,.70,1.32],[-1.36,.07,.80,1.32],[-1.02,.12,.74,.95],[-.80,.05,.76,.95],[-.40,.10,.74,.93],[1.38,.07,.45,.85],[1.62,.09,.30,.75],[1.86,.05,.2,.66]]) poli([[y,za],[y+w,za],[y+w+(zb-za)*.62,zb],[y+(zb-za)*.62,zb]],V2);
  // azul noche de puertas y parte baja
  poli([[-1.95,.12],[-1.95,.62],...sv([[-1.75,.70],[-1.40,.745],[-1.10,.72],[-.90,.62],[-.72,.50]]),...sv([[-.95,.80],[-.55,.83],[-.10,.90],[.45,.93]]),[1.0,.93],[1.0,.12]],N);
  banda([[-1.15,.66],[-.95,.56],[-.70,.42],[-.35,.33],[-.05,.30]],[[-1.0,.40],[-.80,.33],[-.50,.25],[-.20,.23],[-.05,.23]],V2); linea([[-1.02,.60],[-.85,.46],[-.55,.36],[-.20,.31]],.018,V);
  poli([[1.62,.12],[1.70,.34],[1.95,.46],[2.17,.40],[2.17,.12]],N);
  // naranja
  poli([[-.71,.785],[-.63,.785],[-.52,.92],[-.60,.92]],OR); poli([[-.99,.54],[-.90,.47],[-.92,.40],[-.99,.42]],OR); poli([[1.38,.70],[1.45,.68],[1.42,.74],[1.36,.76]],OR);
  // cuña amarilla de la salpicadera y la puerta
  poli([...sv([[.36,.94],[.50,.86],[.62,.72],[.66,.55],[.58,.36],[.40,.20],[.34,.10]]),[1.02,.10],[1.02,.60],[1.33,.72],...sv([[1.30,.74],[1.20,.83],[1.10,.95]])],AM);
  // rayo rojo con filo blanco, donde el equipo lleva su dibujo grande
  const Z=[[-.44,.80],[.10,.62],[-.04,.555],[.40,.585],[.30,.50],[.80,.27],[.24,.37],[.33,.435],[-.12,.36],[.0,.455],[-.30,.49],[-.18,.60]]; borde(Z,.055,'#fff'); poli(Z,R);
  // estribo
  poli([[-.90,.10],[-.90,.20],[.84,.20],[.84,.10]],N); for(const y of [-.42,-.30,-.18,.62,.74]) poli([[y,.10],[y+.07,.10],[y+.13,.215],[y+.06,.215]],OR);
  chapa('7',.56,.715,.50,.20,OR);
  for(const Q of [D,I]){const [x,y]=Q(-.80,.70);crudo(`<rect x="${x-.27*e}" y="${y-.062*e}" width="${.54*e}" height="${.124*e}" rx="${.05*e}" fill="#fff"/>`)} lado(L.nopalub('#0f3d24','#2f9e44'),-.80,.70,.48,.098);
  lado(L.eragames(W,OR),-.05,.865,.46,.05); lado(L.frenazzo(W,OR),-1.36,.80,.38,.045); lado(L.garrazo(W,OR),1.62,.62,.17,.05,-32); lado(L.gravazul(W,OR),1.86,.52,.18,.05);
  // cofre
  techo([[1.0,0],[1.0,.62],[1.55,.62],[1.90,.50],[1.90,0]],N); techo([[1.0,.70],[1.0,1],[1.22,1],[1.12,.70]],AM); techo([[1.90,0],[1.90,.52],[1.96,.52],[1.96,0]],V2);
  techo([[1.30,.40],[1.36,.40],[1.62,.62],[1.54,.62]],OR);
  // techo
  techo([[.50,0],[.50,.30],[-.10,.30],[-.90,.62],[-1.6,.62],[-1.6,0]],N); for(const [y,x] of [[.18,.30],[-.35,.32],[-.95,.30],[-1.25,.18]]) techo([[y,x],[y+.07,x],[y-.17,x+.30],[y-.24,x+.30]],y<-.5||y>.1?OR:V2);
  crudo(`<rect x="${A.o.a[0]+(-.62-yt)*e}" y="${A.o.a[1]+(-.24-A.lo[0])*e}" width="${.46*e}" height="${.48*e}" fill="#fff"/>`); arriba(L.num(N,'','7'),-.39,0,.34,.36,90); arriba(L.relampo(W,R),-1.12,0,.74,.16,90);
  arriba(L.relampo(W,R),1.80,0,.90,.17,-90); arriba(L.garrazo(W,OR),1.975,0,.62,.10,-90);
  // frente y cola
  cara([[0,.10],[1,.10],[1,.40],[.62,.42],[.45,.60],[0,.60]],N); linea([[.0,.655],[.40,.64],[.56,.60]],.012,'#c9a7ff',cara); frente(L.garrazo(W,OR),.585,.53,.15,.05); frente(L.garrazo(W,OR),-.585,.53,.15,.05); frente(L.frenazzo(W,OR),0,.225,.5,.05);
  cola([[0,.10],[1,.10],[1,.80],[0,.80]],N); cola([[.40,.70],[1,.80],[1,.84],[.40,.84]],V); cola([[.40,.60],[.70,.60],[.66,.44],[.50,.44]],AM); 
  const zz=[[-.13,.04],[.02,.012],[-.012,-.008],[.13,-.045],[-.02,-.012],[.02,.006]]; for(const g of [1,-1]) forma(A.o.t,p=>p[0]+g*.59-A.lo[0],p=>z1-(p[1]+.525),zz.map(p=>[p[0]*.95,p[1]*1.5]),R);
  atras(L.eragames(W,OR),0,.70,.92,.11); atras(L.garrazo(W,OR),.76,.70,.20,.055); atras(L.garrazo(W,OR),-.76,.70,.20,.055); atras(L.num(W,'','7'),0,.515,.2,.12); }
 if(k=='lancia'){ const K='#15161b',R='#d8142c',H='#f5f4ef';
  crudo(`<rect width="4096" height="3200" fill="${H}"/>`);
  // cintura para arriba, estribo y defensas negros
  poli([[-1.95,1.03],[-1.95,z1],[1.2,z1],[1.2,.90],[.90,.885],[.30,.945],[-.60,.985],[-1.30,1.02]],K); poli([[-.92,z0],[-.92,.215],[.86,.215],[.86,z0]],K);
  poli([[-1.60,z0],[-1.60,.62],[-1.56,.79],[-1.70,.80],[-1.95,.80],[-1.95,z0]],K); poli([[.80,.80],[1.0,.765],[.93,.66],[.87,.46],[.86,z0],[.74,z0]],K); 
  // franja roja alta
  banda([[.81,.79],[.47,.855],[.06,.89],[-.38,.915],[-.83,.92],[-1.12,.915],[-1.72,.90]],[[.81,.75],[.47,.822],[.06,.862],[-.38,.887],[-.83,.884],[-1.12,.857],[-1.41,.83],[-1.72,.765]],R);
  // banda central: rayado -> negro -> rayado rojo -> rojo
  const S=[[.80,.63],[.62,.70],[.40,.742],[.16,.785],[-.24,.845],[-.53,.862],[-.83,.85],[-1.06,.82],[-1.30,.81],[-1.62,.78]],B=[[.80,.405],[.62,.475],[.40,.55],[.16,.625],[-.24,.686],[-.53,.70],[-.83,.69],[-.94,.66],[-1.06,.60],[-1.62,.55]];
  const corta=(C,a,b)=>[[a,ip(sv(C),a)],...C.filter(p=>p[0]<Math.max(a,b)&&p[0]>Math.min(a,b)),[b,ip(sv(C),b)]];
  banda(corta(S,.17,-.92),corta(B,.17,-.92),K); raya(S,B,.18,.80,19,.72,.18,.0,K);
  poli([...sv(corta(S,-.90,-1.62)),[-1.62,.50],[-.86,.20],[-.86,.40],[-.94,.58],[-.98,.655],[-.90,.675]],R); raya(S,B,-.42,-.92,17,.12,.92,.0,R);
  // cuña roja baja
  poli([[-.80,.215],...sv([[-.94,.42],[-.80,.385],[-.50,.32],[-.24,.275],[.10,.255],[.40,.25],[.78,.25]]),[.78,.215]],K); poli([[-.94,.215],...sv([[-.94,.42],[-.80,.385],[-.50,.32],[-.30,.283]]),[-.30,.215]],R); raya([[-.30,.283],[.10,.255],[.62,.25]],[[-.30,.215],[.62,.215]],-.31,.62,30,.95,.15,.012,R);
  // letrero grande
  lado(L.turbotaco(K,R),.40,.45,.46,.21); lado(`<text font-family="Orb" font-size="60" letter-spacing="6" fill="${K}">SIERRA ERA</text>`,-.38,.425,.92,.13,3); lado(L.garrazo(K,R),1.27,.80,.28,.05,-6); lado(L.nopalub(W,R),-1.76,.48,.16,.06);
  // cofre negro con barrido rojo rayado
  techo([[.90,0],[.90,.80],[1.30,.76],[1.62,.70],[1.84,.52],[1.98,.20],[2.0,0]],K);
  const s1=[[0,1.50],[.30,1.44],[.55,1.32],[.80,1.10]],b1=[[0,1.30],[.30,1.25],[.55,1.13],[.80,.94]]; for(let i=0;i<34;i++){const x=.80*i/34,g=.80/34*(.72-.45*i/33);techo([[ip(s1,x),x],[ip(s1,x+g),x+g],[ip(b1,x+g),x+g],[ip(b1,x),x]],R)}
  arriba(L.turbotaco(W,R),1.66,0,.80,.27,-90);
  // techo: rojo adelante que se deshace en rayas hacia negro
  techo([[.42,0],[.42,1],[-1.75,1],[-1.75,0]],K); techo([[.42,0],[.42,.62],[.30,.62],[.26,0]],'#b3122a'); for(let i=0;i<26;i++){const y=.27-i*.040,g=.026*(1-i/27);techo([[y,0],[y,.60],[y-g,.60],[y-g,0]],'#b3122a')}
  arriba(L.num(W,'','31'),-.55,0,.62,.52,90); arriba(L.eragames(W,R),-1.28,0,.80,.11,90);
  // frente blanco, cofre negro y rayado en las esquinas
  cara([[0,.76],[.62,.765],[.62,.735],[.30,.70],[0,.68]],K); cara([[0,z0],[1,z0],[1,.19],[0,.19]],K); for(let i=0;i<8;i++) cara([[.80-i*.034,.36],[.782-i*.034,.36],[.765-i*.034,.23],[.783-i*.034,.23]],K); frente(L.garrazo(K,R),.655,.43,.17,.05); frente(L.garrazo(K,R),-.655,.43,.17,.05);
  // cola: franja blanca y defensa negra
  cola([[0,z0],[1,z0],[1,z1],[0,z1]],K); cola([[0,.715],[.52,.715],[.66,.74],[.66,.835],[0,.835]],H); atras(L.turbotaco(K,R),0,.772,.36,.10); atras(L.eragames(W,R),0,.65,.52,.06); atras(L.gravazul(W,R),-.42,.45,.36,.07); atras(L.num(W,'','31'),0,.46,.24,.13); atras(L.relampo(W,R),.42,.45,.36,.07); }
 if(k=='fiesta'){ const G='#383b42',K='#1d1e23',R='#e23a22',OR='#f07a2a',H='#e9ebee';
  crudo(`<rect width="4096" height="3200" fill="${G}"/>`);
  poli([[yt,z0],[yt,.90],[-1.51,.90],[-.52,.85],[.25,.775],[.99,.68],[1.30,.66],[1.55,.55],[yd,.47],[yd,z0]],K);
  for(const [y,w] of [[-1.42,.05],[-1.31,.035],[-1.21,.05],[-1.10,.025]]) poli([[y,.60],[y+w,.60],[y+w-.20,.89],[y-.20,.89]],'#474a52'); for(const [y,w] of [[1.22,.05],[1.33,.035],[1.42,.03]]) poli([[y,.66],[y+w,.66],[y+w-.10,.82],[y-.10,.82]],'#50545d');
  // filos rojo y blanco de la cintura
  const c=[[1.0,.690],[.60,.742],[.0,.808],[-.52,.862],[-1.0,.893],[-1.50,.912]]; linea(c,.018,R); linea(c.map(p=>[p[0],p[1]-.021]),.011,H); linea([[-1.50,.912],[-1.58,.87],[-1.66,.82]],.018,R);
  // filos de los arcos
  linea([[-1.34,.665],[-1.20,.672],[-1.05,.61],[-.95,.51],[-.865,.40]],.013,R); linea([[-.865,.40],[-.50,.378],[-.10,.352],[.20,.332]],.011,R); linea([[-.66,.368],[-.10,.327],[.40,.292],[.92,.258]],.010,H);
  linea([[1.08,.66],[1.30,.682],[1.46,.625],[1.54,.56],[1.60,.487]],.014,R); linea([[1.60,.487],[1.72,.487]],.014,R);
  poli([[-.92,.185],[-.92,.205],[.92,.205],[.92,.185]],'#8d9198');
  // rojo del poste al techo
  linea([[.86,.99],[.55,1.17],[.25,1.32],[-.05,1.375],[-.60,1.385]],.030,R);
  // letrero grande en dos tonos
  lado(`<text font-family="Kanit" font-size="100" fill="${H}">FRENA<tspan fill="${OR}">ZZO</tspan></text>`,.05,.545,1.30,.42,4); lado(L.num(H,'','52'),-1.20,.995,.30,.20); lado(L.eragames(H,OR),-.80,.945,.40,.055,2); lado(L.garrazo(H,OR),1.725,.585,.15,.06); lado(L.nopalub(H,OR),-1.72,.55,.13,.06);
  // cofre y techo
  techo([[yd,0],[yd,.60],[1.86,.55],[1.92,0]],K); arriba(`<text font-family="Kanit" font-size="100" fill="${H}">FRENA<tspan fill="${OR}">ZZO</tspan></text>`,1.62,0,.92,.30,-90); arriba(L.eragames(H,OR),1.36,0,.54,.07,-90);
  techo([[.36,.52],[.36,.60],[-.75,.60],[-.55,.565],[.10,.535]],R); arriba(L.num(H,'','52'),-.75,0,.62,.52,90); arriba(L.eragames(H,OR),-1.32,0,.80,.11,90);
  // frente: arco rojo sobre la parrilla, filo blanco y labio
  cara([[0,z0],[1,z0],[1,.62],[.55,.66],[0,.69]],K); linea([[0,.715],[.25,.708],[.42,.69],[.52,.655],[.86,.60]],.020,R,cara); linea([[.40,.665],[.50,.63],[.86,.575]],.010,H,cara); cara([[0,.265],[.62,.265],[.70,.285],[.70,.30],[.60,.282],[0,.282]],R); cara([[0,.248],[.62,.248],[.62,.258],[0,.258]],H); frente(L.garrazo(H,OR),0,.225,.36,.035);
  // cola
  cola([[0,z0],[1,z0],[1,.86],[0,.86]],K); linea([[0,.875],[.45,.872],[.62,.85]],.018,R,cola); linea([[0,.852],[.45,.849],[.60,.83]],.010,H,cola); atras(`<text font-family="Kanit" font-size="100" fill="${H}">FRENA<tspan fill="${OR}">ZZO</tspan></text>`,0,.755,.80,.21); atras(L.garrazo(H,OR),-.40,.51,.30,.08); atras(L.num(H,'','52'),0,.52,.24,.13); atras(L.turbotaco(H,OR),.40,.51,.26,.09); linea([[0,.41],[.45,.41],[.62,.44]],.014,R,cola); }
 if(k=='clio'){ const K='#141518',AM='#f5d410',C='#f1efdc',P='#a9b0bd';
  crudo(`<rect width="4096" height="3200" fill="${K}"/>`);
  // brochazos: [y abajo, z abajo, y arriba, z arriba, grosor, color]
  const tr=(B)=>{for(const [ya,za,yb,zb,g,c] of B){const p=[],q=[];for(let i=0;i<=14;i++){const t=i/14,y=ya+(yb-ya)*(t+.10*Math.sin(t*6.3)),z=za+(zb-za)*t,w=g*(1-t)**.7*(t>.18&&t<.30?.72:1);p.push([y+w/2,z]);q.push([y-w/2,z])}poli([...p,...q.reverse()],c)}};
  tr([[.80,.27,.77,.33,.014,C],[.57,.30,.52,.43,.018,AM],[.47,.30,.27,.745,.034,C],[.42,.30,.37,.45,.014,AM],[.33,.30,.11,.77,.046,AM],[.27,.30,.05,.74,.030,C],[.235,.30,.03,.70,.018,AM],[.12,.30,-.05,.72,.034,C],[.0,.30,-.21,.81,.052,AM],[-.08,.30,-.16,.53,.018,C],[-.235,.30,-.42,.80,.040,C],[-.27,.30,-.32,.50,.016,AM],[-.34,.30,-.39,.45,.012,C],[-.58,.30,-.66,.62,.030,AM],[-.62,.30,-.70,.64,.014,C],[-.66,.30,-.76,.63,.026,AM],[-.76,.30,-.85,.60,.020,C],[-.86,.36,-1.01,.68,.024,AM]]);
  // barras del estribo
  const an=[.05,.03,.06,.025,.045,.07,.03,.05,.035,.06]; let y=.84,i=0; while(y>-.86){const w=an[i%10];poli([[y,.212],[y-w,.212],[y-w-.008,.252],[y-.008,.252]],i%3==1?C:AM);y-=w+[.022,.034,.018,.04][i%4];i++}
  // nombre + número, como en el auto de presentación
  lado(L.num(P,'','68'),-.98,.875,.36,.34); for(const [t,z] of [['ERA',.925],['GAMES',.845]]) lado(`<text font-family="Aud" font-size="60" fill="#fff">${t}</text>`,t=='ERA'?-.56:-.64,z,t=='ERA'?.24:.40,.10);
  lado(L.gravazul('#fff',AM),1.24,.80,.30,.055,-4); lado(L.garrazo('#fff',AM),-1.72,.60,.14,.06); lado(L.relampo('#fff',AM),-.47,.385,.17,.045);
  // espejos y toma de techo amarillos
  poli([[.58,.93],[.58,1.075],[.72,1.075],[.72,.93]],AM); cara([[.88,.93],[.88,1.08],[1,1.08],[1,.93]],AM); cola([[.88,.93],[.88,1.08],[1,1.08],[1,.93]],AM); techo([[.58,.80],[.58,1],[.72,1],[.72,.80]],AM);
  poli([[-.36,1.40],[-.36,z1],[.32,z1],[.32,1.375],[.10,1.385]],AM); cara([[0,1.395],[.2,1.395],[.2,z1],[0,z1]],AM); cola([[0,1.40],[.2,1.40],[.2,z1],[0,z1]],AM); techo([[-.36,0],[-.36,.18],[.30,.18],[.30,0]],AM);
  // cofre: nombre y brochazos en las esquinas
  for(const [a,b,c,d,g,col] of [[1.10,.62,1.42,.30,.030,AM],[1.22,.62,1.50,.33,.014,C],[1.32,.62,1.60,.30,.022,C],[1.62,.62,1.86,.30,.026,AM],[1.70,.62,1.92,.36,.012,C]]) techo([[a,b],[a+g,b],[c+g*.2,d],[c,d]],col);
  arriba(L.num(P,'','68'),1.60,.24,.42,.42,-90); for(const [t,yy,w] of [['ERA',1.54,.22],['GAMES',1.67,.34]]) arriba(`<text font-family="Aud" font-size="60" fill="#fff">${t}</text>`,yy,-.15,w*1.25,.13,-90);
  arriba(L.gravazul('#fff',AM),-1.20,0,.74,.13,90); techo([[-1.40,.37],[-1.36,.60],[-1.52,.60],[-1.52,.33]],AM); cola([[.33,1.30],[.33,1.25],[.56,1.215],[.56,1.30]],AM); arriba(L.num(P,'','68'),-.78,0,.60,.54,90);
  // frente: filo amarillo de la toma baja
  linea([[0,.428],[.30,.425],[.46,.41],[.60,.32]],.018,AM,cara); cara([[0,z0],[1,z0],[1,.215],[0,.205]],AM); frente(L.gravazul('#fff',AM),.50,.56,.26,.05); frente(L.gravazul('#fff',AM),-.50,.56,.26,.05);
  // cola
  atras(L.gravazul('#fff',AM),0,.80,.62,.10); atras(L.eragames('#fff',AM),0,.665,.40,.05); cola([[0,z0],[1,z0],[1,.215],[0,.205]],AM); }
}
const b=await chromium.launch(),p=await b.newPage({viewport:{width:4096,height:3200}}); p.on('pageerror',x=>console.log(String(x)));
await p.setContent(pagina); await p.evaluate(enPagina); await p.evaluate(async()=>{await Promise.all(['Russo','Racing','Ops','Kanit','Bungee','Orb','Aud'].map(f=>document.fonts.load('40px '+f)))});
for(const [k,A] of Object.entries(AUTOS)){ await p.evaluate(diseno,{k,A}); await p.waitForTimeout(100); await p.screenshot({path:k+'_librea_4096.png'}); }
await b.close();
