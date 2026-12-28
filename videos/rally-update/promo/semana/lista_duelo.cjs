// Reel 2: Saeta 74 (A) contra Coyote 84 (B). Alemania, zona del bosque. Luz de media tarde: sombras cruzadas, negros hondos y faros encendidos.
const LUZ={el:44,az:180,sunCol:[1.4,1.2,.9],ambSky:[.18,.22,.27],ambGnd:[.14,.14,.11],shK:1,cloud:.05,hl:.3,grade:{tint:[1.02,1,.95],sat:.84,con:1.16,vig:.26,bloom:.34}};
const CAB={...LUZ,ambSky:[.55,.6,.66],ambGnd:[.42,.4,.36],sunCol:[1.7,1.42,1.0]};
const LEV={...CAB,ambSky:[1.15,1.2,1.25],ambGnd:[1,.92,.82],sunCol:[2.1,1.7,1.2]};
const x={st:'asfalto',mg:1.4,o:{season:'verano',night:0,rain:0},luz:LUZ},s={...x,car:'saeta'},c={...x,car:'coyote'},sc={...s,cab:1,luz:CAB},cc={...c,cab:1,luz:CAB};
module.exports={
// c_lado empieza en m1793: desde m1826 un árbol tapa la cámara y deja dos cuadros negros
// ---- Saeta 74 ----
s_pasa:{...s,m0:1677,n:60,cam:"(u,t)=>({modo:'pista',e:[1716,3.7,.5],t:[.4,.55,0],f:.5+.42*u,r:-6,lag:.85,m:1.6})"},
s_rueda:{...s,m0:1700,n:40,cam:"(u,t)=>({e:[2.75,.55,1.75-.1*u],t:[.15,.62,.55],f:.75,r:7,m:.7})"},
s_frente:{...s,m0:1740,n:55,cam:"(u,t)=>({modo:'sigue',e:[8.2-1.3*u,.7,1.9-3*u],t:[0,.95,.1],f:.62,r:5-9*u,m:1.5})"},
s_aereo:{...s,m0:1748,n:40,cam:"(u,t)=>({modo:'sigue',e:[-2,27,-8],t:[2.5,0,0],f:.66,r:32-6*u,m:1})"},
s_volante:{...sc,m0:1740,n:42,cam:"(u,t)=>({e:[-.23,.98,-.2],t:[.6,.66,-.3],f:1.2,r:-3,m:1.6})"},
s_relojes:{...sc,m0:1885,n:42,cam:"(u,t)=>({e:[.14,.95,-.16],t:[.47,.72,-.2],f:.62,r:-9,m:1.6})"},
s_palanca:{...sc,luz:LEV,m0:1946,n:48,cam:"(u,t)=>({e:[-.13,.86,-.24],t:[.17,.53,-.05],f:.72,r:9,m:1.6})"},
s_atras:{...s,m0:1872,suave:.14,n:56,cam:"(u,t)=>({modo:'sigue',e:[-6.6+.5*u,.55,.9-1.6*u],t:[1,.95,0],f:.72,r:-4,m:1.6})"},
s_hq:{...s,m0:1950,n:110,cam:"(u,t)=>({modo:'pista',e:[1984,5.2,.8],t:[0,.7,0],f:.62,r:0,lag:.8,m:1})"},
s_fin:{...s,m0:2003,n:54,cam:"(u,t)=>({modo:'sigue',e:[8.6-1.2*u,.8,2.2-3.6*u],t:[0,.8,0],f:.8,r:3-6*u,m:1.3})"},
// ---- Coyote 84 ----
c_pasa:{...c,m0:1677,n:60,cam:"(u,t)=>({modo:'pista',e:[1716,3.7,.5],t:[.4,.55,0],f:.5+.42*u,r:6,lag:.85,m:1.6})"},
c_rueda:{...c,m0:1760,n:40,cam:"(u,t)=>({e:[-3.0,.6,1.75],t:[-.7,.66,.5],f:.72,r:-7,m:.7})"},
c_frente:{...c,m0:1850,n:55,cam:"(u,t)=>({modo:'sigue',e:[8.0-1.3*u,.7,-1.9+3*u],t:[0,.95,-.1],f:.62,r:-5+9*u,m:1.5})"},
c_lado:{...c,m0:1793,n:32,cam:"(u,t)=>({modo:'sigue',e:[2.6-3.2*u,.85,7.6],t:[.7-.5*u,.75,0],f:.6,r:3,m:1.4})"},
c_volante:{...cc,m0:1860,n:42,cam:"(u,t)=>({e:[-.5,1.12,-.24],t:[.6,.78,-.31],f:1.1,r:3,m:1.6})"},
c_relojes:{...cc,m0:1885,n:42,cam:"(u,t)=>({e:[.13,1.05,-.13],t:[.45,.79,-.21],f:.64,r:9,m:1.6})"},
c_hq:{...c,m0:1950,n:110,cam:"(u,t)=>({modo:'pista',e:[1984,5.2,.8],t:[0,.7,0],f:.62,r:0,lag:.8,m:1})"},
c_fin:{...c,m0:2003,n:54,cam:"(u,t)=>({modo:'sigue',e:[8.6-1.2*u,.8,-2.2+3.6*u],t:[0,.8,0],f:.8,r:-3+6*u,m:1.3})"},
// ---- cierre: los dos en la misma pista, cada uno con su propia física ----
fin:{...s,m0:1722,n:82,otro:{car:'coyote',fin:1860,gap:7.6},cam:"(u,t)=>({modo:'sigue',e:[8.8-1.4*u,.72,3.3-1.5*u],t:[-2.2,1.75,-.15],f:.74,r:3-5*u,m:1.2})"},
};
