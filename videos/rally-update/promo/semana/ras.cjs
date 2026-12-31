// «Entra rápido»: una sola toma pegada al Nopal R2 y a ras del suelo mientras cambia el país (31/12/2026). La cámara es una función del tiempo del video, igual en todos los países.
// GAME=30.12-Q LIBS='{"r2":2}' LISTA=./ras.cjs FPS=30 node cine.cjs 2 <carpeta>
const fs=require('fs'),M=k=>require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(__dirname+'/pro_paso/r2_'+k+'.json')).D);
const P=30*.529,D0=56,pul=k=>D0+k*P;
// cuadro, cámara [adelante, alto, lado], lente, mira [adelante, alto, lado]
const CAM=[[0,50,.55,2.6,.62,0,.7,0],[16,32.5,.52,2.7,.72,0,.7,0],[30,17.5,.5,2.8,.9,.2,.65,0],[42,6.6,.48,3.1,1.2,.5,.6,0],[50,2.4,.5,3.45,1.4,.2,.6,0],[pul(0),.3,.52,3.6,1.46,0,.6,0],
 [68,-2.1,.55,3.7,1.42,-.2,.62,0],[84,-4.7,.6,2.3,1.35,.6,.72,0],[pul(3),-5.3,.62,-.3,1.3,1.5,.8,0],[118,-3.4,.55,-3.0,1.38,.3,.68,0],[pul(5),.4,.5,-3.6,1.46,0,.6,0],[150,3.9,.48,-2.7,1.38,-.2,.62,0],[pul(7),5.3,.46,-.4,1.28,-.8,.66,0],
 [183,4.0,.46,2.6,1.38,-.2,.6,0],[pul(9),.6,.5,3.6,1.46,0,.6,0],[pul(10),-3.4,.56,3.2,1.4,0,.66,0],[pul(11),-5.2,.6,.4,1.32,1.4,.78,0],[pul(12)+4,-3.0,.55,-3.2,1.4,.3,.66,0],[268,1.0,.5,-3.6,1.46,0,.6,0],[284,4.7,.46,-2.7,1.34,-.2,.55,0],[300,6.1,.5,-2.7,1.3,0,.0,0],[345,6.7,.56,-1.5,1.28,0,.0,0]];
const FN=`(()=>{const C=${JSON.stringify(CAM)},n=C[0].length,v=T=>{let i=0;while(i<C.length-2&&T>=C[i+1][0])i++;const a=C[i],b=C[i+1],h=b[0]-a[0],u=Math.max(0,Math.min(1,(T-a[0])/h)),o=[];for(let k=1;k<n;k++){const s=(p,q)=>(q[k]-p[k])/(q[0]-p[0]),d=s(a,b),d0=i>0?s(C[i-1],a):d,d1=i<C.length-2?s(b,C[i+2]):d,w=(x,y)=>x*y<=0?0:2*x*y/(x+y),m0=i>0?w(d0,d):d,m1=i<C.length-2?w(d,d1):d;o.push((2*u**3-3*u*u+1)*a[k]+(u**3-2*u*u+u)*h*m0+(3*u*u-2*u**3)*b[k]+(u**3-u*u)*h*m1);}return o;};
 return (u,t)=>{const T=G0+t*30,c=v(T),x=T/30,j=(s)=>Math.sin(x*7.1+s)*.5+Math.sin(x*13.3+s*2.1)*.3+Math.sin(x*23.7+s*3.3)*.2;return {modo:'ras',e:[c[0],c[1]+.018*j(1),c[2]+.03*j(4)],t:[c[4],c[5]+.03*j(7),c[6]+.04*j(9)],f:c[3],r:1.6*Math.sin(x*1.3)+.5*j(3),m:0,lag:1};};})()`;
exports.CAM=CAM;exports.pul=pul;exports.D0=D0;
// país: tramo, estación, noche, lluvia, cuadro en que entra y sale, y metro en el que está al entrar (o al salir, en el primero)
const W=JSON.parse(fs.readFileSync(process.env.PLAN||__dirname+'/ras_plan.json'));
const L={};for(const q of W)L[q.k]={mg:1.4,suave:.05,manos:M(q.p||q.k),o:{season:q.est,night:q.noche||0,rain:q.lluvia||0},st:q.st,car:'r2',m0:q.m0,n:q.g1-q.g0,g0:q.g0,cam:FN.replace('G0',q.g0)};
module.exports=L;
