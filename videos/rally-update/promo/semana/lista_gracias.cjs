// «Gracias» (más de 2500 partidas): el Lince R1 blanco (4 = Gravazul 13, «Gana en Amateur») en Montecarlo de día, una sola pasada desde el túnel con el piloto pro. GAME=<estable 27.12-C> LIBS='{"lince":4}' FPS=30
// segundo del video = segundo de la pasada - 1.7 (mapa_pro.cjs). La boca del túnel (m1413) cae en el 5.42, con «¡más de 2500 veces!»; la horquilla más lenta (m1928), en «Llega...»
const pro=JSON.parse(require('fs').readFileSync(__dirname+'/pro_montecarlo_lince.json')).D,manos=require('./traza_pro.cjs').manos(pro);
const b={st:'montecarlo',car:'lince',mg:1.4,o:{season:'invierno',night:0,rain:0},manos};
const P=(m,l,h,f,r=0,m1=.6,lag=.8)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.65,0],f:${f},r:${r},lag:${lag},m:${m1}})`;
const G=(e,t,f,r=0,m=1.1)=>`(u,t)=>({modo:'sigue',e:[${e}],t:[${t}],f:${f},r:${r},m:${m}})`;
module.exports={
// apertura desde el público (o2) y una toma más viva dentro del túnel (t2): gancho nuevo, 29/12
o2:{...b,m0:1502,n:46,cam:"(u,t)=>({modo:'pista',e:[1528,-10.8,2.2],t:[.2,.9,0],f:.66+.15*u,r:0,lag:.8,m:.5})"},
t2:{...b,m0:1285,n:38,cam:G('-4.8+.8*u,.6,2.7-.6*u','1.6,.75,0','.92',3,1.3)},
k01:{...b,m0:1205,n:46,cam:G('6.4-.8*u,.5,2.0-.5*u','0,.78,0','.78',-3)},
k02:{...b,m0:1248,n:66,cam:G('2.2-2.6*u,.62,-3.9','.4-.3*u,.72,0','.98',-2)},
k03:{...b,m0:1321,n:78,cam:G('-6.8+.7*u,1.45,.6-.6*u','5,1.15,0','.9')},
k04:{...b,m0:1411,n:62,cam:G('7.8-1.2*u,.7,2.4-1.8*u','0,.85,0','.76',2)},
k05:{...b,m0:1468,n:46,cam:G('-9.4+1.4*u,4.9,1.4-2*u','3,.4,0','.74',-4)},
k06:{...b,m0:1502,n:52,cam:P(1535,-4.8,1.0,'.5+.4*u')},
k07:{...b,m0:1546,n:56,cam:"(u,t)=>({modo:'pista',e:[1566,11.5,2.3],t:[.2,.9,0],f:.62+.2*u,r:0,lag:.8,m:.5})"},   // desde el público, con los brazos arriba: «¡Lo hicieron ustedes!»
k08:{...b,m0:1592,n:72,cam:P(1622,-5.4,1.1,'.56+.36*u')},
k09:{...b,m0:1631,n:76,cam:G('5.0-1.4*u,.75,-4.2+1.4*u','-.1,.7,0','.76',2)},
k10:{...b,m0:1684,n:78,cam:G('13-2*u,5.6-1.2*u,6-2*u','0,.6,0','.62')},
k11:{...b,m0:1756,n:84,cam:P(1812,4.8,1.0,'.36+.5*u')},
k12:{...b,cab:1,m0:1836,n:62,cam:"(u,t)=>({e:[-.35,1.08,-.05],t:[1.2,.86,-.2],f:1.25,r:0,m:1.6})"},
k13:{...b,m0:1876,n:62,cam:G('-5.6,1.05,1.3-1.4*u','2.6,.75,0','.84',-3,1.3)},
k14:{...b,m0:1912,n:54,cam:G('5.8-1.3*u,.6,1.9-1.5*u','0,.72,0','.72',0,.8)},
k15:{...b,m0:1938,n:54,cam:G('-4.4-.8*u,.65,-2.8+.8*u','1.2,.7,0','.86',3,1.4)},
k16:{...b,m0:1968,n:124,cam:G('8.8-2.4*u,.8,2.6-2.4*u','0,1.0,0','.74')},
};
