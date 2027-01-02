#!/usr/bin/env python3
"""Oído estricto: escribe lo que suena, sin adivinar por contexto (NeMo CTC en/de/es/fr), con el tiempo de cada palabra. Sirve para cazar malas pronunciaciones y pausas fuera de lugar.
   estricto_es.py archivo.wav "texto" [...]"""
import sys,os,glob,re,difflib,unicodedata,numpy as np,soundfile as sf,sherpa_onnx
from scipy.signal import resample_poly
from math import gcd
M=glob.glob(os.environ.get('VIDEOS_TMP','/home/user/videos-tmp')+'/whisper/ctc/sherpa-onnx-nemo*/')[0]
R=sherpa_onnx.OfflineRecognizer.from_nemo_ctc(model=M+'model.int8.onnx',tokens=M+'tokens.txt',num_threads=2,decoding_method='greedy_search')
def sin(s): s=''.join(c for c in unicodedata.normalize('NFD',s.lower()) if unicodedata.category(c)!='Mn' or c=='̃'); s=unicodedata.normalize('NFC',s); return re.sub(r'[^a-zñ ]',' ',s).split()
def son(w):   # cómo suena: junta letras que en México se dicen igual
    for a,b in (('ch','X'),('qu','k'),('ce','se'),('ci','si'),('ge','je'),('gi','ji'),('gue','ge'),('gui','gi'),('ll','y'),('h',''),('v','b'),('z','s'),('c','k')): w=w.replace(a,b)
    return w
def oye(f):
    a,sr=sf.read(f,dtype='float32'); a=a.mean(1) if a.ndim>1 else a; g=gcd(sr,16000); a=resample_poly(a,16000//g,sr//g).astype(np.float32); s=R.create_stream(); s.accept_waveform(16000,np.r_[np.zeros(4800,np.float32),a,np.zeros(6400,np.float32)]); R.decode_stream(s); W=[]
    for tk,t in zip(s.result.tokens,s.result.timestamps):
        if tk.startswith((' ','▁')) or not W: W.append([tk.strip(' ▁'),round(max(0,t-.3),2)])
        else: W[-1][0]+=tk
    e=np.sqrt(np.convolve(a**2,np.ones(160)/160,'same'))[::80]; cal=e<np.percentile(e,95)*.045; P=[]; i=0   # silencios reales de más de 90 ms dentro de la frase
    while i<len(cal):
        if cal[i]:
            j=i
            while j<len(cal) and cal[j]: j+=1
            if i>4 and j<len(cal)-4 and (j-i)*.005>=.09: P.append((round(i*.005,2),round((j-i)*.005,2)))
            i=j
        else: i+=1
    return W,P,len(a)/16000
def revisa(f,t):
    W,P,d=oye(f); A=sin(t); B=[x for w,_ in W for x in sin(w)]; a=[son(x) for x in A]; b=[son(x) for x in B]; mal=[]
    for op,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes():
        if op!='equal' and ''.join(a[i:j])!=''.join(b[k:l]): mal.append((' '.join(A[i:j]),' '.join(B[k:l]), round(difflib.SequenceMatcher(None,''.join(a[i:j]),''.join(b[k:l])).ratio(),2)))
    pr=1-sum(max(1,len(m[0].split()))*(1-m[2]) for m in mal)/max(1,len(A)); return dict(pron=round(pr,3),mal=mal,pausas=P,dur=round(d,2),palabras=W)
if __name__=='__main__':
    for f,t in zip(sys.argv[1::2],sys.argv[2::2]): r=revisa(f,t); r.pop('palabras'); print(f.split('/')[-1],r)
