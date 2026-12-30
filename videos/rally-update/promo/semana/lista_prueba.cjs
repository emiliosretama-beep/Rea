// prueba rápida: las mismas tomas a 10 cuadros por segundo (FPS=10)
const L=require('./lista_lanza.cjs');module.exports=Object.fromEntries(Object.entries(L).map(([k,t])=>[k,{...t,n:Math.max(6,Math.round(t.n/3))}]));
