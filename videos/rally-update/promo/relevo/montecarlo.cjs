// Tomas de cámara fija del Col des Lacets nuevo: noche de bengalas rojas y salida del túnel.
// node montecarlo.cjs <escala> <carpeta> [toma,toma]     2 ticks por cuadro (1/60 s): cámara lenta x2
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js'),fs=require('fs'),{spawn}=require('child_process');
const ESC=+process.argv[2]||2,OUT=process.argv[3]||'.';fs.mkdirSync(OUT,{recursive:true});
const T={'33_publico_rojo':{car:'r1',o:{night:true,rev:true},ini:698,de:0,a:230,cam:[714,4.9,1.25,.8],mira:[712,-7,1.0]},
 '33_bengalas_a':{car:'r1',o:{night:true,rev:true},ini:1440,de:70,a:250,cam:[1488,-4.6,1.3,.75]},
 
 '34_tunel_salida':{car:'r2',o:{},ini:1370,de:90,a:226,cam:[1440,-3.2,1.3,.7],mira:[1413,0,1.6]}};
(async()=>{const J=(process.argv[4]?process.argv[4].split(','):Object.keys(T));await Promise.all(J.map(async k=>{const D=T[k],t0=Date.now(),{b,p}=await abre({dsf:ESC});try{
 await p.evaluate(async([D,e])=>{gfx().prMax=e;applyGfx();resize();const m=v=>Math.round(v/(SP*K));va('montecarlo',D.car,D.o);S.cd=.05;ensureCar();const R=S.trk;
  const Pt=(i,off,y)=>{i=clamp(Math.round(i),1,R.N-2);const a=R.as[i],x=R.xs[i]*K-Math.sin(a)*off,z=R.ys[i]*K+Math.cos(a)*off;return [x,S.W.H(x,z)+y,z];};
  let n=0;while(S.car.ti<m(D.ini)&&n++<120*260)tick(FIX);for(let i=0;i<D.de;i++)tick(FIX);const c=D.cam,P=Pt(m(c[0]),c[1],c[2]),Q=D.mira?Pt(m(D.mira[0]),D.mira[1],D.mira[2]):null;
  updateCamera=()=>{S.cam.eye=P;S.cam.tgt=Q||[S.car.x*K,S.car.h+.8,S.car.y*K];S.cam.up=[0,1,0];S.cam.fov=c[3];};for(let i=0;i<14;i++){render(0);await new Promise(r=>setTimeout(r,60));}},[D,ESC]);
 const N=Math.round((D.a-D.de)/2),ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1080:1920:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','14',`${OUT}/${k}.mp4`]);
 for(let f=0;f<N;f++){const u=Buffer.from((await p.evaluate(()=>{tick(FIX);tick(FIX);render(1/60);return cv.toDataURL('image/jpeg',.95);})).split(',')[1],'base64');if(!ff.stdin.write(u))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(k,N+' cuadros',((Date.now()-t0)/1000).toFixed(0)+'s',p.errs.slice(0,2).join('|'));}catch(e){console.log(k,'ERR',e.message.slice(0,300));}await b.close();}));console.log('FIN');})();
