// Saca fotos exactas del juego. Uso: node foto.cjs tomas.json carpeta [escala] [trabajadores] [filtro]
// Toma: {id,st,car,o:{season,night,rain,rev},m (metro),ex (cuadros extra),w,h,mud,limpia,danos,cams:[{n,e:[adelante,lado,alto],t:[...],f(fov rad),mundo}]}
const path=require('path'),fs=require('fs');const R=process.env.RALLY||'/home/user/emiliosretama-beep/rally-nuevo';process.env.GAME=process.env.GAME||R+'/born-to-rally-DEV.html';
const {chromium}=require('playwright');
const [,,F,OUT,E0,W0,FIL]=process.argv;const ESC=+E0||.5,W=+W0||4;let J=[];
if(require.main===module){fs.mkdirSync(OUT,{recursive:true});J=JSON.parse(fs.readFileSync(F));if(FIL)J=J.filter(j=>FIL.split(',').some(f=>j.id.startsWith(f)));}
exports.abre=abre;async function abre(w,h,dsf){const {abre:A}=require(R+'/tools/video/base.js');const {b,p}=await A({dsf});await p.setViewportSize({width:w,height:h});
 await p.evaluate(pr=>{for(const k in GFX)GFX[k].prMax=pr;for(const k in AIR)AIR[k].n=0;/* sin polen ni cristales en el aire: en una foto fija parecen basura */settings.gfx='ultra';escCero();escPon=()=>{};/* que no baje la calidad solo porque la máquina va lenta: apagaba el resplandor */settings.lang='en';applyLang();applyGfx();resize();
  // cámara fija respecto al carro (rumbo real) o a la pista
  window.punto=(m,off,y)=>{const T=S.trk,i=clamp(Math.round(T.startI+m/(SP*K)),1,T.N-2),a=T.as[i],x=T.xs[i]*K-Math.sin(a)*off,z=T.ys[i]*K+Math.cos(a)*off;return [x,S.W.H(x,z)+y,z];};
  window.metro=()=>(S.car.ti-S.trk.startI)*SP*K;
  window.pose=q=>{const c=S.car,X=c.x*K,Z=c.y*K,f=[Math.cos(c.a),Math.sin(c.a)],v=([a,l,y])=>[X+f[0]*a-f[1]*l,c.h+y,Z+f[1]*a+f[0]*l];const cam=S.cam;const e=q.we?[...q.we]:q.pe?punto(...q.pe):v(q.e),t=q.wt||(q.pt?punto(...q.pt):v(q.t));e[1]=Math.max(e[1],S.W.H(e[0],e[2])+.25);cam.eye=e;cam.tgt=t;cam.up=[Math.sin(q.r||0)*-f[1],Math.cos(q.r||0),Math.sin(q.r||0)*f[0]];cam.fov=q.f;};
  // capas para componer: 'carro' deja solo el carro, 'sin' lo quita; el cielo se pinta liso (dos colores) para sacar su silueta exacta
  window.CAPA='';const liso=GL.prog(`#version 300 es
layout(location=0) in vec3 aPos;void main(){gl_Position=vec4(aPos.xy,1.0,1.0);}`,`#version 300 es
precision highp float;uniform vec3 uZen;out vec4 o;void main(){o=vec4(uZen,1.0);}`),dcm=drawCarMesh,dr=GL.draw.bind(GL);let enCarro=0;drawCarMesh=(...q)=>{if(CAPA==='sin')return;enCarro=1;dcm(...q);enCarro=0;};
  GL.draw=(...q)=>{if(window.SOLO&&!enCarro&&q[0]!==GL.tri)return;return dr(...q);};
  window.conCapa=(k,col,solo)=>{const sk=GL.progs.sky,z=S.env.zen,cl=S.env.stars,fl=S.parts;window.CAPA=k;window.SOLO=!!solo;if(col){GL.progs.sky=liso;S.env.zen=col;}for(let i=0;i<2;i++)render(1/6000);const u=cv.toDataURL('image/png');GL.progs.sky=sk;S.env.zen=z;window.CAPA='';window.SOLO=false;return u;};
  window.upd0=updateCamera;window.QC=null;updateCamera=d=>QC?pose(QC):upd0(d);},dsf);return {b,p};}
