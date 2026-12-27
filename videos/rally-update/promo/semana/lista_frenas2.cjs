// ¿Frenas o le pisas? 2: las tres notas son un «seis». a: colinas m2007 en seco, a fondo; b: asfalto m2418, el piloto frena desde m2393; c: la misma de a, con lluvia: frena desde m2001 (a fondo se sale 5 m, prueba_curva.cjs)
const D="f=>{const c=S.car;(window.DATOS=window.DATOS||[]).push([Math.round(c.ti*SP*K),Math.round(Math.hypot(c.vx,c.vy)*PX2KMH),+(S.lastInp.brake||0)?1:0,S.hits||0,c.off?1:0]);}";
const V={season:'verano',night:0,rain:0},L={season:'verano',night:0,rain:1},FA="(i,m,c)=>m>1860&&m<2078?({...i,gas:1,brake:0,hand:0}):i";
const a={st:'colinas',car:'r1',q:4,mg:1.4,o:V,cada:D,manos:FA},b={st:'asfalto',car:'r1',q:4,mg:1.4,o:V,cada:D},c={st:'colinas',car:'r1',q:4,mg:1.4,o:L,cada:D};
module.exports={
f_a_cab:{...a,m0:1800,n:245,cab:1,ver:['nada']},f_b_cab:{...b,m0:2150,n:270,cab:1,ver:['nada']},f_c_cab:{...c,m0:1795,n:290,cab:1,ver:['nada']},
f_a_det:{...a,m0:1995,n:120,cam:{at:[7.4,6.4],la:[1.0,-.8],al:1.3,fov:1.05,ade:5}},f_a_fija:{...a,m0:1975,n:100,cam:{fija:[2030,-5.4,1.2,.95]}},
f_b_det:{...b,m0:2380,n:120,cam:{at:[7.0,6.0],la:[-1.2,-1.8],al:1.2,fov:1.05,ade:4}},f_b_fija:{...b,m0:2375,n:120,cam:{fija:[2436,5.4,1.4,1.0]}},
f_c_det:{...c,m0:1990,n:120,cam:{at:[7.4,6.4],la:[-1.0,.8],al:1.3,fov:1.05,ade:5}},f_c_fija:{...c,m0:1965,n:120,cam:{fija:[2030,-5.4,1.2,.95]}},
};
