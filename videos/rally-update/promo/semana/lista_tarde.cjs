// Reel 1, «Tu amigo frena 10 metros tarde»: riudecanyes m1224, «Izquierda 3», mismo conductor (pilota_tarde.cjs) y solo cambia dónde frena: b_ a 20 m (LIBS subito:2, azul), t_ a 10 m (LIBS subito:1, rojo).
const D="f=>{const c=S.car,R=S.trk,a=R.as[c.ti];(window.DATOS=window.DATOS||[]).push([+(c.ti*SP*K).toFixed(1),Math.round(Math.hypot(c.vx,c.vy)*PX2KMH),+(S.lastInp.brake||0)?1:0,S.hits||0,c.off?1:0,+((-Math.sin(a)*(c.x-R.xs[c.ti])+Math.cos(a)*(c.y-R.ys[c.ti]))*K).toFixed(1),Math.round(angNorm(c.a-Math.atan2(c.vy,c.vx))*57.3)]);}";
const src=require('./pilota_tarde.cjs'),P={V:75,h0:-6,hl:10,fu:1.5,de:-1.5,sa:1.2,mi:9,G:3.2,sm:.12,ga:0},man=o=>`(${src})(${JSON.stringify({...P,...o})})`;
const x={st:'riudecanyes',car:'subito',q:4,mg:1.4,o:{season:'verano',night:0,rain:0},cada:D,ya:1},b={...x,manos:man({D:20})},t={...x,manos:man({D:10,para:1})};
const F={fija:[1253,10.8,1.15],fov:.88},AL={fija:[1194,-.5,13],mira:[1237,3,0],fov:.78};
module.exports={
b_fija:{...b,m0:1180,n:125,cam:F},t_fija:{...t,m0:1180,n:125,cam:F},
b_cab:{...b,m0:1080,n:150,cab:1,ver:['nada']},t_cab:{...t,m0:1080,n:160,cab:1,ver:['nada']},
t_llega:{...t,m0:1085,n:110,cam:{at:[-7.2,-5.8],la:[2.6,-1.9],al:.75,fov:1.05,ade:-.3}},
t_lado:{...t,m0:1092,n:95,cam:{at:[-5.4,-2.4],la:[-5.6,-6.2],al:.7,fov:1.12,ade:[0,.3]}},
t_det:{...t,m0:1212,n:80,cam:{at:[-6.4,-6.4],la:[-3.6,-3.6],al:1.2,fov:1.0,ade:.2}},
b_det:{...b,m0:1198,n:95,cam:{at:[-5.4,-5.4],la:[-3.2,-3.2],al:1.0,fov:1.0,ade:.4}},
// hasta 1262: después conduce el piloto del juego (a fondo se abría y pisaba la tierra en m1302)
b_sigue:{...b,manos:man({D:20,hasta:1262}),m0:1244,n:180,cam:{at:[-6.8,-5.6],la:[-2.6,1.8],al:1.0,fov:1.0,ade:-.2}},
dos:{...t,m0:1176,n:130,cam:AL,doble:{manos:man({D:20}),lib:2,fin:1330}},
};
