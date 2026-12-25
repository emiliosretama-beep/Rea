const PT={season:'primavera'},MAL="(i,m,c)=>m>512?({...i,gas:1,brake:0,hand:0}):i";   // MAL: entra a fondo, sin frenar ni freno de mano
module.exports={
// --- 1: daño ---
'1_va':{st:'portugal',car:'r2',m0:1010,n:45,q:3,o:PT,cam:{at:[-6.5,-5],la:[2.4,1.2],al:.9,fov:.85,ade:.4}},
'1_golpe':{st:'portugal',car:'r2',n:75,q:2,o:PT,choque:{m:1095,v:115,antes:70,cam:[-3.4,-10.4,1.5,.95,3.9]}},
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
'2_noche':{st:'bosque',car:'r2',m0:1190,n:140,q:4,cab:1,o:{season:'otono',night:true}},
// --- 3: horquilla (Serra das Fragas, metro 542 a 573, a la izquierda) ---
'3_ent':{st:'portugal',car:'r2',m0:468,n:60,q:4,o:PT,ver:['pace'],cab:1},
'3_mal':{st:'portugal',car:'r2',m0:508,n:75,q:3,o:PT,cam:{fija:[556,9,2.2,1.0],mira:[538,0,.6]},manos:MAL},
'3_bien':{st:'portugal',car:'r2',m0:508,n:120,q:3,o:PT,cam:{fija:[556,9,2.2,1.0],mira:[538,0,.6]}},
'3_freno':{st:'portugal',car:'r2',m0:500,n:60,q:3,o:PT,cam:{at:[4.6,4.0],la:[-1.6,-1.2],al:.75,fov:.85,ade:1.5}},
'3_mano':{st:'portugal',car:'r2',m0:540,n:75,q:2,o:PT,cam:{at:[1.8,2.8],la:[-3.6,-3.2],al:.8,fov:.9,ade:-.4}},
'3_arriba':{st:'portugal',car:'r2',m0:536,n:100,q:2,o:PT,cam:{fija:[560,4.5,10.5,.8],mira:[553,-.5,0]}},
'3_gas':{st:'portugal',car:'r2',m0:560,n:75,q:3,o:PT,cam:{at:[-5.6,-5],la:[2,-1.4],al:.8,fov:.85,ade:.3}},
// --- 4: con qué carro empezar ---
'4_menu':{n:60,dom:1,pantalla:'cat',toca:[26,'#catL button',2]},
'4_rapido':{st:'portugal',car:'lince',m0:512,n:70,q:3,o:PT,cam:{fija:[556,9,2.2,1.0],mira:[538,0,.6]},manos:MAL},
'4_r4':{st:'asfalto',car:'lino',m0:118,n:70,q:3,o:{season:'otono'},cam:{at:[-5.6,-4.4],la:[2.6,1.2],al:.95,fov:.85,ade:.3}},
'4_r3':{st:'bosque',car:'fiera',m0:1553,n:75,q:3,o:{season:'otono'},cam:{fija:[1580,-6.5,1.6,.9]}},
'4_r3b':{st:'bosque',car:'fiera',m0:1300,n:60,q:3,o:{season:'otono'},cam:{at:6,la:0,al:2,fov:.95,ade:4}},
'4_r2':{st:'colinas',car:'lanza',m0:1284,n:68,q:3,cam:{fija:[1322,5.2,1.0,.75]}},
'4_r1':{st:'finlandia',car:'r1',m0:1838,n:68,q:3,o:{season:'verano'},cam:{fija:[1885,5.6,.9,.7]}},
'4_leg':{st:'asfalto',car:'centella',m0:795,n:80,q:3,o:{season:'otono'},cam:{fija:[826,9.5,3.4,1.0],mira:[818,0,.4]}},
'4_leg2':{st:'desierto',car:'coyote',m0:955,n:80,q:3,cam:{fija:[975,-9,3,1.0],mira:[968,0,.4]}},
// --- 5: la historia de 1983 (Centella, tracción trasera, contra Coloso, 4x4) ---
'5_gancho':{st:'montecarlo',car:'centella',m0:1886,n:84,q:3,cam:{fija:[1927,9.5,2.6,.9],mira:[1920,0,.5]}},
'5_4x4':{st:'suecia',car:'coloso',m0:1176,n:68,q:3,cam:{fija:[1204,5.2,1.3,.85]}},
'5_trasera':{st:'portugal',car:'centella',m0:512,n:110,q:3,o:PT,cam:{fija:[560,4.5,10.5,.8],mira:[553,-.5,0]}},
'5_para':{st:'montecarlo',car:'centella',m0:1500,n:80,q:2,cam:{at:[-6.2,-5.2],la:[3.2,1.6],al:1.0,fov:.85,ade:.2},antes:"S.car.vx=S.car.vy=S.car.vf=0;",manos:"(i,m,c)=>({...i,gas:0,brake:1,steer:.3})"},
'5_publico':{st:'montecarlo',car:'centella',m0:1524,n:70,q:3,cam:{fija:[1552,4.4,1.3,.85]}},
'5_tunel':{st:'montecarlo',car:'centella',m0:1388,n:66,q:3,cam:{fija:[1440,-3.2,1.3,.7],mira:[1413,0,1.6]}},
'5_menu':{n:60,dom:1,pantalla:'cat',toca:[22,'#catL button',4]},
'5_wild':{st:'desierto',car:'centella',m0:1998,n:90,q:3,cam:{fija:[2044,9,3,1.0],mira:[2036,0,.4]}},
'5_wild2':{st:'asfalto',car:'centella',m0:628,n:90,q:3,o:{season:'otono'},cam:{fija:[668,9.5,3.2,1.0],mira:[660,0,.4]}}
};
