#!/usr/bin/env python3
"""«Gracias» por más de 2500 partidas: una sola pasada seguida por Montecarlo. arma_gracias.py <W> <tomas>   (antes: corta_oficial.py)   -> guiongracias.json
La boca del túnel (m1413) cae en «¡más de 2500 veces!»: ahí entran la música, la luz y el número. La horquilla más lenta cae en «Llega...», en silencio."""
import sys; W,TT=sys.argv[1:3]
from arma import *
S=[]; fr=lambda x: round(round(x*30)/30,6)
TI=json.load(open(W+'/voz/tiempos.json')); EN=json.load(open(W+'/voz/entradas.json')); HI={i:t for b in json.load(open(H+'/gracias.json')) for i,t in b['f']}
Z=fr(1.3333)   # gancho (Emilio pidió cambiarlo el 29/12): abre con el público y «¡Lo hicieron ustedes!», la misma frase de la voz aprobada (gancho_gracias.py); todo lo demás corre Z segundos
EN={k:round(v+(0 if k=='0a' else Z),3) for k,v in EN.items()}; HI['0a']='¡Lo hicieron ustedes!'; w=lambda f,n=0: EN[f]+TI[f]['palabras'][n][1]; e=lambda f,n=0,a=.07: fr(w(f,n)-a); fin_=lambda f: EN[f]+TI[f]['dur']
K=['o2','t2']+[f'k{i:02d}' for i in range(1,17)]; DAT={k:json.load(open(f'{TT}/{k}.datos.json')) for k in K}
for k,d in DAT.items(): assert d[0][2]==d[-1][2] and not sum(x[3] for x in d),('golpe o salida',k)   # el golpe que ya traen es del automático, mil metros antes
en_m=lambda k,m: next(i for i,x in enumerate(DAT[k]) if x[0]>=m); met=lambda k,s: DAT[k][min(len(DAT[k])-1,round(s*30))][0]
SAL=fr(w('2b')-.03); FINAL=fr(31.2+Z); LG=fr(29.0+Z)
C=[('k01',Z),('k02',e('1b')),('t2',fr(Z+2.07)),('k03',e('2a')),('k03',SAL),('k04',fr(SAL+.27)),('k05',fr(7.2+Z)),('k06',e('3a')),('k07',e('3b')),('k08',fr(11.27+Z)),('k09',e('3c')),('k10',e('4a')),('k11',e('4b')),('k12',e('5a')),('k13',fr(22.4+Z)),('k14',fr(24.2+Z)),('k15',e('6b',0,.04)),('k16',e('7a'))]
X={'o2':dict(luz=.82,golpe=1.4),'k01':dict(luz=1.7,golpe=1.2),'k02':dict(luz=1.85),'t2':dict(luz=1.6,golpe=1.),'k03':dict(luz=1.45),'k04':dict(golpe=1.4,luz=.95),'k05':dict(luz=.82),'k06':dict(luz=.8),'k07':dict(golpe=1.,luz=.82),'k08':dict(luz=.82),'k09':dict(luz=.92),'k10':dict(golpe=.5,luz=.84),'k11':dict(luz=.95),'k12':dict(luz=1.12),'k13':dict(luz=.84),'k14':dict(golpe=.5),'k15':dict(tr='flash',golpe=1.7),'k16':dict(golpe=1.)}
def pasada(m0):
    L=[]; m=m0
    for n,(c,en) in enumerate(C):
        fi=C[n+1][1] if n+1<len(C) else FINAL; i=en_m(c,m); s=i/30; d=round(fi-en,6); la=(len(DAT[c])-1)/30; av=''
        if s+d>la+1e-6: av=f' ADELANTA {s+d-la:.2f}'; s=round((la-d)*30)/30
        if n==3: s=round((en_m('k03',1413)-(SAL-en)*30))/30   # las dos mitades del k03 son una sola toma: la boca (m1413) justo en SAL
        if n==4: s=round(L[-1][2]*30+(SAL-L[-1][0])*30)/30; av=''
        assert s>=-1e-6,(c,s,d,la); L.append((en,c,s,d,av)); m=met(c,s+d)
    return L
# metro de salida: el que pone la boca del túnel justo en SAL
m0=min(range(1206,1222),key=lambda q: abs(next((x[2] for x in [(a,b,DAT['k03'][round(s*30)][0]) for a,b,s,d,_ in pasada(q)][4:5]))-1413)); L=[(0.,'o2',5/30,Z,'')]+pasada(m0); TM=[]
for n,(en,c,s,d,av) in enumerate(L):
    x=dict(obt=.1,**{**dict(golpe=.9,luz=1.08),**X.get(c,{})})
    if n==5: x.update(tr='flash',golpe=1.7,luz=.95)
    TM.append(T(en,c,[[0,round(s,5)],[d,round(s+d,5)]],x.pop('z',(1.0,1.03)),**x)); print(f'{en:6.2f} {c} desde {s:.2f} dura {d:.2f}  m {met(c,s):.0f}-{met(c,s+d):.0f}  {DAT[c][round(s*30)][1]} km/h{av}')
