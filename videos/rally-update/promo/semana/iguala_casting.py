import subprocess,os,re,sys
H='/home/user/Rea/videos/rally-update/promo/semana/'; V=sys.executable; C='/tmp/claude-0/s/909459313920/scratchpad/anal/color.py'
O=[('am_onyx','1-muy-grave'),('bm_lewis','2-grave-con-textura'),('am_michael','3-narrador-serio'),('em_alex','4-espanol-claro'),('bm_george','5-maduro'),('am_fenrir','6-con-energia')]
for a,b in O:
    subprocess.run([V,H+'ritmo_voz.py',f'out/{a}.wav',f'fin/{a}_r.wav','.3'],check=True,capture_output=True)
    r=subprocess.run([V,H+'ritmo_voz.py',f'out/{a}.wav',f'fin/{a}_r.wav','.3'],capture_output=True,text=True).stdout; P=re.findall(r'\((\d+\.\d+), (\d+\.\d+)\)',r); q=['%.2f'%min(.45,max(.2,float(x[1]))) for x in P]
    if q: q[-1]='.85'
    subprocess.run([V,H+'ritmo_voz.py',f'out/{a}.wav',f'fin/{a}_r.wav',','.join(q) or '.3'],check=True,capture_output=True); G,T=-2.,-4.
    for _ in range(3):
        subprocess.run(['bash',H+'pule_corvette.sh',f'fin/{a}_r.wav',f'fin/{a}_p.wav'],env={**os.environ,'G':'%.1f'%G,'T':'%.1f'%T,'M':'-1'},check=True); c=subprocess.run([V,C,f'fin/{a}_p.wav'],capture_output=True,text=True).stdout; cu,br=float(re.search(r'250: (\S+)',c)[1]),float(re.search(r'10k: (\S+)',c)[1])
        if abs(cu-2.8)<1 and abs(br+25.5)<1.5: break
        G=max(-9,min(4,G+(2.8-cu)*.9)); T=max(-14,min(6,T+(-25.5-br)*1.1))
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'fin/{a}_p.wav','-b:a','192k',f'fin/voz-{b}.mp3'],check=True); print(b,'pausas',q,'cuerpo',cu,'brillo',br)
