// Portada para una historia: el Súbito Imperio en el juego real (GAME=index.html, sin hojas.py). Se usa con «hoja»: 6 momentos por toma
const ATA={sunCol:[2.7,1.5,.62],ambSky:[.5,.46,.58],ambGnd:[.36,.27,.2],shK:1,cloud:.35,hl:.8,grade:{tint:[1.05,1,.93],sat:1.08,con:1.12,vig:.12,bloom:.5}};
const b={car:'subito',mg:1.4,mn:1,pw:1080,ph:1920},O={season:'otono',night:0,rain:0},N={season:'invierno',night:1,rain:0};
const s={...b,st:'bosque',o:O,m0:944,n:12,luz:{...ATA,el:9,contra:960,giro:-24}},n={...b,st:'suecia',o:N,m0:829,n:12};
// final: escala 4 (2160x3840); el lado iluminado sin quemarse
const F={...ATA,sunCol:[1.75,1.0,.46],ambSky:[.56,.52,.66],ambGnd:[.42,.30,.22],hl:.5,grade:{tint:[1.03,1,.96],sat:1.1,con:1.08,vig:0,bloom:.22}};
module.exports={
fin:{...s,R0:12,luz:{...F,el:9,contra:960,giro:-24},cam:"(u,t)=>({modo:'sigue',e:[7.5,-.38,2.45],t:[.2,1.62,.08],f:.72,r:-7,m:0})"},
s1:{...s,cam:"(u,t)=>({modo:'sigue',e:[7.4,-.5,3.5],t:[.2,1.75,.1],f:.78,r:7,m:0})"},
s2:{...s,cam:"(u,t)=>({modo:'sigue',e:[8.2,-.35,2.6],t:[.2,1.7,.1],f:.7,r:-7,m:0})"},
s3:{...s,luz:{...ATA,el:11,contra:960,giro:-38},cam:"(u,t)=>({modo:'sigue',e:[6.6,-.6,4.6],t:[.1,1.75,.1],f:.78,r:9,m:0})"},
n1:{...n,cam:"(u,t)=>({modo:'sigue',e:[7.6,-.1,3.3],t:[.2,1.75,.1],f:.76,r:7,m:0})"},
};
