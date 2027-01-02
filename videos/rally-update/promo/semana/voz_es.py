#!/usr/bin/env python3
"""Doblaje al español con la voz que eligió Emilio: Alex (Kokoro em_alex) dicho con más emoción (anima.py) y más brillante.
   python3 voz_es.py <frases.json> <carpeta_trabajo> [velocidad]   -> voz/<id>.wav y voz/tiempos.json (el tiempo de cada palabra se estima por sus sonidos)
   entorno: kit/.venv para Kokoro; PY_PRAAT = python con praat-parselmouth"""
import sys,os,json,re,subprocess,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
H=os.path.dirname(os.path.abspath(__file__)); D=json.load(open(sys.argv[1])); W=sys.argv[2]+'/voz'; V=float(sys.argv[3]) if len(sys.argv)>3 else 1.08; os.makedirs(W,exist_ok=True); PP=os.environ['PY_PRAAT']
M='/home/user/artemnovitckii/claude-animation-skills/kit/models/'; k=Kokoro(M+'kokoro-v1.0.onnx',M+'voices-v1.0.bin'); T={}
# el brillo de la muestra que aprobó Emilio (3 y 5 kHz arriba) lo pone audio.py en la mezcla; aquí ya no, para no ponerlo dos veces
EQ='highpass=f=85,equalizer=f=220:t=q:w=1:g=-3,equalizer=f=500:t=q:w=1.2:g=-2,acompressor=threshold=-20dB:ratio=3:attack=6:release=80:makeup=2'
for i,t in D.items():
    if os.path.exists(f'{W}/{i}.wav') and '--todo' not in sys.argv: b,sr=sf.read(f'{W}/{i}.wav',dtype='float32')   # ya estaba: solo se calculan los tiempos
    else:
        a,sr=k.create(t,voice='em_alex',speed=V,lang='es'); x=np.where(np.abs(a)>.012)[0]; a=a[max(0,x[0]-240):x[-1]+1400]; sf.write(f'{W}/_a.wav',a,sr)
        subprocess.run([PP,H+'/anima.py',f'{W}/_a.wav',f'{W}/_b.wav','163','1.65'],check=True); subprocess.run(['ffmpeg','-v','error','-y','-i',f'{W}/_b.wav','-af',EQ,'-ar',str(sr),f'{W}/{i}.wav'],check=True)
        b,_=sf.read(f'{W}/{i}.wav',dtype='float32'); b=b*.8/np.abs(b).max(); sf.write(f'{W}/{i}.wav',b,sr)
    e=np.sqrt(np.convolve(b**2,np.ones(480)/480,'same'))[::240]; act=np.cumsum(e>.02); pal=t.split(); peso=[max(1,len(re.sub(r'[^a-zːɲʎθɾβðɣʝŋˈ]','',k.tokenizer.phonemize(re.sub(r'[^\wáéíóúñü ]','',w),'es').lower()))) for w in pal]; c=np.r_[0,np.cumsum(peso)[:-1]]/sum(peso)
    T[i]=dict(dur=round(len(b)/sr,2),palabras=[[w,round(float(np.searchsorted(act,q*act[-1]))*240/sr,2)] for w,q in zip(pal,c)]); print(i,T[i]['dur'],' '.join(f'{w}@{s}' for w,s in T[i]['palabras']))
for f in ('_a','_b'): os.remove(f'{W}/{f}.wav')
json.dump(T,open(W+'/tiempos.json','w'),indent=1,ensure_ascii=False)
