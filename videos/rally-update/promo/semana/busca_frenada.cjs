// Curvas cerradas tras una recta: con cada coche, a cuánto llega, cuál es el último punto donde frenar a tope todavía salva la curva y qué pasa si frenas más tarde o vas a fondo. GAME=<html> node busca_frenada.cjs <coche> <season> <night> <rain> <velocidad mínima> <tramo...>
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js');const [,,car,season,night,rain,VM,...ST]=process.argv;
(async()=>{const J=[...ST];await Promise.all(Array(Math.min(4,ST.length)).fill(0).map(async()=>{const {b,p}=await abre({dsf:1});while(J.length){const st=J.shift();
 const r=await p.evaluate(([st,car,o,VM])=>{let s=12345;Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};window.MG=1.4;va(st,car,o);S.cd=.05;const I0=playerInput,m=()=>S.car.ti*SP*K,v=()=>Math.hypot(S.car.vx,S.car.vy)*PX2KMH,R=S.trk,lat=()=>{const c=S.car,a=R.as[c.ti];return Math.abs((-Math.sin(a)*(c.x-R.xs[c.ti])+Math.cos(a)*(c.y-R.ys[c.ti]))*K);};
  const N=(R.notes||[]).filter(n=>n.hair||(n.sev&&n.sev<=3)).map(n=>({A:n.s*K,B:(n.e||n.s)*K,k:noteKeys(n).join('+')}));const CO=(R.corners||[]).map(c=>({A:c.s*SP*K,B:c.e*SP*K}));for(const c of N){const q=CO.find(x=>Math.abs(x.A-c.A)<9);if(q)Object.assign(c,q);}
  const snap=()=>structuredClone(Object.fromEntries(Object.entries(S.car).filter(([k,x])=>typeof x!=='function'&&x!==R)));const SN={};let n=0;while(n++<120*240&&S.mode!=='finish'){tick(FIX);for(const c of N)if(!SN[c.A]&&m()>c.A-170){SN[c.A]=snap();}}
  const out=[];for(const c of N){if(!SN[c.A])continue;
   const uno=(D,V)=>{Object.assign(S.car,structuredClone(SN[c.A]));S.hits=0;S.mode='run';let off=0,ml=0,t=0,ve=0,f=0,vA=0,suelto=0;playerInput=()=>{const i=I0(),q=m();if(q<c.A-D)return {...i,gas:1,brake:0,hand:0};if(!f){f=1;ve=v();}if(!suelto&&v()>V)return {...i,gas:0,brake:1,hand:0};suelto=1;return i;};
    while(t++<120*14&&m()<c.B+35&&S.mode==='run'){tick(FIX);if(S.car.off)off++;if(m()<=c.A)vA=v();if(m()>c.A-15)ml=Math.max(ml,lat());if(S.hits)break;}playerInput=I0;return {ok:!S.hits&&off<=4,ch:S.hits,ml,ve,vA};};
   const mejor=D=>{let b=null;for(const V of [35,45,55,65,75,90,105]){const r=uno(D,V);r.V=V;if(r.ok&&(!b||!b.ok||r.ml<b.ml))b=r;else if(!b||(!b.ok&&r.ml<b.ml))b=r;}return b;};
   let ult=0,v0=0;for(let D=120;D>=0;D-=10){const r=mejor(D);if(r.ok){ult=D;v0=r.ve;}else if(ult)break;}
   if(!ult||v0<VM)continue;const t=[10,20,30].map(x=>{const r=ult-x>=0?mejor(ult-x):null;return r?`-${x}m:${r.ch?'CHOCA':r.ok?'pasa':'SALE '+r.ml.toFixed(0)+'m'}`:'';}).join(' ');const fo=uno(-999,0);
   out.push(`m${Math.round(c.A)}-${Math.round(c.B)} ${c.k} | llega a ${Math.round(v0)}, ultimo punto de frenada ${ult} m | ${t} | a fondo ${fo.ch?'CHOCA':fo.ok?'pasa':'SALE '+fo.ml.toFixed(0)+'m'}`);}
  return out;},[st,car,{season,night:+night,rain:+rain},+VM]).catch(e=>['ERR '+e.message.slice(0,300)]);
 console.log('== '+st+'\n'+r.join('\n'));}await b.close();}));})();
