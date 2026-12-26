# Color de la voz: cuerpo, presencia y brillo (dB respecto a 300-1000 Hz) y qué tan comprimida está
import sys,numpy as np,soundfile as sf
from scipy.signal import welch
for f in sys.argv[1:]:
    a,sr=sf.read(f); n=int(.03*sr); e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); on=e>np.percentile(e,95)*.12; x=np.concatenate([a[i*n:(i+1)*n] for i in np.where(on)[0]]); w,p=welch(x,sr,nperseg=2048); b=lambda l,h:10*np.log10(p[(w>=l)&(w<h)].mean()); r=b(300,1000); db=20*np.log10(e[on]); print(f.ljust(20),'cuerpo 90-250:',round(b(90,250)-r,1),'presencia 2-4k:',round(b(2000,4000)-r,1),'brillo 5-10k:',round(b(5000,10000)-r,1),'rango dinámico:',round(np.percentile(db,95)-np.percentile(db,20),1))