if(require.main===module)(async()=>{
 // tomas del mismo tramo, carro y condiciones salen de una sola carrera, en orden de metro
 const G={};for(const j of J){const k=[j.st,j.car,JSON.stringify(j.o||{}),j.w||960,j.h||540,j.x||1,j.mano||j.choque||j.danos||j.ex||j.mg?j.id:''].join();(G[k]=G[k]||[]).push(j);}
 const L=Object.values(G).sort((a,b)=>b.length-a.length);L.forEach(g=>g.sort((a,b)=>a.m-b.m));
 await Promise.all([...Array(Math.min(W,L.length)).keys()].map(async()=>{let g,pg=null,tam='';while(g=L.shift()){const a=g[0],w=a.w||960,h=a.h||540,z=ESC*(a.x||1),tm=[w,h,z].join();
  try{if(tam!==tm){if(pg)await pg.b.close();pg=await abre(w,h,z);tam=tm;}const p=pg.p;p.errs.length=0;if(g.some(j=>j.destroza))await p.evaluate(require('../../promo/relevo/choque_pag.cjs').choque);
  await p.evaluate(j=>{QC=null;settings.cam=0;va(j.st,j.car,j.o||{});},a);await p.waitForTimeout(1500);await p.evaluate(()=>{ensureCar();S.cd=.05;});
  for(const j of g){const t=Date.now();
   const inf=await p.evaluate(j=>{let n=0;window.MG=j.mg||1.3;while((S.mode==='countdown'||metro()<j.m)&&S.mode!=='finish'&&n++<120*250)tick(FIX);
    if(j.mano){const b=playerInput;playerInput=()=>{const i=b();i.hand=1;i.steer=j.mano;return i;};for(let i=0;i<(j.mt||60);i++)tick(FIX);playerInput=b;}
    for(let i=0;i<(j.ex||0);i++)tick(FIX);
    if(j.choque){const b=playerInput,h=S.hits;let k=0;playerInput=()=>({steer:j.choque[0]*.55,gas:1,brake:0,hand:0,sens:'normal',analog:true,manual:false,up:false,dn:false});while(S.hits===h&&k++<360)tick(FIX);for(let i=0;i<j.choque[1];i++)tick(FIX);playerInput=b;}
    if(j.danos){const c=S.car,f=[Math.cos(c.a),Math.sin(c.a)];hitDamage(c,f[0],f[1],900);hitDamage(c,f[0]*.85-f[1]*.5,f[1]*.85+f[0]*.5,900);hitDamage(c,f[0]*.8+f[1]*.6,f[1]*.8-f[0]*.6,800);S.mode='run';}
    if(j.destroza){destroza();S.parts.length=0;}
    if(j.ren){const g={};for(const k in GFX){g[k]=GFX[k].prMax;GFX[k].prMax=.4;}applyGfx();resize();for(let i=0;i<j.ren;i++){QC=j.cams[0];render(1/30);}for(const k in GFX)GFX[k].prMax=g[k];applyGfx();resize();}   // deja arder las bengalas y levantar el humo antes de la foto
    if(j.limpia)S.parts.length=0;QC=j.cams[0];render(1/60);return [metro()|0,(Math.hypot(S.car.vx,S.car.vy)*PX2KMH)|0,S.parts.length,+(S.car.h-S.W.H(S.car.x*K,S.car.y*K)).toFixed(2)];},j);
   await p.waitForTimeout(400);
   for(const q of j.cams){if(q.lib!=null){await p.evaluate(([j,q])=>{for(const L of libLista(j.car))delete L.need;settings.libs=Object.assign({},settings.libs,{[j.car]:q.lib});ensureCar();render(1/600);},[j,q]);await p.waitForTimeout(700);await p.evaluate(()=>ensureCar());}const u=await p.evaluate(([j,q])=>{QC=q;const m0=S.mud,mu=q.mud??j.mud;if(mu!=null){S.mud=mu;S.mudC=j.mudC||sucioCol(S.st);}for(let i=0;i<(PR>1?3:2);i++)render(1/600);S.mud=m0;return cv.toDataURL('image/png');},[j,q]);
    fs.writeFileSync(`${OUT}/${j.id}${q.n?'-'+q.n:''}.png`,Buffer.from(u.split(',')[1],'base64'));
    if(j.capas)for(const [n,k,col,solo] of [['sin','sin',null,0],['ci0','',[0,0,0],0],['ci1','',[1,1,1],0],['ca0','',[0,0,0],1],['ca1','',[1,1,1],1]]){const v=await p.evaluate(([j,k,col,solo])=>{const m0=S.mud;if(j.mud!=null){S.mud=j.mud;S.mudC=j.mudC||sucioCol(S.st);}const u=conCapa(k,col,solo);S.mud=m0;return u;},[j,k,col,solo]);fs.writeFileSync(`${OUT}/${j.id}${q.n?'-'+q.n:''}_${n}.png`,Buffer.from(v.split(',')[1],'base64'));}}
   console.log(j.id,'m,kmh,part,alto',inf.join(' '),((Date.now()-t)/1000).toFixed(0)+'s',p.errs.slice(0,2).join('|'));}}catch(e){console.log(a.id,'ERR',e.message.slice(0,300));tam='';if(pg)await pg.b.close().catch(()=>0);pg=null;}}
  if(pg)await pg.b.close();}));})();
