// «¿Es para Mac? ¿Para PC? ¿Para celular?»: partidas reales en cada pantalla (graba_partida.cjs)
const fs=require('fs'),M=f=>require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(__dirname+'/'+f+'.json')).D);
const cel={touch:1,st:'terra',car:'r2',lib:3,m0:1600,manos:M('pro_paso/r2_es2'),dsf:2.5};
// el dedo arrastra el pedal del gas dentro del editor de verdad («Mover y agrandar»)
const ARR=`if(f>=D.para){const b=document.getElementById('bGas'),u=Math.max(0,Math.min(1,(f-D.para-16)/26)),s=u*u*(3-2*u);if(!window.P0){const r=b.getBoundingClientRect();window.P0=[r.left+r.width/2,r.top+r.height/2];}const x=P0[0]+DX*s,y=P0[1]+DY*s,ev=(t,X,Y)=>b.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:7,pointerType:'touch',clientX:X,clientY:Y}));if(f===D.para+12)ev('pointerdown',P0[0],P0[1]);if(f>D.para+12&&f<=D.para+44)ev('pointermove',x,y);if(f===D.para+46)ev('pointerup',x,y);let d=document.getElementById('dedo');if(!d){d=document.createElement('div');d.id='dedo';d.style.cssText='position:fixed;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(255,255,255,.55);border:2px solid #fff;box-shadow:0 3px 14px rgba(0,0,0,.45);z-index:2147483647;pointer-events:none';document.documentElement.appendChild(d);}d.style.left=x+'px';d.style.top=y+'px';d.style.opacity=f<D.para+5?0:f<D.para+12?(f-D.para-5)/7:f>D.para+48?Math.max(0,1-(f-D.para-48)/6):1;}`;
const FON={w:405,h:720,dsf:1,limpia:1},de=({st,car,lib,o,m0,manos})=>({st,car,lib,o,m0,manos});
module.exports={
 tv:{...cel,w:393,h:852,zona:[59,0,34,0],n:96},                                   // celular en vertical
 th:{...cel,w:852,h:393,zona:[0,59,21,59],n:206,para:134,ev:{134:'Tl.abre()'},cada:ARR.replace('DX','-250').replace('DY','-40')},   // el mismo momento, girado; luego mueve el gas
 pc:{w:1280,h:800,dsf:1.5,st:'corneilles',car:'centella',o:{season:'invierno'},m0:530,manos:M('pro_lanza/mc'),n:236,ev:{187:"dispatchEvent(new Event('gamepadconnected'))"}},   // computadora con teclado; en el cuadro 187 se conecta un control
 get pa(){return {...this.pc,desde:176};},   // el final de la computadora, con el aviso del control
 aj:{...cel,w:393,h:852,zona:[59,0,34,0],esc:1,m0:1560,n:96,ev:{26:'escPon(1,true)'}},   // se ajusta solo: el aviso es el del juego
 // la misma curva en las cuatro calidades, con la resolución y los efectos propios de cada una: se cambian con una cortina en el mismo cuadro
 ...Object.fromEntries([['g0','baja',0,68],['g1','media',54,128],['g2','alta',110,196],['g3','ultra',176,224]].map(([k,gfx,desde,n])=>[k,{w:405,h:720,dsf:2.6667,real:1,limpia:1,touch:1,st:'coed',car:'r2',lib:3,m0:1110,manos:M('pro_paso/r2_uk'),gfx,desde,n}])),
 // fondos: las mismas pasadas, en vertical y sin marcadores, para difuminarlas detrás de cada aparato
 get fv(){return {...FON,...de(this.tv),n:206};}, get fp(){return {...FON,...de(this.pc),n:236};}, get fa(){return {...FON,...de(this.aj),n:96};},
};
