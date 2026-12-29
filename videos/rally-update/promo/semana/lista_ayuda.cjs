// «Necesito su ayuda» (La gente decide 1): recorrido de Montecarlo de noche, con bengalas, en cámaras de tele. GAME=<DEV 29.12-Z> LIBS='{"lince":"lince:3"}'
// Toma seguida del metro 1862 a la meta (35 s); los cortes siguen el recorrido real del coche. A y B usan el mismo tramo (m2295 a 2420)
const b={st:'montecarlo',car:'lince',mg:1.4,o:{season:'invierno',night:1,rain:0}};
const P=(m,l,h,f,r=0,m1=.6,lag=.8)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.65,0],f:${f},r:${r},lag:${lag},m:${m1}})`;
module.exports={
h1:{...b,m0:1872,n:84,cam:"(u,t)=>({modo:'sigue',e:[7.6-1.5*u,.6,2.9-1.2*u],t:[0,.8,0],f:.74,r:-3,m:1.1})"},
h2:{...b,m0:1914,n:90,cam:P(1951,6.2,2.6,'.8-.18*u')},
h3:{...b,m0:1960,n:84,cam:"(u,t)=>({modo:'sigue',e:[7.4-1.2*u,.85,2.6-1.4*u],t:[0,.75,0],f:.66,r:0,m:1})"},
h4:{...b,m0:2005,n:90,cam:P(2050,5.6,1.3,'.5+.4*u')},
h5:{...b,m0:2062,n:90,cam:"(u,t)=>({modo:'sigue',e:[-3,24-5*u,-15],t:[4,0,0],f:.6,r:0,m:1})"},
h6:{...b,m0:2119,n:96,cam:P(2160,-5.0,1.0,'.5+.4*u')},
h7:{...b,m0:2190,n:120,cam:P(2262,-7.5,1.6,'.36+.34*u')},
h8:{...b,m0:2244,n:78,cam:"(u,t)=>({modo:'sigue',e:[5.6,.7,-4.6+1.2*u],t:[-.3,.6,0],f:.78,r:0,m:1})"},
a1:{...b,m0:2280,n:75,cam:P(2322,-5.2,1.0,'.52+.35*u')},
a2:{...b,m0:2335,n:90,cam:"(u,t)=>({modo:'via',e:[-8.6,.9,1.5],t:[0,.9,0],f:.74,r:0,m:1.2})"},
c1:{...b,m0:2427,n:96,cam:P(2488,4.8,1.0,'.42+.42*u')},
c2:{...b,m0:2516,n:96,cam:"(u,t)=>({modo:'sigue',e:[8.4-1.5*u,.8,-2.8+2*u],t:[0,.8,0],f:.62,r:0,m:1})"},
c3:{...b,m0:2596,n:84,cam:P(2694,-3.8,1.0,'.30+.3*u')},
};
