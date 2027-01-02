#!/usr/bin/env python3
"""«Necesito su ayuda» (La gente decide 1): recorrido seguido en Alemania, motor A (el nuevo, DEV) y motor B (el viejo, estable) con la MISMA pasada; el nuevo suena en todo lo demás. arma_ayuda.py <W> <tomas>   (antes: corta_oficial.py)   -> guionayuda.json
A y B suenan sin voz ni música, al mismo volumen (nivel.json: ganancia de cada motor, la saca nivel_ab.py)."""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; fr=lambda x: round(round(x*30)/30,6)
TI=json.load(open(W+'/voz/tiempos.json')); E0=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/ayuda.json')) for i,t in b['f']}
AB=4.4   # segundos que suena cada motor solo
DAT={k:json.load(open(f'{TT}/{k}.datos.json')) for k in 'h1 h2 g1 g2 g3 g4 g5 g6 b0 a1 a2 c1 c2 f1 mot'.split()}
for k,d in DAT.items(): assert not sum(x[2]+x[3] for x in d),('golpe o salida',k)   # [metro, km/h, golpes, fuera, marcha, rpm]
A0=fr(E0['4b']+TI['4b']['dur']+.06); m5=fr(A0+AB+.02)-E0['5a']; B0=fr(E0['5a']+m5+TI['5a']['dur']+.1); m6=fr(B0+AB+.12)-E0['6a']
EN={k:round(v+(m5 if k[0]=='5' else m6 if k[0]=='6' else 0),3) for k,v in E0.items()}; w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.08: fr(w(f,n)-a); fin_=lambda f: EN[f]+TI[f]['dur']
C0=fr(B0+AB); en_m=lambda k,m: next(i for i,x in enumerate(DAT[k]) if x[0]>=m); met=lambda k,s: DAT[k][min(len(DAT[k])-1,round(s*30))][0]
G0=fr(E0['2b']-.02); CORTES=[('g1',G0),('g2',fr(G0+2.53)),('g3',e('3a')),('g4',fr(G0+7.55)),('g5',fr(G0+10.0)),('g6',fr(G0+12.4))]
L=[(0,'h1',0.,dict(golpe=1.6)),(e('2a',0,.06),'h2',.12,dict(tr='flash',golpe=1.2))]
def sigue(cs,m,k0):   # tomas seguidas: cada una empieza en el metro donde se quedó la anterior
    for n,(c,en) in enumerate(cs):
        s=en_m(c,m)/30; L.append((en,c,s,dict(tr='latigo' if c in('g3',) else None,golpe=1.1 if n else 1.3))); m=met(c,s+(cs[n+1][1] if n+1<len(cs) else k0)-en)
    return m
sigue(CORTES,DAT['g1'][0][0],A0)
CA=fr(2.2); sm=en_m('mot',1968)/30   # A y B: las mismas dos cámaras y los mismos metros
for t0 in (A0,B0): L+=[(t0,'a1',en_m('a1',1968)/30,dict(tr='flash',golpe=1.4)),(fr(t0+CA),'a2',en_m('a2',met('mot',sm+CA))/30,dict(golpe=1.))]
L.append((fr(A0+AB),'b0',.1,dict(tr='flash',golpe=1.))); J=fr(w('6c',0)-.3); F0=fr(fin_('6c')+.3); FINAL=fr(F0+2.36)
L+=[(C0,'c1',en_m('c1',met('mot',sm+AB))/30,dict(tr='flash',golpe=1.5)),(J,'c2',.05,dict(golpe=1.2)),(F0,'f1',0.,dict(tr='flash',golpe=1.7,osc=.3,z=(1.0,1.12)))]; L.sort(key=lambda x:x[0]); TM=[]
LUZ=dict(g2=1.5,g3=1.55,g4=1.42,g5=1.5,g6=1.42,a1=1.3,a2=1.34,c1=1.36,b0=1.16,f1=1.34)   # de día: aclara las tomas a la sombra del bosque; obt baja = casi sin desenfoque
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=round(fi-en,5); la=len(DAT[c])/30; x={'luz':LUZ.get(c,1.12),'obt':.1,**{a_:b_ for a_,b_ in x.items() if b_ is not None}}; nota=''
    s=round(s*30)/30   # siempre en cuadro exacto: a medio cuadro, render.py inventa el intermedio y dobla postes
    if s+d>la-1/30+1e-6: nota=f'  <- ADELANTA {s+d-la+1/30:.2f}'; s=round((la-1/30-d)*30)/30
    assert s>=0,(c,s,d,la); L[k]=(en,c,s,x); x=dict(x); TM.append(T(en,c,[[0,round(s,5)],[d,round(s+d,5)]],x.pop('z',(1.0,1.03)),**x)); print(f'{en:6.2f} {c:4} desde {s:.2f} dura {d:.2f} de {la:.2f}  m {met(c,s):.0f}-{met(c,s+d):.0f}{nota}')
