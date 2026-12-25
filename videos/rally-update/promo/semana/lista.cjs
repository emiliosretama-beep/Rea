const PT={season:'primavera'};
module.exports={
// --- 1: daño ---
'1_va':{st:'portugal',car:'r2',m0:1010,n:45,q:3,o:PT,cam:{at:[-6.5,-5],la:[2.4,1.2],al:.9,fov:.85,ade:.4}},
'1_golpe':{st:'portugal',car:'r2',n:75,q:2,o:PT,choque:{m:1095,v:115,antes:70,cam:[-2.6,-9.6,1.6,.98,2.5]}},
'1_golpe_f':{st:'portugal',car:'r2',n:60,q:2,o:PT,choque:{m:1095,v:115,antes:70,cam:[-1.6,3.2,1.2,.95,9]}},
'1_tira':{st:'finlandia',car:'r2',m0:560,n:75,q:4,o:{season:'verano'},ver:['dmgAlert'],cab:1,cada:"f=>aviso('pullR',f>4)",antes:"const c=S.car,f=[Math.cos(c.a),Math.sin(c.a)];hitDamage(c,-f[1],f[0],900);hitDamage(c,-f[1],f[0],900);",manos:"(i,m,c)=>({...i,steer:0,gas:.7,brake:0,hand:0})"},
'1_tira_b':{st:'finlandia',car:'r2',m0:560,n:75,q:4,o:{season:'verano'},ver:['dmgAlert'],cam:{at:6.4,la:0,al:2.2,fov:.95,ade:3},cada:"f=>aviso('pullR',f>4)",antes:"const c=S.car,f=[Math.cos(c.a),Math.sin(c.a)];hitDamage(c,-f[1],f[0],900);hitDamage(c,-f[1],f[0],900);",manos:"(i,m,c)=>({...i,steer:0,gas:.7,brake:0,hand:0})"},
'1_motor':{st:'colinas',car:'r2',m0:1180,n:75,q:3,ver:['dmgAlert'],cam:{at:[-5.4,-4.6],la:[2.6,1.4],al:1.1,fov:.82,ade:.6},antes:"destroza();S.dmg.f=.8;S.parts.length=0;",cada:"f=>{aviso('eng2',f>4);if(f%2===0)humo(1);}",manos:"(i,m,c)=>({...i,gas:.6})"},
'1_asist':{n:155,dom:1,asist:[[30,'eng'],[42,'eng'],[54,'eng'],[68,'steer'],[79,'steer'],[90,'steer'],[108,'eng'],[122,'steer']]},
// --- 2: copiloto ---
'2_cab':{st:'finlandia',car:'lince',m0:700,n:90,q:4,ver:['pace'],cab:1,o:{season:'verano'}},
'2_izq2':{st:'suecia',car:'r1',m0:1690,n:90,q:4,ver:['pace'],cam:{at:6,la:0,al:2.1,fov:.95,ade:4}},
'2_der5':{st:'suecia',car:'r1',m0:1776,n:80,q:4,ver:['pace'],cam:{at:6,la:0,al:2.1,fov:.95,ade:4}},
'2_salto':{st:'finlandia',car:'r1',m0:780,n:80,q:4,ver:['pace'],cam:{at:7,la:0,al:1.8,fov:.95,ade:4},o:{season:'verano'}},
'2_hielo':{st:'suecia',car:'r2',m0:1405,n:75,q:4,ver:['pace'],cam:{at:6,la:0,al:2.1,fov:.95,ade:4}},
'2_noche':{st:'bosque',car:'r2',m0:1190,n:90,q:4,cab:1,o:{season:'otono',night:true}},
// --- 3: horquilla ---
'3_mal':{st:'portugal',car:'r2',m0:490,n:100,q:4,o:PT,cam:{fija:[552,10,5,1.0],mira:[556,0,0]},manos:"(i,m,c)=>m>515?({...i,gas:1,brake:0,hand:0}):({...i,gas:1,brake:0})"},
'3_bien':{st:'portugal',car:'r2',m0:490,n:110,q:4,o:PT,cam:{fija:[552,10,5,1.0],mira:[556,0,0]}},
'3_bosque':{st:'bosque',car:'r2',m0:575,n:110,q:4,o:{season:'otono'},cam:{fija:[628,-10,5,1.0],mira:[632,0,0]}}
};
