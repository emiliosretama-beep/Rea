// Video 6: la historia de 1983 contada con calma. q:5 = la velocidad que marca el velocímetro (el juego mueve el mundo a 0.8).
const PT={season:'primavera'},V={season:'verano'},O={season:'otono'};
module.exports={
'6_menu_es':{n:70,dom:1,pantalla:'cat',lang:'es',toca:[22,'#catL button',4]},
'6_gancho':{st:'montecarlo',car:'centella',m0:1560,n:150,q:5,cam:{at:[5.4,4.2],la:[1.0,-.5],al:[.95,.8],fov:1.18,ade:5}},
'6_k_nieve':{st:'suecia',car:'coloso',m0:1122,n:84,q:5,cam:{fija:[1172,4.4,.9,.95]}},
'6_k_salto':{st:'finlandia',car:'coloso',m0:1812,n:90,q:5,o:V,cam:{fija:[1878,4.6,.8,.9]}},
'6_k_lado':{st:'finlandia',car:'coloso',m0:1530,n:70,q:5,o:V,cam:{at:[-1.6,1.2],la:[3.9,4.0],al:.75,fov:1.1,ade:.3}},
'6_c_frente':{st:'asfalto',car:'centella',m0:1290,n:150,q:5,o:O,cam:{at:[-4.6,-4.0],la:[1.4,-1.0],al:.55,fov:1.1,ade:.2}},
'6_c_curva':{st:'asfalto',car:'centella',m0:783,n:92,q:5,o:O,cam:{fija:[826,9.5,3.4,1.0],mira:[818,0,.4]}},
'6_c_persigue':{st:'colinas',car:'centella',m0:1090,n:120,q:5,cam:{at:[5.2,4.6],la:[-.8,.8],al:.9,fov:1.2,ade:5}},
'6_c_monte':{st:'montecarlo',car:'centella',m0:70,n:120,q:5,cam:{at:5.0,la:.4,al:1.0,fov:1.15,ade:5}},
'6_c_monte2':{st:'montecarlo',car:'centella',m0:1428,n:120,q:5,cam:{at:[5.2,4.4],la:[.8,-.6],al:.85,fov:1.18,ade:5}},
'6_c_publico':{st:'montecarlo',car:'centella',m0:1502,n:80,q:5,cam:{fija:[1552,4.0,.9,.95]}},
'6_g_k':{st:'colinas',car:'coloso',m0:1276,n:50,q:5,cam:{fija:[1322,4.6,.8,.85]}},
'6_g_c':{st:'portugal',car:'centella',m0:1352,n:50,q:5,o:PT,cam:{fija:[1394,4.4,.8,.85]}},
'6_g_k2':{st:'desierto',car:'coloso',m0:578,n:50,q:5,cam:{fija:[632,-4.6,.8,.9]}},
'6_g_c2':{st:'finlandia',car:'centella',m0:806,n:50,q:5,o:V,cam:{fija:[852,-4.6,.8,.85]}},
'6_vacio':{st:'montecarlo',car:'centella',m0:1200,n:110,q:4,cam:{fija:[1552,4.4,1.3,.85],mira:[1520,0,1]}},
'6_c_victoria':{st:'portugal',car:'centella',m0:556,n:110,q:5,o:PT,cam:{at:[-5,-4.2],la:[2.4,-1.2],al:.6,fov:1.05,ade:.2}},
'6_k_84':{st:'nieve',car:'coloso',m0:1590,n:120,q:5,cam:{at:[5.4,4.6],la:[1.0,-.8],al:.9,fov:1.18,ade:5}},
'6_n_lado':{st:'desierto',car:'centella',m0:928,n:110,q:5,cam:{fija:[975,-9,2.4,1.0],mira:[967,0,.4]}},
'6_n_cab':{st:'finlandia',car:'centella',m0:1500,n:100,q:5,o:V,cab:1},
'6_n_cola':{st:'bosque',car:'centella',m0:1880,n:120,q:5,o:O,cam:{at:[5.2,4.4],la:[-1.0,1.0],al:.85,fov:1.2,ade:5}},
'6_tunel':{st:'montecarlo',car:'centella',m0:1352,n:90,q:5,cam:{fija:[1440,-3.2,1.1,.72],mira:[1413,0,1.6]}},
'6_k_84b':{st:'nieve',car:'coloso',m0:1738,n:100,q:5,cam:{fija:[1824,4.6,.9,.9]}},
'6_c_polvo':{st:'desierto',car:'centella',m0:1330,n:110,q:5,cam:{at:[5.4,4.4],la:[-1.2,1.0],al:.85,fov:1.2,ade:5}},
'6_para':{st:'montecarlo',car:'centella',m0:1500,n:110,q:2,cam:{at:[-6.4,-5.0],la:[3.4,1.4],al:.9,fov:.85,ade:.2},antes:"S.car.vx=S.car.vy=S.car.vf=0;",manos:"(i,m,c)=>({...i,gas:0,brake:0,hand:1,steer:.35})"}
};
