#!/usr/bin/env python3
"""Clava los números pedidos en una voz propia: clava.py entrada.wav salida.wav <normal_Hz> <sube_Hz> <seis dB...>
   El tono se mueve variando la velocidad menos de 2% (como una cinta), sin PSOLA, para no meter tartamudeo. El sonido, con ecualizador. Todo se mide en el archivo final."""
import sys,os,subprocess,numpy as np,soundfile as sf,parselmouth; from scipy.signal import welch,resample_poly; from scipy.ndimage import gaussian_filter1d
A,B=sys.argv[1:3]; N,U=map(float,sys.argv[3:5]); O=np.array([float(x) for x in sys.argv[5:11]]); Z=((80,160),(160,300),(1000,2000),(2000,4000),(4000,7000),(7000,11000)); C=(115,220,1400,2800,5300,9000); Q=(1.0,1.1,1.3,1.2,1.4,1.0)
a,sr=sf.read(A); a=a.mean(1) if a.ndim>1 else a; T=B+'.tmp.wav'
def f0(f): p=parselmouth.Sound(f).convert_to_mono().to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=420); return p.xs(),p.selected_array['frequency']
def tono(f): h=f0(f)[1]; h=h[h>0]; return np.percentile(h,50),np.percentile(h,95)
xs,h=f0(A); v=h>0; lf=np.interp(xs,xs[v],np.log2(h[v])); m,u=np.log2(np.percentile(h[v],[50,95]))
def cinta(rm,ru):   # rm: cambio en el tono normal; ru: cambio en lo más alto
    r=np.interp(lf,[m,u],[np.log2(rm),np.log2(ru)]); r=2**gaussian_filter1d(r,4); k=4; y=resample_poly(a,k,1); t=np.arange(len(a))/sr; vel=np.interp(t,xs,r); pos=np.cumsum(vel)/sr; n=int(pos[-1]*0+len(a)/vel.mean()); q=np.interp(np.arange(n)/sr*(pos[-1]/(n/sr)),pos,t) if False else None
    tt=np.concatenate([[0],np.cumsum(1/vel)])[:-1]/sr; n=int(tt[-1]*sr); org=np.interp(np.arange(n)/sr,tt,t); sf.write(T,np.interp(org*sr*k,np.arange(len(y)),y),sr)
def haz(E,g): subprocess.run(['ffmpeg','-v','error','-y','-i',T,'-af','aresample=48000:resampler=swr:filter_size=64,highpass=f=70,'+','.join(f'equalizer=f={c}:t=q:w={q}:g={x:.3f}' for c,q,x in zip(C,Q,E))+f',acompressor=threshold=-13dB:ratio=1.4:attack=12:release=140,volume={g:.2f}dB,alimiter=limit=0.84:level=false:attack=4:release=80','-ac','1','-ar','48000',B],check=True)
def mide():
    b_,s=sf.read(B); n=int(.03*s); e=np.array([np.sqrt((b_[i:i+n]**2).mean()) for i in range(0,len(b_)-n,n)]); x=np.concatenate([b_[i*n:(i+1)*n] for i in np.where(e>np.percentile(e,95)*.12)[0]]); w,p=welch(x,s,nperseg=2048); q=lambda l,z:10*np.log10(p[(w>=l)&(w<z)].mean()); return np.array([q(*z) for z in Z])-q(300,1000)
rm=ru=1.; E=np.array([-13.5,-10,3,6.8,-6.2,-7.1]); G=float(os.environ.get('GAN','6')); best=None
for i in range(26):
    cinta(rm,ru); haz(E,G); d=O-mide(); tn,tu=tono(B); I=subprocess.run(['ffmpeg','-hide_banner','-i',B,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr; I=float([l for l in I.splitlines() if ' I:' in l][-1].split()[1]); e=np.abs(d).max()*4+abs(tn-N)+abs(tu-U)+abs(-16-I)*.3
    if best is None or e<best[0]: best=(e,rm,ru,E.copy(),G)
    if np.abs(d).max()<.05 and abs(tn-N)<.12 and abs(tu-U)<.25 and abs(-16-I)<.4: break
    E=np.clip(E+d*.6,-17,14); rm*=(N/tn)**.7; ru*=(U/tu)**.7; G+=(-16-I)*.7
_,rm,ru,E,G=best; cinta(rm,ru); haz(E,G); os.remove(T); print('vueltas',i+1,'cinta %.4f %.4f'%(rm,ru),'ecualizador',E.round(1).tolist(),'ganancia %.1f'%G)
