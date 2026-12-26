#!/usr/bin/env python3
"""Con las tomas elegidas: deja cada pausa en su medida (coma .17 s, punto .36, puntos suspensivos .52), corta por frase y guarda el tiempo real de cada palabra.
   monta_voz_es.py elige? no: monta_voz_es.py <historia.json> <carpeta_tomas> <carpeta_elegidas> <W>    -> W/voz/<id>.wav, W/voz/tiempos.json, W/voz/bloques.json"""
import sys,os,json,numpy as np,soundfile as sf
from scipy.signal import resample_poly
HF,D,E,W=sys.argv[1:5]; sys.argv=['juez2_es.py','nada',HF,D]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'juez2_es.py')).read(); a=src.index("from estricto_es import sin,son"); b=src.index("fin={}; malos=[]"); cab=src[:src.index("if M=='palabras'")]; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
exec(cab.replace("__file__","HF_")if False else cab.replace("os.path.abspath(__file__)","'%s/x'"%os.path.dirname(os.path.abspath(__file__)))); exec(src[a:b].replace("O=sys.argv[4]; os.makedirs(O,exist_ok=True); W,TO,MO=(json.load(open(f'{D}/{q}.json')) for q in ('palabras','tono','mos'))","PAL=json.load(open(D+'/palabras.json'))"))
os.makedirs(W+'/voz',exist_ok=True); EL=json.load(open(E+'/elegidas.json')); TI={}; BL=[]; TODO=[]
for i,b in B.items():
    k=EL[i]; a_,sr=sf.read(f'{D}/{k}.wav',dtype='float32'); T,ini,mal,det=alinea(i,PAL[k][0]); Z,e=silencios(a_,sr); n=len(T)
    ini=[t if t is not None else np.nan for t in ini]; ini[0]=0.; ini=np.interp(range(n),[q for q in range(n) if ini[q]==ini[q]],[t for t in ini if t==t]); trozos=[]; p0=0.; q0=0; sal=np.zeros(0,np.float32); nuevo=[0.]*n; cortes=[]
    def suma(t0,t1,q0,q1):   # pega el audio t0..t1, que contiene las palabras q0..q1-1
        global sal
        x=a_[int(t0*sr):int(t1*sr)].copy(); m=int(.007*sr); x[:m]*=np.linspace(0,1,m); x[-m:]*=np.linspace(1,0,m)
        for q in range(q0,q1): nuevo[q]=len(sal)/sr+max(0,ini[q]-t0)
        sal=np.concatenate([sal,x])
    for q in range(n):
        ult=q==n-1; p=T[q][2]
        if ult: suma(p0,len(a_)/sr,q0,n); cortes.append((len(sal)/sr,0.)); break
        if not p and T[q][0]==T[q+1][0]: continue
        t=ini[q+1]; z=[s for s in Z if s[1]>t-.4 and s[0]<t+.12]
        if z: s0,s1=max(z,key=lambda s:s[1]-s[0])
        else:
            i0,i1=int(max(ini[q]+.05,t-.22)/.005),int((t+.03)/.005); c=(i0+int(e[i0:max(i0+1,i1)].argmin()))*.005; s0=s1=c
        finfr=T[q][0]!=T[q+1][0]; obj=p or .2
        if not z and obj<.2 and not finfr: continue   # una coma que la voz ligó con naturalidad se respeta
        suma(p0,s0+.03 if z else s0,q0,q+1); g=max(0,obj-.06)
        if finfr: cortes.append((len(sal)/sr,g+.0)); sal=np.concatenate([sal,np.zeros(int(g*sr),np.float32)])
        else: sal=np.concatenate([sal,np.zeros(int(g*sr),np.float32)])
        p0=max(0,s1-.03) if z else s1; q0=q+1
    TODO.append((i,b,T,n,sal,sr,cortes,nuevo))
# acabado de narrador sobre toda la narración junta (para que el volumen sea parejo) y corte por frase a 48 kHz
import subprocess
sr=TODO[0][5]; sil_=np.zeros(int(.6*sr),np.float32); todo=np.concatenate([np.r_[q[4]/np.abs(q[4]).max()*.8,sil_] for q in TODO]); X=W+'/voz/_todo.wav'; Y=W+'/voz/_pulida.wav'; sf.write(X,todo,sr)
subprocess.run(['bash',os.path.join(os.environ.get('AQ',os.path.dirname('/home/user/Rea/videos/rally-update/promo/semana/x')),'pule_voz.sh'),X,Y],check=True); pu,sp=sf.read(Y,dtype='float32'); base=0.
for i,b,T,n,sal,sr,cortes,nuevo in TODO:
    x0=0.
    for f,(c,g) in zip([f for f,_ in b['f']],cortes):
        y=pu[int((base+x0)*sp):int((base+c)*sp)].copy(); m=int(.006*sp); y[:m]*=np.linspace(0,1,m); y[-m:]*=np.linspace(1,0,m); sf.write(f'{W}/voz/{f}.wav',y,sp)
        TI[f]=dict(dur=round(len(y)/sp,3),palabras=[[T[q][1],round(max(0,nuevo[q]-x0),3)] for q in range(n) if T[q][0]==f]); BL.append([i,f,round(g,3)]); x0=c+g
    base+=(len(sal)+len(sil_))/sr
json.dump(TI,open(W+'/voz/tiempos.json','w'),ensure_ascii=False,indent=1); json.dump(BL,open(W+'/voz/bloques.json','w')); print({f:TI[f]['dur'] for f in TI})
