// ¿Quién salta más lejos? Serra das Fragas (Portugal), despegue en el metro 1376, todos a fondo desde el 1200. q:4 = velocidad real del juego
// Al terminar cada toma, tomas.cjs imprime en qué cuadro despega, en cuál aterriza y los metros medidos en esa misma toma.
const FONDO="(i,m,c)=>m<1520?({...i,gas:1,brake:0,hand:0}):i",o={season:'primavera'};
const MIDE="f=>{const c=S.car,X=c.x*K,Y=c.y*K,m=c.ti*SP*K,di=t=>setTimeout(()=>{throw Error(t)});if(c.air&&m>1370&&!window.V0){window.V0=[X,Y];di('DESPEGA '+f);}if(window.V0&&!c.air&&!window.V1&&Math.hypot(X-V0[0],Y-V0[1])>9){window.V1=1;di('ATERRIZA '+f+' '+Math.hypot(X-V0[0],Y-V0[1]).toFixed(1)+' m golpes '+(S.hits||0));}}";
const antes=m=>`const mm=()=>S.car.ti*SP*K;let n=0;while(mm()<${m}&&n++<20000)tick(FIX);S.car.a0s=S.car.a;await carga();`;
const L={},t=(c,m,n,cam)=>({st:'portugal',car:c,m0:1200,n,q:4,o,manos:FONDO,cada:MIDE,antes:antes(m),cam});
for(const c of ['lino','r2','centella','r1','coloso']){
 L['g_'+c]=t(c,1356,85,{fija:[1392,4.6,.8,.95]});                         // el coche le pasa por encima a la cámara
 L['v_'+c]=t(c,1366,85,{at:[1.5,-2.5],la:[8.5,7.5],al:-.6,fov:.95,ade:0,dy:.4});   // de lado, vuela con él
 L['p_'+c]=t(c,1262,110,{at:[5.4,4.6],la:[1.0,-.8],al:.9,fov:1.18,ade:5});}   // persecución hasta el salto
module.exports=L;
