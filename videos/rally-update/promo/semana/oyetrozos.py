import sys,numpy as np,soundfile as sf; sys.path.insert(0,'/home/user/Rea/videos/rally-update/promo/semana')
from oye_es import oye
f=sys.argv[1]; a,sr=sf.read(f,dtype='float32'); a=a.mean(1) if a.ndim>1 else a; n=int(.01*sr); e=np.array([np.sqrt((a[i:i+n]**2).mean()) for i in range(0,len(a)-n,n)]); idx=np.flatnonzero(e>np.percentile(e,95)*.05); r=[]; s=q=idx[0]
for k in idx[1:]:
    if k-q>=35: r.append((s*.01,q*.01)); s=k
    q=k
r.append((s*.01,q*.01))
for x,y in r: t=f+'.o.wav'; sf.write(t,np.r_[np.zeros(sr//2,np.float32),a[max(0,int((x-.05)*sr)):int((y+.1)*sr)],np.zeros(sr//2,np.float32)],sr); print(round(x,2),round(y,2),oye(t))
