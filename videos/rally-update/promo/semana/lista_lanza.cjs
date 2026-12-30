// SOLO tramos nuevos de ALEMANIA, GRECIA y PORTUGAL (Emilio, 30/12: «no los países que ya hemos mostrado siempre»; «los nuevos, que son los que tienen más cuidado en los detalles»)
// Lanzamiento «Nunca te pares aquí» -> «Mejor maneja tú». GAME=DEV 30.12 FPS=30. Luz del propio juego (Ultra, ambiente Normal), sin D.luz ni cine_post.
const Q=(m,l,h,f,sh=2.2,lag=.35)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.6,0],f:${f},r:1.2*Math.sin(t*1.7),lag:${lag},m:${sh}})`;   // celular de un aficionado
const G=(e,t,f,r=0,m=1)=>`(u,t)=>({modo:'sigue',e:[${e}],t:[${t}],f:${f},r:${r},m:${m}})`;
const v={mg:1.35,o:{season:'verano',night:0,rain:0}},w={mg:1.35,o:{season:'invierno',night:0,rain:0}},N={mg:1.35,o:{season:'invierno',night:1,rain:0}};
const J=G('-8.2,2.5,0','4,1.0,0','1.02',0,.5);   // la MISMA cámara siempre, abierta: el carro no se mueve en pantalla y se ve el lugar
const H=(m,l,h,f)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[0,.3,0],f:${f},r:0,lag:.9,m:.6})`;   // desde lo alto
const D={mg:1.35,o:{season:'verano',night:1,rain:0}};
// Regla de Emilio (30/12): de cada tramo, su lugar más vivo, con gente o grandioso. Nada que pueda ser de cualquier lado.
module.exports={
// gancho, desde el público
a1:{...v,st:'cerdeiro',car:'subito',m0:2682,n:66,cam:Q(2718,-2.3,.75,'1.2')},
a1b:{...v,st:'steinplatte',car:'subito',m0:1428,n:66,cam:Q(1464,-2.0,.75,'1.2')},
a1c:{...v,st:'portugal',car:'subito',m0:2002,n:66,cam:Q(2038,-2.0,.75,'1.2')},
a2:{...v,st:'steinplatte',car:'lino206',m0:3392,n:70,cam:Q(3432,-3.2,1.5,'1.0')},
a2b:{...v,st:'steinplatte',car:'lino206',m0:3410,n:70,cam:Q(3452,3.2,1.5,'1.0')},
a3:{...v,st:'kakia',car:'mitico',m0:84,n:66,cam:Q(126,-3.4,1.2,'1.05')},
a4:{...D,st:'elatos',car:'yarara1',m0:60,n:70,cam:Q(104,-2.9,1.4,'1.0')},
a4b:{...D,st:'cerdeiro',car:'yarara1',m0:1262,n:70,cam:Q(1304,-2.9,1.4,'1.0')},
// misma cámara, otro mundo
j1:{...v,st:'steinplatte',car:'subito',m0:1412,n:54,cam:J},
j2:{...v,st:'kakia',car:'mitico',m0:824,n:54,cam:J},
j3:{...v,st:'cerdeiro',car:'yarara2',m0:2668,n:54,cam:J},
j4:{...v,st:'steinplatte',car:'yarara1',m0:3410,n:54,cam:J},
j5:{...v,st:'elatos',car:'lino206',m0:66,n:54,cam:J},
j6:{...v,st:'portugal',car:'mitico',m0:1990,n:54,cam:J},
// grandioso, desde arriba
h1:{...v,st:'steinplatte',car:'subito',m0:1410,n:60,cam:H(1476,16,9,'.8')},
h2:{...v,st:'elatos',car:'yarara2',m0:800,n:60,cam:H(850,22,10,'.8')},
h3:{...v,st:'cerdeiro',car:'lino206',m0:2664,n:60,cam:H(2736,18,10,'.8')},
// curvas llenas de gente (medido en el juego: S.W.fans a menos de 16 m), nada de casas
s1:{...v,st:'steinplatte',car:'subito',m0:6,n:66,cam:Q(44,-6.6,1.5,'.95')},
s2:{...v,st:'steinplatte',car:'subito',m0:44,n:66,cam:Q(92,10.5,2.0,'.8')},
s3:{...v,st:'steinplatte',car:'subito',m0:44,n:66,cam:Q(100,6.4,1.2,'.95')},
s4:{...v,st:'steinplatte',car:'subito',m0:30,n:66,cam:J},
s5:{...v,st:'steinplatte',car:'subito',m0:190,n:66,cam:Q(246,-9.5,2.0,'.8')},
s6:{...v,st:'steinplatte',car:'subito',m0:1672,n:66,cam:Q(1722,10.5,2.2,'.8')},
s7:{...v,st:'steinplatte',car:'subito',m0:20,n:66,cam:H(96,16,8,'.75')},
e1:{...v,st:'elatos',car:'mitico',m0:1630,n:66,cam:Q(1682,-10.5,2.2,'.8')},
e2:{...v,st:'elatos',car:'mitico',m0:490,n:66,cam:Q(540,10.5,2.2,'.8')},
e3:{...v,st:'elatos',car:'mitico',m0:2494,n:66,cam:Q(2550,10.5,2.2,'.8')},
k1:{...v,st:'kakia',car:'yarara2',m0:540,n:66,cam:Q(594,10.5,2.2,'.8')},
k2:{...v,st:'kakia',car:'yarara2',m0:4,n:66,cam:Q(44,-6.6,1.5,'.95')},
p1:{...v,st:'portugal',car:'yarara1',m0:1330,n:66,cam:Q(1384,-9.5,2.0,'.8')},
q1:{...v,st:'cerdeiro',car:'yarara1',m0:3080,n:66,cam:Q(3136,-10.5,2.2,'.8')},
x1:{...v,st:'xisto',car:'lino206',m0:910,n:66,cam:Q(966,-10.5,2.2,'.8')},
x2:{...v,st:'xisto',car:'lino206',m0:810,n:66,cam:Q(864,10.5,2.2,'.8')},
// los ocho países, desde el público (siempre por fuera de la curva: giro − => lado +)
f1:{...v,st:'aalto',car:'lino206',m0:335,n:66,cam:Q(378,-8.5,1.9,'.9')},
b1:{...N,st:'bjork',car:'subito',m0:925,n:66,cam:Q(976,-8.5,1.9,'.9')},
b2:{...N,st:'bjork',car:'subito',m0:330,n:66,cam:Q(384,8.5,1.9,'.9')},
m1:{...v,st:'brise',car:'yarara1',m0:155,n:66,cam:Q(206,8.5,1.9,'.9')},
m2:{...N,st:'corneilles',car:'yarara1',m0:675,n:66,cam:Q(724,-8.5,1.9,'.9')},
m3:{...N,st:'corneilles',car:'yarara1',m0:775,n:66,cam:Q(826,8.5,1.9,'.9')},
t1:{...v,st:'terra',car:'mitico',m0:2635,n:66,cam:Q(2694,8.5,1.9,'.9')},
u1:{...v,st:'cwm',car:'yarara2',m0:660,n:66,cam:Q(716,-8.5,1.9,'.9')},
u2:{...v,st:'coed',car:'yarara2',m0:1256,n:66,cam:Q(1306,8.5,1.9,'.9')},
w1:{...v,st:'weinhalde',car:'lino206',m0:405,n:66,cam:Q(462,8.5,1.9,'.9')},
s8:{...v,st:'steinplatte',car:'subito',m0:56,n:66,cam:Q(90,8.2,1.4,'.9')},
s9:{...v,st:'steinplatte',car:'subito',m0:1684,n:66,cam:Q(1716,8.2,1.5,'.9')},
x3:{...v,st:'xisto',car:'lino206',m0:824,n:66,cam:Q(858,8.6,1.7,'.9')},
k3:{...v,st:'kakia',car:'yarara2',m0:556,n:66,cam:Q(588,8.6,1.7,'.9')},
e4:{...v,st:'elatos',car:'mitico',m0:1644,n:66,cam:Q(1684,-8.4,1.7,'.9')},
q2:{...v,st:'cerdeiro',car:'yarara1',m0:1900,n:66,cam:Q(1948,8.5,1.9,'.9')},
// el mismo carro, clavado en pantalla, y el mundo cambia
g1:{...v,st:'aalto',car:'subito',m0:345,n:54,cam:J},
g2:{...N,st:'bjork',car:'subito',m0:935,n:54,cam:J},
g3:{...v,st:'brise',car:'subito',m0:160,n:54,cam:J},
g3b:{...N,st:'corneilles',car:'subito',m0:684,n:54,cam:J},
g4:{...v,st:'steinplatte',car:'subito',m0:60,n:54,cam:J},
g4b:{...v,st:'steinplatte',car:'subito',m0:1664,n:54,cam:J},
g5:{...v,st:'elatos',car:'subito',m0:1640,n:54,cam:J},
g5b:{...v,st:'kakia',car:'subito',m0:548,n:54,cam:J},
g6:{...v,st:'xisto',car:'subito',m0:830,n:54,cam:J},
g6b:{...v,st:'cerdeiro',car:'subito',m0:1900,n:54,cam:J},
g7:{...v,st:'terra',car:'subito',m0:2644,n:54,cam:J},
g8:{...v,st:'coed',car:'subito',m0:1255,n:54,cam:J},
g8b:{...v,st:'cwm',car:'subito',m0:665,n:54,cam:J},
// detrás de la gente (sitios sacados con tras_gente.cjs): brazos y gorras delante, el carro pasa entre ellos
sg1:{...v,st:'steinplatte',car:'subito',m0:58,n:60,cam:Q(100,10.5,2.2,'.78')},
sg2:{...v,st:'steinplatte',car:'subito',m0:50,n:60,cam:Q(81,15,2.2,'.78')},
sg3:{...v,st:'steinplatte',car:'subito',m0:3108,n:60,cam:Q(3145,-15,2.4,'.78')},
sg4:{...v,st:'steinplatte',car:'subito',m0:2302,n:60,cam:Q(2343,-14,2.2,'.78')},
wg1:{...v,st:'weinhalde',car:'lino206',m0:952,n:60,cam:Q(990,-13.5,2.2,'.78')},
wg2:{...v,st:'weinhalde',car:'lino206',m0:412,n:60,cam:Q(441,10,2.2,'.78')},
ag1:{...v,st:'aalto',car:'lino206',m0:337,n:60,cam:Q(366,-15,2.2,'.78')},
bg1:{...N,st:'bjork',car:'subito',m0:342,n:60,cam:Q(379,15,2.2,'.78')},
mg1:{...v,st:'brise',car:'yarara1',m0:158,n:60,cam:Q(190,15,2.2,'.78')},
mg2:{...N,st:'corneilles',car:'yarara1',m0:776,n:60,cam:Q(806,15,2.2,'.78')},
eg1:{...v,st:'elatos',car:'mitico',m0:1636,n:60,cam:Q(1664,-15,2.2,'.78')},
eg2:{...v,st:'elatos',car:'mitico',m0:502,n:60,cam:Q(534,13.5,2.4,'.78')},
kg1:{...v,st:'kakia',car:'yarara2',m0:556,n:60,cam:Q(595,13.5,2.2,'.78')},
xg1:{...v,st:'xisto',car:'lino206',m0:824,n:60,cam:Q(857,13,2.4,'.78')},
cg1:{...v,st:'cerdeiro',car:'yarara1',m0:3098,n:60,cam:Q(3136,-15,2.4,'.78')},
tg1:{...v,st:'terra',car:'mitico',m0:2638,n:60,cam:Q(2668,13,2.4,'.78')},
ug1:{...v,st:'cwm',car:'yarara2',m0:674,n:60,cam:Q(713,-15,2.2,'.78')},
ug2:{...v,st:'coed',car:'yarara2',m0:1090,n:60,cam:Q(1122,-11.5,2.2,'.78')},
// gancho: parado en la orilla, justo donde no se debe
ha:{...v,st:'steinplatte',car:'subito',m0:54,n:66,cam:Q(88,5.4,.9,'.76')},
hb:{...v,st:'steinplatte',car:'subito',m0:1688,n:66,cam:Q(1716,5.4,1.1,'.9')},
hc:{...v,st:'xisto',car:'subito',m0:828,n:66,cam:Q(856,5.4,1.0,'.76')},
hd:{...N,st:'corneilles',car:'subito',m0:778,n:66,cam:Q(806,5.4,1.0,'.8')},
he:{...v,st:'cerdeiro',car:'subito',m0:2682,n:78,cam:Q(2724,2.8,.8,'1.0')},
hf:{...v,st:'elatos',car:'subito',m0:1066,n:66,cam:Q(1114,2.6,.8,'1.0')},
hh:{...v,st:'terra',car:'subito',m0:2642,n:66,cam:Q(2672,5.4,1.2,'.9')},
bg2:{...N,st:'bjork',car:'subito',m0:342,n:78,cam:Q(372,11.5,2.2,'.78')},
ga:{...v,st:'aalto',car:'subito',m0:1556,n:54,cam:J},
gb:{...N,st:'bjork',car:'subito',m0:1478,n:54,cam:J},
gc:{...v,st:'terra',car:'subito',m0:3140,n:54,cam:J},
gc2:{...v,st:'terra',car:'subito',m0:2622,n:54,cam:J},
gd:{...v,st:'elatos',car:'subito',m0:1776,n:54,cam:J},
gd2:{...v,st:'elatos',car:'subito',m0:3236,n:54,cam:J},
gd4:{...v,st:'kakia',car:'subito',m0:1222,n:54,cam:J},
ge:{...v,st:'xisto',car:'subito',m0:930,n:54,cam:J},
// la arrancada en Alemania: sale entre la gente y entra a la curva de las piedras (lo que pidió Emilio)
gi:{...v,st:'steinplatte',car:'subito',m0:6,n:132,cam:J},
// el mismo salto, pero del lado de la gente
he3:{...v,st:'cerdeiro',car:'subito',m0:2682,n:66,cam:Q(2738,-3.2,.9,'1.0')},
he4:{...v,st:'cerdeiro',car:'subito',m0:2682,n:66,cam:Q(2734,-4.4,1.4,'.9')},
he5:{...v,st:'steinplatte',car:'subito',m0:1428,n:66,cam:Q(1476,-5.6,1.3,'.9')},
// cierre con el logo: Kakia Petra, cielo limpio arriba, brazos y bengala abajo
kf:{...v,st:'kakia',car:'yarara2',m0:552,n:110,cam:Q(595,13.5,2.2,'.78',1.4,.5)},
// v2 del gancho (Emilio, 30/12): «no tiene sentido que no te pares ahí»; vuelven los ángulos de lista_nunca.cjs, parado en la línea del carro, en lugares nuevos
t1a:{...v,st:'cerdeiro',car:'mitico',m0:2676,n:60,cam:Q(2714,-1.2,.62,'.95')},
t1b:{...v,st:'steinplatte',car:'mitico',m0:1422,n:60,cam:Q(1457,-1.2,.62,'.95')},
t1c:{...v,st:'elatos',car:'mitico',m0:1070,n:60,cam:Q(1108,-1.2,.62,'.95')},
t1d:{...v,st:'terra',car:'mitico',m0:1692,n:60,cam:Q(1730,-1.2,.62,'.95')},
t1e:{...v,st:'portugal',car:'mitico',m0:1996,n:60,cam:Q(2034,-1.2,.62,'.95')},
t2a:{...v,st:'steinplatte',car:'lino206',m0:42,n:60,cam:Q(76,-3.0,1.5,'.85')},
t2b:{...v,st:'cerdeiro',car:'lino206',m0:36,n:60,cam:Q(72,-3.0,1.5,'.85')},
t2c:{...v,st:'xisto',car:'lino206',m0:612,n:60,cam:Q(646,-3.0,1.5,'.85')},
t3a:{...w,st:'bjork',car:'coloso',m0:338,n:60,cam:Q(372,4.8,1.4,'.7')},
t3b:{...w,st:'bjork',car:'coloso',m0:932,n:60,cam:Q(968,-4.8,1.4,'.7')},
t4a:{...N,st:'corneilles',car:'yarara1',m0:752,n:60,cam:Q(788,-2.6,1.4,'.85')},
t4b:{...N,st:'brise',car:'yarara1',m0:1236,n:60,cam:Q(1274,-2.6,1.4,'.85')},
// el carro debe pasar por arriba sin meterse en la cámara: donde todavía vuela a más de un metro (medido con .son.json)
t1f:{...v,st:'portugal',car:'mitico',m0:1996,n:60,cam:Q(2025,-1.2,.35,'.95')},
t1g:{...v,st:'portugal',car:'mitico',m0:1996,n:60,cam:Q(2028,-1.3,.3,'1.0')},
// ---- v2: un carro distinto en cada toma (los 16; el Súbito queda en la interfaz y en gi) ----
...(o=>Object.fromEntries(Object.entries(o).map(([k,[de,car,x]])=>['z_'+k,{de,car,...x}])))({h1:['t1f','mitico',{n:66,cam:Q(2025,-1.2,.68,'.95')}],h2:['t2a','lino206',{n:60}],h3:['t3a','coloso',{n:74,cam:Q(372,4.3,1.3,'.7')}],h4:['t4a','yarara1',{n:62}],bg:['bg2','rayo'],
 pt:['g6b','yarara2'],fi:['ga','lino'],mc:['g3b','centella'],gr:['gd','lince'],se:['gb','saeta'],es:['gc','lanza'],uk:['g8b','coyote'],a1:['sg4','r1'],a2:['sg3','r2'],kf:['kf','fiera']}),
// ---- v4 (Emilio, 30/12): «que los pilotos vayan lo más rápido que se pueda, cortando, como si fuera de verdad». Pilotos entrenados en pro_lanza/*.json con traza_pro.cjs ----
...(()=>{const P=k=>({mg:1.4,suave:.028,manos:require('./traza_pro.cjs').manos(JSON.parse(require('fs').readFileSync(__dirname+'/pro_lanza/'+k+'.json')).D)}),V={season:'verano',night:0,rain:0},I={season:'invierno',night:0,rain:0},IN={season:'invierno',night:1,rain:0};
 const J2=G('-7.2,1.95,0','5,1.05,0','1.2',0,1.1),t=(k,st,car,o,m0,n,cam)=>({...P(k),o,st,car,m0,n,cam});return {
 y_h1:t('h1','portugal','mitico',V,1996,60,Q(2036,1.3,.7,'1.05',1.6,.62)), y_h1b:t('h1','portugal','mitico',V,1996,66,Q(2039,1.9,.8,'1.0',1.6,.8)),
 y_h2a:t('h2','steinplatte','lino206',V,46,54,Q(79,-6.0,1.3,'.85')), y_h2b:t('h2','steinplatte','lino206',V,78,54,Q(113,5.7,1.2,'.85')),
 y_h3:t('h3','bjork','coloso',I,308,54,Q(350,4.2,1.2,'.8')), y_h3b:t('h3','bjork','coloso',I,336,60,Q(374,-4.8,1.3,'.8')),
 y_h4:t('h4','corneilles','yarara1',IN,738,62,Q(779,-2.0,1.3,'.85')),
 y_gi:t('gi','steinplatte','subito',V,6,132,J2), y_pt:t('pt','cerdeiro','yarara2',V,3094,54,J2), y_fi:t('fi','aalto','lino',V,1540,54,J2), y_mc:t('mc','corneilles','centella',IN,682,54,J2), y_gr:t('gr','elatos','lince',V,1782,54,J2),
 y_se:t('se','bjork','saeta',IN,932,54,J2), y_es:t('es','terra','lanza',V,1696,54,J2), y_uk:t('uk','cwm','coyote',V,668,54,J2),
 // los ojos del piloto en un Rally1 (Emilio, 30/12): Alemania viejo, el bosque, dos curvas enlazadas a 160 km/h
 y_cab:{...t('cab','asfalto','lince',V,1592,78,null),cab:1}, y_cab2:{...t('cab','asfalto','lince',V,1592,78,"(u,t)=>({e:[-.36,1.12,-.36],t:[1.2,.96,-.35],f:1.22,r:0,m:1.5})"),cab:1},
 y_a1:t('a1','steinplatte','r1',V,2300,60,Q(2343,-14,2.2,'.78')), y_a2:t('a2','steinplatte','r2',V,3104,60,Q(3145,-15,2.4,'.78')), y_kf:t('kf','kakia','fiera',V,548,110,Q(595,13.5,2.2,'.78',1.4,.5))};})(),
// el salto desde la cabina, y el público del final
c1:{...v,cab:1,st:'elatos',car:'subito',m0:1050,n:66,cam:"(u,t)=>({e:[-.35,1.08,-.05],t:[1.2,.86,-.2],f:1.25,r:0,m:1.6})"},
z1:{...v,st:'elatos',car:'subito',m0:1050,n:110,cam:Q(1119,-11.2,2.0,'.66+.1*u',1.4,.6)},
};
{const L=module.exports;for(const k in L)if(L[k].de){const {de,...x}=L[k];L[k]={...L[de],...x};}}
