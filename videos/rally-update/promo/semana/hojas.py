#!/usr/bin/env python3
"""Copia del juego SOLO para grabar: árboles y matas con hojas de verdad (recortadas, con luz a través y sombra moteada), corteza y grano fino en asfalto y tierra.
   No toca el juego: lee un index.html y escribe otro.   python3 hojas.py <juego.html> <salida.html>"""
import sys
E, S = sys.argv[1:3]; s = open(E, encoding='utf-8').read()
def cambia(a, b, n=1):
    global s
    if s.count(a) != n: sys.exit(f'No encajó ({s.count(a)} veces): {a[:90]}')
    s = s.replace(a, b)

# --- racimo de hojas dentro de cada tarjeta: rejilla de 9x9 con hojas giradas; sirve igual para la luz y para la sombra
RAC = '''
vec2 hh(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(0.1031,0.1030,0.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// uv.x = 4 + 2*tarjeta + u. aguja: pinos. Devuelve si tapa; q = tono de la hoja (0-1), giro, distancia al nervio
bool racimo(vec2 uv,float pie,out vec3 q){float id=floor((uv.x-4.0)*0.5);vec2 u=vec2(uv.x-4.0-2.0*id,uv.y);bool ag=u.y>1.5;if(ag)u.y-=2.0;q=vec3(0.5,0.0,0.0);float rr=length(u-0.5);
 if(ag){ // rama de pino: un tallo con agujas a los dos lados
  vec2 d=u-vec2(0.5,0.0);float y=d.y,an=0.47*(1.0-y*0.75)*smoothstep(0.0,0.10,y+0.06);if(abs(d.x)>an)return false;float t=y*15.0-abs(d.x)*9.0,k=floor(t),f=fract(t);vec2 h=hh(vec2(k+id*3.7,d.x>0.0?5.0:9.0));q=vec3(h.x,h.y,abs(f-0.5));if(abs(d.x)<0.02)return true;if(abs(d.x)>an*(0.62+0.38*h.y))return false;return pie>0.9?h.x>0.25:abs(f-0.5)<0.36;}
 if(pie>0.8){vec2 h=hh(floor(u*9.0)+id*7.13);q=vec3(h.x,h.y,0.1);return rr<0.46&&h.y>0.34;}
 if(rr>0.52)return false;vec2 g=u*9.0,c0=floor(g);float mejor=-1.0;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 c=c0+vec2(float(i),float(j)),h=hh(c+id*7.13),ce=c+0.5+(h-0.5)*0.9;if(length(ce/9.0-0.5)>0.42||h.x<mejor)continue;
  float a=h.y*6.2832,co=cos(a),si=sin(a);vec2 d=g-ce;d=vec2(co*d.x+si*d.y,-si*d.x+co*d.y);float t=d.x/1.02;if(abs(t)>1.0)continue;float w=0.50*(1.0-t*t)*(1.0-0.38*t);if(abs(d.y)>w)continue;mejor=h.x;q=vec3(h.x,a,abs(d.y));}
 return mejor>=0.0;}
'''
# vértices: aviso de hoja (1) o corteza (2). Solo en mallas repetidas (uInst); el suelo usa sus uv para otra cosa
cambia('out vec3 vN;out vec3 vC;out vec3 vW;out vec2 vUV;\n', 'out vec3 vN;out vec3 vC;out vec3 vW;out vec2 vUV;flat out float vHo;\n')
cambia('vC=aCol*iCol;vCF=vC;vUV=aUV;gl_Position=uVP*w;}`;\n  const FOG', 'vC=aCol*iCol;vCF=vC;vUV=aUV;vHo=uInst<0.5?-1.0:aUV.x>3.5?1.0:aUV.x<-1.5?2.0:0.0;gl_Position=uVP*w;}`;\n  const FOG')
cambia('precision highp float;in vec3 vN;in vec3 vC;in vec3 vW;in vec2 vUV;\nflat in vec3 vCF;', 'precision highp float;in vec3 vN;in vec3 vC;in vec3 vW;in vec2 vUV;flat in float vHo;uniform float uPiedra;' + RAC.replace('\\', '') + 'flat in vec3 vCF;')
cambia('void main(){vec3 n=normalize(vN);vec3 V=normalize(uEye-vW);\n', '''void main(){vec3 n=normalize(vN);vec3 V=normalize(uEye-vW);vec3 hq=vec3(0.5,0.0,0.3);
 if(vHo>0.5&&vHo<1.5){float pie=length(fwidth(vUV))*9.0;if(!racimo(vUV,pie,hq))discard;vec3 gc=normalize(cross(dFdx(vW),dFdy(vW)));if(abs(dot(gc,V))<0.16+0.22*hq.x)discard; // la tarjeta vista de canto no se dibuja: parecería una tabla
  float ti=0.55*(1.0-smoothstep(0.4,1.2,pie));n=normalize(n+vec3(cos(hq.y*3.0),0.35,sin(hq.y*3.0))*ti);}
 if(vHo>1.5){float r1=mn(vec3(vW.x*16.0,vW.y*2.6,vW.z*16.0)),r2=mn(vW*vec3(34.0,8.0,34.0));hq.z=r1*0.7+r2*0.3;n=normalize(n+vec3(r1-0.5,0.0,r2-0.5)*0.9);}
''')
cambia(' b*=mix(1.0,0.6,uWet);\n', ''' if(vHo>0.5&&vHo<1.5){b*=(0.62+0.72*hq.x)*mix(0.72,1.0,smoothstep(0.02,0.10,hq.z));b=mix(b,b*vec3(1.35,1.12,0.55),step(0.92,hq.x)*0.45);}
 if(vHo>1.5){b=mix(b,vec3(dot(b,vec3(0.3,0.6,0.1))),0.55);b*=0.42+0.95*smoothstep(0.22,0.72,hq.z);}
 if(vHo<-0.5&&uGloss<0.5&&(uFacet>0.0||uUseTex>0.5)&&uAlpha>0.99&&em<0.5&&uDos<0.5&&tn<0.5){ // suelo y asfalto: grano fino que se apaga con la distancia
  float px=length(fwidth(vW)),f1=1.0-smoothstep(0.012,0.05,px),f2=1.0-smoothstep(0.05,0.22,px),f3=1.0-smoothstep(0.3,1.2,px);float g=1.0;
  if(f1>0.0)g+=(mn(vW*64.0)-0.5)*0.55*f1;g+=(mn(vW*27.0+5.0)-0.5)*0.34*(1.0-smoothstep(0.03,0.13,px));if(f2>0.0)g+=(mn(vW*11.0+3.0)-0.5)*0.24*f2;if(f3>0.0)g+=(mn(vW*1.7+9.0)-0.5)*0.26*f3;b*=clamp(g,0.35,1.7);}
 if(uPiedra>0.5&&vHo<-0.5){float px=length(fwidth(vW)),q=mn(vW*vec3(5.5,7.0,5.5)),q2=mn(vW*vec3(21.0,24.0,21.0)+4.0),q3=mn(vW*1.3+2.0);b=mix(vec3(dot(b,vec3(0.3,0.6,0.1))),b,0.42)*(0.50+0.42*q*(1.0-smoothstep(0.08,0.3,px))+0.21*smoothstep(0.08,0.3,px)+0.26*(q2-0.5)*(1.0-smoothstep(0.02,0.08,px))+0.30*q3);} // muros: piedra con manchas
 b*=mix(1.0,0.6,uWet);
''')
# luz que atraviesa la hoja: por detrás, más amarilla
cambia(' vec3 lt=amb+uSunCol*d*sh;', ''' vec3 lt=amb+uSunCol*d*sh;if(vHo>0.5&&vHo<1.5){lt+=amb*1.5;float tr=max(dot(-n,uSun),0.0)*0.55+0.30*pow(max(dot(-V,uSun),0.0),3.0);if(tr>0.02)lt+=uSunCol*vec3(0.66,0.92,0.34)*tr*shadowF(-n)*(1.0-tn);}''')
# sombras: las mismas hojas
cambia('''layout(location=0) in vec3 aPos;layout(location=4) in vec3 iPos;layout(location=5) in vec4 iRS;
uniform mat4 uLVP;''', '''layout(location=0) in vec3 aPos;layout(location=3) in vec2 aUV;layout(location=4) in vec3 iPos;layout(location=5) in vec4 iRS;out vec2 vUV;flat out float vHo;
uniform mat4 uLVP;''')
cambia(' gl_Position=uLVP*(uModel*vec4(p,1.0));}`;\n  const DEPTH_FS=`#version 300 es\nprecision mediump float;void main(){}`;', ' vUV=aUV;vHo=uInst>0.5&&aUV.x>3.5?1.0:0.0;gl_Position=uLVP*(uModel*vec4(p,1.0));}`;\n  const DEPTH_FS=`#version 300 es\nprecision highp float;in vec2 vUV;flat in float vHo;' + RAC + 'void main(){vec3 q;if(vHo>0.5&&!racimo(vUV,length(fwidth(vUV))*6.0,q))discard;}`;')
cambia('if(W.statics){for(const m of W.statics)if(vis(m.cx,m.cz,m.rad))GL.draw(m);if(E.stars', 'if(W.statics){gl.uniform1f(u.uPiedra,1);for(const m of W.statics)if(vis(m.cx,m.cz,m.rad))GL.draw(m);gl.uniform1f(u.uPiedra,0);if(E.stars')
# geometría: se siembran tarjetas sobre la forma original de cada planta (misma silueta, sitio y color)
cambia('bases[k]=GL.fromGeo(g.geoFn())', 'bases[k]=GL.fromGeo(HOJAS(k,g))')
cambia('[0,1].map(v=>GL.fromGeo(geoTuft(v)))', '[0,1].map(v=>GL.fromGeo(PASTO(geoTuft(v),v)))')
JS = r'''
// cada mata de pasto pasa a ser un manojo: copias alrededor, de distinto tamaño y tono
function PASTO(g0,v){const o=new Geo(),rnd=mulberry32(91+v);for(let q=0;q<7;q++){const a=rnd()*6.283,d=q?.7+rnd()*1.5:0,x=Math.cos(a)*d,z=Math.sin(a)*d,e=q?.45+rnd()*.5:1,w=rnd()*6.283,co=Math.cos(w)*(.7+e*.3),si=Math.sin(w)*(.7+e*.3),t=.72+rnd()*.45;
  for(let i=0;i<g0.p.length;i+=3){const X=g0.p[i],Z=g0.p[i+2];o.p.push(co*X+si*Z+x,g0.p[i+1]*e-(q?.04:0),-si*X+co*Z+z);o.n.push(co*g0.n[i]+si*g0.n[i+2],g0.n[i+1],-si*g0.n[i]+co*g0.n[i+2]);o.c.push(g0.c[i]*t,g0.c[i+1]*t,g0.c[i+2]*t*.92);o.u.push(0,0);}}return o;}
function HOJAS(k,G){if(/^(flag|snowpole|x_(comi|silla|foto|band|carpa|iglu|van|comb|valla|vela|conot))$/.test(k))return new Geo();   // señales, gente y cosas de carrera: en la película no salen
 const g0=G.geoFn(),mat=/^(garrigue|garrigueL|x_mata|bush|shrub)$/.test(k),pino=/^(pine|f_cono|x_cono)$/.test(k),lejos=/^(f_copa|f_cono|x_copa|x_cono)$/.test(k);
 if(!mat&&!pino&&!lejos&&!/^(tree_|birch_)/.test(k))return g0;const rnd=mulberry32(k.length*977+k.charCodeAt(k.length-1)*131+7);
 // medidas medias de esta planta en metros, para que la hoja mida lo mismo en todas
 let R=0,A=0,n=G.d.length/10;for(let i=0;i<n;i++){R+=G.d[i*10+4]/n;A+=G.d[i*10+5]/n;}
 const T=[],o=new Geo(),P=g0.p,N=g0.n,C=g0.c;let tot=0;
 // trozos sueltos (cada bola, el tronco...) para encoger el relleno hacia su centro
 const esc=v=>[v[0]*R,v[1]*A,v[2]*R];
 for(let i=0;i<P.length;i+=9){const c=[C[i],C[i+1],C[i+2]],a=[P[i],P[i+1],P[i+2]],b=[P[i+3],P[i+4],P[i+5]],d=[P[i+6],P[i+7],P[i+8]],m=[N[i],N[i+1],N[i+2]];
  const tr=!mat&&(c[0]>c[1]*1.02||c[0]>.5&&c[2]>.6||k.startsWith('birch_')&&c[0]<.03)&&!(c[0]===1&&c[1]===1&&c[2]===1);
  if(tr){for(const v of [a,b,d]){o.p.push(...v);o.n.push(...m);o.c.push(...c);o.u.push(-2,0);}continue;}
  const A1=esc(a),B1=esc(b),D1=esc(d),u=[0,1,2].map(q=>B1[q]-A1[q]),w=[0,1,2].map(q=>D1[q]-A1[q]),ar=.5*Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);tot+=ar;T.push([a,b,d,m,c,tot]);}
 if(!T.length)return g0;
 // relleno oscuro por dentro: la misma forma, encogida, para que no se vea el cielo a través de todo el árbol
 let c0=[0,0,0];for(const t of T)for(let q=0;q<3;q++)c0[q]+=(t[0][q]+t[1][q]+t[2][q])/3/T.length;const en=mat?.62:pino?.42:.8,os=mat?.34:.2;
 for(const [a,b,d,m,c] of T){const dn=.55*(pino?.2:.42);for(const v of [a,b,d]){o.p.push(v[0]*(pino?en:1)-(pino?0:m[0]*dn/Math.max(R,.3)*1),v[1]-(pino?.02:m[1]*dn/Math.max(A,.3)),v[2]*(pino?en:1)-(pino?0:m[2]*dn/Math.max(R,.3)));o.n.push(...m);o.c.push(c[0]*os,c[1]*os,c[2]*os);o.u.push(0,0);}}
 const lado=(mat?.36:lejos?1.15:pino?.9:.68),cub=(mat?3.4:lejos?1.7:pino?4.2:3.0),nt=Math.max(12,Math.min(2100,Math.round(tot*cub/(lado*lado))));
 const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l);},cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];let y0=1e9,y1=-1e9;for(const t of T)for(const v of [t[0],t[1],t[2]]){y0=Math.min(y0,v[1]);y1=Math.max(y1,v[1]);}
 for(let i=0;i<nt;i++){const z=(i+rnd())/nt*tot;let lo=0,hi=T.length-1;while(lo<hi){const md=(lo+hi)>>1;if(T[md][5]<z)lo=md+1;else hi=md;}const [a,b,d,m,c]=T[lo];let r1=rnd(),r2=rnd();if(r1+r2>1){r1=1-r1;r2=1-r2;}
  const pr=pino?rnd()*.12:Math.pow(rnd(),1.6)*.7,p=[0,1,2].map(q=>a[q]+(b[q]-a[q])*r1+(d[q]-a[q])*r2),nr=norm([m[0]*1,m[1]*R/A,m[2]*1]),nm=norm([m[0]/R,m[1]/A,m[2]/R]);   // normal en metros
  const M=esc(p).map((v,q)=>v-nm[q]*(pr-.12)),s=lado*(.75+rnd()*.5);let U,W;
  if(pino){const rd=norm([M[0],0,M[2]]),ca=-.18-rnd()*.35;W=norm([rd[0]+(rnd()-.5)*.6,ca,rd[2]+(rnd()-.5)*.6]);U=norm(cr(W,[(rnd()-.5)*.5,1,(rnd()-.5)*.5]));for(let q=0;q<3;q++)M[q]-=W[q]*s*.55;}
  else{const e=norm([nm[0]+(rnd()-.5)*1.7,nm[1]+(rnd()-.5)*1.7,nm[2]+(rnd()-.5)*1.7]),h=rnd()*6.283,t1=norm(cr(e,Math.abs(e[1])<.9?[0,1,0]:[1,0,0])),t2=cr(e,t1);U=t1.map((v,q)=>v*Math.cos(h)+t2[q]*Math.sin(h));W=cr(e,U);}
  const q4=pino?[[-.5,0],[.5,0],[.5,1],[-.5,1]]:[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],V=q4.map(([x,y])=>[0,1,2].map(q=>(M[q]+(U[q]*x+W[q]*y)*s)/(q===1?A:R)));
  // la normal es la de la copa (redonda), así la luz modela el árbol entero y no cada tarjeta; dentro, más oscuro
  const al=(p[1]-y0)/(y1-y0||1),nn=norm([nm[0],nm[1]+.18,nm[2]]),ng=norm([nn[0]*R,nn[1]*A,nn[2]*R]),br=(1-.55*Math.max(0,pr-.12)/.6)*(.72+.38*al)*(.86+rnd()*.28),col=[c[0]*br*(mat?.82:.94+rnd()*.16),c[1]*br,c[2]*br*.9],id=4+2*Math.floor(rnd()*900),dv=pino?2:0,uv=[[.002,.002],[.998,.002],[.998,.998],[.002,.998]];
  for(const j of [0,1,2,0,2,3]){o.p.push(...V[j]);o.n.push(...ng);o.c.push(...col);o.u.push(id+uv[j][0],dv+uv[j][1]);}}
 return o;}
'''
i = s.index('// Árbol de hoja caduca. Unidades'); s = s[:i] + JS + s[i:]
open(S, 'w', encoding='utf-8').write(s); print('listo', S, len(s) // 1000, 'KB')
