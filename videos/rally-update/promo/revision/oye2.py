import sys,numpy as np,soundfile as sf; sys.path.insert(0,'/home/user/Rea/videos/rally-update/promo/semana'); from oye_es import oye; from estricto_es import oye as est
for f in sys.argv[1:]:
    a,sr=sf.read(f,dtype='float32'); t=f+'.t.wav'; sf.write(t,np.r_[np.zeros(sr//2,np.float32),a],sr); print(f.split('/')[-1],'|',oye(f),'||',' '.join(w for w,_ in est(t)[0])); __import__('os').remove(t)
