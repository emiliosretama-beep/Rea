// Reel 2, versión película: Saeta 74 y Coyote 84 en el bosque de Alemania. Sin letras. FPS=24. Con «Outro» (108.8 golpes por minuto): un plano cada 2 golpes = 1.10 s
const LUZ={el:44,az:180,sunCol:[1.4,1.2,.9],ambSky:[.18,.22,.27],ambGnd:[.14,.14,.11],shK:1,cloud:.05,hl:.35,grade:{tint:[1.02,1,.95],sat:.84,con:1.16,vig:.2,bloom:.34}};
const CAB={...LUZ,ambSky:[.42,.47,.54],ambGnd:[.32,.3,.27],sunCol:[1.7,1.42,1.0]},LEV={...CAB,ambSky:[.85,.9,.98],ambGnd:[.7,.65,.58],sunCol:[2.1,1.7,1.2]};
const x={st:'asfalto',mg:1.4,o:{season:'verano',night:0,rain:0},luz:LUZ},s={...x,car:'saeta'},c={...x,car:'coyote'},sc={...s,cab:1,luz:CAB},cc={...c,cab:1,luz:CAB},d={...s,otro:{car:'coyote',fin:1900,gap:7.6}};
module.exports={
arboles:{...s,m0:1793,n:36,cam:"(u,t)=>({modo:'sigue',e:[0,1.25,-1.25],t:[-2.5,3.0,-9],f:.95,r:-9,m:1.6})"},
s_pasa:{...s,m0:1677,n:48,cam:"(u,t)=>({modo:'pista',e:[1716,3.7,.42],t:[.4,.55,0],f:.5+.42*u,r:-7,lag:.85,m:1.8})"},
s_rueda:{...s,m0:1700,n:36,cam:"(u,t)=>({e:[2.5,.5,1.6-.1*u],t:[.35,.55,.6],f:.7,r:9,m:.9})"},
s_frente:{...s,m0:1740,n:46,cam:"(u,t)=>({modo:'sigue',e:[10.5-1.6*u,.62,2.2-3.4*u],t:[0,.95,.05],f:.5,r:4-8*u,m:1.7})"},
s_volante:{...sc,m0:1740,n:36,cam:"(u,t)=>({e:[-.23,.98,-.2],t:[.6,.66,-.3],f:1.2,r:-4,m:2})"},
s_relojes:{...sc,m0:1885,n:36,cam:"(u,t)=>({e:[.16,.9,-.14],t:[.47,.72,-.2],f:.6,r:-12,m:1.8})"},
s_palanca:{...sc,luz:LEV,m0:1946,n:30,cam:"(u,t)=>({e:[-.1,.8,-.26],t:[.17,.55,-.05],f:.62,r:11,m:1.8})"},
s_escape:{...s,m0:1784,n:40,cam:"(u,t)=>({e:[-3.5,.5,1.25],t:[-1.8,.5,.25],f:.6,r:9,m:1.3})"},
s_aereo:{...s,m0:1748,n:36,cam:"(u,t)=>({modo:'sigue',e:[-3,36,-9],t:[2,0,0],f:.56,r:38-7*u,m:1})"},
s_atras:{...s,m0:1872,suave:.14,n:40,cam:"(u,t)=>({modo:'via',e:[-7.2+.6*u,.6,.55],t:[.6,1.0,0],f:.6,r:-4+3*u,m:1.7})"},
c_pasa:{...c,m0:1677,n:48,cam:"(u,t)=>({modo:'pista',e:[1716,3.7,.42],t:[.4,.55,0],f:.5+.42*u,r:7,lag:.85,m:1.8})"},
c_rueda:{...c,m0:1760,n:36,cam:"(u,t)=>({e:[-3.0,.55,1.7],t:[-.8,.62,.5],f:.66,r:-9,m:.9})"},
c_frente:{...c,m0:1850,n:40,cam:"(u,t)=>({modo:'sigue',e:[10.4-1.6*u,.62,-2.2+3.4*u],t:[0,.95,-.05],f:.5,r:-4+8*u,m:1.7})"},
c_lado:{...c,m0:1786,n:33,cam:"(u,t)=>({modo:'sigue',e:[2.6-3.2*u,.85,7.6],t:[.7-.5*u,.75,0],f:.6,r:5,m:1.6})"},
c_relojes:{...cc,m0:1885,n:30,cam:"(u,t)=>({e:[.13,.99,-.14],t:[.45,.8,-.21],f:.6,r:12,m:1.8})"},
d_frente:{...d,m0:1712,n:66,cam:"(u,t)=>({modo:'sigue',e:[10.6-2.2*u,.6,3.6-1.9*u],t:[-2.4,1.0,-.15],f:.56,r:5-8*u,m:1.6})"},
d_foco:{...d,m0:1752,n:44,cam:"(u,t)=>({modo:'sigue',e:[3.9,.95,2.5-.3*u],t:[-7,.8,-.55],f:.62,r:-6,m:1.5})"},
d_aereo:{...d,m0:1742,n:36,cam:"(u,t)=>({modo:'sigue',e:[-5,32,-9],t:[-3.5,0,0],f:.62,r:-36+7*u,m:1})"},
d_atras:{...d,m0:1735,n:40,cam:"(u,t)=>({modo:'via',e:[-15.5+1.2*u,.7,.9],t:[0,1.1,0],f:.5,r:4-4*u,m:1.8})"},
d_lejos:{...d,m0:1748,n:62,cam:"(u,t)=>({modo:'pista',e:[1757,3.4,.95],t:[-2,.6,0],f:.56,r:-8+6*u,lag:.55,m:1.7})"},
// ---- respiros: coches parados, cámara en trípode ----
q_frente:{...s,m0:1700,n:50,luz:{...LUZ,hl:.12},quieto:{m:1738,lat:.4},cam:"(u,t)=>({modo:'sigue',e:[8.6-.5*u,.8,.15],t:[0,.95,0],f:.44,r:0,m:.12})"},
q_tras:{...s,m0:1700,n:50,luz:{...LUZ,hl:0},quieto:{m:1737,lat:.3,rueda:.6},cam:"(u,t)=>({modo:'sigue',e:[-5.6,1.15,3.5-.35*u],t:[.1,.75,.15],f:.74,r:0,m:.12})"},
q_dos:{...d,m0:1700,n:50,luz:{...LUZ,hl:.12},quieto:{m:1740.5,lat:-1.0,giro:.06,otro:{m:1738.2,lat:1.35,giro:-.06}},cam:"(u,t)=>({modo:'sigue',e:[10.6-.6*u,.75,1.15],t:[0,1.15,.95],f:.74,r:0,m:.12})"},
q_det:{...c,m0:1700,n:50,luz:{...LUZ,hl:.12},quieto:{m:1738,lat:.4},cam:"(u,t)=>({modo:'sigue',e:[4.2,1.15,2.5-.3*u],t:[1.45,.78,.35],f:.5,r:-3,m:.12})"},
};
