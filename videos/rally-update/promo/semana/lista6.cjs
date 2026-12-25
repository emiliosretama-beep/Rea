// Video 6: la historia de 1983 contada con calma. q:5 = la velocidad que marca el velocímetro (el juego mueve el mundo a 0.8).
const PT={season:'primavera'},V={season:'verano'},O={season:'otono'};
module.exports={
'6_gancho':{st:'montecarlo',car:'centella',m0:1560,n:135,q:5,cam:{at:[5.4,4.2],la:[1.0,-.5],al:[.95,.8],fov:1.18,ade:5}},
'6_k_nieve':{st:'suecia',car:'coloso',m0:1096,n:110,q:5,cam:{fija:[1172,4.4,.8,.95]}},
'6_k_salto':{st:'finlandia',car:'coloso',m0:1770,n:110,q:5,o:V,cam:{fija:[1878,4.6,.8,.9]}},
'6_k_lado':{st:'suecia',car:'coloso',m0:420,n:120,q:5,cam:{at:[-1.4,1.6],la:[4.2,4.4],al:.7,fov:1.05,ade:.4}},
'6_c_frente':{st:'asfalto',car:'centella',m0:1290,n:130,q:5,o:O,cam:{at:[-4.6,-4.0],la:[1.4,-1.0],al:.55,fov:1.1,ade:.2}},
'6_c_curva':{st:'asfalto',car:'centella',m0:752,n:120,q:5,o:O,cam:{fija:[826,9.5,3.4,1.0],mira:[818,0,.4]}},
'6_c_persigue':{st:'colinas',car:'centella',m0:1090,n:120,q:5,cam:{at:[5.2,4.6],la:[-.8,.8],al:.9,fov:1.2,ade:5}},
'6_c_monte':{st:'montecarlo',car:'centella',m0:70,n:120,q:5,cam:{at:5.0,la:.4,al:1.0,fov:1.15,ade:5}},
'6_c_monte2':{st:'montecarlo',car:'centella',m0:1428,n:120,q:5,cam:{at:[5.2,4.4],la:[.8,-.6],al:.85,fov:1.18,ade:5}},
'6_c_publico':{st:'montecarlo',car:'centella',m0:1480,n:100,q:5,cam:{fija:[1552,4.0,.9,.95]}},
'6_g_k':{st:'colinas',car:'coloso',m0:1236,n:75,q:5,cam:{fija:[1322,4.6,.8,.85]}},
'6_g_c':{st:'portugal',car:'centella',m0:1312,n:75,q:5,o:PT,cam:{fija:[1394,4.4,.8,.85]}},
'6_g_k2':{st:'desierto',car:'coloso',m0:1385,n:75,q:5,cam:{fija:[1452,-4.6,.7,.95]}},
'6_g_c2':{st:'finlandia',car:'centella',m0:760,n:75,q:5,o:V,cam:{fija:[852,-4.6,.8,.85]}},
'6_vacio':{st:'montecarlo',car:'centella',m0:1200,n:80,q:2,cam:{fija:[1552,4.4,1.3,.85],mira:[1520,0,1]}},
'6_c_victoria':{st:'portugal',car:'centella',m0:556,n:110,q:5,o:PT,cam:{at:[-5,-4.2],la:[2.4,-1.2],al:.6,fov:1.05,ade:.2}},
'6_k_84':{st:'nieve',car:'coloso',m0:1590,n:120,q:5,cam:{at:[5.4,4.6],la:[1.0,-.8],al:.9,fov:1.18,ade:5}},
'6_n_lado':{st:'desierto',car:'centella',m0:880,n:120,q:5,cam:{fija:[975,-7.5,1.6,1.05],mira:[964,0,.5]}},
'6_n_cab':{st:'finlandia',car:'centella',m0:1500,n:100,q:5,o:V,cab:1},
'6_n_cola':{st:'bosque',car:'centella',m0:1880,n:120,q:5,o:O,cam:{at:[5.2,4.4],la:[-1.0,1.0],al:.85,fov:1.2,ade:5}}
};
