// "Could you drive blind?": 17 s seguidos dentro de la cabina, a tiempo real (q:4), grabados dos veces: con faros (luz) y a oscuras (osc).
// Montecarlo de noche, de regreso, desde el metro 1588 (75.3 s de carrera). Cada pasada va en tres pedazos de 170 cuadros.
module.exports=()=>{const N={season:'invierno',night:true,rev:true},T={};
 for(const [k,osc] of [['luz',0],['osc',1]])for(const i of [0,1,2])T[`c_${k}${i}`]={st:'montecarlo',o:N,m:1588,q:4,dur:170/30,cab:1,
  prep:`(()=>{for(let i=0;i<${i*170*4};i++)tick(FIX);${osc?`S.env.hl=0;for(const k of ['ambSky','ambGnd'])S.env[k]=S.env[k].map(v=>v*.22);`:''}for(let i=0;i<12;i++)render(1/60);})()`,
  cuadro:`t=>{QC=null;${osc?'S.env.hl=0;':''}}`};
 return T;};
