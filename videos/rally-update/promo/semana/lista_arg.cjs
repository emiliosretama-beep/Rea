// ARGENTINA (TC25 a TC27). Juego: DEV 31.12-B (GAME=/home/user/videos-tmp/juego31b/index.html). Luz del propio juego, sin D.luz ni cine_post.
const Q=(m,l,h,f,sh=2,lag=.35)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.6,0],f:${f},r:1.1*Math.sin(t*1.7),lag:${lag},m:${sh}})`;   // entre el público
const H=(m,l,h,f,lag=.9)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[0,.3,0],f:${f},r:0,lag:${lag},m:.5})`;   // lejos o desde lo alto
const J=(e,t,f,m=.6)=>`(u,t)=>({modo:'sigue',e:[${e}],t:[${t}],f:${f},r:0,m:${m}})`;
const v={mg:1.35,o:{season:'verano',night:0,rain:0},car:'yarara1',fuera:1};
const C={...v,st:'condor'},U={...v,st:'giulio'};
module.exports={
// Paso del Cóndor
c1:{...C,m0:285,n:66,cam:Q(372,-2.9,1.1,'.95')},          // sale por el arco de roca
c2:{...C,m0:2016,n:66,cam:H(2000,26,5,'.75')},            // puente 3, desde la ladera
c3:{...C,m0:2016,n:66,cam:H(2062,24,3,'.95')},            // puente 3, desde el fondo de la quebrada
c4:{...C,m0:1850,n:72,cam:H(1878,-20,9,'.85')},           // horquilla con 61 personas
c5:{...C,m0:752,n:60,cam:Q(806,-3.4,1.0,'1.0')},          // salto
c6:{...C,m0:410,n:66,cam:J('-8.2,2.5,0','4,1.0,0','1.02')},
c7:{...C,m0:2290,n:66,cam:Q(2352,4.6,1.5,'.9')},          // peñas de la meta
c8:{...C,m0:1420,n:72,cam:J('-7.6,2.2,0','5,1.2,0','1.0')}, // entra al puente 1
c9:{...C,m0:1725,n:66,cam:Q(1802,3.2,1.5,'.85')},         // sale del puente 2 entre torres
c10:{...C,m0:1140,n:66,cam:H(1200,20,6,'.85')},           // cornisa
// Cuesta Giulio
g1:{...U,m0:1040,n:66,cam:Q(1100,2.6,1.0,'1.0')},         // la peña que se asoma
g2:{...U,m0:1305,n:66,cam:Q(1368,-2.7,.9,'.95')},         // vado
g3:{...U,m0:470,n:66,cam:J('-8.2,2.5,0','4,1.0,0','1.02')},
g4:{...U,m0:1915,n:60,cam:Q(1978,-3.3,1.0,'1.0')},        // salto
g5:{...U,m0:2940,n:66,cam:Q(2998,4.4,1.5,'.9')},          // llegada, 70 personas
g6:{...U,m0:2650,n:72,cam:H(2690,-18,7,'.85')},
};
