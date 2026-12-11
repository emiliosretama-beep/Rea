// Arnés: reloj falso + rAF manual para capturar Born to Rally cuadro a cuadro
export const INIT = `(()=>{let manual=false,t=0;const q=[];let id=0;const raf=window.requestAnimationFrame.bind(window),pn=performance.now.bind(performance);
window.requestAnimationFrame=cb=>{if(!manual)return raf(cb);q.push([++id,cb]);return id};
window.cancelAnimationFrame=i=>{const k=q.findIndex(e=>e[0]===i);if(k>=0)q.splice(k,1)};
performance.now=()=>manual?t:pn();
window.__manual=()=>{t=pn()+60;manual=true;};
window.__step=ms=>{t+=ms;const cbs=q.splice(0);for(const [,cb] of cbs){try{cb(t)}catch(e){console.error(e)}}};})();`;
