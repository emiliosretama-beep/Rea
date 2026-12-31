// «Entra en Suecia, sale en Grecia»: el carro entra a la horquilla en un país y sale en otro sin perder el movimiento (31/12/2026).
// Curvas gemelas: Björkheden m966 (radio 13, 128°) y Elatos m1674 (radio 11, 144°). Pilotos en pro_paso/. GAME=30.12-Q LISTA=./lista_paso.cjs FPS=30 node cine.cjs 2 <carpeta>
const fs=require('fs'),M=k=>require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(__dirname+'/pro_paso/'+k+'.json')).D);
const Q=(m,l,h,f,sh=1.2,lag=.6)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.6,0],f:${f},r:1*Math.sin(t*1.7),lag:${lag},m:${sh}})`;
const se={mg:1.4,suave:.03,manos:M('se2'),o:{season:'invierno',night:0,rain:0},st:'bjork',car:'r1'},gr={mg:1.4,suave:.03,manos:M('gr2'),o:{season:'verano',night:0,rain:0},st:'elatos',car:'r1'};
const X=(e,f,sh=1.1,lag=.6)=>`(u,t)=>({modo:'mundo',e:[${e}],t:[.2,.55,0],f:${f},r:1*Math.sin(t*1.7),lag:${lag},m:${sh}})`;   // cámara fija que calculó empata_paso.py
module.exports={
 ma:{...se,m0:890,n:200,cam:Q(966,-9,1.8,'.9')},mb:{...gr,m0:1590,n:210,cam:Q(1674,-9,1.8,'.9')},   // pasadas completas, para empatar (hoja)
 pa:{...se,m0:929.3,n:93,cam:X([474.355,71.73,-491.799],.95)}, pb:{...gr,m0:1647.8,n:160,desde:74,cam:X([1316.2,113.853,-408.311],.95)},   // entra en Suecia, sale en Grecia: cambio en el cuadro 84
 qb:{...gr,m0:1665.6,n:72,desde:38,cam:X([1317.399,114.008,-398.48],.95)}, qa:{...se,m0:954.2,n:98,desde:54,cam:X([480.454,71.86,-483.196],.95)},   // al revés: entra en Grecia, sale en Suecia, cambio en el 62
};
