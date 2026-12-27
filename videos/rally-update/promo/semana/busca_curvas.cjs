// Para «¿Frenas o le pisas?»: en cada curva de un tramo mide a cuánto llega y a cuánto baja el piloto del juego, y si a fondo se pasa limpia. node busca_curvas.cjs <coche> <season> <night> <rain> <tramo...>
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js');const [,,car,season,night,rain,...ST]=process.argv;
(async()=>{const J=[...ST];await Promise.all(Array(Math.min(4,ST.length)).fill(0).map(async()=>{const {b,p}=await abre({dsf:1});while(J.length){const st=J.shift();
 const r=await p.evaluate(([st,car,o])=>{let s=12345;const R0=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};Math.random=R0;window.MG=1.4;va(st,car,o);S.cd=.05;const I0=playerInput,m=()=>S.car.ti*SP*K,v=()=>Math.hypot(S.car.vx,S.car.vy)*PX2KMH,lat=()=>{const c=S.car,R=S.trk,a=R.as[c.ti];return Math.abs((-Math.sin(a)*(c.x-R.xs[c.ti])+Math.cos(a)*(c.y-R.ys[c.ti]))*K);};
  const N=(S.trk.notes||[]).filter(n=>n.sev||n.hair).map(n=>({m:n.s*K,e:(n.e||n.s)*K,k:(()=>{try{return noteKeys(n).join('+')}catch(e){return '?'}})()}));
  const snap=()=>structuredClone(Object.fromEntries(Object.entries(S.car).filter(([k,x])=>typeof x!=='function'&&x!==S.trk)));let n=0;const V=[],SN={};
  while(n++<120*230&&S.mode!=='finish'){tick(FIX);const q=m();V.push([q,v(),+(S.lastInp.brake||0)]);for(const c of N)if(!SN[c.m]&&q>c.m-75)SN[c.m]=snap();}
  const out=[];for(const c of N){const z=V.filter(x=>x[0]>c.m-75&&x[0]<c.e+25);if(!z.length||!SN[c.m])continue;const ent=Math.max(...z.map(x=>x[1])),mn=Math.min(...z.map(x=>x[1])),fr=z.filter(x=>x[2]).length;
   Object.assign(S.car,structuredClone(SN[c.m]));S.hits=0;S.mode='run';let off=0,ml=0,t=0,mv=999;playerInput=()=>({...I0(),gas:1,brake:0,hand:0});while(t++<120*9&&m()<c.e+60&&S.mode==='run'){tick(FIX);if(S.car.off)off++;ml=Math.max(ml,lat());mv=Math.min(mv,v());}playerInput=I0;
   out.push([Math.round(c.m),Math.round(c.e),c.k,Math.round(ent),Math.round(mn),fr,'fondo:'+(S.hits?'CHOCA':off>4?'SALE '+ml.toFixed(0)+'m':'pasa '+Math.round(mv))].join(' '));}
  return out;},[st,car,{season,night:+night,rain:+rain}]).catch(e=>['ERR '+e.message.slice(0,300)]);
 console.log('== '+st+' '+season+(+night?' noche':'')+(+rain?' lluvia':'')+'\n'+r.filter(x=>x.startsWith('ERR')||+x.split(' ')[3]>=125).join('\n'));}await b.close();}));})();
