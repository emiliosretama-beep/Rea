// Letras 3D (con bisel) para meterlas dentro del juego. node letras.mjs <fuente.ttf> <salida.json> "NO|PAL|R2" ...
// Cada parte separada por | es una malla aparte, para encenderlas una por una; todas comparten el mismo origen de su renglón.
import fs from 'fs';import {createRequire} from 'module';const K='/home/user/artemnovitckii/claude-animation-skills/kit/node_modules/three/';
const {TTFLoader}=await import(K+'examples/jsm/loaders/TTFLoader.js'),{Font}=await import(K+'examples/jsm/loaders/FontLoader.js'),THREE=await import(K+'build/three.module.js');
const [,,ttf,out,...R]=process.argv,b=fs.readFileSync(ttf),font=new Font(new TTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength))),D={};
for(const r of R){const P=r.split('|');let x=0;const L=[];for(const p of P){const sh=[];for(const c of p){const g=font.generateShapes(c,1);const adv=font.data.glyphs[c].ha/font.data.resolution*1*(font.data.resolution/font.data.resolution);sh.push([g,x]);x+=adv*1;}L.push(sh);}
 const G=L.map(sh=>{const p=[],n=[],cara=[];for(const [g,dx] of sh){const q=new THREE.ExtrudeGeometry(g,{depth:.16,bevelEnabled:true,bevelThickness:.02,bevelSize:.012,bevelSegments:2,curveSegments:10}).toNonIndexed();q.computeVertexNormals();q.translate(dx,0,0);const a=q.attributes.position.array,m=q.attributes.normal.array;for(let i=0;i<a.length;i+=3){p.push(+a[i].toFixed(4),+a[i+1].toFixed(4),+a[i+2].toFixed(4));n.push(+m[i].toFixed(3),+m[i+1].toFixed(3),+m[i+2].toFixed(3));cara.push(m[i+2]>.9?1:0);}}return {p,n,cara};});
 let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const g of G)for(let i=0;i<g.p.length;i+=3){x0=Math.min(x0,g.p[i]);x1=Math.max(x1,g.p[i]);y0=Math.min(y0,g.p[i+1]);y1=Math.max(y1,g.p[i+1]);}
 D[r]={caja:[x0,x1,y0,y1],partes:G};console.log(r,'ancho',(x1-x0).toFixed(2),'alto',(y1-y0).toFixed(2),'triángulos',G.map(g=>g.p.length/9).join(','));}
fs.writeFileSync(out,JSON.stringify(D));
