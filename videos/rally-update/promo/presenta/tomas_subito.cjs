// Presentación del Súbito Imperio: todo oscuro, se encienden los faros con «Súbito» y se prende la segunda palabra con «Imperio».   (escena.cjs, CARRO=subito LIB=0)
const T0=+(process.env.T0||1),T1=+(process.env.T1||2.56),DUR=+(process.env.DUR||4.3);
module.exports=B=>({
p_subito:{st:'finlandia',o:{season:'otono',night:true},m:560,dur:DUR,
 prep:`(()=>{window.HL0=S.env.hl;S.env.hl=0;for(const q of S.W.fans)if(Math.hypot(q.x-S.car.x,q.y-S.car.y)*K<40){q.x=q.hx=q.x+5000;}S.fansDirty=true;})()`,
 cuadro:`t=>{const T0=${T0},T1=${T1},u=t/${DUR},a=(30-52*u)*Math.PI/180,R=6.9-.8*u;QC={e:[R*Math.cos(a),R*Math.sin(a),.62],t:[0,0,1.95],f:1.12};S.env.hl=t>=T0?HL0*(t<T0+.05?2.4:t<T0+.1?.15:t<T0+.17?1.8:1.25):0;
  const c=S.car,at=c.a+a*.86,X=c.x*K-Math.cos(at)*2.7,Z=c.y*K-Math.sin(at)*2.7,y=c.h,par=t0=>{const d=t-t0;return d<0?(t<T0?null:0):(d>.07&&d<.12)?0:1;};
  TXT=[renglon('SÚBITO',[X,y+3.35,Z],at,4.5,1.75,[par(T0)]),renglon('IMPERIO',[X,y+1.5,Z],at,4.9,1.6,[par(T1)])];}`},
// cierre: de día, el carro abajo para que arriba quepan el nombre del juego y el enlace
s_final:{st:'bosque',o:{season:'otono'},m:1700,dur:6.2,
 prep:`(()=>{for(const q of S.W.fans)if(Math.hypot(q.x-S.car.x,q.y-S.car.y)*K<14){q.x=q.hx=q.x+5000;}S.fansDirty=true;})()`,
 cuadro:`t=>{const u=t/6.2,a=(38-26*u)*Math.PI/180,R=7.0-.4*u;QC={e:[R*Math.cos(a),R*Math.sin(a),.75],t:[0,0,2.5],f:1.12};}`},
});
