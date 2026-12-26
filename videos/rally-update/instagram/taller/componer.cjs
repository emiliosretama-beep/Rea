// Monta logo, placas y textos sobre las fotos. Uso: node componer.cjs piezas.js [filtro]
// Cada pieza: {out,w,h,x (escala),html,tipo:'png'|'jpeg',mini:[w,h,archivo]}
const path=require('path'),fs=require('fs'),{execFileSync}=require('child_process');const {chromium}=require('playwright');
const D=__dirname,B=path.resolve(D,'..');
const css=`${[500,600,700,800,900].map(w=>`@font-face{font-family:Saira;font-weight:${w};src:url(file://${D}/fuentes/saira-${w}.woff2)}`).join('')}
*{box-sizing:border-box;margin:0;padding:0}body{font-family:Saira;color:#fff;overflow:hidden;background:#101216}.p{position:absolute;inset:0;overflow:hidden}
.f{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.07) saturate(1.13)}
.logo{position:absolute;font-weight:900;text-transform:uppercase;line-height:.8;transform:skewX(-12deg);transform-origin:left bottom;filter:drop-shadow(0 .028em 0 rgba(8,9,12,.85)) drop-shadow(0 .05em .09em rgba(0,0,0,.45));white-space:nowrap}
.logo small{display:table;font-size:.26em;font-weight:800;background:#d9000d;padding:.12em .45em .04em;margin:0 0 .16em;line-height:1}
.t{position:absolute;font-weight:900;text-transform:uppercase;line-height:.84;transform:skewX(-10deg);transform-origin:left bottom;filter:drop-shadow(0 .035em 0 rgba(8,9,12,.9)) drop-shadow(0 .05em .1em rgba(0,0,0,.45));white-space:nowrap}
.pl{position:absolute;font-weight:900;text-transform:uppercase;line-height:1;transform:skewX(-10deg);padding:.16em .5em .08em;white-space:nowrap}.pl>*,.pl>span{display:inline-block}
.ama{background:#ffdd00;color:#101216}.roj{background:#d9000d;color:#fff}.neg{background:#101216;color:#fff}.bla{background:#fff;color:#101216}
.y{color:#ffdd00}.fr{position:absolute;background:repeating-linear-gradient(115deg,#ffdd00 0 1.1em,#101216 1.1em 2.2em)}
.g{position:absolute;inset:0}`;
exports.logo=(x,y,s,e='')=>`<div class="logo" style="left:${x}px;top:${y}px;font-size:${s}px;${e}"><small>Born to</small>Rally</div>`;
exports.palabra=(x,y,w,h,t,e='')=>`<div class=caja data-w="${w}" data-h="${h}" style="position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;transform:skewX(-8deg);${e}"><svg style="overflow:visible;display:block"><text x="0" y="0" font-family="Saira" font-weight="900" font-size="200" fill="currentColor">${t}</text></svg></div>`;
exports.foto=(f,e='')=>`<img class="f" src="file://${path.resolve(f)}" style="${e}">`;
// franja inclinada con un carro: [clave], en una caja x,y,w,h; d = cuánto se inclina; dx/k = ajuste de la foto
exports.franjas=(R,L,x,y,w,h,{d=34,k=1,dx=0,oy=0}={})=>{const n=L.length,a=w/n,W=360*k,H=500*k;return L.map((c,i)=>{const l=x+i*a,iz=i?0:d*2,de=i<n-1?0:d*2;return `<div style="position:absolute;left:${l-d-iz}px;top:${y}px;width:${a+2*d+iz+de}px;height:${h}px;overflow:hidden;clip-path:polygon(${iz?0:2*d+4}px 0,100% 0,${de?'100%':`calc(100% - ${2*d}px)`} 100%,${iz?0:4}px 100%)"><img src="file://${R}z-${c}.png" style="position:absolute;width:${W}px;height:${H}px;left:${iz+d+a/2-W/2+dx}px;bottom:${-oy}px;filter:contrast(1.08) saturate(1.15) brightness(1.08)"></div>`;}).join('');};
// placa con el nombre del carro, del color de su categoría
const CL={titan:['Titán R1','#d9000d','#fff'],lince:['Lince R1','#d9000d','#fff'],nopal:['Nopal R2','#ffdd00','#101216'],lanza:['Lanza R2','#ffdd00','#101216'],fiera:['Fiera R3','#22a559','#fff'],lino:['Lino 208','#2f7df0','#fff'],rayo:['Rayo R4','#2f7df0','#fff']};
exports.nombre=(k,s=26,e='right:30px;bottom:30px')=>`<div class=pl style="font-size:${s}px;background:${CL[k][1]};color:${CL[k][2]};${e}">${CL[k][0]}</div>`;
if(require.main===module)(async()=>{let P=require(path.resolve(process.argv[2]));if(process.argv[3])P=P.filter(p=>process.argv[3].split(',').some(f=>p.out.includes(f)));
 const b=await chromium.launch();const tmp=fs.mkdtempSync(require('os').tmpdir()+'/comp');let n=0;const Q=[...P];
 await Promise.all([0,1,2].map(async()=>{while(Q.length){const p=Q.shift(),h=`${tmp}/${n++}.html`;fs.writeFileSync(h,`<!doctype html><meta charset=utf8><style>${css}</style><div class=p>${p.html}</div>`);
  const pg=await b.newPage({viewport:{width:p.w,height:p.h},deviceScaleFactor:p.x||1});await pg.goto('file://'+h);await pg.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()));});
  // .caja: la palabra se estira hasta llenar exactamente su caja (data-w, data-h); la altura es la de las mayúsculas
  await pg.evaluate(()=>{for(const e of document.querySelectorAll('.caja')){const i=e.firstElementChild,c=document.createElement('canvas').getContext('2d'),fs=200;c.font=`900 ${fs}px Saira`;const m=c.measureText(i.textContent),w=m.actualBoundingBoxLeft+m.actualBoundingBoxRight,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent,W=+e.dataset.w,H=+e.dataset.h;i.setAttribute('viewBox',`${-m.actualBoundingBoxLeft} ${-m.actualBoundingBoxAscent} ${w} ${h}`);i.setAttribute('width',W);i.setAttribute('height',H);i.setAttribute('preserveAspectRatio','none');}});
  const mal=await pg.evaluate(()=>[...document.fonts].filter(f=>f.status==='error').length);const o=path.resolve(B,p.out);fs.mkdirSync(path.dirname(o),{recursive:true});
  await pg.screenshot({path:o,omitBackground:!!process.env.TRANSP,type:/jpe?g$/.test(o)?'jpeg':'png',...(/jpe?g$/.test(o)?{quality:93}:{})});await pg.close();
  for(const [w,hh,f] of p.mini||[])execFileSync('convert',[o,'-filter','Lanczos','-resize',`${w}x${hh}!`,...(/jpe?g$/.test(f)?['-quality','93']:[]),path.resolve(B,f)]);console.log(p.out,(fs.statSync(o).size/1e6).toFixed(2)+' MB',mal?'FUENTE MAL':'');}}));await b.close();})();
