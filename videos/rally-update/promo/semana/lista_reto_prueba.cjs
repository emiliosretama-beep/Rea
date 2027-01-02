const L=require('./lista_reto.cjs');module.exports=Object.fromEntries(Object.entries(L).map(([k,t])=>[k,{...t,n:Math.max(6,Math.round(t.n/3))}]));   // prueba rápida con FPS=10
