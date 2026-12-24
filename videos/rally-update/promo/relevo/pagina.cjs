// Pasada idéntica para cualquier carro: conduce siempre el Titán (física) y solo cambia el carro que se dibuja
exports.pagina=()=>{const upd=updateCamera;window.CX=null;window.suelta=null;const rnd=Math.random;
 updateCamera=d=>{if(!CX)return upd(d);const c=S.car,X=c.x*K,Z=c.y*K,Y=c.h,cam=S.cam,k=CX.k,e=k*k*(3-2*k),L=(a,b)=>a+(b-a)*e;let P;
  if(CX.tv){const t=CX.tv,g0=S.W.H(t.p[0],t.p[2])+.6;cam.eye=[t.p[0],Math.max(t.p[1],g0),t.p[2]];cam.tgt=t.q;cam.up=[0,1,0];cam.fov=t.fov;return;}   // cámara de TV: fija

  if(CX.fija){P=[CX.p[0],CX.p[1],CX.p[2]];}else{const th=c.a0s+CX.lado*L(CX.a0,CX.a1);const R=L(CX.r0||6.6,CX.r1||6.6);P=[X+Math.cos(th)*R,Y+L(CX.y0||.9,CX.y1||.9),Z+Math.sin(th)*R];}
  const g=S.W.H(P[0],P[2])+.32;cam.eye=[P[0],Math.max(P[1],g),P[2]];const ad=CX.ade2||0;cam.tgt=[X+Math.cos(c.a)*ad,Y+(CX.dy||1.05),Z+Math.sin(c.a)*ad];cam.up=[0,1,0];cam.fov=CX.fov||.82;};
 window.Pt=(i,off,y)=>{const T=S.trk;i=clamp(Math.round(i),1,T.N-2);const a=T.as[i],x=T.xs[i]*K-Math.sin(a)*off,z=T.ys[i]*K+Math.cos(a)*off;return [x,S.W.H(x,z)+y,z];};
 const id=c=>CARS.findIndex(q=>q.id===c);window.metros=v=>Math.round(v/(SP*K));
 window.prepara=async(D,carro)=>{let s=12345;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};CX=null;settings.car=id('r1');va(D.st,'r1',D.o||{});S.cd=.05;const h=D.hp?{s:metros(D.hp[0]),e:metros(D.hp[1]),dir:D.hp[2]}:hairpinsOf(S.trk)[D.h];window.HP=h;let n=0;while(S.car.ti<h.s+metros(D.m0||0)&&n++<120*200)tick(FIX);
  settings.car=id(carro);ensureCar();for(let i=0;i<14;i++){render(0);await new Promise(r=>setTimeout(r,60));}settings.car=id('r1');window.VER=id(carro);if('mudC' in S)S.mudC=null;S.car.a0s=S.car.a;
  const C=D.cam;CX={...C,lado:(C.dentro?1:-1)*h.dir,k:0};if(C.fija){CX.p=Pt((h.s+h.e)/2+metros(C.ade||0),(C.dentro?1:-1)*h.dir*C.off,C.y||.8);}};
 window.paso=(ticks)=>{for(let i=0;i<ticks;i++){tick(FIX);S.car.a0s+=angNorm(S.car.a-S.car.a0s)*.07;}};
 window.pinta=(k,dt)=>{CX.k=k;if(window.LODO!=null&&'mud' in S){S.mud=LODO;}settings.car=VER;render(dt);settings.car=id('r1');};};
