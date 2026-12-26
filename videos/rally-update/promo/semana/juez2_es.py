#!/usr/bin/env python3
"""Juez de la voz en español. Una toma pasa si no repite sílabas, dice bien cada palabra, hace pausa donde hay puntuación (y no donde no) y lleva la emoción pedida.
   juez2_es.py palabras|tono|mos <historia.json> <carpeta>      (kit | vozlab | supertonic)       juez2_es.py elige <historia.json> <carpeta> <salida>   (kit)"""
import sys,os,json,glob,re,difflib,numpy as np,soundfile as sf; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
M,HF,D=sys.argv[1:4]; H=json.load(open(HF)); L=sorted(glob.glob(D+'/*_*.wav')); nom=lambda f:os.path.basename(f)[:-4]; B={b['id']:b for b in H}; TX={i:' '.join(q for _,q in b['f']) for i,b in B.items()}
if M=='palabras':
    from estricto_es import oye; json.dump({nom(f):oye(f) for f in L},open(D+'/palabras.json','w'),ensure_ascii=False); print('palabras',len(L)); sys.exit()
if M=='tono':
    from traba import mide; import parselmouth; from parecido import perfil,lejos; R={}
    for f in L: h=parselmouth.Sound(f).to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=420).selected_array['frequency']; h=h[h>0]; q=mide(f); R[nom(f)]=[float(np.median(h)),float(12*np.log2(np.percentile(h,95)/np.percentile(h,5))),float(q['saltos_s']),float(q['cortes_s']),float(lejos(perfil(f),'karting' if B[nom(f).split('_')[0]]['emo'] in ('euforia','sorpresa') else 'corvette'))]
    json.dump(R,open(D+'/tono.json','w')); print('tono',len(L)); sys.exit()
if M=='mos':
    from scipy.signal import resample_poly; from math import gcd; from speechmos import dnsmos; R={}
    for f in L: a,sr=sf.read(f,dtype='float32'); g=gcd(sr,16000); a=resample_poly(a,16000//g,sr//g); a=np.r_[a/np.abs(a).max()*.7,np.zeros(3200)]; a=np.tile(a,int(np.ceil(16000*9.1/len(a)))); r=dnsmos.run(a,16000); R[nom(f)]=[float(r['p808_mos']),float(r['ovrl_mos'])]
    json.dump(R,open(D+'/mos.json','w')); print('mos',len(L)); sys.exit()
from estricto_es import sin,son
O=sys.argv[4]; os.makedirs(O,exist_ok=True); W,TO,MO=(json.load(open(f'{D}/{q}.json')) for q in ('palabras','tono','mos')); PAU={',':.2,'.':.46,'…':.7,'!':.4,'?':.4}   # ritmo de narrador de historia (referencia: Corvette)
IGUAL={'born':'','to':'','rally':'','ralis':'rallies','montecarlo':'monte carlo'}   # el inglés se revisa aparte
def texto(i):   # palabras del guion con la pausa que piden después
    R=[]
    for fr,x in B[i]['f']:
        for w in x.replace('...','…').split(): p=[c for c in w if c in PAU]; R.append([fr,w,PAU[p[-1]] if p else 0,'…' in w or (p and p[-1] in '.!?')])
    return R
def alinea(i,pal):
    T=texto(i); a=[]; ia=[]
    for k,(fr,w,p,g) in enumerate(T):
        for x in sin(w): 
            y=IGUAL.get(x,x)
            for z in y.split(): a.append(son(z)); ia.append(k)
    b=[]; tb=[]
    for w,t in pal:
        for x in sin(w): b.append(son(x)); tb.append(t)
    ini=[None]*len(T); mal=0; det=[]
    for op,i0,i1,j0,j1 in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
        if op=='equal' or ''.join(a[i0:i1])==''.join(b[j0:j1]):
            for q in range(i0,i1):
                if ini[ia[q]] is None: ini[ia[q]]=tb[min(j1-1,j0+(q-i0))]
        else:
            s=1-difflib.SequenceMatcher(None,''.join(a[i0:i1]),''.join(b[j0:j1])).ratio(); mal+=max(1,i1-i0)*s
            if ''.join(b[j0:j1]) not in ('born','to','raly','rali','rayi','borntoraly'): det.append((' '.join(a[i0:i1]),' '.join(b[j0:j1])))
            for q in range(i0,i1):
                if ini[ia[q]] is None and j1>j0: ini[ia[q]]=tb[min(j1-1,j0+(q-i0))]
    return T,ini,mal/len(T),det
def silencios(a,sr):
    n=int(.005*sr); e=np.sqrt(np.convolve(a**2,np.ones(2*n)/(2*n),'same'))[::n]; c=e<np.percentile(e,95)*.05; R=[]; i=0
    while i<len(c):
        if c[i]:
            j=i
            while j<len(c) and c[j]: j+=1
            R.append((i*.005,j*.005)); i=j
        else: i+=1
    return R,e
fin={}; malos=[]
for i,b in B.items():
    P=[]
    for f in [x for x in L if nom(x).split('_')[0]==i]:
        k=nom(f); pal,_,d=W[k]; T,ini,mal,det=alinea(i,pal); a,sr=sf.read(f,dtype='float32'); Z,e=silencios(a,sr); usados=set(); falta=0
        for q in range(len(T)-1):
            t=next((ini[z] for z in range(q+1,len(T)) if ini[z] is not None),None)
            if T[q][2] and t is not None:
                z=[s for s in Z if s[1]>t-.4 and s[0]<t+.12]
                if z: usados.add(max(z,key=lambda s:s[1]-s[0]))
                else: falta+=1.2 if T[q][3] else .5
        sobra=sum((s[1]-s[0])*8 for s in Z if s not in usados and s[0]>.05 and s[1]<d-.1 and s[1]-s[0]>.13)
        to,ra,sa,co,le=(TO[k]+[None])[:5]; emo=dict(suspenso=.02*(ra-11)-.008*(to-125),normal=.03*(ra-11),fuerza=.06*(ra-11)+.004*(to-125),sorpresa=.06*(ra-11)+.012*(to-125),euforia=.06*(ra-11)+.016*(to-130))[b['emo']]
        P.append((-14*mal-falta-sobra+1.4*(MO[k][0]-4)+(max(-.8,min(1.2,emo)) if le is None else -.22*le)-.4*sa,k,mal,det,falta,sobra,to,ra,MO[k][0]))
    P.sort(reverse=True); s,k,mal,det,falta,sobra,to,ra,mo=P[0]; print(f"{i} {b['emo']:9} {k} nota {s:.2f} pronuncia {100*(1-mal):.0f}% {det} pausas que faltan {falta:.1f} de más {sobra:.1f} | tono {to:.0f} rango {ra:.0f} natural {mo:.2f}"); fin[i]=k
    if det or falta>1 or sobra>1.2: malos.append(i)
json.dump(fin,open(O+'/elegidas.json','w')); print('REPETIR',malos)
