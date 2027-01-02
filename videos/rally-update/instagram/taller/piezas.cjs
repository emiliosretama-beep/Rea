// Las piezas de la carpeta. RAW=<fotos y capas>/ SAL=<salida>/ [EXT=.png] [X=4] node componer.cjs piezas.cjs [filtro]
// Idea que las une: la palabra va DETRÁS del paisaje y del carro (cielo -> palabra -> escena recortada), como un póster de la carrera.
const {logo,palabra}=require('./componer.cjs');const R=process.env.RAW,O=process.env.SAL,E=process.env.EXT||'.jpg',X=+process.env.X||4,YA=process.env.PRONTO?'Coming soon':'Play it now';   // PRONTO=1 para anunciar algo que todavía no se puede jugar
const img=(n,e='')=>`<img class=f src="file://${R}${n}.png" style="${e}">`,g=e=>`<div class=g style="${e}"></div>`;
const pl=(c,s,x,y,h,e='')=>`<div class="pl ${c}" style="font-size:${s}px;left:${x}px;top:${y}px;${e}"><span>${h}</span></div>`;
const sombra='filter:drop-shadow(0 5px 0 rgba(8,9,12,.38)) drop-shadow(0 10px 22px rgba(0,0,0,.32))';
const pie=y=>g('background:linear-gradient(0deg,rgba(8,10,16,.78),rgba(8,10,16,.3) 13%,transparent 26%)')+logo(34,y-80,52)+`<div style="position:absolute;right:30px;top:${y-53}px;font-size:21px;font-weight:700;letter-spacing:.2px;text-shadow:0 2px 6px rgba(0,0,0,.6)">eragames.itch.io</div>`;
// frente: la palabra tapa el paisaje y solo el carro queda delante (cuando árboles o casas no dejarían leerla)
// n: foto; L: palabras [texto,y,alto,x?,ancho?]; ar: placa de arriba; ab: frase bajo la palabra, sobre la escena
const poster=(out,n,L,{ar,ab,abY=562,abC='ama',col='#fff',h=720,f='',paso,pieY,frente}={})=>({out:O+out,w:540,h,x:X,html:img(n,f)+g('background:linear-gradient(180deg,rgba(8,12,24,.34),transparent 30%)')
 +L.map(([t,y,a,x=36,w=466])=>palabra(x,y,w,a,t,`color:${col};${sombra}`)).join('')+img(n+(frente?'-carro':'-escena'),f)+pie(pieY||h)+(ar?pl(ar[1]||'roj',30,30,ar[2]||36,ar[0]):'')
 +(ab?pl(abC,31,32,abY,ab):'')+(paso?`<div style="position:absolute;right:30px;top:46px;display:flex;gap:6px;transform:skewX(-10deg)">${[1,2,3,4,5].map(k=>`<i style="width:${k==paso?30:12}px;height:8px;background:${k==paso?'#ffdd00':'rgba(255,255,255,.6)'}"></i>`).join('')}</div>`:'')});

// seis países: una franja por país, en el orden del campeonato
const PA=[['mc','Monte Carlo',80],['se','Sweden',82],['pt','Portugal',82],['fi','Finland',80],['gr','Greece',98],['es','Spain',82]],a0=134,ha=82;
const paises={out:O+'3-campeonato'+E,w:540,h:720,x:X,html:g('background:#101216')+palabra(28,30,484,62,'6 COUNTRIES','color:#fff')+`<div style="position:absolute;left:30px;top:101px;font-size:23px;font-weight:700">12 stages, one champion</div>`
 +PA.map(([k,t,y],i)=>`<div style="position:absolute;left:0;top:${a0+i*(ha+3)}px;width:540px;height:${ha}px;overflow:hidden"><img src="file://${R}p-${k}.png" style="position:absolute;width:${k==='gr'?560:504}px;left:${k==='gr'?96:80}px;top:${-y}px;filter:contrast(1.08) saturate(1.18) brightness(1.06)"><div class=g style="background:linear-gradient(90deg,#0b0d12 14%,rgba(11,13,18,.72) 36%,transparent 60%)"></div><div style="position:absolute;left:30px;top:50%;font-size:43px;font-weight:900;text-transform:uppercase;line-height:1;transform:translateY(-46%) skewX(-10deg);white-space:nowrap">${t}</div>${k==='gr'?`<div class="pl roj" style="font-size:21px;left:163px;top:29px"><span>New</span></div>`:''}</div>`).join('')
 +logo(30,650,46)+pl('ama',24,0,664,YA,'left:auto;right:30px')};

