// Súbito Imperio en acción (tomas.cjs, GAME=<index.html de la 27.12-C>): tierra de lado, nieve, pasada a tope y salto
const D="f=>{const c=S.car;(window.DATOS=window.DATOS||[]).push([+(c.ti*SP*K).toFixed(2),Math.round(Math.hypot(c.vx,c.vy)*PX2KMH),+(S.lastInp.brake||0)?1:0,S.hits||0,c.off?1:0,c.air?1:0,Math.round(angNorm(c.a-Math.atan2(c.vy,c.vx))*57.3)]);}";
const PIL=require('./pilota_curva.json'),b={car:'subito',q:4,mg:1.4,cada:D},V={season:'verano',night:0,rain:0},O={season:'otono',night:0,rain:0},I={season:'invierno',night:0,rain:0};
module.exports={
x_tierra:{...b,st:'bosque',o:O,pil:PIL.oto,m0:468,n:120,cam:{fija:[496,7,1.1],fov:.95}},
// x_tierra2 y x_nieve: por el lado de fuera. Por el de dentro, con 6 grados de balanceo en la pendiente, la defensa se mete en el suelo (mide_hundido.cjs; lo vio Emilio)
x_tierra2:{...b,st:'bosque',o:O,pil:PIL.oto,m0:486,n:72,cam:{at:[-5.2,-5.2],la:[-2.4,-2.7],al:1.25,fov:.95,ade:.1}},
x_nieve:{...b,st:'bosque',o:I,pil:PIL.inv,m0:485,n:78,cam:{at:[-5.2,-5.2],la:[-2.4,-2.7],al:1.25,fov:.95,ade:.1}},
x_nieve2:{...b,st:'suecia',o:I,m0:770,n:120,cam:{fija:[866,4.4,.8],fov:.95}},
x_pase:{...b,st:'finlandia',o:V,m0:690,n:120,cam:{fija:[762,5.0,.7],fov:.9}},
x_pase2:{...b,st:'finlandia',o:V,m0:690,n:70,cam:{at:[6.6,5.6],la:[1.4,-1.2],al:.75,fov:1.18,ade:5}},
x_salto:{...b,st:'bosque',o:O,m0:905,n:110,cam:{fija:[966,4.6,.8],fov:.95}},
x_salto2:{...b,st:'bosque',o:O,m0:925,n:85,cam:{at:[1.5,-2.5],la:[8.2,7.2],al:-.4,fov:.95,ade:0,dy:.4}},
x_cab:{...b,st:'suecia',o:I,m0:2640,n:45,cab:1,ver:['nada']},
};
