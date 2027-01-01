// ARGENTINA, versión 3 (Emilio, 1/1/2027: «más cinematográfico», cabina centrada como la ven ellos, el carro más fuerte y el piloto muy rápido).
// GAME=juego31e. Luz del propio juego: otoño y paisaje Cálido (amb fac). Contraluz real: persiguiendo en Cóndor 280-360, 920-1180 y 1440-1520, Giulio 2040-2440, Tala 240-300; de frente en Tala 1240-1440.
const fs=require('fs'),f=k=>__dirname+'/pro_arg/'+k+'.json',M=(...k)=>{const q=k.find(q=>fs.existsSync(f(q)));return q?require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(f(q))).D):undefined;};
const v={mg:1.4,o:{season:'otono',night:0,rain:0,amb:'fac'},amb:'fac',car:'yarara1',fuera:1,mblur:1},C={...v,st:'condor'},G={...v,st:'giulio'},T={...v,st:'tala'},ss='const s=(a,b)=>{const q=Math.max(0,Math.min(1,(t-a)/(b-a)));return q*q*(3-2*q);};';
module.exports={
// gancho: el carro vuela por encima de la cámara
a:{...C,manos:M('x3'),m0:772,n:54,cam:`(u,t)=>({modo:'pista',e:[814,1.9,.55],t:[0,.5,0],f:1.15,r:-3+2*t,lag:.75,m:1})`},
a2:{...C,manos:M('x3'),m0:772,n:54,cam:`(u,t)=>({modo:'pista',e:[818,-1.2,.5],t:[0,.6,0],f:1.2,r:3-2*t,lag:.75,m:1})`},
// cornisa a contraluz, pegada al piso: la cámara se deja pasar y queda atrás entre el polvo
b:{...C,manos:M('x1b','x1'),m0:1078,n:66,cam:`(u,t)=>({modo:'via',e:[-3.2-2.6*t,-1.9+.9*t,.5+.12*t],t:[3.5,.75,0],f:1.3-.08*t,r:2*Math.sin(t*1.6),m:.9,lag:.7})`},
b2:{...C,manos:M('x1b','x1'),m0:1100,n:66,cam:`(u,t)=>({modo:'ras',e:[2.6-3.4*t,.45,-2.7+.2*t],t:[1.2-1.0*t,.62,0],f:1.3,r:2*Math.sin(t*1.5),m:.5,lag:.5})`},
// pista 1: grúa sobre la cornisa
c:{...C,mblur:0,manos:M('x1b','x1'),m0:1136,n:72,cam:`(u,t)=>({modo:'pista',e:[1206,15-3.2*t,11-2.6*t],t:[3,0,0],f:.92,r:4-2*t,lag:.55,m:.25})`},
// pista 2: la peña
d:{...G,manos:M('x4'),m0:1018,n:72,cam:`(u,t)=>({modo:'via',e:[-6.4-.6*t,1.5-1.2*t,.5+.2*t],t:[5,1.1,0],f:1.22,r:-1.5+t,m:.8,lag:.75})`},
// pista 3: el puente y la bandera
e:{...C,manos:M('x1b','x1'),m0:1412,n:165,cam:`(u,t)=>{${ss}const g=s(1.9,3.2);return {modo:'via',tope:1479,e:[-7.4,.3-.2*g,1.5-.1*g],t:[3.5,.55,0],f:1.02-.55*s(2.0,5.4),r:0,m:.6*(1-g)+.1,lag:.75,ban:1498,bw:g,bh:.3};}`},
// arco a contraluz
k:{...C,manos:M('x5'),m0:292,n:66,cam:`(u,t)=>({modo:'via',e:[-6.6,-.4,.55+.15*t],t:[4,2.4-.9*t,0],f:1.25,r:1.2*Math.sin(t*2),m:.8,lag:.75})`},
// Vado del Tala: el río a contraluz y el puente de frente con el sol detrás
r:{...T,m0:232,n:66,cam:`(u,t)=>({modo:'via',e:[-5.6-.5*t,-1.3+.3*t,.5+.1*t],t:[3.5,.8,0],f:1.25,r:1.2*Math.sin(t*2),m:.8,lag:.75})`},
r2:{...T,m0:232,n:66,cam:`(u,t)=>({modo:'via',e:[8.6-1.1*t,1.3-.5*t,.6],t:[0,.8,0],f:1.1,r:0,m:.8,lag:.75})`},
p:{...T,manos:M('x7'),m0:1226,n:72,cam:`(u,t)=>({modo:'pista',e:[1302,2.6,.7],t:[0,.9,0],f:.85,r:0,lag:.6,m:.9})`},
p2:{...T,mblur:0,manos:M('x7'),m0:1216,n:78,cam:`(u,t)=>({modo:'pista',e:[1292-3*t,-20+2*t,15-2.4*t],t:[0,-1,0],f:1.0,r:2-1.5*t,lag:.4,m:.25})`},
// horquilla entre la gente
h:{...C,mblur:0,manos:M('x2b','x2'),m0:1822,n:70,cam:`(u,t)=>({modo:'pista',e:[1881,-13.5+1.0*t,4.6-.5*t],t:[0,.3,0],f:.98,r:-2+1.5*t,lag:.55,m:.6})`},
// cabina: los ojos del piloto, centrados en su volante
i:{...C,manos:M('x2b','x2'),m0:1990,n:110,cab:1,cam:`(u,t)=>({e:[-.5,1.13,-.36],t:[1.2,1.0,-.36],f:1.2,r:0,m:1.3})`},
i2:{...C,manos:M('x2b','x2'),m0:1990,n:110,cab:1,cam:`(u,t)=>({e:[-.62,1.16,-.36],t:[1.2,.98,-.36],f:1.32,r:0,m:1.3})`},
i3:{...C,manos:M('x2b','x2'),m0:1990,n:110,cab:1},
// llegada del Giulio entre árboles de otoño
g:{...G,manos:M('x6'),m0:2880,n:66,cam:`(u,t)=>({modo:'via',e:[9.2-1.6*t,-1.2+.9*t,.5],t:[0,.75,0],f:1.15,r:1.5-t,m:.9,lag:.75})`},
g2:{...G,manos:M('x9'),m0:2140,n:66,cam:`(u,t)=>({modo:'via',e:[-5.4-.8*t,1.4-.8*t,.5+.15*t],t:[4,1.0,0],f:1.28,r:0,m:.9,lag:.75})`},
// meta
z:{...C,manos:M('x8'),m0:2172,n:134,cam:`(u,t)=>({modo:'via',e:[-6.5-1.6*t,-.6+.3*t,.9+.55*t],t:[6,1.6,0],f:1.15,r:0,m:.6,lag:.75})`},
// la bandera: cámara alta al principio (la bandera no se asoma) y a un lado al final (el sol no la tapa)
e1:{...C,mblur:0,manos:M('co2'),m0:1416,n:160,cam:`(u,t)=>{${ss}const g=s(2.0,3.2);return {modo:'via',tope:1479,e:[-8.2,.5-2.7*s(1.2,3.4),3.4-1.6*g],t:[3.5,.1,0],f:.88-.42*s(2.2,5.3),r:0,m:.5*(1-g)+.1,lag:.8,ban:1498,bw:g,bh:.3};}`},
e2:{...C,mblur:0,manos:M('co2'),m0:1416,n:160,cam:`(u,t)=>{${ss}const g=s(2.0,3.2);return {modo:'via',tope:1479,e:[-8.2,.5+2.3*s(1.2,3.4),3.4-1.6*g],t:[3.5,.1,0],f:.88-.42*s(2.2,5.3),r:0,m:.5*(1-g)+.1,lag:.8,ban:1498,bw:g,bh:.3};}`},
e3:{...C,mblur:0,manos:M('co2'),m0:1416,n:160,cam:`(u,t)=>{${ss}const g=s(2.0,3.2);return {modo:'via',tope:1484,e:[-8.2,.5+1.2*s(1.2,3.4),3.4-3.0*g],t:[3.5,.1,0],f:.88-.34*s(2.2,5.3),r:0,m:.5*(1-g)+.1,lag:.8,ban:1498,bw:g,bh:.3};}`},
};
