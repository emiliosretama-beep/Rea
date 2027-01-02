#!/usr/bin/env python3
"""Corta las tomas corridas de voz_corrida.py (corr/<bloque>_<toma>.wav) por ideas, en cont/<id>.wav.
   python3 corta_voz.py [silabas_por_segundo]   luego: voz.py <trabajo> cont"""
import sys,glob,re,os,json,subprocess,difflib,numpy as np,soundfile as sf,sherpa_onnx
from scipy.signal import resample_poly
def f0(a,sr):   # rango de entonacion en semitonos
    r=[]
    for i in range(0,len(a)-2048,512):
        x=a[i:i+2048]*np.hanning(2048)
        if np.sqrt((x**2).mean())<.02: continue
        c=np.correlate(x,x,'full')[2047:]; lo,hi=int(sr/400),int(sr/70); j=lo+c[lo:hi].argmax()
        if c[j]>.35*c[0]: r.append(12*np.log2(sr/j/100))
    return (np.percentile(r,90)-np.percentile(r,10),100*2**(np.median(r)/12)) if len(r)>5 else (0,0)
M=glob.glob('/home/user/artemnovitckii/claude-animation-skills/kit/models/sherpa-onnx-nemo-parakeet*/')[0]; r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',model_type='nemo_transducer',num_threads=3)
P={'A':[('a1','so i made a rally game'),('a2','and it just got its biggest update ever')],'B':[('b1','brand new look'),('b2','eleven cars'),('b3','and it used to be three')],'C':[('t1','race on gravel it comes out filthy'),('t2','race on snow it comes out white')],'D':[('d1','and if you crash'),('d2','the damage follows you to the next stage')],'E':[('e1',"there's a crowd now no pressure"),('f1','and every monday a new weekly challenge')],'F':[('g1','born to rally'),('g2','play it right now in your browser')]}
N={'11':'eleven','3':'three'}; lim=lambda s:[N.get(w,w) for w in re.sub(r"[^a-z0-9' ]",'',s.lower()).split()]; sil=lambda s:len(re.findall(r'[aeiouy]+',re.sub(r'e\b','',s)))
OBJ=float(sys.argv[1]) if len(sys.argv)>1 else 4.7; os.makedirs('cont',exist_ok=True)
for c,ps in P.items():
    todo=[w for _,t in ps for w in t.split()]; best=None
    for f in sorted(glob.glob(f'corr/{c}_2.wav')):
        a,sr=sf.read(f,dtype='float32'); a=a/np.abs(a).max(); s=r.create_stream(); s.accept_waveform(16000,np.r_[np.zeros(4800,np.float32),resample_poly(a,2,3).astype(np.float32),np.zeros(4800,np.float32)]); r.decode_stream(s); ws=[]
        for tk,t in zip(s.result.tokens,s.result.timestamps):
            if tk.startswith((' ','▁')) or not ws: ws.append([tk.strip(' ▁'),max(0,t-.3)])
            else: ws[-1][0]+=tk
        w=[(lim(x) or [''])[0] for x,_ in ws]; ok=difflib.SequenceMatcher(None,todo,w).ratio()
        q=f0(a,sr); i=np.where(np.abs(a)>.02)[0]; d=(i[-1]-i[0])/sr; sc=ok*40+min(q[0],16)*.5+min(sil(' '.join(todo))/d,5.5)*2
        print(f'{f[5:8]} ok {ok:.2f} st {q[0]:.0f} {q[1]:.0f}Hz {sil(" ".join(todo))/d:.1f} sil/s {sc:.1f}')
        if len(w)==len(todo) and ok>.93 and (best is None or sc>best[0]): best=(sc,f,a,sr,ws,d)
    if not best: print('  !! sin toma buena',c); continue
    _,f,a,sr,ws,d=best; e=np.sqrt(np.convolve(a**2,np.ones(240)/240,'same')); cort=[0]; n=0
    for _,t in ps[:-1]:
        n+=len(t.split()); k=int(ws[n][1]*sr); lo,hi=max(0,k-int(.16*sr)),k+int(.05*sr); cort.append(lo+int(e[lo:hi].argmin()))
    cort.append(len(a)); fac=np.clip(OBJ/(sil(' '.join(todo))/d),1,1.28)
    for (i,t),x,y in zip(ps,cort,cort[1:]):
        z=a[x:y].copy(); q=int(.006*sr); z[:q]*=np.linspace(0,1,q); z[-q:]*=np.linspace(1,0,q); sf.write('_t.wav',z,sr); subprocess.run(['ffmpeg','-v','error','-y','-i','_t.wav','-af',f'rubberband=tempo={fac}:formant=preserved',f'cont/{i}.wav'],check=True)
    print('  ->',f[5:8],'x%.2f'%fac)
