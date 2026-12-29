// «Necesito su ayuda» (La gente decide 1): el Lince R1 en Alemania de día, en cámaras de tele. GAME=<DEV 29.12-Z> LIBS='{"lince":"lince:3"}' FPS=30
// Recorrido seguido del metro 1548 al 2250 y la meta (2689); los cortes siguen el paso real del coche. A y B usan el mismo tramo (m1995 a 2131)
const b={st:'asfalto',car:'lince',mg:1.4,o:{season:'verano',night:0,rain:0}};
const P=(m,l,h,f,r=0,m1=.6,lag=.8)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.65,0],f:${f},r:${r},lag:${lag},m:${m1}})`;
module.exports={
g1:{...b,m0:1548,n:90,cam:"(u,t)=>({modo:'sigue',e:[7.8-1.4*u,.6,2.8-1.6*u],t:[0,.8,0],f:.7,r:-3,m:1.1})"},
g2:{...b,m0:1604,n:90,cam:P(1652,5.4,1.1,'.5+.4*u')},
g3:{...b,m0:1662,n:105,cam:"(u,t)=>({modo:'sigue',e:[-4,26-4*u,-16],t:[5,0,0],f:.6,r:0,m:1})"},
g4:{...b,m0:1735,n:105,cam:P(1806,-5.2,1.0,'.38+.46*u')},
g5:{...b,m0:1820,n:96,cam:"(u,t)=>({modo:'via',e:[-8.4,.95,1.4],t:[0,.9,0],f:.76,r:0,m:1.2})"},
g6:{...b,m0:1885,n:105,cam:P(1962,5.6,1.2,'.36+.4*u')},
g7:{...b,m0:1948,n:90,cam:"(u,t)=>({modo:'sigue',e:[5.8,.7,-4.4+1.4*u],t:[-.2,.62,0],f:.78,r:0,m:1})"},
a1:{...b,m0:1990,n:84,cam:P(2036,-5.0,.9,'.48+.42*u')},
a2:{...b,m0:2036,n:96,cam:"(u,t)=>({modo:'via',e:[-7.8,.85,-1.5],t:[0,.9,0],f:.76,r:0,m:1.3})"},
c1:{...b,m0:2120,n:105,cam:P(2204,4.8,1.0,'.36+.46*u')},
c2:{...b,m0:2210,n:90,cam:"(u,t)=>({modo:'sigue',e:[8.6-1.4*u,.75,-3+2.2*u],t:[0,.8,0],f:.62,r:0,m:1})"},
c3:{...b,m0:2560,n:96,cam:P(2702,-3.6,1.0,'.24+.34*u')},
};
