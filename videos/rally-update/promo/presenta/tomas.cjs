// Las tomas de la presentación. prep y cuadro corren dentro del juego; B = un golpe de la música en segundos.
// QC = cámara: e (ojo) y t (hacia dónde mira) en metros respecto al carro [adelante, lado, alto]; pe/pt respecto a la pista [metro, lado, alto]; f = lente
module.exports=B=>{const N={season:'invierno',night:true,rev:true},G={season:'verano',rev:true},P={season:'primavera'},I={season:'invierno'},
 // detalle con el carro quieto: la cámara se desliza de c0 a c1
 det=(c0,c1,g=2,o={})=>({st:'grecia',o:G,m:1558,dur:g*B+.3,cuadro:`t=>{const u=Math.min(1,t/${(g*B).toFixed(3)}),m=(a,b)=>a.map((v,i)=>v+(b[i]-v)*u),A=${JSON.stringify(c0)},Z=${JSON.stringify(c1)};QC={e:m(A.e,Z.e),t:m(A.t,Z.t),f:A.f+(Z.f-A.f)*u};}`,...o}),
 acc=(st,o,m,q,cam,g=2,x={})=>({st,o,m,q:5,dur:g*B+.3,cuadro:`t=>{QC=(${cam})(t);}`,...x});
return {
// golpes 0, 3 y 6: NO, PAL, R2 con bengalas; 9: faros
'p_nombre':{st:'montecarlo',o:N,m:900,dur:12*B+.4,
 prep:`(()=>{const B=${B},c=S.car,X=c.x*K,Z=c.y*K,f=[Math.cos(c.a),Math.sin(c.a)],w=(ad,la,y)=>{const x=X+f[0]*ad-f[1]*la,z=Z+f[1]*ad+f[0]*la;return {x,z,y:S.W.H(x,z)+y};};
  // punto del fondo visto desde el ángulo g de la cámara: d metros detrás del carro, s a un lado
  const v=(g,d,s)=>{const a=g*Math.PI/180;return [-Math.cos(a)*d-Math.sin(a)*s,-Math.sin(a)*d+Math.cos(a)*s];};window.HL0=S.env.hl;S.env.hl=0;window.BB=B;
  const A=v(34,3.6,-2.7),C=v(18,3.8,2.7),E=v(2,4.6,-3.1),H=v(-2,4.6,3.2);
  gente([A,C,E,H,v(30,4.6,-3.6),v(20,5,3.7),v(8,5.4,-1.9),v(-10,5.2,2.0),v(0,5.6,-4.2),v(-6,5.6,4.4),v(-22,4.4,-3.4),v(-26,4.2,3.0)]);
  FL.push({...w(2.2,3.4,2.7),t:0,w:3.4,luz:1},{...w(2.2,-3.6,2.7),t:3*B,w:3.4,luz:1},{...w(...E,2.1),t:6*B,w:3.2},{...w(...H,2.1),t:6*B+.06,w:3.2},{...w(...A,2.1),t:0},{...w(...C,2.1),t:3*B});})()`,
 cuadro:`t=>{const B=BB,u=t/(12*B),a=(38-70*u)*Math.PI/180,R=6.6-.7*u;QC={e:[R*Math.cos(a),R*Math.sin(a),.8],t:[0,0,1.86],f:1.12};S.env.hl=t>=9*B?HL0*(t<9*B+.05?2.4:t<9*B+.1?.2:1.25):0;
  const c=S.car,at=c.a+a*.86,X=c.x*K-Math.cos(at)*2.6,Z=c.y*K-Math.sin(at)*2.6,y=c.h,par=t0=>{const d=t-t0;return d<0?null:(d>.07&&d<.12)?0:1;};
  TXT=[renglon('NO|PAL',[X,y+3.25,Z],at,4.75,2.0,[par(0),par(3*B)]),renglon('R2',[X,y+1.35,Z],at,2.6,1.75,[par(6*B)])];}`},
// detalles de cerca, de día en Grecia
'd_rin':det({e:[2.5,2.5,.55],t:[1.25,.8,.42],f:.44},{e:[1.9,2.6,.5],t:[1.2,.8,.4],f:.4}),
'd_faro':det({e:[3.9,2.0,.9],t:[1.95,.62,.68],f:.36},{e:[4.0,1.5,.85],t:[1.95,.55,.66],f:.33},1),
'd_cofre':det({e:[4.4,1.5,2.1],t:[1.15,-.25,.95],f:.5},{e:[4.2,.9,2.0],t:[1.1,-.25,.95],f:.48},1),
'd_aleron':det({e:[-5.0,3.0,1.7],t:[-1.6,.35,1.0],f:.52},{e:[-5.1,2.3,1.65],t:[-1.6,.3,1.0],f:.5},1),
'd_frente':det({e:[4.7,2.3,.45],t:[1.4,.25,.7],f:.66},{e:[4.3,1.9,.42],t:[1.5,.2,.7],f:.64},1),
'd_lado':det({e:[2.2,5.0,.8],t:[1.6,.9,.72],f:.6},{e:[-.6,5.0,.85],t:[-.9,.9,.76],f:.6}),
// acción a velocidad real
'a_salto':acc('grecia',G,1652,5,`t=>({e:[5.4,3.4,-.1],t:[.2,0,1.0],f:1.0})`),
'a_rueda':acc('portugal',P,1000,5,`t=>({e:[2.7,2.1,.5],t:[.95,.75,.5],f:.78})`,2,{mud:.45}),
'a_pueblo':acc('grecia',G,866,5,`t=>({pe:[893,-2.3,.6],t:[0,0,.8],f:.95})`),
'a_nieve':acc('suecia',I,818,5,`t=>({e:[-5.0,-1.9,1.1],t:[4,0,.9],f:1.1})`),
'a_noche':acc('montecarlo',N,880,5,`t=>({e:[-5.4,1.6,1.2],t:[5,0,1.0],f:1.15})`,2,{prep:`(()=>{valla(880,940,7);for(let i=0;i<50;i++)render(1/30);})()`}),
'a_mina':acc('grecia',G,1339,5,`t=>({pe:[1357,2.6,.55],t:[0,0,.7],f:.95})`),
// final: derrape con freno de mano en la horquilla; BORN TO (0) y RALLY (2)
'p_final':{st:'montecarlo',o:N,m:1000,q:4,dur:15*B+.6,
 prep:`(()=>{const B=${B};window.BB=B;window.HL0=S.env.hl;const b=playerInput;playerInput=()=>{const i=b();if(TT0>.25&&TT0<2.6&&Math.abs(i.steer)>.12){i.hand=(TT0*5|0)%3?1:0;i.gas=1;i.brake=0;i.steer=Math.sign(i.steer);}return i;};valla(996,1124,8);for(let i=0;i<40;i++)render(1/30);})()`,
 cuadro:`t=>{const B=BB,u=t/(15*B),a=(-30+58*u)*Math.PI/180,R=6.6;window.AS=window.AS==null?S.car.a:AS+angNorm(S.car.a-AS)*.05;const c=S.car,d=AS-c.a;QC={e:[R*Math.cos(a+d),R*Math.sin(a+d),.85],t:[0,0,1.86],f:1.12};despeja();
  const at=AS+a*.86,X=c.x*K-Math.cos(at)*2.6,Z=c.y*K-Math.sin(at)*2.6,y=c.h,par=t0=>{const d=t-t0;return d<0?null:(d>.07&&d<.12)?0:1;};
  TXT=[renglon('BORN TO',[X,y+3.95,Z],at,4.2,1.05,[par(0)]),renglon('RALLY',[X,y+1.75,Z],at,4.75,1.95,[par(2*B)])];}`},
};};
