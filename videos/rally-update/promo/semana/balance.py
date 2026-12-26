#!/usr/bin/env python3
"""Deja una voz propia con el balance de graves y agudos pedido, sin comprimirla. balance.py entrada.wav salida.wav [seis dB: 80-160 160-300 1-2k 2-4k 4-7k 7-11k, contra 300-1000 Hz]
   Por defecto, el balance de un comercial moderno que le gustó a Emilio: pocos graves que retumben, medios claros y agudos suaves."""
import sys,subprocess,numpy as np,soundfile as sf; from scipy.signal import welch
META=float(__import__('os').environ.get('LUFS','-16')); A,B=sys.argv[1:3]; O=[float(x) for x in sys.argv[3:9]] or [-3,-1,-8,-13,-26,-30]; Z=((80,160),(160,300),(1000,2000),(2000,4000),(4000,7000),(7000,11000)); C=(115,220,1400,2800,5300,9000); Q=(1.0,1.1,1.3,1.2,1.4,1.0); E=np.zeros(6); mejor=None
def filtro(E): return 'aresample=48000:resampler=swr:filter_size=64,highpass=f=70,'+','.join(f'equalizer=f={c}:t=q:w={q}:g={g:.2f}' for c,q,g in zip(C,Q,E))+('' if __import__('os').environ.get('SINCOMP') else ',acompressor=threshold=-13dB:ratio=1.4:attack=12:release=140')
def mide(f):
    a,sr=sf.read(f); n=int(.03*sr); e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); x=np.concatenate([a[i*n:(i+1)*n] for i in np.where(e>np.percentile(e,95)*.12)[0]]); w,p=welch(x,sr,nperseg=2048); b=lambda l,u:10*np.log10(p[(w>=l)&(w<u)].mean()); return np.array([b(*z) for z in Z])-b(300,1000)
def haz(E,sal,g=0): subprocess.run(['ffmpeg','-v','error','-y','-i',A,'-af',filtro(E)+f',volume={g}dB,alimiter=limit=0.84:level=false:attack=4:release=80','-ac','1','-ar','48000',sal],check=True)
G=0.
for _ in range(16):   # se mide siempre el archivo final, ya con su volumen, para clavar los números
    haz(E,B,round(G,2)); r=subprocess.run(['ffmpeg','-hide_banner','-i',B,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; I=float([l for l in r.splitlines() if ' I:' in l][-1].split()[1]); v=mide(B); d=np.array(O)-v; e=np.abs(d).max()+abs(META-I)*.2
    if mejor is None or e<mejor[0]: mejor=(e,E.copy(),v,G)
    if np.abs(d).max()<.3 and abs(META-I)<.4: break
    E=np.clip(E+d*.55,-16,14); G+=(META-I)*.8
haz(mejor[1],B,round(mejor[3],2)); print(B,'balance',mejor[2].round(1).tolist(),'pedido',O,'ecualizador',mejor[1].round(1).tolist())
