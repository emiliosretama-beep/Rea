# Hasta dónde baja y sube el tono al hablar, y cómo se reparten graves, medios y agudos del sonido
import sys,numpy as np,parselmouth,soundfile as sf; from scipy.signal import welch
for f in sys.argv[1:]:
    h=parselmouth.Sound(f).convert_to_mono().to_pitch_ac(time_step=.01,pitch_floor=75,pitch_ceiling=420).selected_array['frequency']; h=h[h>0]; a,sr=sf.read(f); a=a.mean(1) if a.ndim>1 else a; n=int(.03*sr); e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); x=np.concatenate([a[i*n:(i+1)*n] for i in np.where(e>np.percentile(e,95)*.12)[0]]); w,p=welch(x,sr,nperseg=2048); b=lambda l,u:10*np.log10(p[(w>=l)&(w<u)].mean()); r=b(300,1000)
    print(f.split('/')[-1].ljust(16),'baja a %.1f, normal %.1f, sube a %.1f Hz'%tuple(np.percentile(h,[5,50,95])),'| sonido:',' '.join(f'{l}-{u}:{b(l,u)-r:.1f}' for l,u in ((80,160),(160,300),(1000,2000),(2000,4000),(4000,7000),(7000,11000))))