P=[]; marca=lambda a_,b_,t0,t1,y=214: P.append(dict(en=round(t0,3),dur=round(t1-t0-.03,3),tipo='marca',a=a_,b=b_,y=y)); clase=lambda a_,b_,co,t0,t1,y: P.append(dict(en=round(t0,3),dur=round(t1-t0,3),tipo='clase',a=a_,b=b_,color=co,y=y))
marca('BORN TO RALLY','LINCE R1',0.,A0); marca('MISMA PASADA','ESCUCHA EL MOTOR',A0,A0+AB); marca('MISMA PASADA','OTRO MOTOR',A0+AB,C0); marca('BORN TO RALLY','LINCE R1',C0,F0)
clase('OPCIÓN A','SUBE EL VOLUMEN','#d9000d',A0+.05,A0+AB-.05,500); clase('OPCIÓN B','SUBE EL VOLUMEN','#1f6fff',B0+.05,B0+AB-.05,500)
def veloc(t0,t1):   # velocidad real de la toma, 6 veces por segundo
    q=t0
    while q<t1-.05: n=min(q+1/6,t1); en,c,s,_=[l for l in L if l[0]<=q+.001][-1]; x=DAT[c][min(len(DAT[c])-1,round((s+q-en)*30))]; P.append(dict(en=round(q,3),dur=round(n-q,3),tipo='cuenta',a=str(x[1]),b=f'KM/H · {x[4]}ª',tam=190,y=1400)); q=n
veloc(G0+.1,A0-.02); veloc(A0+.05,A0+AB-.04); veloc(B0+.05,C0-.04)
P+=[dict(en=round(F0+.04,3),dur=round(FINAL-F0-.04,3),tipo='comenta',a='¿<em>A</em> O <em>B</em>?',b='ESCRÍBELO ABAJO',y=470),dict(en=round(F0+.3,3),dur=round(FINAL-F0-.3,3),tipo='boton',a='JUEGA GRATIS',b='EN TU NAVEGADOR',link='eragames.itch.io/born-to-rally',y=1296)]
SUB={'1a':[[0,'¡NECESITO|*SU AYUDA!*']],'2a':[[0,'PRIMERO|QUE NADA...'],[3,'*GRACIAS*']],'2b':[[0,'GRACIAS A|*TODOS*'],[3,'LOS QUE HAN|DISFRUTADO|*EL JUEGO*',550],[9,'ME AYUDAN|*MUCHÍSIMO*'],[12,'A SEGUIR CON|*ESTE PROYECTO*']],
 '3a':[[0,'¡Y AHORA'],[2,'QUIERO DAR|UN *PASO*|*GRANDE!*',550]],'3b':[[0,'QUIERO|CAMBIAR'],[2,'EL *SONIDO*|DE LOS CARROS'],[7,'PORQUE,|LA VERDAD...'],[10,'LO SIENTO|MEDIO *PLANO*']],'4a':[[0,'A VER...'],[2,'*ESCUCHA*']],'4b':[[0,'ESTA ES|LA *OPCIÓN A*']],
 '5a':[[0,'Y ESTA...'],[2,'ES LA|*OPCIÓN B*']],'6a':[[0,'¿CON CUÁL|*ME QUEDO?*']],'6b':[[0,'¡TÚ|*DECIDES!*']],'6c':[[0,'ESCRIBE|*A* O *B*'],[4,'EN LOS|*COMENTARIOS*']]}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB[i],**({'ya':1,'tam':196,'cola':.6} if i=='1a' else {'cola':.02 if i in('4b','5a') else .4})) for i in EN]
NV=json.load(open(W+'/nivel.json')) if os.path.exists(W+'/nivel.json') else dict(A=2.,B=2.)
m_=lambda k,en,d,s,q,**x: a(k,en,d,q,ini=round(s,3),**{'entra':.02,'sale':.06,'bus':'puro',**x})
for k,(en,c,s,x) in enumerate(L):
    fi=L[k+1][0] if k+1<len(L) else FINAL; d=fi-en
    if not (A0-.01<=en<A0+AB-.01 or B0-.01<=en<C0-.01): S+=[m_('motor_'+c,en,d+.03,s,1.9 if c in('h1','h2','c2','f1') else 1.7)]
    if c[0] in 'hgcf' and c!='g5': S+=[g('Deep_air_woosh',en,.45,v=1.25)]
    if c in('h1','c1','f1'): S.append(g('Drum_deep_impact',en+.01,.9,d=.6,sale=.3))
S+=[m_('motor_A',A0,AB,sm,NV['A'],sale=.12),m_('motor_B',B0,AB,sm,NV['B'],sale=.12)]
S+=[g('Movie_trailer_epic_impact',.02,.6,ini=.9),g('Big_cinematic_impact',w('3a')-.02,.7,ini=2.05),g('Metal_tank_gear_shift',A0-.12,.5,hi=1300),g('Metal_tank_gear_shift',B0-.12,.5,hi=1300),g('Movie_trailer_epic_impact',F0+.02,1.1,ini=.9),g('Car_door_slam',F0+.32,.6,v=.8)]
guarda('ayuda',FINAL,dict(verde=e('3a',0,.04),fin=F0,click=FINAL-1.2,clara=0,mus_db=-3,huecos=[[A0-1.15,C0]]),V,TM,P,S,voz_lista=True); print('dura',FINAL,'A',A0,'-',fr(A0+AB),'B',B0,'-',C0); json.dump(dict(A=[A0,A0+AB],B=[B0,C0],sm=sm,AB=AB),open(W+'/ab.json','w'))
