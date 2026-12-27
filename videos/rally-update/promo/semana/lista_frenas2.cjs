// ¿Frenas o le pisas? 2. a: colinas m2007 en seco, a fondo; c: la misma con lluvia, el piloto frena desde m2001 (a fondo se sale 5 m, prueba_curva.cjs)
// j: salto grande de grecia (m1203) + izquierda 6 (m1243), frenando antes, desde m1185 hasta 120: pasa limpio; k: lo mismo a fondo, cortado antes de m1262, donde se sale (prueba_salto.cjs)
const D="f=>{const c=S.car;(window.DATOS=window.DATOS||[]).push([Math.round(c.ti*SP*K),Math.round(Math.hypot(c.vx,c.vy)*PX2KMH),+(S.lastInp.brake||0)?1:0,S.hits||0,c.off?1:0,c.air?1:0]);}";
const V={season:'verano',night:0,rain:0},L={season:'verano',night:0,rain:1},FA="(i,m,c)=>m>1860&&m<2078?({...i,gas:1,brake:0,hand:0}):i";
const VE="Math.hypot(c.vx,c.vy)*PX2KMH",ANTES=`(i,m,c)=>m<1130?i:m<1185?({...i,gas:1,brake:0,hand:0}):m<1207&&!window.FRENO?(${VE}>120?({...i,gas:0,brake:1,hand:0}):(window.FRENO=1,{...i,gas:.6,brake:0,hand:0})):m<1244?({...i,gas:.6,brake:0,hand:0}):i`,FONDO="(i,m,c)=>m<1130?i:({...i,gas:1,brake:0,hand:0})";
const a={st:'colinas',car:'r1',q:4,mg:1.4,o:V,cada:D,manos:FA},c={st:'colinas',car:'r1',q:4,mg:1.4,o:L,cada:D},j={st:'grecia',car:'r1',q:4,mg:1.4,o:V,cada:D,manos:ANTES},k={...j,manos:FONDO};
module.exports={
f_a_cab:{...a,m0:1800,n:245,cab:1,ver:['nada']},f_c_cab:{...c,m0:1795,n:290,cab:1,ver:['nada']},
f_a_det:{...a,m0:1995,n:120,cam:{at:[7.4,6.4],la:[1.0,-.8],al:1.3,fov:1.05,ade:5}},f_a_fija:{...a,m0:1975,n:100,cam:{fija:[2030,-5.4,1.2,.95]}},
f_c_det:{...c,m0:1990,n:120,cam:{at:[7.4,6.4],la:[-1.0,.8],al:1.3,fov:1.05,ade:5}},f_c_fija:{...c,m0:1965,n:120,cam:{fija:[2030,-5.4,1.2,.95]}},
f_j_cab:{...j,m0:960,n:320,cab:1,ver:['nada']},f_j_det:{...j,m0:1155,n:125,cam:{at:[7.4,6.4],la:[-1.0,.8],al:1.3,fov:1.05,ade:5}},
f_j_fija:{...j,m0:1165,n:132,cam:{fija:[1262,-4.7,1.0],fov:.95}},f_j_lado:{...j,m0:1170,n:115,cam:{at:[1.5,-2.5],la:[8.5,7.5],al:-.2,fov:.95,ade:0,dy:.4}},
f_k_det:{...k,m0:1150,n:98,cam:{at:[6.4,5.2],la:[1.2,-1.0],al:1.0,fov:1.12,ade:5}},
f_k_fija:{...k,m0:1150,n:98,cam:{fija:[1226,4.6,.8],fov:.95}},f_k_lado:{...k,m0:1165,n:85,cam:{at:[1.5,-2.5],la:[8.5,7.5],al:-.6,fov:.95,ade:0,dy:.4}},
};