P=[]; marca=lambda a_,b_,t0,t1,y=214: P.append(dict(en=round(t0,3),dur=round(t1-t0-.03,3),tipo='marca',a=a_,b=b_,y=y))
marca('BORN TO RALLY','LINCE R1',Z,LG)
q=fr(w('2a',2)); N=round((SAL-q)*15)   # contador dentro del túnel: de 0 a 2500, cada vez más rápido
te=[round(q+2*i/30-.002,3) for i in range(N+1)]   # tiempos pegados y un pelo antes del cuadro: con huecos de redondeo, el número parpadea
for i in range(N): P.append(dict(en=te[i],dur=round(te[i+1]-te[i],3),tipo='cuenta',a=f'{int(2500*((i+1)/N)**2.6):,}',b='VECES',tam=210,y=1440))
P.append(dict(en=round(w('6b')+.12,3),dur=round(e('7a')-w('6b')-.14,3),tipo='clase',a='30 DIC',b='ACTUALIZACIÓN',color='#d9000d',y=1390))
P0,S1,_=fin(LG,FINAL-1.2,LG+.25); P0[0].update(dur=round(FINAL-LG,3)); P0[1].update(a='JUEGA GRATIS',b='EN TU NAVEGADOR',en=round(LG+.25,3),dur=round(FINAL-LG-.25,3),y=1290); P=P0+P
SUB={'0a':[[0,'¡LO HICIERON|*USTEDES!*']],'1a':[[0,'HACE UNA|*SEMANA...*']],'1b':[[0,'NADIE CONOCÍA|*ESTE JUEGO*']],'2a':[[0,'HOY YA LO|*HAN JUGADO...*']],'2b':[[0,'¡MÁS DE|*2,500!*',500]],'3a':[[0,'¡Y ESO NO|LO HICE *YO!*']],'3b':[[0,'¡LO HICIERON|*USTEDES!*'],[3,'LOS QUE|*CORRIERON*'],[6,'LOS QUE|*COMENTARON*']],'3c':[[0,'¡LOS QUE PIDIERON|*SU CARRO!*']],
 '4a':[[0,'DE VERDAD...'],[2,'*MUCHAS*|*GRACIAS*',500]],'4b':[[0,'SIN *USTEDES,*'],[2,'ESTO NO SERÍA|*POSIBLE*']],'5a':[[0,'¡Y POR ESO,'],[3,'ESTAMOS|*PREPARANDO*'],[5,'*ACTUALIZACIÓN*|MUY *GRANDE!*']],'6a':[[0,'LLEGA...']],'6b':[[0,'*¡MAÑANA!*']],'7a':[[0,'¡NOS VEMOS|EN LA *PISTA!*']]}
CO={'0a':.12,'1a':.2,'1b':.5,'2a':.3,'2b':.65,'4a':.4,'4b':.4,'6a':.25,'6b':.75,'7a':.4}
V=[dict(id=i,en=EN[i],di=HI[i],max=9,sub=SUB[i],cola=CO.get(i,.3),**({'ya':1} if i=='0a' else {}),**({'tam':232} if i=='2b' else {'tam':196} if i=='0a' else {'tam':204} if i in('4a','6b') else {})) for i in EN]
m_=lambda k,en,d,s,q,**x: a(k,en,d,q,ini=round(s,3),**{'entra':.02,'sale':.06,'bus':'puro',**x})
for en,c,s,d,_ in L:
    S+=[m_('motor_'+c,en,d+.03,s,1.5 if c=='o2' else 2.6 if en<SAL else 1.9 if c in('k14','k15') else 1.5)]
    if en and c not in('k10','k14') and not(c=='k03' and en==SAL): S.append(g('Deep_air_woosh',en,.4,v=1.25))
S+=[a('Stadium_joy_shouting_crowd',0.,Z+.1,1.5,ini=5.4,entra=.004,sale=.12),g('Big_cinematic_impact',.03,.9,ini=2.05),g('Drum_deep_impact',Z+.01,.9,d=.7,sale=.4),g('Cinematic_trailer_riser',SAL-.02,.7,d=1.8,sale=.02),g('Big_cinematic_impact',SAL,.7,ini=2.05),g('Movie_trailer_epic_impact',SAL+.02,.45,ini=.9),a('Stadium_joy_shouting_crowd',SAL,3.6,.55,ini=5.2,entra=.05,sale=1.6),a('Stadium_joy_shouting_crowd',e('3b')-.1,2.2,.6,ini=5.2,entra=.15,sale=1.2),
 g('Cinematic_trailer_riser',w('6b')-.05,.6,d=1.5,sale=.02),g('Big_cinematic_impact',w('6b')-.02,1.2,ini=2.05),g('Movie_trailer_epic_impact',w('6b'),.9,ini=.9),a('Stadium_joy_shouting_crowd',w('6b'),3.,.6,ini=5.2,entra=.05,sale=1.4)]+[x for x in S1 if x['s']!='Racing_motorcycle_speeding_up']
guarda('gracias',FINAL,dict(verde=SAL,fin=LG,click=FINAL-1.2,clara=0,mus_db=-2,apagada=[[e('4a',0,.1),e('5a')]],huecos=[[0,Z+.02],[fr(24.2+Z),e('6b',0,.04)]]),V,TM,P,S,voz_lista=True); print('dura',FINAL,'| sale del túnel',round(SAL,2),'en el metro',met('k03',L[5][2]),'| arranca en el',m0)
