// Relevo de carros: misma curva, misma cámara, mismo instante; en cada tramo de 0.8 s se ve otro carro.
// node relevo.cjs <escala> <carpeta>            escala 2 = 1080x1920 ; con .5 y "hoja" saca solo muestras
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js'),{pagina}=require('./pagina.cjs'),fs=require('fs'),{spawn}=require('child_process');
const ESC=+process.argv[2]||2,OUT=process.argv[3]||'.',HOJA=process.argv[4]==='hoja';fs.mkdirSync(OUT,{recursive:true});
const D={st:'portugal',h:1,m0:-7,cam:{a0:.6,a1:.86,r0:8.7,r1:8.5,y0:.8,y1:.9,dy:.95,fov:.8,ade2:.45}},CAR=['lino','fiera','r2','r1','coloso'],N=24,X=3,TK=3,TOT=N*CAR.length;
(async()=>{const J=CAR.map((c,j)=>[c,j]);await Promise.all([0,1,2,3].map(async()=>{while(J.length){const [c,j]=J.shift(),t=Date.now(),{b,p}=await abre({dsf:ESC});try{await p.evaluate(pagina);if(!HOJA)await p.evaluate(e=>{gfx().prMax=e;applyGfx();resize();},ESC);
 await p.evaluate(([D,c])=>prepara(D,c),[D,c]);const a=Math.max(-X,j*N-X),z=Math.min(TOT+X,(j+1)*N+X),n0=-X;let ff;
 if(!HOJA)ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1080:1920:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','medium','-crf','15',`${OUT}/relevo_${j+1}_${c}.mp4`]);
 for(let f=n0;f<z;f++){await p.evaluate(t=>paso(t),TK);if(f<a)continue;if(HOJA&&![j*N,j*N+12,j*N+N-1].includes(f))continue;const u=Buffer.from((await p.evaluate(([k,q])=>{pinta(k,1/30);return cv.toDataURL('image/jpeg',q);},[(f+X)/(TOT+2*X),HOJA?.85:.95])).split(',')[1],'base64');if(HOJA)fs.writeFileSync(`${OUT}/r_${String(f).padStart(3,'0')}.jpg`,u);else if(!ff.stdin.write(u))await new Promise(r=>ff.stdin.once('drain',r));}
 if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r));}console.log(c,((Date.now()-t)/1000).toFixed(0)+'s',p.errs.slice(0,2).join('|'));}catch(e){console.log(c,'ERR',e.message.slice(0,300));}await b.close();}}));})();
