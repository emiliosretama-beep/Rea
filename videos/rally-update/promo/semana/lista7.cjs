// Grabar con GAME=<juego>/index.html (la versión publicada: es lo que la gente juega hoy).
// Video 1 (versión larga): el daño contado con calma. q:5 = la velocidad que marca el velocímetro; los choques (q:2) se aceleran o frenan en el montaje.
const PT={season:'primavera'},V={season:'verano'},O={season:'otono'};
const GF="const c=S.car,f=[Math.cos(c.a),Math.sin(c.a)];hitDamage(c,f[0],f[1],900);hitDamage(c,f[0],f[1],900);",GL="const c=S.car,f=[Math.cos(c.a),Math.sin(c.a)];hitDamage(c,-f[1],f[0],900);hitDamage(c,-f[1],f[0],900);";
module.exports={
// motor: 5 pasos de 5 min = 25; dirección: 7 pasos de 4 min = 28. Ya no alcanza: el juego responde "Not enough time"
'7_asist':{n:246,dom:1,dmg:{f:.5,l:.2,r:.5,b:.6},asist:[[72,'eng'],[82,'eng'],[92,'eng'],[102,'eng'],[112,'eng'],[144,'steer'],[171,'steer'],[188,'steer'],[214,'rear']]},
'7_va':{st:'finlandia',car:'r2',m0:1105,n:80,q:5,o:V,cam:{at:[5.4,4.4],la:[.9,-.4],al:.9,fov:1.18,ade:5}},
'7_golpe2':{st:'desierto',car:'r2',n:90,q:2,choque:{m:1090,r:1.0,v:120,antes:80,cam:[2.6,-9.6,1.3,1.0,1.7]}},
'7_golpe3':{st:'finlandia',car:'r2',n:90,q:2,o:V,choque:{m:1189,r:1.0,v:120,antes:80,cam:[2.6,-9.6,1.3,1.0,1.7]}},
'7_vidrio':{st:'finlandia',car:'r2',m0:1500,n:110,q:5,o:V,cab:1,cada:"f=>{if(f===16){"+GF+"}}"},
'7_motor':{st:'colinas',car:'r2',m0:1060,n:120,q:5,ver:['dmgAlert'],cam:{at:[-5.4,-4.6],la:[2.4,-1.2],al:.8,fov:1.05,ade:.4},antes:"destroza();S.dmg.f=.8;S.parts.length=0;",cada:"f=>{aviso('eng2',f>6);if(f%2===0)humo(1);}"},
'7_lado':{st:'montecarlo',car:'r2',m0:205,n:90,q:4,cam:{at:[5.6,5.0],la:[-1.5,-1.3],al:1.2,fov:1.12,ade:4},manos:"(i,m,c)=>S.hits||m<219?i:({...i,steer:.4,gas:1,brake:0,hand:0})"},
'7_lado_b':{st:'montecarlo',car:'r2',m0:205,n:90,q:4,cam:{at:[-5.0,-4.6],la:[-1.8,-1.5],al:.95,fov:1.08,ade:.4},manos:"(i,m,c)=>S.hits||m<219?i:({...i,steer:.4,gas:1,brake:0,hand:0})"},
'7_tira':{st:'finlandia',car:'r2',m0:560,n:140,q:5,o:V,ver:['dmgAlert'],cab:1,antes:GL,cada:"f=>{window.QF=f;aviso('pullR',f>6);}",manos:"(i,m,c)=>(window.QF||0)<22?({...i,steer:0}):i"},
'7_tira_b':{st:'finlandia',car:'r2',m0:560,n:120,q:5,o:V,cam:{at:[5.4,4.8],la:[.6,-.4],al:.95,fov:1.15,ade:5},antes:GL,cada:"f=>{window.QF=f;}",manos:"(i,m,c)=>(window.QF||0)<22?({...i,steer:0}):i"},
'7_meta':{st:'portugal',car:'r2',m0:1863,n:120,q:5,o:PT,cam:{at:[5.4,4.6],la:[-.8,.6],al:.95,fov:1.15,ade:5},antes:GL+"destroza();S.dmg.f=.2;S.parts.length=0;"},
'7_sig':{st:'suecia',car:'r2',m0:2,n:110,q:5,cam:{at:[-5.0,-4.4],la:[2.6,1.0],al:.8,fov:1.02,ade:.4},antes:"destroza();S.parts.length=0;",cada:"f=>{if(f%3===0)humo(1);}"},
'7_sig2':{st:'suecia',car:'r2',m0:1000,n:110,q:5,cam:{at:[5.2,4.6],la:[1.2,-.8],al:.9,fov:1.18,ade:5},antes:"destroza();S.parts.length=0;",cada:"f=>{if(f%3===0)humo(1);}"}
};
