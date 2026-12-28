// Pruebas de cámara para el reel cinematográfico (Centella 82 y candidatos). Montecarlo de día, sin rótulos.
const M={st:'montecarlo',q:4,mg:1.4,o:{season:'verano',night:0,rain:0}},c={...M,car:'centella'};
module.exports={
c_sigue:{...c,m0:700,n:90,cam:{at:[-6.4,-5.4],la:[2.6,-2.2],al:.8,fov:1.0,ade:-.2}},
c_tras:{...c,m0:700,n:90,cam:{at:[6.2,5.4],la:[1.8,-1.6],al:.95,fov:1.0,ade:3}},
c_aereo:{...c,m0:760,n:90,cam:{at:[2,-3],la:[1,-1],al:15,fov:.8,ade:4}},
c_cab:{...c,m0:700,n:90,cab:1,ver:['nada']},
s_cab:{...M,car:'saeta',m0:700,n:90,cab:1,ver:['nada']},
o_cab:{...M,car:'coloso',m0:700,n:90,cab:1,ver:['nada']},
y_cab:{...M,car:'coyote',m0:700,n:90,cab:1,ver:['nada']},
};
