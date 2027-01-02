// «Con los ojos cerrados» (2/1/2027): UNA carrera continua en Kakia, Grecia, otoño y paisaje Cálido. GAME=juego0101 (02.01-A) LIBS='{"lince":4}' (Gravazul 13, la última de Amateur)
// Todas las tomas arrancan en el mismo metro (M0) y solo graban su pedazo (desde:): así el cuadro n de cada una es el cuadro n de la carrera.
const fs=require('fs'),f=k=>__dirname+'/pro_ojos/'+k+'.json',M=(...k)=>{const q=k.find(q=>fs.existsSync(f(q)));return require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(f(q))).D);};
const v={mg:1.4,o:{season:'otono',night:0,rain:0,amb:'fac'},amb:'fac',st:'kakia',car:'lince',fuera:1,manos:M('k2','k1')};
const P=(m,l,h,fo=.98,lag=.6,t='0,.5,0')=>`(u,t)=>({modo:'pista',e:[${m},${l},${h}],t:[${t}],f:${fo},r:0,lag:${lag},m:.35})`,V=(e,t,fo=1.2)=>`(u,t)=>({modo:'via',e:[${e}],t:[${t}],f:${fo},r:0,m:.6,lag:.75})`;
exports.v=v;exports.P=P;exports.V=V;
const M0=130,T=(t0,txt)=>txt.replace('(u,t)=>(','(u,tt)=>{const t=Math.max(0,tt-'+t0+');return (').replace(/\)$/,');}');
// [primer cuadro, último, cámara, desenfoque de movimiento]. Tiempos de la carrera (run.json), no del video
const S={b:[132,196,T(4.2,P('265','-15+.9*t','8.5-.9*t',.95,.5))],bb:[184,240,T(6.1,V('-6.0-.4*t,1.3-.9*t,.55+.1*t','4,1.2,0',1.25)),1],c:[296,364,T(9.95,V('9.6-1.6*t,.9-.5*t,.6','0,.8,0',1.08)),1],
d:[376,462,T(12.6,P('420',-13,'5-.6*t',1.0,.5))],e:[514,576,T(17.2,V('-6.2-.6*t,-.6+.5*t,.5+.2*t','4,1.3,0',1.25)),1],f:[598,692,T(20,P(577,'-14+.8*t','8-1.0*t',1.0,.5))],z:[728,866,T(24.3,V('9.4-.55*t,-.7+.35*t,.8','0,-.55,0',1.1)),1]};
for(const k in S)exports[k]={...v,m0:M0,desde:S[k][0],n:S[k][1],cam:S[k][2],mblur:S[k][3]||0};
exports.cabA={...v,m0:M0,desde:6,n:70,cab:1};exports.cabR={...v,m0:M0,n:870,paso:4,cab:1};   // cabR a escala 1: la luz que se cuela por los párpados y el sonido de toda la carrera
if(process.env.PRUEBA)for(const [k,m0,n,cam,mb] of [['bb1',262,54,V('-6.0-.4*t,1.3-.9*t,.55+.1*t','4,1.2,0',1.25),1],['bb2',262,54,V('8.6-1.0*t,-.9+.6*t,.6','0,.8,0',1.1),1],['z2',706,60,V('8.2,.4,.7','0,1.5,0',1.1),1]])exports[k]={...v,m0,n,cam,mblur:mb};
delete exports.v;delete exports.P;delete exports.V;
