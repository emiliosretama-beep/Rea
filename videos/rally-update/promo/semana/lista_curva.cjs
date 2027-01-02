// Misma curva, otro mundo: bosque (Finlandia 2), horquilla izquierda 484-511 m, siete mundos. Datos por cuadro en <toma>.datos.json
const D="f=>{const c=S.car;(window.DATOS=window.DATOS||[]).push([+(c.ti*SP*K).toFixed(2),Math.round(Math.hypot(c.vx,c.vy)*PX2KMH),+(S.lastInp.brake||0)?1:0,S.hits||0,c.off?1:0,+latDe(c).toFixed(2),Math.round(angNorm(c.a-Math.atan2(c.vy,c.vx))*57.3)]);}";
const PIL=require('./pilota_curva.json');   // piloto de rally (pilota.cjs), no el del juego
const M={ver:{season:'verano',night:0,rain:0},llu:{season:'verano',night:0,rain:1},oto:{season:'otono',night:0,rain:0},inv:{season:'invierno',night:0,rain:0},nev:{season:'invierno',night:0,rain:1},noc:{season:'verano',night:1,rain:0},nll:{season:'otono',night:1,rain:1}};
const C={cur:{m0:458,n:165,cam:{fija:[492,8,3,1.1]}},det:{m0:462,n:165,cam:{at:[7.4,6.6],la:[1.2,-1.2],al:1.5,fov:1.05,ade:4}},alto:{m0:470,n:110,cam:{fija:[500,9,9,1.25],mira:[491,-1,.5]}}};
const T={};for(const [k,o] of Object.entries(M))for(const [c,d] of Object.entries(C))T[`c_${k}_${c}`]={st:'bosque',car:'r2',q:4,o,cada:D,pil:PIL[k],...d};
module.exports=T;
