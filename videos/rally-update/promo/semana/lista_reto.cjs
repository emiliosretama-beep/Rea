// «Falta tu nombre»: el ganador del reto semanal tendrá su propio video (30/12/2026). Todo en el tramo del reto: Finlandia, invierno, de día, Titán R1.
// Pilotos entrenados en pro_reto/*.json. GAME=30.12-O LISTA=./lista_reto.cjs FPS=30 node cine.cjs 2 <carpeta> ; las tres pinturas: LIBS='{"r1":1}' etc.
const fs=require('fs'),Q=(m,l,h,f,sh=1.6,lag=.8)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.6,0],f:${f},r:1.2*Math.sin(t*1.7),lag:${lag},m:${sh}})`;
const J2=`(u,t)=>({modo:'sigue',e:[-7.2,1.95,0],t:[5,1.05,0],f:1.2,r:0,m:1.1})`,o={season:'invierno',night:0,rain:0};
const t=(k,m0,n,cam,x)=>({mg:1.4,suave:.028,...(k?{manos:require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(__dirname+'/pro_reto/'+k+'.json')).D)}:{}),o,st:'finlandia',car:'r1',m0,n,cam,...x});
module.exports={
 a:t('s2',1826,80,Q(1882,1.7,.9,'.95')),            // el salto, con la gente atrás
//b:t('c1',1528,74,Q(1574,-15,1.9,'.8',1.6,.6)),     // la curva, desde el público
 c:t('s1',764,112,J2),                              // a 188 km/h, sale volando 75 metros
 e:t('b1',2436,80,null,{cab:1}),                    // los ojos del piloto, en el bosque
 //f:t('s1',775,86,Q(816,14,1.9,'.85')),              // el mismo salto, entre la gente
 f2:t('s2',1832,92,Q(1886,-13.5,2.1,'.85')), f3:t('s2',1840,80,Q(1904,-11,2.0,'.85')), f4:t('s2',1836,80,Q(1878,-10,2.0,'.95')),   // el salto, visto desde el público
 e2:t('b1',2400,150,null,{cab:1}),                   // la cabina larga, para la frase del tiempo
 d:t('b1',2438,80,`(u,t)=>({modo:'via',e:[9,-1.3,1.25],t:[0,.7,0],f:.95,r:1.2*Math.sin(t*1.7),m:1.1})`),   // de frente, la cámara va por la carretera (con 'sigue' se metía al suelo en la curva)
 h:t(null,20,120,`(u,t)=>({modo:'sigue',e:[7.2-.9*u,1.25,2.9-1.6*u],t:[.2,-.45,0],f:1.02,r:0,m:.6})`,{quieto:{m:23,lat:0}}), h2:t(null,20,120,`(u,t)=>({modo:'sigue',e:[-6.6,1.7+.25*u,-1.6+1.8*u],t:[4,1.15,0],f:1.1,r:0,m:.6})`,{quieto:{m:23,lat:0}}),   // esperando en la salida
 g:t(null,3428,124,Q(3472,12,1.9,'.78',1.4,.5)),    // la meta
};
