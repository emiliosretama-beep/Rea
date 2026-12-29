// «Gracias» (2500): el Lince R1 blanco (Gravazul 13, la última) en el túnel de Montecarlo. GAME=<estable 27.12-C> LIBS='{"lince":4}' FPS=30
const b={st:'montecarlo',car:'lince',mg:1.4,o:{season:'invierno',night:0,rain:0}},N={...b,o:{season:'invierno',night:1,rain:0}};
const M=+(process.env.MT||1318),c="(u,t)=>({modo:'sigue',e:[-6.6,1.4,.6],t:[4,.9,0],f:.9,r:0,m:0})",f="(u,t)=>({modo:'sigue',e:[7.4,.7,2.2],t:[0,.8,0],f:.8,r:0,m:0})";
module.exports={d1:{...b,m0:M,n:144,cam:c},n1:{...N,m0:M,n:144,cam:c},d2:{...b,m0:M,n:144,cam:f},n2:{...N,m0:M,n:144,cam:f}};
