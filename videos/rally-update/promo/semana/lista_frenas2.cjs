// ¿Frenas o le pisas? 2. a: vallserena m1764, derecha 6, en seco y a fondo con buena trazada (LIN: entra por fuera, corta por dentro); c: la misma con lluvia, el piloto frena.
// Elegida con prueba_trazadas.cjs: a fondo pasan 43 de 96 trazadas en seco y 1 de 96 con lluvia. (En colinas m2007 con lluvia pasaban 37: ahí no era verdad que te sales.)
// j: salto grande de grecia (m1203) + izquierda 6 (m1243), frenando antes, desde m1185 hasta 120: pasa limpio; k: lo mismo a fondo, cortado antes de m1262, donde se sale (prueba_salto.cjs)
const D="f=>{const c=S.car;(window.DATOS=window.DATOS||[]).push([Math.round(c.ti*SP*K),Math.round(Math.hypot(c.vx,c.vy)*PX2KMH),+(S.lastInp.brake||0)?1:0,S.hits||0,c.off?1:0,c.air?1:0]);}";
const V={season:'verano',night:0,rain:0},L={season:'verano',night:0,rain:1};
// a fondo desde m1690 siguiendo una trazada; el volante va suavizado para que se vea como lo llevaría una persona
const LIN="(i,m,c)=>{if(m<1690)return i;const A=1764,B=1787,ad=6,R=S.trk,v=Math.hypot(c.vx,c.vy)*PX2KMH,i2=q=>Math.max(1,Math.min(R.N-2,Math.round(q/(SP*K)))),gi=Math.sign(angNorm(R.as[i2(B)]-R.as[i2(A)])),L=q=>q<A-ad-12?2*Math.min(1,Math.max(0,(q-1700)/25)):q<A-ad+6?2-4.8*(q-(A-ad-12))/18:q<(A+B)/2+4?-2.8:q<B+14?-2.8+4*(q-(A+B)/2-4)/(B+14-(A+B)/2-4):1.2,q=m+11+v*.05,k=i2(q),g=R.as[k],l=-gi*L(q)/K,e=angNorm(Math.atan2(R.ys[k]+Math.cos(g)*l-c.y,R.xs[k]-Math.sin(g)*l-c.x)-c.a),s=Math.max(-1,Math.min(1,e*4));window.ST0=window.ST0==null?i.steer:ST0+(s-ST0)*.22;return m<1840?{...i,steer:ST0,gas:1,brake:0,hand:0}:i;}";
const VE="Math.hypot(c.vx,c.vy)*PX2KMH",ANTES=`(i,m,c)=>m<1130?i:m<1185?({...i,gas:1,brake:0,hand:0}):m<1207&&!window.FRENO?(${VE}>120?({...i,gas:0,brake:1,hand:0}):(window.FRENO=1,{...i,gas:.6,brake:0,hand:0})):m<1244?({...i,gas:.6,brake:0,hand:0}):i`,FONDO="(i,m,c)=>m<1130?i:({...i,gas:1,brake:0,hand:0})";
const a={st:'vallserena',car:'r1',q:4,mg:1.4,o:V,cada:D,manos:LIN},c={st:'vallserena',car:'r1',q:4,mg:1.4,o:L,cada:D},j={st:'grecia',car:'r1',q:4,mg:1.4,o:V,cada:D,manos:ANTES},k={...j,manos:FONDO};
module.exports={
f_a_cab:{...a,m0:1555,n:235,cab:1,ver:['nada']},f_c_cab:{...c,m0:1565,n:265,cab:1,ver:['nada']},
f_a_det:{...a,m0:1692,n:135,cam:{at:[7.4,6.4],la:[1.0,-.8],al:1.3,fov:1.05,ade:5}},f_a_fija:{...a,m0:1692,n:125,cam:{fija:[1785,-5.4,1.2,.95]}},
f_c_det:{...c,m0:1745,n:120,cam:{at:[7.4,6.4],la:[-1.0,.8],al:1.3,fov:1.05,ade:5}},f_c_fija:{...c,m0:1720,n:120,cam:{fija:[1785,-5.4,1.2,.95]}},
f_j_cab:{...j,m0:960,n:320,cab:1,ver:['nada']},f_j_det:{...j,m0:1155,n:125,cam:{at:[7.4,6.4],la:[-1.0,.8],al:1.3,fov:1.05,ade:5}},
f_j_fija:{...j,m0:1165,n:132,cam:{fija:[1262,-4.7,1.0],fov:.95}},f_j_lado:{...j,m0:1170,n:115,cam:{at:[1.5,-2.5],la:[8.5,7.5],al:-.2,fov:.95,ade:0,dy:.4}},
f_k_det:{...k,m0:1150,n:98,cam:{at:[6.4,5.2],la:[1.2,-1.0],al:1.0,fov:1.12,ade:5}},
f_k_fija:{...k,m0:1150,n:98,cam:{fija:[1226,4.6,.8],fov:.95}},f_k_lado:{...k,m0:1165,n:85,cam:{at:[1.5,-2.5],la:[8.5,7.5],al:-.6,fov:.95,ade:0,dy:.4}},
};
