// ¿Frenas o le pisas? Curvas y metros en DATOS-JUEGO-SERIE.md. q:4 = velocidad real. Cada toma guarda velocidad, metro, freno y golpes por cuadro en <toma>.datos.json
const V={season:'verano'},I={season:'invierno'},FA="(i,m,c)=>m>1100&&m<1420?({...i,gas:1,brake:0,hand:0}):i",FC="(i,m,c)=>m>1328&&m<1560?({...i,gas:1,brake:0,hand:0}):i";
const D="f=>{const c=S.car;(window.DATOS=window.DATOS||[]).push([Math.round(c.ti*SP*K),Math.round(Math.hypot(c.vx,c.vy)*PX2KMH),+(S.lastInp.brake||0)?1:0,S.hits||0,c.off?1:0]);}";
const a={st:'finlandia',car:'r2',q:4,o:V,cada:D,manos:FA},b={st:'finlandia',car:'r2',q:4,o:V,cada:D},c={st:'suecia',car:'r2',q:4,o:I,cada:D,manos:FC};
module.exports={
f_a_cab:{...a,m0:1010,n:300,cab:1,ver:['nada']},f_b_cab:{...b,m0:1290,n:300,cab:1,ver:['nada']},f_c_cab:{...c,m0:1240,n:270,cab:1,ver:['nada']},
f_a_det:{...a,m0:1215,n:120,cam:{at:[5.4,4.4],la:[1.0,-.8],al:.9,fov:1.18,ade:5}},f_a_fija:{...a,m0:1222,n:100,cam:{fija:[1282,5.2,1.1,.95]}},
f_b_det:{...b,m0:1500,n:120,cam:{at:[5.0,4.2],la:[-1.2,-1.8],al:.8,fov:1.1,ade:3}},f_b_fija:{...b,m0:1525,n:120,cam:{fija:[1583,7,1.9,1.0]}},
f_c_det:{...c,m0:1430,n:120,cam:{at:[5.4,4.4],la:[-1.0,.8],al:.9,fov:1.18,ade:5}},f_c_fija:{...c,m0:1432,n:100,cam:{fija:[1482,5,1.1,.95]}},
};