// once carros recortados, cada categoría en su color
const C=[['Rally 1','#c4000c','#fff',['r1','lince'],['Titán R1','Lince R1']],['Rally 2','#ffd500','#101216',['r2','lanza'],['Nopal R2','Lanza R2']],['Rally 3','#1f9c54','#fff',['fiera'],['Fiera R3']],['Rally 4','#2570e8','#fff',['lino','rayo'],['Lino 208','Rayo R4']],['Legend','#f08a24','#101216',['coloso','centella','saeta','coyote'],['Coloso','Centella','Saeta','Coyote']]];
const c0=132,hc=102;
const carros={out:O+'7-once-carros'+E,w:540,h:720,x:X,html:g('background:#101216')+palabra(28,32,300,64,'PICK ONE','color:#fff')+`<div style="position:absolute;left:350px;top:33px;font-size:27px;line-height:1.15;font-weight:800">11 cars<br>5 classes</div>`
 +C.map(([n,c,tx,L,N],i)=>{const y=c0-20+i*(hc+4),k4=L.length>2;return `<div style="position:absolute;left:0;top:${y}px;width:540px;height:${hc}px;background:${c}"></div><div style="position:absolute;left:0;top:${y}px;width:540px;height:${hc}px;background:linear-gradient(0deg,rgba(0,0,0,.26),transparent 55%)"></div><div style="position:absolute;left:22px;top:${y+hc/2-(k4?15:18)}px;font-size:${k4?30:36}px;font-weight:900;text-transform:uppercase;line-height:1;transform:skewX(-10deg);color:${tx};white-space:nowrap">${n}</div>`
  +L.map((k,j)=>{const W=k4?168:286,x=k4?200+j*94:L.length===1?410:268+j*180;return `<div style="position:absolute;left:${x-W*.27}px;top:${y+(k4?63:64)}px;width:${W*.56}px;height:${W*.06}px;border-radius:50%;background:rgba(0,0,0,.42);filter:blur(5px)"></div><img src="file://${R}c-${k}-carro.png" style="position:absolute;width:${W}px;left:${x-W*.5}px;top:${y+(k4?-4:-60)}px;filter:contrast(1.08) saturate(1.15) brightness(1.12)"><div style="position:absolute;left:${x-60}px;width:120px;top:${y+hc-19}px;text-align:center;font-size:${k4?15:16}px;font-weight:800;color:${tx};line-height:1">${N[j]}</div>`;}).join('');}).join('')
 +logo(30,652,46)+`<div style="position:absolute;right:30px;bottom:31px;font-size:21px;font-weight:700">eragames.itch.io</div>`};

module.exports=[
 poster('1-grecia/1-anuncio'+E,'gr-ruinas',[['GREECE',112,268]],{ar:['New stage','roj',44],ab:YA}),
 poster('1-grecia/2-horquillas'+E,'gr-horq',[['HAIRPINS',84,176]],{frente:1,ab:'Climb through the pines',paso:2}),
 poster('1-grecia/3-salto'+E,'gr-salto',[['JUMP',112,262]],{ab:'Fly off the ridge',paso:3}),
 poster('1-grecia/4-mina'+E,'gr-mina',[['MINE',118,262]],{ab:'Red earth, loose rock',paso:4}),
 poster('1-grecia/5-pueblo'+E,'gr-pueblo',[['VILLAGE',84,176]],{frente:1,ab:'Cobbles between the houses',paso:5}),
 poster('2-montecarlo-noche'+E,'mc-noche',[['MONTE',92,122],['CARLO',226,122]],{frente:1,ar:['Rebuilt','roj',34],ab:'Night stage. Red flares.',abY:566}),
 paises,
 poster('4-lodo'+E,'lodo',[['FILTHY',112,262]],{ab:'Dirt builds up as you drive'}),
 poster('5-dano'+E,'dano',[['CRASHED',112,262]],{ab:'30 minutes to fix it',abC:'roj'}),
 poster('6-salto-suecia'+E,'aire',[['BIG AIR',112,240]],{ab:'Sweden'}),
 carros,
 // portadas de reel: lo importante cae dentro del recorte 3:4 de la cuadrícula (alto 240 a 1680 de 1920)
 poster('portadas-reels/dano'+E,'r-dano',[['30 MIN',192,270]],{h:960,ar:['Every hit has a price','roj',134],ab:'What are you fixing first?',abY:700,pieY:838}),
 poster('portadas-reels/1983-ingles'+E,'r-1983',[['1983',128,236]],{h:960,ab:'It was never supposed to win',abY:700,pieY:838,f:'sepia(.28) contrast(1.05) saturate(1.05)'}),
 poster('portadas-reels/1983-espanol'+E,'r-1983',[['1983',128,236]],{h:960,ab:'Nadie creía en este carro',abY:700,pieY:838,f:'sepia(.28) contrast(1.05) saturate(1.05)'}),
];
