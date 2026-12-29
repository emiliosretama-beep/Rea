# Corta una tanda de notas del copiloto y dice qué se oye en cada trozo: python3 trozos_copi.py tanda.wav
import sys,numpy as np,soundfile as sf
sys.path.insert(0,'/home/user/Rea/videos/rally-update/promo/semana')
f=sys.argv[1]; a,sr=sf.read(f,dtype='float32'); n=int(.01*sr); v=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); on=np.flatnonzero(v>np.percentile(v,95)*.05); tr=[]; s=q=on[0]
for k in on[1:]:
    if k-q>20: tr.append((s,q)); s=k
    q=k
tr.append((s,q)); print(round(len(a)/sr,2),'s',sr,'Hz',len(tr),'trozos'); from oye_es import oye

for s,q in tr:
    x=a[max(0,s*n-n*4):(q+1)*n+n*6]; sf.write('/tmp/w_copi.wav',np.r_[np.zeros(sr//2,np.float32),x,np.zeros(sr//2,np.float32)],sr); m=int(.04*sr); P=[]
    for i in range(0,len(x)-m,m//2):
        y=x[i:i+m]*np.hanning(m); e=np.correlate(y,y,'full')[m-1:]; lo,hi=int(sr/330),int(sr/80); j=lo+int(np.argmax(e[lo:hi]))
        if (y**2).mean()>1e-4 and e[j]>.45*e[0]: P.append(sr/j)
    print(round(s*.01,2),round((q-s)*.01,2),'s |',round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1),'dB |',round(float(np.median(P))) if P else None,'Hz |',oye('/tmp/w_copi.wav'))
