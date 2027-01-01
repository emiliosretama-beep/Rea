// Argentina: qué luz del propio juego se ve más de cine (estación, hora y paisaje), sin mover el sol
const fs=require('fs'),M=k=>require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(__dirname+'/pro_arg/'+k+'.json')).D);
const J=`(u,t)=>({modo:'via',e:[-7.5,-.5,1.0],t:[4,1.6,0],f:1.1,r:0,m:.5,lag:.8})`,b={st:'condor',car:'yarara1',mg:1.4,fuera:1,manos:M('co2'),m0:1416,n:36,cam:J};const T={};
for(const am of ['fac','new'])for(const [k,o] of Object.entries({ver:{season:'verano'},oto:{season:'otono'},pri:{season:'primavera'},noc:{season:'verano',night:1}}))T[am+'_'+k]={...b,o:{night:0,rain:0,...o,amb:am}};
module.exports=T;
