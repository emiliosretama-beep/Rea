#!/usr/bin/env python3
"""Elige la mejor toma de cada bloque de un video y la corta por ideas.
   python3 corta.py <bloques.json> <carpeta_tomas> <video: 1|2|3> <salida>     -> <salida>/<id>.wav (más g.wav, el cierre)"""
import sys,glob,re,os,json,subprocess,difflib,numpy as np,soundfile as sf,sherpa_onnx
from scipy.signal import resample_poly
B=json.load(open(sys.argv[1])); D,V,O=sys.argv[2:5]; os.makedirs(O,exist_ok=True); OBJ=float(os.environ.get('RITMO','4.9'))
def f0(a,sr):
    r=[]
    for i in range(0,len(a)-2048,512):
        x=a[i:i+2048]*np.hanning(2048)
        if np.sqrt((x**2).mean())<.02: continue
        c=np.correlate(x,x,'full')[2047:]; lo,hi=int(sr/400),int(sr/70); j=lo+c[lo:hi].argmax()
        if c[j]>.35*c[0]: r.append(12*np.log2(sr/j/100))
    return (np.percentile(r,90)-np.percentile(r,10),100*2**(np.median(r)/12)) if len(r)>5 else (0,0)
M=glob.glob('/home/user/artemnovitckii/claude-animation-skills/kit/models/sherpa-onnx-nemo-parakeet*/')[0]; r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',model_type='nemo_transducer',num_threads=3)
N={'1':'one','2':'two','3':'three','4':'four','10':'ten','12':'twelve','5':'five','30':'thirty','break':'brake','raleigh':'rally','sentella':'centella','cintella':'centella','manufacturer':'manufacturers'}; lim=lambda s:[N.get(w,w) for w in re.sub(r"[^a-z0-9' ]",'',s.lower().replace('-',' ').replace('500','five hundred').replace('300','three hundred').replace('25','twenty five').replace('1983','nineteen eighty three').replace("manufacturers'",'manufacturers').replace("manufacturer's",'manufacturers')).split()]; sil=lambda s:len(re.findall(r'[aeiouy]+',re.sub(r'e\b','',s)))
for c,ps in B.items():
    if c[0] not in (V,'F'): continue
    ps=[(i,' '.join(lim(t))) for i,t in ps]; todo=[w for _,t in ps for w in t.split()]; best=None
    for f in sorted(glob.glob(f'{D}/{c}_?.wav')):
        a,sr=sf.read(f,dtype='float32'); a=a/np.abs(a).max(); s=r.create_stream(); s.accept_waveform(16000,np.r_[np.zeros(4800,np.float32),resample_poly(a,2,3).astype(np.float32),np.zeros(4800,np.float32)]); r.decode_stream(s); ws=[]
        for tk,t in zip(s.result.tokens,s.result.timestamps):
            if tk.startswith((' ','▁')) or not ws: ws.append([tk.strip(' ▁'),max(0,t-.3)])
            else: ws[-1][0]+=tk
        ws=[[y,t] for x,t in ws for y in lim(x)]; w=[x for x,_ in ws];   # 'four-wheel' o '1983' valen por varias palabras
        ok=difflib.SequenceMatcher(None,todo,w).ratio(); q=f0(a,sr); i=np.where(np.abs(a)>.02)[0]; d=(i[-1]-i[0])/sr
        sc=ok*60+min(q[0],16)*.5+min(sil(' '.join(todo))/d,5.5)*2-abs(q[1]-185)*.03   # clara, con entonación y siempre la misma altura de voz
        print(f'{os.path.basename(f)[:-4]:10} ok {ok:.2f} {q[0]:.0f} st {q[1]:.0f} Hz {sil(" ".join(todo))/d:.1f} sil/s {sc:.1f}  {s.result.text}')
        if len(w)==len(todo) and ok>.93 and (best is None or sc>best[0]): best=(sc,f,a,sr,ws,d)
    if not best: print('  !! sin toma buena',c); continue
    _,f,a,sr,ws,d=best; e=np.sqrt(np.convolve(a**2,np.ones(240)/240,'same')); cort=[0]; n=0
    for _,t in ps[:-1]:
        n+=len(t.split()); k=int(ws[n][1]*sr); lo,hi=max(0,k-int(.2*sr)),k+int(.05*sr); cort.append(lo+int(e[lo:hi].argmin()))
    cort.append(len(a)); fac=float(np.clip(OBJ/(sil(' '.join(todo))/d),.8 if 'RITMO' in os.environ else 1,1.04 if 'RITMO' in os.environ else 1.25))   # con RITMO=sílabas por segundo también frena las frases rápidas
    for (i,t),x,y in zip(ps,cort,cort[1:]):
        z=a[x:y].copy(); q=int(.006*sr); z[:q]*=np.linspace(0,1,q); z[-q:]*=np.linspace(1,0,q); sf.write(O+'/_t.wav',z,sr); subprocess.run(['ffmpeg','-v','error','-y','-i',O+'/_t.wav','-af',f'rubberband=tempo={fac}:formant=preserved',f'{O}/{i}.wav'],check=True)
    print('  ->',os.path.basename(f),'x%.2f'%fac)
