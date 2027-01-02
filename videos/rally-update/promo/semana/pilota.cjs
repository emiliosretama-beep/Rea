// Piloto de rally para las tomas: entra abierto, un toque de freno de mano, UN solo derrape sostenido hasta el vértice y sale abriéndose a fondo.
// Sustituye al piloto del juego solo entre los metros 440 y 560 de bosque. PIL(p) devuelve la función de mandos; p sale de busca_pilota.cjs
module.exports=()=>{window.latDe=c=>{const R=S.trk,i=c.ti,a=R.as[i];return(-Math.sin(a)*(c.x-R.xs[i])+Math.cos(a)*(c.y-R.ys[i]))*K;};
window.PIL=p=>{const P=[[440,0],[466,p.E],[480,p.E],[p.mA,p.A],[p.mX,p.X],[550,0]],U=x=>x*x*(3-2*x),lat=m=>{if(m<=440||m>=550)return 0;let i=0;while(m>P[i+1][0])i++;return P[i][1]+(P[i+1][1]-P[i][1])*U((m-P[i][0])/(P[i+1][0]-P[i][0]));};let hb=0,st=0;
 return(I,m,c)=>{if(m<440||m>556)return I;const R=S.trk,v=Math.hypot(c.vx,c.vy)*PX2KMH,vd=Math.atan2(c.vy,c.vx),L=Math.min(p.L+v*.055,16),mt=m+L,i=Math.min(R.N-1,Math.round(mt/(SP*K))),a=R.as[i],l=lat(mt)/K,des=Math.atan2(R.ys[i]+Math.cos(a)*l-c.y,R.xs[i]-Math.sin(a)*l-c.x);
  const sl=angNorm(c.a-vd),e=angNorm(des-vd),der=m>p.mH&&m<p.mF,ref=der?-p.S*Math.min(1,(p.mF-m)/9):0;let s=clamp(p.kv*e+p.ks*angNorm(ref-sl)-p.kd*(c.av||0),-1,1);
  st+=clamp(s-st,-.11,.11);let hand=0;if(m>p.mH&&hb<p.tH&&sl>-p.S*.75){hand=1;hb+=FIX;st=Math.min(st,-.9);}
  const vm=m<p.mH?p.vE:p.vC,d=Math.max(0,p.mH-m);let gas=1,brake=0;if(m<p.mH){const vo=Math.sqrt(p.vE*p.vE+p.fr*d);if(v>vo+2)brake=1;if(v>vo-1)gas=0;}else if(m<p.mF&&v>p.vC)gas=0;if(hand)gas=0;if(der&&-sl>p.S*1.25)gas=Math.min(gas,.35);
  return{...I,steer:st,gas,brake,hand};};};
 window.NOTA=(o,cl)=>{let q=0,n=0,pv=0,cam=0,mx=0;for(const x of o){const [m,l,v,sl,s]=x;const r=m<482?0:m<489?-(m-482)/7:m<505?-1:m<515?-(515-m)/10:0;q+=Math.pow((sl-r*30)/10,2);if(m>478&&m<530&&Math.abs(s)>.96)q+=.9;if(Math.abs(l)>cl)q+=40*(Math.abs(l)-cl);if(m>478&&m<530&&Math.sign(s)!==pv&&Math.abs(s)>.25){cam++;pv=Math.sign(s);}n++;mx=Math.max(mx,-sl);}return q/n+cam*.35+n*.004+(mx>42?(mx-42)*.1:0);};};
