// «¿Es para Mac?»: el arranque del video (cine.cjs)
const fs=require('fs'),M=f=>require('./traza_pro.cjs').manos(JSON.parse(fs.readFileSync(__dirname+'/'+f+'.json')).D);
module.exports={
 k:{mg:1.4,suave:.05,o:{season:'invierno',night:0,rain:0},st:'bjork',car:'saeta',manos:M('pro_lanza/se'),m0:905,n:96,fuera:1,cam:`(u,t)=>({modo:'via',e:[9.5,-1.2,1.15],t:[0,.7,0],f:.95,r:1.2*Math.sin(t*1.7),m:1.1})`},
 get fk(){return {...this.k,desde:84,n:252};},   // la misma carrera sigue, difuminada, detrás de «Sí» y del navegador
};
