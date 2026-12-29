// «Necesito su ayuda» (La gente decide 1): el Lince R1 en Alemania de día con el conductor pro (traza_pro.cjs), en cámaras de tele. GAME=<DEV 29.12-Z> LIBS='{"lince":4}' FPS=30 (4 = Gravazul 13, la última, «Gana en Amateur»; va el número, no «lince:3»)
// Recorrido seguido del metro 1500 al 2231 y la meta (2689). A y B usan la misma salida de horquilla (m1968 a 2067, de 58 a 142 km/h)
const pro=JSON.parse(require('fs').readFileSync(__dirname+'/pro_asfalto_lince.json')).D,manos=require('./traza_pro.cjs').manos(pro);
const b={st:'asfalto',car:'lince',mg:1.4,o:{season:'verano',night:0,rain:0},manos};
const P=(m,l,h,f,r=0,m1=.6,lag=.8)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.65,0],f:${f},r:${r},lag:${lag},m:${m1}})`;
module.exports={
h1:{...b,m0:2378,n:66,cam:"(u,t)=>({modo:'sigue',e:[7.4-1.5*u,.55,-2.9+1.9*u],t:[0,.8,0],f:.74,r:3,m:1.2})"},
h2:{...b,m0:2488,n:66,cam:P(2546,4.9,1.0,'.34+.5*u')},
g1:{...b,m0:1498,n:78,cam:"(u,t)=>({modo:'sigue',e:[-6.4,1.35,1.1-1.8*u],t:[3,.85,0],f:.86,r:-2,m:1.2})"},
g2:{...b,m0:1574,n:78,cam:"(u,t)=>({modo:'sigue',e:[-9.6+1.6*u,5.2,1.6-2.4*u],t:[2.4,.4,.2],f:.72,r:-4+6*u,m:1.0})"},
g3:{...b,m0:1658,n:90,cam:"(u,t)=>({modo:'sigue',e:[7.8-1.2*u,.6,2.6-3.4*u],t:[0,.8,0],f:.68,r:-3+4*u,m:1.1})"},
g4:{...b,m0:1760,n:78,cam:P(1828,5.0,1.0,'.32+.52*u')},
g5:{...b,cab:1,m0:1856,n:78,cam:"(u,t)=>({e:[-.35,1.08,-.05],t:[1.2,.86,-.2],f:1.25,r:0,m:1.6})"},
g6:{...b,m0:1928,n:54,cam:P(1968,5.4,1.1,'.4+.42*u')},
b0:{...b,m0:1926,n:60,cam:"(u,t)=>({modo:'sigue',e:[-5.8,1.05,1.5-1.2*u],t:[2.6,.75,0],f:.84,r:-3,m:1.3})"},
a1:{...b,m0:1966,n:72,cam:"(u,t)=>({modo:'sigue',e:[5.6,.65,-4.2+1.6*u],t:[-.1,.62,0],f:.8,r:0,m:1.1})"},
a2:{...b,m0:2004,n:72,cam:P(2042,-5.0,.9,'.46+.46*u')},
c1:{...b,m0:2066,n:78,cam:"(u,t)=>({modo:'sigue',e:[-6.2,1.2,-1.2+2.2*u],t:[3,.8,0],f:.88,r:2,m:1.3})"},
c2:{...b,m0:2164,n:78,cam:P(2206,-4.6,1.3,'.36+.5*u')},
f1:{...b,m0:2586,n:72,cam:P(2698,-3.4,.9,'.11+.3*u*u')},
mot:{...b,m0:1966,n:144,cam:"(u,t)=>({modo:'sigue',e:[-4.6,1.3,.6],t:[4,.8,0],f:.9,r:0,m:0})"},
};
