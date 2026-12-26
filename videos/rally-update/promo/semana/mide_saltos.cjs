// Mide saltos reales del juego (sin dibujar): corre cada tramo con el piloto automático y apunta despegue, aterrizaje, metros en el aire y altura.
// node mide_saltos.cjs <tramo,tramo> <coche,coche>    PAR=1.3 (agresividad del piloto)
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js');
(async()=>{const st=process.argv[2].split(','),cars=process.argv[3].split(',');await Promise.all(st.map(async s=>{const {b,p}=await abre({dsf:1});
 const r=await p.evaluate(([s,cars,OP])=>{const out=[];const T=x=>Math.round(x*10)/10;for(const car of cars){va(s,car,OP[s]||{});S.cd=.05;let n=0,a=null;const L=[];
   while(n++<120*260){tick(FIX);const c=S.car;if(S.mode==='finish'||S.mode==='end'||S.done)break;if(c.air&&!a)a={m:c.ti*SP*K,x:c.x*K,y:c.y*K,h:c.h,mx:0,v:Math.hypot(c.vx,c.vy)*PX2KMH,t:n};
    if(a&&c.air)a.mx=Math.max(a.mx,c.h-S.W.H(c.x*K,c.y*K));if(a&&!c.air){const d=Math.hypot(c.x*K-a.x,c.y*K-a.y);if(d>9)L.push(`m${Math.round(a.m)}: ${T(d)}m ${T((n-a.t)*FIX)}s alto ${T(a.mx)} a ${Math.round(a.v)}km/h`);a=null;}}
   out.push(s+' '+car+' fin m'+Math.round(S.car.ti*SP*K)+' golpes '+(S.hits||0)+' modo '+S.mode+'\n   '+L.join('\n   '));}return out.join('\n');},[s,cars,{portugal:{season:'primavera'},finlandia:{season:'verano'}}]).catch(e=>s+' ERR '+e.message.slice(0,300));console.log(r);await b.close();}));})();
