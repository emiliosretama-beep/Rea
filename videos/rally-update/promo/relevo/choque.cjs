// node choque2.cjs <escala> <carpeta> [hoja]   tomas: cabina, lado antes, lado después (cámara lenta), auto dañado en la salida siguiente
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js'),{choque}=require('./choque_pag.cjs'),fs=require('fs'),{spawn}=require('child_process');
const ESC=+process.argv[2]||2,OUT=process.argv[3],HOJA=process.argv[4]==='hoja',SOLO=(process.argv[5]||'').split(',').filter(Boolean);fs.mkdirSync(OUT,{recursive:true});
const V=115,LADO=[-2.6,-9.6,1.6,.98,2.5],FRENTE=[-1.6,2.5,1.15,.9,9];
const TOMAS={frente:{n:44,q:2},antes:{n:44,q:2},despues:{n:135,q:1},salida:{n:36,q:3},salida2:{n:46,q:4}};
(async()=>{const J=Object.keys(TOMAS).filter(k=>!SOLO.length||SOLO.includes(k)).reverse();await Promise.all([0,1,2,3].map(async()=>{while(J.length){const k=J.pop(),T=TOMAS[k],t0=Date.now(),{b,p}=await abre({dsf:ESC});try{await p.evaluate(choque);if(!HOJA)await p.evaluate(e=>{gfx().prMax=e;applyGfx();resize();},ESC);
 await p.evaluate(async([k,V,L,q,F])=>{const carga=async()=>{ensureCar();for(let i=0;i<14;i++){render(0);await new Promise(r=>setTimeout(r,60));}};
  if(k.startsWith('salida')){va('nieve','r2',{});S.cd=k==='salida'?2.6:.42;await carga();destroza();S.parts.length=0;const upd=updateCamera;window.zt=0;const c0=S.car,P0=[c0.x*K+Math.cos(c0.a-.42)*6.6,0,c0.y*K+Math.sin(c0.a-.42)*6.6];P0[1]=c0.h+.7;
   const c=S.car;updateCamera=d=>{const e=zt,X=c.x*K,Z=c.y*K,a=c.a;let th,R,y;th=a+.8-.75*e;R=6.0-.7*e;y=.95;let P=[X+Math.cos(th)*R,0,Z+Math.sin(th)*R];if(k!=='salida')P=[...P0];else P[1]=c.h+y;P[1]=Math.max(P[1],S.W.H(P[0],P[2])+.35);S.cam.eye=P;S.cam.tgt=[X+Math.cos(a)*.6,c.h+.85,Z+Math.sin(a)*.6];S.cam.up=[0,1,0];S.cam.fov=.95;};
   window.cuad=(f,N,q)=>{for(let i=0;i<q;i++)tick(FIX);if(f%2===0)humo(1);zt=f/N;S.mud=0;render(q/120);};return;}
  window.R0=rocas('colinas',{},['rock'],1.4).filter(r=>r.m===2069)[0];if(!R0)throw new Error('sin roca '+JSON.stringify(rocas('colinas',{},['rock'],1.4).map(r=>r.m)));
  lanza('colinas',{},'r2',R0,V);let n=0;while(!S.hits&&n++<400)tick(FIX);window.TI=n;lanza('colinas',{},'r2',R0,V);await carga();S.mud=.35;
  cam3(R0,...(k==='frente'?F:L));
  const ini=k==='despues'?TI-4:Math.max(0,TI-44*2);for(let i=0;i<ini;i++)tick(FIX);window.yaD=false;window.pos=0;
  window.cuad=(f,N,q)=>{for(let i=0;i<q;i++){tick(FIX);if(S.hits&&!yaD){yaD=true;destroza();}}if(yaD){pos+=q;if(pos%5===0)humo(1);}S.mud=.35;const c=S.car,p0=c.pitch;if(yaD)c.pitch=p0-.2*Math.sin(Math.min(1,pos/70)*Math.PI);render(q/120);c.pitch=p0;};
 },[k,V,LADO,T.q,FRENTE]);
 let ff;if(!HOJA)ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1080:1920:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','14',`${OUT}/${k==='salida'||k==='salida2'?'danado_'+k:'choque_'+k}.mp4`]);
 for(let f=0;f<T.n;f++){const ver=!HOJA||f%Math.floor(T.n/7)===3;const u=await p.evaluate(([f,N,q,v,c])=>{cuad(f,N,q);return v?cv.toDataURL('image/jpeg',c):null;},[f,T.n,T.q,ver,HOJA?.85:.95]);if(!u)continue;const B=Buffer.from(u.split(',')[1],'base64');if(HOJA)fs.writeFileSync(`${OUT}/k_${k}_${String(f).padStart(3,'0')}.jpg`,B);else if(!ff.stdin.write(B))await new Promise(r=>ff.stdin.once('drain',r));}
 if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r));}console.log(k,((Date.now()-t0)/1000).toFixed(0)+'s',await p.evaluate(()=>window.TI||''),p.errs.slice(0,2).join('|'));}catch(e){console.log(k,'ERR',e.message.slice(0,400));}await b.close();}}));console.log('FIN');})();
