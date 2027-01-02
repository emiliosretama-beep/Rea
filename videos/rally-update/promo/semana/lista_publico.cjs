// Grabado por el público: a la altura de los ojos, con el celular en la mano; el carro se oye antes de verse
const Q=(m,l,h,f,sh)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.8,0],f:${f},r:${'1.2*Math.sin(t*1.7)'},lag:.55,m:${sh}})`;
const v={mg:1.35,o:{season:'verano',night:0,rain:0}};
module.exports={
p1:{...v,st:'coed',car:'subito',m0:1622,n:186,cam:Q(1764,6.2,1.65,'.62',2.4)},
p2:{...v,st:'terra',car:'lino206',m0:968,n:156,cam:Q(1072,-4.7,1.65,'.7',2.4)},
};
