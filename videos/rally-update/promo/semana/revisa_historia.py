#!/usr/bin/env python3
"""Revisa una narración completa contra su guion con dos oídos: palabras que faltan, sobran o cambian, y pausas largas. revisa_historia.py audio.wav historia.json   (kit)"""
import sys,os,json,re,difflib,numpy as np,soundfile as sf; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from estricto_es import oye as est,sin,son; from oye_es import oye
f,HF=sys.argv[1:3]; a,sr=sf.read(f,dtype='float32'); a=a.mean(1) if a.ndim>1 else a; d=len(a)/sr; T=' '.join(x for b in json.load(open(HF)) for _,x in b['f'])
n=int(.01*sr); e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); c=e<np.percentile(e,95)*.05; Z=[]; i=0
while i<len(c):
    if c[i]:
        j=i
        while j<len(c) and c[j]: j+=1
        if (j-i)>=18: Z.append((i*.01,j*.01))
        i=j
    else: i+=1
cortes=[0.]; 
while d-cortes[-1]>13: q=[(z0+z1)/2 for z0,z1 in Z if cortes[-1]+6<(z0+z1)/2<cortes[-1]+13]; cortes.append(q[-1] if q else cortes[-1]+12)
cortes.append(d); W=[]; X=[]; t=f'/tmp/_rh{os.getpid()}.wav'
for x,y in zip(cortes,cortes[1:]): sf.write(t,np.r_[np.zeros(int(.4*sr),np.float32),a[int(x*sr):int(y*sr)]],sr); w,_,_=est(t); W+=[(q,max(0,s-.4)+x) for q,s in w]; X.append(oye(t))
N={'1983':'mil novecientos ochenta y tres','10':'diez','12':'doce','300':'trescientos','4x4':'cuatro por cuatro','2':'dos','monte':'monte'}
def lista(s):
    s=s.lower().replace('montecarlo','monte carlo'); s=' '.join(N.get(re.sub(r'[^\w]','',q),q) for q in s.split()); return sin(s)
A=lista(T)
for nom,B in (('ESTRICTO',lista(' '.join(q for q,_ in W))),('WHISPER',lista(' '.join(X)))):
    x,y=[son(q) for q in A],[son(q) for q in B]; mal=[(' '.join(A[i:j]),' '.join(B[k:l])) for o,i,j,k,l in difflib.SequenceMatcher(None,x,y,autojunk=False).get_opcodes() if o!='equal' and ''.join(x[i:j])!=''.join(y[k:l])]; print(nom,'diferencias',len(mal),mal)
print('dura %.1f'%d,'| pausas',[(round(z0,1),round(z1-z0,2)) for z0,z1 in Z if z1-z0>.45]); json.dump(W,open(f+'.palabras.json','w'),ensure_ascii=False)
