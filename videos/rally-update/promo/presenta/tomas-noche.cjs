// Segunda versión (Emilio: todo de noche, todo en Montecarlo, sin música, sin choques y rápido). q:6 = 1.2 veces lo que marca el velocímetro.
module.exports=()=>{const N={season:'invierno',night:true,rev:true},st='montecarlo',
 // cámara pegada al carro, que se desliza de c0 a c1
 j=(m,dur,c0,c1,x={})=>({st,o:N,m,q:6,dur,cuadro:`t=>{const u=Math.min(1,t/${dur}),A=${JSON.stringify(c0)},Z=${JSON.stringify(c1)},m=(a,b)=>a.map((v,i)=>v+(b[i]-v)*u),s=.012*Math.sin(t*61)+.009*Math.sin(t*97);QC={e:m(A.e,Z.e).map((v,i)=>i===2?v+s:v),t:m(A.t,Z.t),f:A.f+(Z.f-A.f)*u};}`,...x}),
 // cámara fija junto al camino: el carro pasa volando
 pasa=(m,dur,pe,f,x={})=>({st,o:N,m,q:6,dur,cuadro:`t=>{QC={pe:${JSON.stringify(pe)},t:[0,0,.75],f:${f}};}`,...x}),
 val=(a,b,p)=>({prep:`(()=>{valla(${a},${b},${p});for(let i=0;i<45;i++)render(1/30);})()`});
const G=1.213,T=[0,G/2,G,2*G,3*G];   // NO, PAL, R2, faros, arranca: en los golpes de la canción que eligió Emilio (uno fuerte cada 1.213 s; la caída, en 9.703)
return {
'n_nombre':{st,o:N,m:900,dur:4.1,
 prep:`(()=>{const T=${JSON.stringify(T)},c=S.car,X=c.x*K,Z=c.y*K,f=[Math.cos(c.a),Math.sin(c.a)],w=(ad,la,y)=>{const x=X+f[0]*ad-f[1]*la,z=Z+f[1]*ad+f[0]*la;return {x,z,y:S.W.H(x,z)+y};};
  const v=(g,d,s)=>{const a=g*Math.PI/180;return [-Math.cos(a)*d-Math.sin(a)*s,-Math.sin(a)*d+Math.cos(a)*s];};window.HL0=S.env.hl;S.env.hl=0;window.TSIL=T;window.CARRO0={x:c.x,y:c.y,a:c.a,h:c.h};
  const A=v(34,3.6,-2.7),C=v(18,3.8,2.7),E=v(2,4.6,-3.1),H=v(-2,4.6,3.2);
  gente([A,C,E,H,v(30,4.6,-3.6),v(20,5,3.7),v(8,5.4,-1.9),v(-10,5.2,2.0),v(0,5.6,-4.2),v(-6,5.6,4.4),v(-22,4.4,-3.4),v(-26,4.2,3.0)]);
  FL.push({...w(2.2,3.4,2.7),t:0,w:3.4,luz:1},{...w(2.2,-3.6,2.7),t:T[1],w:3.4,luz:1},{...w(...E,2.1),t:T[2],w:3.2},{...w(...H,2.1),t:T[2]+.06,w:3.2},{...w(...A,2.1),t:0},{...w(...C,2.1),t:T[1]});})()`,
 cuadro:`t=>{const T=TSIL,u=Math.min(1,t/T[4]),a=(38-66*u)*Math.PI/180,R=6.6-.9*u,c=CARRO0,v=(p)=>[c.x*K+Math.cos(c.a)*p[0]-Math.sin(c.a)*p[1],c.h+p[2],c.y*K+Math.sin(c.a)*p[0]+Math.cos(c.a)*p[1]];window.QT=t<T[4]?0:t<T[4]+.1?3:7;
  QC={we:v([R*Math.cos(a),R*Math.sin(a),.8]),wt:v([0,0,1.86]),f:1.12+(t>T[4]?.5*(t-T[4]):0)};S.env.hl=t>=T[3]?HL0*(t<T[3]+.05?2.4:t<T[3]+.1?.2:1.25):0;
  const at=c.a+a*.86,X=c.x*K-Math.cos(at)*2.6,Z=c.y*K-Math.sin(at)*2.6,y=c.h,par=t0=>{const d=t-t0;return d<0?null:(d>.05&&d<.1)?0:1;};
  TXT=[renglon('NO|PAL',[X,y+3.25,Z],at,4.75,2.0,[par(T[0]),par(T[1])]),renglon('R2',[X,y+1.35,Z],at,2.6,1.75,[par(T[2])])];}`},
// detalles con el carro a fondo
'n_rin':j(1560,.5,{e:[2.7,2.4,.55],t:[1.25,.8,.42],f:.5},{e:[2.1,2.5,.5],t:[1.2,.8,.4],f:.46}),
'n_faro':j(884,.5,{e:[4.9,2.6,.9],t:[1.8,.35,.68],f:.5},{e:[4.7,1.9,.85],t:[1.8,.25,.68],f:.47},{prep:`(()=>{valla(884,930,7);S.env.hl*=.22;for(let i=0;i<45;i++)render(1/30);})()`}),
'n_lado':j(1668,.75,{e:[2.6,4.0,.8],t:[1.4,.9,.7],f:.72},{e:[-1.2,4.0,.8],t:[-1.2,.9,.72],f:.72}),
'n_cola':j(1690,.5,{e:[-4.6,1.7,.75],t:[-1.6,.2,.75],f:.62},{e:[-4.4,.9,.7],t:[-1.6,.1,.75],f:.6}),
// a toda velocidad
'n_piso':j(118,.85,{e:[-3.3,1.75,.32],t:[1.6,.95,.55],f:1.0},{e:[-2.7,1.6,.28],t:[1.6,.95,.5],f:1.1},val(120,175,8)),
'n_calle':pasa(168,.85,[198,-2.5,.55],1.15,val(172,214,8)),
'n_frente':j(1650,.85,{e:[4.6,-1.9,.5],t:[0,.1,.95],f:1.15},{e:[4.0,-1.2,.42],t:[0,.1,.95],f:1.25}),
'n_cabina':{st,o:N,m:888,q:6,dur:.85,cab:1,cuadro:`t=>{QC=null;}`,...val(890,945,7)},
'n_bengalas':pasa(893,.85,[917,2.4,.6],1.1,val(896,940,6)),
'n_tunel':j(1700,.85,{e:[-4.8,.7,.95],t:[4,0,1.0],f:1.3},{e:[-4.2,-.3,.8],t:[4,0,1.0],f:1.45}),
'n_salida':pasa(1764,.85,[1795,2.7,.6],1.0,val(1790,1812,7)),
// cierre: a fondo por la calle del pueblo, sin freno de mano; BORN TO (0) y RALLY (.45)
'n_final':{st,o:N,m:98,q:6,dur:5.4,
 prep:`(()=>{valla(90,350,9);for(let i=0;i<40;i++)render(1/30);})()`,
 cuadro:`t=>{const u=t/5.4,a=(-26+50*u)*Math.PI/180,R=6.4-.5*u,s=.015*Math.sin(t*57)+.01*Math.sin(t*91);window.AS=window.AS==null?S.car.a:AS+angNorm(S.car.a-AS)*.16;const c=S.car,d=AS-c.a;QC={e:[R*Math.cos(a+d),R*Math.sin(a+d),.8+s],t:[0,0,1.86],f:1.2};despeja();
  const at=AS+a*.86,X=c.x*K-Math.cos(at)*2.6,Z=c.y*K-Math.sin(at)*2.6,y=c.h,par=t0=>{const d=t-t0;return d<0?null:(d>.05&&d<.1)?0:1;};
  TXT=[renglon('BORN TO',[X,y+3.95,Z],at,4.2,1.05,[par(0)]),renglon('RALLY',[X,y+1.75,Z],at,4.75,1.95,[par(.6065)])];}`},
};};
