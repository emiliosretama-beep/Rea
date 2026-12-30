const Q=(m,l,h,f,sh=2.2,lag=.35)=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[.2,.6,0],f:${f},r:1.2*Math.sin(t*1.7),lag:${lag},m:${sh}})`;
const v={mg:1.35,o:{season:'verano',night:0,rain:0}},w={mg:1.35,o:{season:'invierno',night:0,rain:0}};
module.exports={
n1:{...v,st:'coed',car:'subito',m0:1728,n:54,cam:Q(1766,0.2,.3,'.95')},
n2:{...v,st:'coed',car:'subito',m0:1728,n:54,cam:Q(1762,-1.2,.62,'.95')},
n3:{...v,st:'terra',car:'lino206',m0:1036,n:54,cam:Q(1072,-3.0,1.5,'.85')},
n4:{...w,st:'nieve',car:'mitico',m0:536,n:66,cam:Q(580,4.8,1.4,'.7')},
n5:{...w,st:'nieve',car:'mitico',m0:536,n:66,cam:Q(580,-4.8,1.4,'.7')},
n6:{...w,o:{season:'invierno',night:1,rain:0},st:'montecarlo',car:'yarara1',m0:1330,n:54,cam:Q(1386,-2.6,1.4,'.85')},
};
