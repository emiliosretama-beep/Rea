// Presentación de un carro: letras 3D dentro del juego, bengalas que se prenden al ritmo y faros que se encienden al final.
// node escena.cjs <toma> <salida> <escala> [hoja t,t,..]     variables: LETRAS=letras.json LIB=n CARRO=r2
const F=require('../../instagram/taller/foto.cjs'),fs=require('fs'),{spawn}=require('child_process');
const [,,TOMA,OUT,E0,HOJA]=process.argv,ESC=+E0||.5,LIB=+(process.env.LIB??1),L=JSON.parse(fs.readFileSync(process.env.LETRAS));
const B=60/140.04;   // un golpe de la música
const T=require(process.env.TOMAS||'./tomas.cjs')(B);if(TOMA==='lista'){console.log(Object.keys(T).join(' '));process.exit();}
const pagina=(L)=>{
 // mallas de las letras: apagadas (metal oscuro, las ilumina la escena) y encendidas (color por encima de 1 = brilla y suelta resplandor)
 window.LET={};for(const k in L)LET[k]={caja:L[k].caja,partes:L[k].partes.map(g=>{const n=g.p.length/3,mk=(cara,lado)=>{const c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set(g.cara[i]?cara:lado,i*3);return GL.mesh({p:g.p,n:g.n,c});};return {on:mk(...((L[k].on)||[[3.1,.62,.38],[1.12,.07,.05]])),off:mk([.16,.05,.05],[.1,.03,.03])};})};
 window.TXT=[];const cd0=ctlDraw;ctlDraw=(u,vis)=>{cd0(u,vis);const gl=GL.gl;if(!u.uModel||!TXT.length)return;
  for(const q of TXT){const l=LET[q.k];gl.uniformMatrix4fv(u.uModel,false,new Float32Array(q.M));l.partes.forEach((p,i)=>{const s=q.st[i];if(s!=null)GL.draw(s?p.on:p.off);});}
  gl.uniformMatrix4fv(u.uModel,false,new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]));};
 // renglón: k = texto, c = centro [x,y,z], yaw = hacia dónde mira, w = ancho y h = alto en metros
 window.renglon=(k,c,yaw,w,h,st,incl=.13)=>{const [x0,x1,y0,y1]=LET[k].caja,sx=w/(x1-x0),sy=h/(y1-y0),n=[Math.cos(yaw),0,Math.sin(yaw)],r=[n[2],0,-n[0]],z=Math.min(sx,sy)*1.4,cx=(x0+x1)/2;return {k,st,M:[r[0]*sx,0,r[2]*sx,0, r[0]*sy*incl,sy,r[2]*sy*incl,0, n[0]*z,0,n[2]*z,0, c[0]-r[0]*sx*cx,c[1]-y0*sy,c[2]-r[2]*sx*cx,1]};};
 // público alrededor: trae a los que estén más cerca y los para en los puntos [adelante, lado]
 window.gente=P=>{const c=S.car,f=[Math.cos(c.a),Math.sin(c.a)],F=S.W.fans.slice().sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y));P.forEach(([a,l],i)=>{const q=F[i];if(!q)return;q.x=q.hx=c.x+(f[0]*a-f[1]*l)/K;q.y=q.hy=c.y+(f[1]*a+f[0]*l)/K;q.yo=0;});S.W.xfans=[];S.fansDirty=true;if(S.W.updateFans)S.W.updateFans();};
 // valla de bengalas a los dos lados del camino, del metro m0 al m1
 window.valla=(m0,m1,paso)=>{const F=S.W.fans.slice().sort((a,b)=>Math.hypot(a.x-S.car.x,a.y-S.car.y)-Math.hypot(b.x-S.car.x,b.y-S.car.y));let i=0;for(let m=m0;m<=m1;m+=paso)for(const l of [-1,1]){const p=punto(m+(l>0?paso/2:0),l*(S.W.hw+1.5),0),q=F[i++];FL.push({x:p[0],z:p[2],y:p[1]+2.1,t:-5,w:2.6,a:Math.random()});if(q){q.x=q.hx=p[0]/K;q.y=q.hy=p[2]/K;q.yo=0;}}S.W.xfans=[];S.fansDirty=true;S.W.updateFans&&S.W.updateFans();};
 // quita al público que quede a menos de 5 m de la cámara, para que nadie tape el carro
 window.despeja=()=>{const c=S.car,f=[Math.cos(c.a),Math.sin(c.a)],[a,l]=QC.e,x=c.x*K+f[0]*a-f[1]*l,z=c.y*K+f[1]*a+f[0]*l;for(const q of S.W.fans)if(Math.hypot(q.x*K-x,q.y*K-z)<5){q.x=q.hx=q.x+5000;S.fansDirty=true;}};
 // bengalas propias: se prenden cuando se les dice
 window.FL=[];const ben0=bengalas;bengalas=(dt,ex,ez)=>{if(!FL.length)return ben0(dt,ex,ez);S.nBen=0;S.nBg=0;const X=S.car.x*K,Z=S.car.y*K;if(FL[0].t<0)FL.sort((a,b)=>Math.hypot(a.x-X,a.z-Z)-Math.hypot(b.x-X,b.z-Z));for(const b of FL.slice(0,14)){const u=TT0-b.t;if(u<0)continue;const tem=.88+.12*Math.sin(S.clock*31+b.x*9),k=Math.min(1,u/.07)*(1+1.6*Math.exp(-u*7))*tem*(b.k||1);if(!b.luz){benD.set([b.x,b.y,b.z,1.25*k,.95,0,0,1,.13,.09],S.nBen*10);S.nBen++;}if(b.w&&S.nBg<4){BGU.set([b.x,b.y+.15,b.z,b.w*k],S.nBg*4);S.nBg++;}
  if(dt<=0||b.luz||S.parts.length>520)continue;b.a=(b.a||0)+dt*7;while(b.a>=1){b.a-=1;const R=()=>Math.random(),l=3.4+R()*1.6;S.parts.push({x:b.x+(R()-.5)*.15,y:b.y,z:b.z+(R()-.5)*.15,vx:.25+(R()-.5)*.7,vy:1.25+R()*.7,vz:.12+(R()-.5)*.7,life:l,max:l,size:.42+R()*.16,col:[.95,.13,.09],hard:0,hu:6.4,rj:1,gy:b.y-2.2,a0:.42});}}};
};
(async()=>{const D=T[TOMA],t00=Date.now(),{b,p}=await F.abre(540,960,ESC);await p.evaluate(pagina,L);
 await p.evaluate(async([D,LIB,CARRO])=>{for(const l of libLista(CARRO))delete l.need;settings.libs=Object.assign({},settings.libs,{[CARRO]:LIB});va(D.st,CARRO,D.o);await new Promise(r=>setTimeout(r,1400));ensureCar();S.cd=.05;let n=0;while((S.mode==='countdown'||metro()<D.m)&&n++<30000)tick(FIX);S.parts.length=0;S.mud=D.mud||0;S.shake=0;window.QT=D.q||0;window.HIT0=S.hits;window.TT0=-1;await new Promise(r=>setTimeout(r,500));ensureCar();},[{st:D.st,o:D.o,m:D.m,mud:D.mud,q:D.q},LIB,process.env.CARRO||'r2']);
 if(D.cab)await p.evaluate(()=>{settings.cam=3;placeCamera();});if(D.prep)await p.evaluate(D.prep);const N=Math.round(D.dur*30);let ff;const H=HOJA?HOJA.split(',').map(Number):null;
 if(!H)ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-vf','scale=1080:1920:flags=lanczos,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','13',`${OUT}/${TOMA}.mp4`]);
 for(let f=0;f<N;f++){const t=f/30,ver=!H||H.some(h=>Math.abs(h-t)<.017);const u=await p.evaluate(([t,ver,src])=>{window.TT0=t;if(window.QT&&t>0)for(let i=0;i<QT;i++)tick(FIX);(window.CUADRO=window.CUADRO||eval(src))(t);if(!ver){render(1/30);return null;}render(1/30);return cv.toDataURL('image/jpeg',.96);},[t,ver,'('+D.cuadro.toString()+')']);
  if(!u)continue;const j=Buffer.from(u.split(',')[1],'base64');if(H)fs.writeFileSync(`${OUT}/${TOMA}_${t.toFixed(2)}.jpg`,j);else if(!ff.stdin.write(j))await new Promise(r=>ff.stdin.once('drain',r));}
 if(ff){ff.stdin.end();await new Promise(r=>ff.on('close',r));}const fin=await p.evaluate(()=>[S.hits-HIT0,Math.round(metro()),Math.round(Math.hypot(S.car.vx,S.car.vy)*PX2KMH)]);console.log(TOMA,fin[0]?'*** CHOCA '+fin[0]:'sin golpes','metro '+fin[1],fin[2]+' km/h',N+' cuadros',((Date.now()-t00)/1000).toFixed(0)+'s',p.errs.slice(0,3).join('|'));await b.close();process.exit();})();
