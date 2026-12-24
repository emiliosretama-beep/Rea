// Relevo de carros: misma curva, misma cámara y misma pasada; en cada tramo se ve otro carro.
// node relevo.cjs <escala> <carpeta>            escala 2 = 1080x1920 ; con .6 y "hoja" saca solo muestras
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js'),{pagina}=require('./pagina.cjs'),fs=require('fs'),{spawn}=require('child_process');
const ESC=+process.argv[2]||2,OUT=process.argv[3]||'.',HOJA=process.argv[4]==='hoja';fs.mkdirSync(OUT,{recursive:true});
// Horquilla de Montecarlo con cámara de TV fija y en alto. Un tick = 1/120 s: grabado a 1 tick por cuadro da cámara lenta real.
const D={st:'montecarlo',h:1,m0:-20,previo:96,cam:{}},TV=[9.7,5.5,-3.5,3.8,1.21],X=3;
const CAR=[['lino',44,80,1],['fiera',80,116,1],['r2',116,152,1],['r1',152,188,1],['coloso',188,386,2]];   // [carro, tick inicial, tick final, ticks por cuadro]
(async()=>{const J=CAR.map((c,j)=>[c,j]).reverse();await Promise.all([0,1,2,3].map(async()=>{while(J.length){const [[c,t0,t1,q],j]=J.shift(),t=Date.now(),{b,p}=await abre({dsf:ESC});try{await p.evaluate(pagina);if(!HOJA)await p.evaluate(e=>{gfx().prMax=e;applyGfx();resize();},ESC);
 await p.evaluate(async([D,c,V,n])=>{await prepara(D,c);const H=HP,ap=(H.s+H.e)/2,f=-H.dir;CX={tv:{p:Pt(ap+metros(V[2]*.5),f*V[0],V[1]),q:Pt(ap+metros(V[2]),-f*V[3],0),fov:V[4]}};paso(D.previo+n);},[D,c,TV,t0-X*q]);
 const N=Math.round((t1-t0)/q)+2*X;let ff;if(!HOJA)ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1080:1920:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','14',`${OUT}/relevo_${j+1}_${c}.mp4`]);
 for(let f=0;f<N;f++){if(f)await p.evaluate(t=>paso(t),q);if(HOJA&&![X,X+Math.floor(N/2)-X,N-X-1].includes(f))continue;const u=Buffer.from((await p.evaluate(([dt,k])=>{pinta(0,dt);return cv.toDataURL('image/jpeg',k);},[q/120,HOJA?.85:.95])).split(',')[1],'base64');if(HOJA)fs.writeFileSync(`${OUT}/r_${j}_${String(f).padStart(3,'0')}.jpg`,u);else if(!ff.stdin.write(u))await new Promise(r=>ff.stdin.once('drain',r));}
 if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r));}console.log(c,N+' cuadros',((Date.now()-t)/1000).toFixed(0)+'s',p.errs.slice(0,2).join('|'));}catch(e){console.log(c,'ERR',e.message.slice(0,300));}await b.close();}}));console.log('FIN');})();
