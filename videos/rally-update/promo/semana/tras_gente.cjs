// Dónde pararse detrás del público para que se vea al carro entre la gente. GAME=… node tras_gente.cjs tramo:metro:lado[:verano|invierno] …
// lado = por fuera de la curva (+1/-1). Da [metro, lado, alto] para la cámara 'pista' de cine.cjs: sin árboles ni cerros en medio y nadie pegado a la lente.
const {abre}=require((process.env.RALLY||'/home/user/emiliosretama-beep/rally')+'/tools/video/base.js');
(async()=>{const {b,p}=await abre({dsf:1});for(const a of process.argv.slice(2)){const [id,mc,s,est]=a.split(':');console.log(await p.evaluate(([id,mc,s,est])=>{mc=+mc;s=+s;settings.amb='new';settings.gfx='ultra';applyGfx();va(id,'subito',{season:est||'verano',night:false});
 const T=S.trk,ds=SP*K,W=S.W,H=W.H,P=(m,l)=>{const i=Math.max(0,Math.min(T.N-1,Math.round(m/ds))),A=T.as[i];return [T.xs[i]*K-Math.sin(A)*l,T.ys[i]*K+Math.cos(A)*l];},Y=(x,z)=>H(x,z);
 const F=W.fans.map(f=>[f.x*K,f.y*K]).filter(q=>{const c=P(mc,0);return Math.hypot(q[0]-c[0],q[1]-c[1])<45;}),A=(S.decor||W.decor||T.decor||{items:[]}).items||[],c0=P(mc,0),AR=A.map(o=>[o.x*K,o.y*K,o.r*K]).filter(q=>Math.hypot(q[0]-c0[0],q[1]-c0[1])<50);
 const R=[];for(let m=mc-8;m<=mc+18;m+=1)for(let l=8.5;l<=15;l+=.5)for(const h of [1.9,2.4,3]){const [x,z]=P(m,l*s),y=Y(x,z)+h;let ok=true;
  for(const q of AR)if(Math.hypot(q[0]-x,q[1]-z)<q[2]*1.2+.8){ok=false;break;} if(!ok)continue; if(F.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.5))continue;
  let ve=0;const metas=[-22,-12,-4,3].map(d=>P(mc+d,0));for(const c of metas){const cy=Y(...c)+.8;let lib=true;for(let t=.1;t<.95&&lib;t+=.06){const X=x+(c[0]-x)*t,Z=z+(c[1]-z)*t;if(Y(X,Z)>y+(cy-y)*t-.1)lib=false;for(const q of AR)if(Math.hypot(q[0]-X,q[1]-Z)<q[2]*.9)lib=false;}ve+=lib;}
  if(ve<3)continue;const c=metas[2],ang=Math.atan2(c[1]-z,c[0]-x);let cerca=0,fondo=0,tapa=0;for(const q of F){const d=Math.hypot(q[0]-x,q[1]-z);let g=Math.atan2(q[1]-z,q[0]-x)-ang;g=Math.abs(Math.atan2(Math.sin(g),Math.cos(g)))*57.3;if(d<9&&g<22){if(g<5)tapa++;else cerca++;}else if(d>=9&&g<20)fondo++;}
  R.push([Math.min(cerca,5)*2+Math.min(fondo,12)*.35-tapa*2.5+ve*.6-Math.abs(l-10)*.15,m,+(l*s).toFixed(1),h,cerca,fondo,tapa,ve]);}
 R.sort((a,b)=>b[0]-a[0]);const L=[];for(const r of R){if(L.every(q=>Math.abs(q[1]-r[1])+Math.abs(q[2]-r[2])>3))L.push(r);if(L.length>3)break;}
 return id+' '+mc+' arboles '+AR.length+' gente '+F.length+' → '+L.map(r=>'Q('+r.slice(1,4)+') cerca'+r[4]+' fondo'+r[5]+' tapa'+r[6]+' ve'+r[7]).join(' | ');},[id,mc,s,est]).catch(e=>id+' ERR '+e.message.slice(0,200)));}await b.close();})();
