// ARGENTINA «¿Qué país es?»: prueba del gancho y de la bandera. GAME=juego31b LISTA=./lista_arg2.cjs FPS=30
const fs=require('fs'),f=k=>__dirname+'/pro_arg/'+k+'.json',M=(...k)=>{const q=k.find(q=>fs.existsSync(f(q)));return q?require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(f(q))).D):undefined;};
const v={mg:1.4,o:{season:'verano',night:0,rain:0},car:'yarara1',fuera:1},ss='const s=(a,b)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q);};';
const J3=`(u,t)=>({modo:'via',e:[-8.2,.4,3.0],t:[4,.8,0],f:.98,r:0,m:.6,lag:.8})`;
module.exports={
// al ras, cruzado entre las peñas de la cornisa; sin banderas de 1100 a 1300
a:{...v,st:'condor',manos:M('co1d','co1'),m0:1166,n:84,cam:`(u,t)=>({modo:'ras',e:[-3.4+1.2*t,.55,3.2-.5*t],t:[.6,.62,0],f:1.25,r:1.2*Math.sin(t*1.5),m:.5,lag:.6})`},
a2:{...v,st:'condor',manos:M('co1d','co1'),m0:1166,n:84,cam:`(u,t)=>({modo:'ras',e:[5.2-1.0*t,.5,-2.8+.3*t],t:[-.6,.62,0],f:1.2,r:1.2*Math.sin(t*1.5),m:.5,lag:.6})`},
// pista 1: la cornisa desde el aire
b:{...v,st:'condor',manos:M('co1d','co1'),m0:1140,n:78,cam:`(u,t)=>({modo:'pista',e:[1204,17-1.5*t,9-.8*t],t:[3,0,0],f:.9,r:2,lag:.8,m:.3})`},
// pista 2: piedras de granito y la peña que se asoma; sin banderas de 800 a 1400
c:{...v,st:'giulio',manos:M('gi1'),m0:1020,n:78,cam:`(u,t)=>({modo:'via',e:[-8.5,.6,2.3],t:[5,1.0,0],f:1.08,r:0,m:.6,lag:.8})`},
c2:{...v,st:'giulio',manos:M('gi1'),m0:1030,n:78,cam:`(u,t)=>({modo:'via',e:[10.5-.8*t,1.3,.9],t:[0,.9,0],f:1.05,r:0,m:.7,lag:.8})`},
// pista 3: el puente colgante; la cámara se queda y sube a la bandera
d:{...v,st:'condor',manos:M('co2','co1d'),m0:1416,n:156,cam:`(u,t)=>{${ss}const g=s(1.9,3.3);return {modo:'via',e:[-8.2-6*s(1.2,3),.5-.3*g,3.6-.6*g],t:[3.5,.1,0],f:.86-.5*s(2.1,4.4),r:0,m:.5*(1-g)+.08,lag:.8,ban:1498,bw:g,bh:.2};}`},
// más opciones
a3:{...v,st:'condor',manos:M('co1d','co1'),m0:1150,n:84,cam:`(u,t)=>({modo:'via',e:[10-1.9*t,-.5+.3*t,.75],t:[0,.75,0],f:1.0,r:1.2*Math.sin(t*1.5),m:.7,lag:.8})`},
a4:{...v,st:'condor',manos:M('co1d','co1'),m0:1196,n:84,cam:`(u,t)=>({modo:'via',e:[9.5-1.7*t,.6-.3*t,.75],t:[0,.75,0],f:1.0,r:1.2*Math.sin(t*1.5),m:.7,lag:.8})`},
c3:{...v,st:'giulio',manos:M('gi1'),m0:1040,n:78,cam:`(u,t)=>({modo:'pista',e:[1112,11-.8*t,7-.6*t],t:[3,0,0],f:.95,r:-2,lag:.8,m:.3})`},
c4:{...v,st:'giulio',m0:610,n:78,cam:`(u,t)=>({modo:'via',e:[-8.5,-.5,2.6],t:[5,1.0,0],f:1.08,r:0,m:.6,lag:.8})`},
c5:{...v,st:'giulio',m0:862,n:78,cam:`(u,t)=>({modo:'via',e:[-8.5,-.5,2.6],t:[5,1.0,0],f:1.08,r:0,m:.6,lag:.8})`},
h:{...v,st:'condor',manos:M('co3'),m0:1826,n:96,cam:`(u,t)=>({modo:'pista',e:[1880,-17+1.2*t,7.5-.7*t],t:[0,.3,0],f:.9,r:0,lag:.8,m:.4})`},
// la fiesta, después de la bandera
k:{...v,st:'condor',manos:M('co4'),m0:300,n:66,cam:`(u,t)=>({modo:'via',e:[-8.5,-.3,1.0],t:[4,2.3-.5*t,0],f:1.12,r:0,m:.6,lag:.8})`},        // pasa debajo del arco con la bandera
k2:{...v,st:'condor',manos:M('co4'),m0:300,n:66,cam:`(u,t)=>({modo:'pista',e:[352,-2.4,1.3],t:[0,1.2,0],f:1.15,r:0,lag:.7,m:.8})`},
j:{...v,st:'condor',manos:M('co5'),m0:758,n:72,cam:`(u,t)=>({modo:'pista',e:[812,-2.6,.9],t:[0,.6,0],f:1.05,r:1,lag:.6,m:1})`},              // salto, de frente
j2:{...v,st:'condor',manos:M('co5'),m0:758,n:72,cam:`(u,t)=>({modo:'via',e:[-7,.4,1.5],t:[4,1.0,0],f:1.1,r:0,m:.8,lag:.8})`},
i:{...v,st:'condor',manos:M('co6'),m0:1996,n:84,cab:1,cam:"(u,t)=>({e:[-.35,1.08,-.05],t:[1.2,.86,-.2],f:1.25,r:0,m:1.2})"},                                                                                       // ojos del piloto en el puente 3
g:{...v,st:'giulio',manos:M('gi2'),m0:2896,n:78,cam:`(u,t)=>({modo:'via',e:[-8.5,-.4,2.3],t:[5,1.2,0],f:1.08,r:0,m:.6,lag:.8})`},            // llegada entre árboles de otoño
g7:{...v,st:'giulio',manos:M('gi2'),m0:2900,n:78,cam:`(u,t)=>({modo:'via',e:[10.5-1.4*t,.5,1.0],t:[0,.9,0],f:1.0,r:0,m:.7,lag:.8})`},
z:{...v,st:'condor',m0:2270,n:126,cam:`(u,t)=>({modo:'via',e:[-9-1.2*t,0,2.6+.5*t],t:[6,1.6,0],f:1.1,r:0,m:.5,lag:.8})`},                   // meta entre peñas llenas de gente
// la buena del puente: la cámara se frena antes de la segunda torre y sube a la bandera, con el sol detrás
d2:{...v,st:'condor',manos:M('co2'),m0:1416,n:160,cam:`(u,t)=>{${ss}const g=s(2.0,3.2);return {modo:'via',tope:1479,e:[-8.2,.5-.3*g,3.4-1.0*g],t:[3.5,.1,0],f:.88-.42*s(2.2,5.3),r:0,m:.5*(1-g)+.1,lag:.8,ban:1498,bw:g,bh:.3};}`},
// Vado del Tala (desde la DEV 31.12-D, con el puente colgante 1246-1284 y los puentes abiertos por abajo): GAME=juego31c
t1:{...v,st:'tala',manos:M('ta1'),m0:738,n:66,cam:`(u,t)=>({modo:'pista',e:[792,-2.2,.8],t:[0,.6,0],f:1.05,r:0,lag:.7,m:.8})`},               // cruza el río de frente
t2:{...v,st:'tala',manos:M('ta1'),m0:736,n:66,cam:`(u,t)=>({modo:'pista',e:[772,7.5,.9],t:[0,.6,0],f:1.0,r:0,lag:.7,m:.8})`},                // de lado, a ras del agua
t3:{...v,st:'tala',manos:M('ta2'),m0:1228,n:66,cam:`(u,t)=>({modo:'pista',e:[1258,-24,2.2],t:[0,.2,0],f:.95,r:0,lag:.5,m:.4})`},             // el puente desde el río
t4:{...v,st:'tala',manos:M('ta2'),m0:1228,n:66,cam:`(u,t)=>({modo:'pista',e:[1262,20,1.6],t:[0,.2,0],f:1.0,r:0,lag:.5,m:.4})`},
t5:{...v,st:'tala',manos:M('ta2'),m0:1214,n:66,cam:J3},
n3:{...v,st:'condor',manos:M('co6'),m0:2018,n:66,cam:`(u,t)=>({modo:'pista',e:[2057,13,2.5],t:[0,.2,0],f:1.05,r:0,lag:.5,m:.3})`},           // puente 3 del Cóndor desde el fondo de la quebrada
u1:{...v,st:'tala',m0:738,n:66,cam:`(u,t)=>({modo:'via',e:[10.5-1.2*t,.7,.95],t:[-.5,.9,0],f:1.05,r:0,m:.8,lag:.8})`},       // la cortina de agua detrás del carro
u2:{...v,st:'tala',m0:738,n:66,cam:`(u,t)=>({modo:'via',e:[-7.2,-.9,1.3],t:[4,1,0],f:1.1,r:0,m:.8,lag:.8})`},
u3:{...v,st:'tala',m0:1222,n:72,cam:`(u,t)=>({modo:'pista',e:[1266,-27+1.5*t,13-.6*t],t:[2,-1.2,0],f:.95,r:0,lag:.4,m:.3})`},  // el puente sobre el río, un poco desde arriba
u4:{...v,st:'tala',manos:M('ta2'),m0:1222,n:72,cam:`(u,t)=>({modo:'pista',e:[1290,-19,15-1.2*t],t:[0,-1.5,0],f:1.0,r:0,lag:.5,m:.3})`},
};
